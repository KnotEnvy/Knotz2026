import { SR, clamp, compress, eq, exp, noise, normalise, saturate, secs } from '../lib/dsp.mjs';
import { reverb } from '../lib/space.mjs';
import { Patch, hump } from './kit.mjs';

const SHOT = 0.108;
const LOOP_SHOTS = 20, LOOP = SHOT * LOOP_SHOTS, RUN_SHOTS = 64;
const wander = (r, seconds, rate, depth) => { const count = Math.max(3, Math.round(seconds * rate)), k = Array.from({ length: count }, () => r.bi() * depth); return t => { const q = ((t / seconds) % 1 + 1) % 1 * count, i = Math.floor(q), u = 0.5 - 0.5 * Math.cos(Math.PI * (q - i)); return k[i] * (1 - u) + k[(i + 1) % count] * u; }; };
const blankLoop = () => [new Float32Array(secs(LOOP)), new Float32Array(secs(LOOP))];
function lay(out, sound, at, gain, pan = 0) {
  const n = out[0].length, from = Math.round(at * SR), gl = Math.cos((clamp(pan, -1, 1) + 1) * Math.PI / 4) * 1.19, gr = Math.sin((clamp(pan, -1, 1) + 1) * Math.PI / 4) * 1.19;
  for (let i = 0; i < sound.length; i++) { const k = ((from + i) % n + n) % n; out[0][k] += sound[i] * gain * gl; out[1][k] += sound[i] * gain * gr; }
}
function burst(r, seconds, env, bands, colour = 'white') { const b = noise(secs(seconds), r, colour); for (let i = 0; i < b.length; i++) b[i] *= env(i / SR); eq(b, ...bands); return normalise(b, 0.6); }
function steady(loop, process) {
  const n = loop[0].length, three = loop.map(c => { const x = new Float32Array(n * 3); for (let k = 0; k < 3; k++) x.set(c, k * n); return x; }), done = process(three) || three;
  return done.map(c => c.slice(n, n * 2));
}
function roar(r, level) {
  return level.map(({ lo, hi, gain, colour = 'pink', wobble = 2.4, rate = 1.6, swell = 0 }) => [0, 1].map(() => {
    const n = secs(LOOP), x = noise(n * 2, r, colour), w = wander(r, LOOP, rate, wobble); eq(x, ['hp', lo, 0.6], ['lp', hi, 0.6]); const y = new Float32Array(n), cross = secs(0.2);
    for (let i = 0; i < n; i++) { const u = i < cross ? i / cross : 1; y[i] = (x[n + i] * Math.sqrt(u) + x[i] * Math.sqrt(1 - u)) * 10 ** (w(i / SR) / 20) * (1 - swell + swell * exp((i / SR) % SHOT, 0.045) * 1.6); }
    return normalise(y, 0.6).map(v => v * gain);
  }));
}
const add = (out, layers) => { for (const l of layers) for (let c = 0; c < 2; c++) for (let i = 0; i < out[c].length; i++) out[c][i] += l[c][i]; return out; };

