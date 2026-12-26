import { SR, TAU, eq, saturate } from '../lib/dsp.mjs';
import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack } from './impacts.mjs';
import { groan } from './player.mjs';

const ease = u => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
function klaxon(r, len, top) {
  const b = new Float32Array(Math.round((len + 0.06) * SR)); let p = 0, wobble = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, up = ease(t / 0.075), down = ease((t - len + 0.17) / 0.17), f = top * (0.46 + 0.54 * up) * (1 - 0.42 * down); wobble += (r.bi() * 0.05 - wobble) * 0.004; p += f * (1 + wobble + 0.012 * Math.sin(TAU * 31 * t)) / SR;
    const s = Math.sin(TAU * p), tooth = Math.tanh(7 * (s - 0.45)) - 0.35 * Math.tanh(4 * Math.sin(TAU * p * 2 + 1)); b[i] = tooth * (0.8 + 0.2 * Math.sin(TAU * p / 6)) * Math.min(1, t / 0.006) * (1 - ease((t - len + 0.03) / 0.09));
  }
  eq(b, ['hp', 240, 0.8], ['pk', 560, 2.2, 7], ['pk', 1250, 2.4, 9], ['pk', 2500, 2, 8], ['lp', 5200, 0.7]); saturate(b, 2.2); return b;
}
function siren(p, at, len, low, high) {
  for (const [ports, gain, pan] of [[1, 0.27, -0.35], [1.2, 0.21, 0.35]]) p.tone(t => ports * (low + (high - low) * (1 - exp(t, len * 0.42))) * (1 + 0.022 * Math.sin(TAU * 1.9 * t)), t => ease(t / (len * 0.45)) * (0.85 + 0.15 * Math.sin(TAU * 1.9 * t)) * (1 - ease((t - len + 0.12) / 0.12)), { gain, at, pan, len, wave: 2.6 });
  p.hiss(t => ease(t / (len * 0.5)) * (1 - ease((t - len + 0.12) / 0.12)), null, { gain: 0.2, at, len, wide: true, sweep: ['bp', t => 400 + 1500 * (1 - exp(t, len * 0.4)), 0.4] });
}
function quarters(r) {
  const p = new Patch(3.15, r, 2); smack(p, r, 0.003, 500, 5000, 0.7);
  for (const [at, gain, pan] of [[0.0001, 1.15, 0], [0.8, 1.05, 0.12], [1.6, 0.85, -0.12]]) { p.add(klaxon(r, 0.62, 415), gain, at, pan); p.hiss(pop(0.012), [['bp', 900, 0.7]], { gain: 0.4, at, len: 0.08 }); }
  siren(p, 0.15, 2.98, 95, 520); return p.drive(1.5).room('field', 0.3).eq(['hp', 90, 0.7], ['lp', 6200, 0.6]).out(0.12);
}
function tear(p, r, { at, len, from, to, gain, pan }) {
  let next = 0; const grip = [];
  while (next < len) { const u = next / len; grip.push([next, 0.5 + 0.5 * r()]); next += (0.012 + 0.05 * u * u) * (0.5 + r()); }
  let k = 0; p.hiss(t => { while (k < grip.length - 1 && t >= grip[k + 1][0]) k++; const q = t - grip[k][0]; return grip[k][1] * (1 - exp(q, 0.0006)) * exp(q, 0.014 + 0.02 * t / len) * (1 - ease((t - len + 0.1) / 0.1)); }, null, { gain, at, len, pan, sweep: ['bp', t => (from + (to - from) * (t / len)) * (1 + 0.12 * Math.sin(29 * t)), 0.62] });
}
function rupture(r, take) {
  const big = take > 0, k = big ? 0.86 : 1, p = new Patch(2.5, r, 2), back = 1.32;
  p.add(blast(r, { len: 1.1, low: 52 * k, tau: 0.17, bright: 3400, debris: 0.8, stereo: true, lumps: 4, wet: 0.1, front: 1.1 }), big ? 1.1 : 0.9, 0.0001); p.metal(26, 170 * k, 2400, 0.14, { gain: 0.9, at: 0.004 });
  tear(p, r, { at: 0.05, len: 0.62, from: 3100 * k, to: 900 * k, gain: 1.5, pan: -0.45 }); tear(p, r, { at: 0.16, len: 0.6, from: 1900 * k, to: 520 * k, gain: 1.4, pan: 0.45 }); if (big) tear(p, r, { at: 0.3, len: 0.5, from: 2500, to: 700, gain: 1.3, pan: 0 });
  groan(p, r, { at: 0.1, len: 0.85, from: 640 * k, to: 190 * k, gain: 1.2, pan: 0.2 }); groan(p, r, { at: 0.26, len: 0.75, from: 330 * k, to: 120 * k, gain: 1.1, pan: -0.3 });
  for (let i = 0; i < (big ? 9 : 6); i++) { const at = 0.06 + 0.62 * r(); smack(p, r, 0.002, 900, 6000, 0.4, at); p.metal(5, 700 + 900 * r(), 4200, 0.035, { gain: 0.4, at, len: 0.3, pan: r.bi() * 0.8 }); }
  p.hiss(t => ease(t / 0.16) * exp(Math.max(0, t - 0.2), 0.14) * (0.62 + 0.38 * Math.sin(TAU * 27 * t + 3 * Math.sin(17 * t))), null, { gain: 2.4, at: 0.2, len: 0.9, colour: 'pink', wide: true, sweep: ['lp', t => 260 + 1900 * exp(Math.abs(t - 0.2), 0.16), 0.3] }); p.tone(t => 66 * k * (1 - 0.2 * Math.min(1, t)), t => ease(t / 0.12) * exp(Math.max(0, t - 0.18), 0.13), { gain: 1, at: 0.2, len: 0.9, wave: 2.4 });
  p.hiss(t => ease(t / 0.3) ** 2 * (t < 0.3 ? 1 : 0), null, { gain: 0.24, at: back - 0.31, len: 0.31, colour: 'pink', wide: true, sweep: ['bp', t => 380 + 1300 * (t / 0.3) ** 2, 0.35] });
  p.tone(t => (44 + 16 * ease(t / 0.3)) * k, hump(0.05, 0.3), { gain: 0.9, at: back, wave: 2 }); smack(p, r, 0.03, 60, 420, 0.8, back); p.metal(14, 120, 800, 0.16, { gain: 0.5, at: back });
  return p.drive(1.5).room('field', 0.16).eq(['hp', 32, 0.7], ['lp', 7200, 0.6]).out(0.5);
}
export default { 'alert.boss': { n: 1, make: quarters, bank: 'boss' }, 'boss.phase': { n: 2, make: rupture, bank: 'boss' } };