const SHIPS = {
  kestrel: { tau: 0.012, lo: 260, bright: 3400, low: 118, lowGain: 0.7, tail: 0.2, glue: 2, eq: [['hp', 55, 0.7], ['pk', 3200, 0.55, -5], ['lp', 7600, 0.6]], twin: 0.55, run: { lp: 1700, tau: 0.034, low: 1.7, warm: 235, groups: [3, 3, 2, 3, 3, 2, 4, 4, 2, 2, 3, 3, 2], soft: -5 } },
  manta: { tau: 0.015, lo: 190, bright: 3000, low: 96, lowGain: 0.95, tail: 0.11, glue: 2.1, eq: [['hp', 64, 0.7], ['pk', 1500, 0.7, 2], ['pk', 3300, 0.6, -5], ['lp', 6600, 0.6]], twin: 0.3, run: { lp: 1250, tau: 0.05, low: 2.1, warm: 175, groups: [4, 4, 4, 3, 5, 4, 4], soft: -8 } },
  wraith: { tau: 0.007, lo: 600, bright: 6200, low: 150, lowGain: 0.35, body: [{ lo: 120, hi: 700, gain: 0.2 }, { lo: 1200, hi: 6000, gain: 0.2, colour: 'white', wobble: 4, rate: 5 }], glue: 1.8, eq: [['hp', 80, 0.7], ['pk', 3300, 0.6, -6], ['lp', 9000, 0.6]], twin: 0.7, arc: true, run: { lp: 2200, tau: 0.022, low: 1.1, warm: 290, groups: [5, 3, 4, 5, 3, 4, 4], soft: -4, hum: true } },
};
function pulse(r, s, t, strong, hot) {
  const tau = s.tau * (0.7 + 0.7 * r()) * (strong ? 1.25 : 1), top = s.bright * (0.6 + 0.8 * r()) * hot, b = burst(r, tau * 7 + 0.004, q => (1 - exp(q, 0.0004)) * (0.72 * exp(q, tau) + 0.28 * exp(q, tau * 2.6)), [['hp', s.lo * (0.7 + 0.6 * r()), 0.5], ['lp', top, 0.6]], s.bright > 3000 ? 'white' : 'pink');
  if (s.arc) { const f0 = 900 + 2600 * r(); let p = r(); for (let i = 0; i < b.length; i++) { const q = i / SR; p += f0 * (0.35 + 1.6 * exp(q, 0.004)) / SR; b[i] = b[i] * 0.75 + Math.tanh(3 * Math.sin(2 * Math.PI * p) + 5 * b[i]) * 0.2 * exp(q, tau); } }
  return b;
}
function thump(r, s, k = 1) { const f = s.low * (0.86 + 0.28 * r()), b = new Float32Array(secs(0.16)); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += f * (1 + 1.3 * exp(t, 0.012)) / SR; b[i] = Math.sin(2 * Math.PI * p) * (1 - exp(t, 0.002)) * exp(t, 0.042 * k); } return b; }
const glued = (s, wet, release = 0.09) => x => { eq(x, ['pk', 340, 0.8, -1.5]); compress(x, { threshold: -14, ratio: 3, attack: 0.004, release }); normalise(x, 1); saturate(x, s.glue); const w = reverb(x, 'field', wet), c = reverb(x, 'close', 0.22); for (let k = 0; k < 2; k++) for (let i = 0; i < x[k].length; i++) x[k][i] += w[k][i] + c[k][i]; return eq(x, ...s.eq); };

function reports(r, name, hi) {
  const s = SHIPS[name], p = new Patch(0.7, r, 2), k = 0.75 + 0.5 * r();
  for (let i = 0; i < (hi ? 3 : 2); i++) p.add(pulse(r, { ...s, tau: s.tau * 3 * k }, 0, true, 0.7 + 0.7 * r()), i ? 0.55 : 1, 0.0001 + i * (0.014 + 0.012 * r()), (i % 2 ? 1 : -1) * s.twin);
  p.hiss(t => (1 - exp(t, 0.003)) * (0.55 * exp(t, 0.07) + 0.45 * exp(t, s.tail)), null, { gain: 1.2, colour: 'pink', wide: true, sweep: ['lp', t => 260 + s.bright * 0.7 * k * exp(t, 0.07), 0.1] });
  p.add(thump(r, s, 1.4), s.lowGain, 0.0001); p.hiss(t => (1 - exp(t, 0.003)) * exp(t, 0.075), [['bp', s.run.warm, 0.8]], { gain: 1.1, colour: 'pink', wide: true }); return p.drive(s.glue).room('field', 0.4).eq(...s.eq, ['pk', s.run.warm * 1.2, 0.7, 3]).out(0.25);
}
function accents(groups, soft, count, r) {
  const out = []; for (let k = 0; out.length < count; k++) for (let i = 0; i < groups[k % groups.length] && out.length < count; i++) out.push(i ? soft + r.bi() * 1.5 - (r() < 0.2 ? 3 : 0) : r.bi() * 0.8); return out;
}
function run(r, name) {
  const s = SHIPS[name], { lp, tau, low, warm, groups, soft, hum } = s.run, swell = wander(r, SHOT * RUN_SHOTS, 0.9, 2.2), shade = wander(r, SHOT * RUN_SHOTS, 0.7, 0.45), n = secs(SHOT * RUN_SHOTS), out = [new Float32Array(n), new Float32Array(n)], beat = accents(groups, soft, RUN_SHOTS, r);
  for (let i = 0; i < RUN_SHOTS; i++) {
    const t = i * SHOT + r.bi() * 0.007, g = 10 ** ((beat[i] + swell(i * SHOT)) / 20), tint = 1 + shade(i * SHOT), strong = beat[i] > -2, side = (i % 2 ? 1 : -1) * s.twin * 0.7;
    lay(out, burst(r, 0.3, q => (1 - exp(q, 0.0035)) * (0.7 * exp(q, tau) + 0.3 * exp(q, tau * 3)), [['hp', s.lo * 0.6, 0.5], ['lp', lp * tint * (0.8 + 0.4 * r()), 0.7]], 'pink'), t, g, side); lay(out, burst(r, 0.3, q => (1 - exp(q, 0.004)) * exp(q, strong ? 0.07 : 0.045), [['bp', warm * (0.85 + 0.3 * r()), 0.8]], 'pink'), t, 1.1 * g, side * 0.4);
    lay(out, burst(r, 0.6, q => (1 - exp(q, 0.012)) * exp(q, strong ? 0.13 : 0.08), [['hp', 80, 0.6], ['lp', lp * 0.5, 0.6]], 'pink'), t, 0.8 * g, -side * 0.6); lay(out, thump(r, s, strong ? 1.7 : 1.1), t, low * s.lowGain * g, 0);
    if (hum) { const f = 185 * (strong ? 1 : 1.12), b = new Float32Array(secs(0.2)); for (let k = 0; k < b.length; k++) { const q = k / SR; b[k] = Math.tanh(2.2 * Math.sin(2 * Math.PI * (f * q + 9 * exp(q, 0.02)))) * (1 - exp(q, 0.004)) * exp(q, 0.05); } lay(out, b, t, 0.3 * g, side); }
  }
  const settled = steady(out, x => { compress(x, { threshold: -12, ratio: 2, attack: 0.008, release: 0.12 }); normalise(x, 1); saturate(x, 1.3); const w = reverb(x, 'field', 0.45); for (let k = 0; k < 2; k++) for (let i = 0; i < x[k].length; i++) x[k][i] += w[k][i]; return eq(x, ['hp', 58, 0.7], ['pk', warm * 1.15, 0.7, 3.5], ['pk', 900, 0.8, 2.5], ['lp', lp * 1.35, 0.7], ['pk', 3200, 0.5, -7]); });
  return settled;
}
function volley(r, name, hi) {
  const out = blankLoop(), n = out[0].length, beat = accents(SHIPS[name].run.groups, -3, LOOP_SHOTS, r);
  for (let i = 0; i < LOOP_SHOTS; i++) { const shot = reports(r, name, hi), from = Math.round((i * SHOT + r.bi() * 0.006) * SR), g = 10 ** (beat[i] / 20); for (let c = 0; c < 2; c++) for (let k = 0; k < shot[c].length; k++) out[c][((from + k) % n + n) % n] += shot[c][k] * g; }
  return out;
}
function salvo(r, name, hi) {
  const s = SHIPS[name], out = blankLoop(), level = wander(r, LOOP, 1.4, 2);
  for (let i = 0; i < LOOP_SHOTS; i++) {
    const t = i * SHOT, late = r.bi() * 0.012, g = 10 ** ((level(t) + r.gauss() * 1.8) / 20), wide = 1 + 0.6 * r();
    for (let k = 0; k < (hi ? 3 : 2); k++) lay(out, pulse(r, { ...s, tau: s.tau * 2.6 * wide, arc: s.arc }, t, k === 0, 0.8 + 0.5 * r()), t + late + k * (0.016 + 0.012 * r()), g * (k ? 0.6 : 1), (k % 2 ? 1 : -1) * s.twin);
    lay(out, burst(r, 0.55, q => (1 - exp(q, 0.004)) * exp(q, 0.075), [['hp', 90, 0.6], ['lp', s.bright * 0.42, 0.6]], 'pink'), t + late + 0.004, 1.15 * g, r.bi() * 0.5); lay(out, thump(r, s, 1.5), t + late, s.lowGain * g, 0);
  }
  add(out, roar(r, s.body.map(b => ({ ...b, gain: b.gain * 0.25, swell: 0.7 })))); return steady(out, glued(s, 0.34, 0.14));
}
function opening(r, name) {
  const s = SHIPS[name], p = new Patch(0.62, r, 2);
  p.hiss(t => (1 - exp(t, 0.0002)) * exp(t, 0.0022), [['hp', 500, 0.6], ['lp', 9000, 0.6]], { gain: 1.1, len: 0.03, wide: true });
  for (let i = 0; i < 4; i++) p.add(pulse(r, { ...s, tau: s.tau * (i ? 1.4 : 2.6) }, 0, true, 1.2), i ? 0.5 : 1.3, 0.0001 + i * SHOT / 4 * (0.9 + 0.2 * r()), (i % 2 ? 1 : -1) * s.twin);
  p.hiss(t => (1 - exp(t, 0.002)) * (0.7 * exp(t, 0.05) + 0.3 * exp(t, 0.16)), null, { gain: 1.3, colour: 'pink', wide: true, sweep: ['lp', t => 240 + s.bright * exp(t, 0.05), 0.1] });
  p.add(thump(r, s, 1.6), s.lowGain * 1.7, 0.0001); p.hiss(t => (1 - exp(t, 0.003)) * exp(t, 0.11), [['bp', s.run.warm, 0.8]], { gain: 1.4, colour: 'pink', wide: true }); return p.drive(s.glue).room('field', 0.34).eq(...s.eq, ['pk', s.run.warm * 1.2, 0.7, 3]).out(0.2);
}
function release(r, name) {
  const s = SHIPS[name], p = new Patch(0.9, r, 2);
  for (let i = 0; i < 2; i++) p.add(pulse(r, { ...s, tau: s.tau * 2.2 }, 0, true, 0.9), i ? 0.5 : 0.8, 0.0001 + i * 0.03, (i ? 1 : -1) * s.twin);
  p.hiss(t => (1 - exp(t, 0.004)) * (0.6 * exp(t, 0.09) + 0.4 * exp(t, 0.26)), null, { gain: 1.3, colour: 'pink', wide: true, sweep: ['lp', t => 180 + s.bright * 0.45 * exp(t, 0.16), 0.1] }); p.add(thump(r, s, 1.3), s.lowGain * 0.8, 0.0001);
  p.hiss(hump(0.05, 0.12), [['hp', 1200, 0.6], ['lp', 4200, 0.6]], { gain: 0.1, at: 0.09, wide: true }); return p.drive(s.glue * 0.8).room('field', 0.5).eq(...s.eq).out(0.4);
}
const take = (n, name, make) => ({ n, make, bank: 'gun-' + name });
export default Object.fromEntries(Object.keys(SHIPS).flatMap(name => [
  ['gun.' + name, take(4, name, r => opening(r, name))], ['gun.' + name + '.tail', take(2, name, r => release(r, name))],
  ['gun.' + name + '.loop', { ...take(1, name, r => (name === 'wraith' ? salvo : volley)(r, name, false)), loop: true }], ['gun.' + name + '.loop.hi', { ...take(1, name, r => (name === 'wraith' ? salvo : volley)(r, name, true)), loop: true }], ['gun.' + name + '.run', { ...take(1, name, r => run(r, name)), loop: true }],
]));
export { steady };
