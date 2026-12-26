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
  const p = new Patch(3.15, r, 2), horn = new Patch(3.15, r, 2); smack(p, r, 0.003, 500, 5000, 0.5);
  for (const [at, gain, pan] of [[0.0001, 1.15, 0], [0.8, 1.05, 0.12], [1.6, 0.85, -0.12]]) { const b = klaxon(r, 0.62, 415); horn.add(b, gain, at, pan); for (const [late, g, side] of [[0.115, 0.3, -0.7], [0.19, 0.24, 0.8], [0.34, 0.15, -0.5]]) horn.add(eq(Float32Array.from(b), ['lp', 1900, 0.6]), gain * g, at + late, side); }
  horn.room('hall', 0.42); p.add(horn.c); siren(p, 0.15, 2.98, 95, 520); return p.drive(1.35).room('sky', 0.26).eq(['hp', 90, 0.7], ['lp', 5000, 0.6]).out(0.12);
}
function tear(p, r, { at, len, from, to, gain, pan }) {
  let next = 0; const grip = [];
  while (next < len) { const u = next / len; grip.push([next, 0.5 + 0.5 * r()]); next += (0.012 + 0.05 * u * u) * (0.5 + r()); }
  let k = 0; p.hiss(t => { while (k < grip.length - 1 && t >= grip[k + 1][0]) k++; const q = t - grip[k][0]; return grip[k][1] * (1 - exp(q, 0.0006)) * exp(q, 0.014 + 0.02 * t / len) * (1 - ease((t - len + 0.1) / 0.1)); }, null, { gain, at, len, pan, sweep: ['bp', t => (from + (to - from) * (t / len)) * (1 + 0.12 * Math.sin(29 * t)), 0.62] });
}
const vent = (p, at, len, gain) => p.hiss(t => ease(t / 0.05) * exp(t, len * 0.3), null, { gain, at, len, wide: true, sweep: ['bp', t => 1500 + 900 * exp(t, 0.2), 0.3] });
const breath = (p, back) => p.hiss(t => ease(t / 0.3) ** 2 * (t < 0.3 ? 1 : 0), null, { gain: 0.22, at: back - 0.31, len: 0.31, colour: 'pink', wide: true, sweep: ['bp', t => 380 + 1300 * (t / 0.3) ** 2, 0.35] });
function sheared(r) {
  const p = new Patch(2.1, r, 2), back = 1.32; smack(p, r, 0.004, 400, 5000, 1.1); p.add(blast(r, { len: 1.3, low: 66, tau: 0.24, bright: 2400, debris: 1.1, stereo: true, lumps: 5, wet: 0.16, front: 0.4, earthy: true }), 1, 0.0001); p.hiss(pop(0.2, 0.004), [['bp', 260, 0.7]], { gain: 1.3, colour: 'pink', wide: true, len: 1.1 }); p.metal(30, 190, 2600, 0.16, { gain: 1.1, at: 0.002 });
  tear(p, r, { at: 0.04, len: 0.5, from: 2600, to: 900, gain: 1.4, pan: -0.45 }); tear(p, r, { at: 0.18, len: 0.42, from: 1700, to: 600, gain: 1.1, pan: 0.45 }); groan(p, r, { at: 0.1, len: 0.7, from: 620, to: 260, gain: 1, pan: 0.2 }); vent(p, 0.3, 0.7, 0.5);
  breath(p, back); p.tone(t => 52 + 12 * ease(t / 0.3), hump(0.05, 0.2), { gain: 0.7, at: back, wave: 2 }); smack(p, r, 0.03, 70, 500, 0.7, back); return p.drive(1.6).room('hall', 0.2).eq(['hp', 46, 0.7], ['pk', 240, 0.7, 4], ['lp', 6200, 0.6]).out(0.5);
}
function gutted(r) {
  const p = new Patch(3.4, r, 2), back = 1.36; p.metal(30, 130, 2200, 0.2, { gain: 1, at: 0.004 }); tear(p, r, { at: 0.0001, len: 0.36, from: 2900, to: 700, gain: 1.4, pan: -0.5 }); tear(p, r, { at: 0.08, len: 0.34, from: 1600, to: 420, gain: 1.4, pan: 0.5 });
  for (const [at, gain, low] of [[0.0001, 0.7, 54], [0.3, 1.4, 40]]) { p.add(blast(r, { len: 1.5, low, tau: at ? 0.42 : 0.16, bright: at ? 3000 : 2200, debris: 1.6, stereo: true, lumps: 7, wet: 0.18, front: at ? 1 : 0.5, earthy: true }), gain, at); p.tone(fall(low * 3.4, low * 0.9, 0.07), pop(at ? 0.42 : 0.15, 0.004), { gain: at ? 1.5 : 0.7, at, wave: 2.4 }); }
  groan(p, r, { at: 0.35, len: 0.75, from: 380, to: 105, gain: 1.5, pan: -0.3 }); groan(p, r, { at: 0.42, len: 0.7, from: 240, to: 80, gain: 1.5, pan: 0.35 }); for (let i = 0; i < 10; i++) p.metal(6, 420 + 900 * r(), 3400, 0.05, { gain: 0.4, at: 0.34 + 0.6 * r(), len: 0.4, pan: r.bi() * 0.8 });
  p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - 0.25), 0.15) * (0.62 + 0.38 * Math.sin(TAU * 27 * t + 3 * Math.sin(17 * t))), null, { gain: 2.4, at: 0.34, len: 0.9, colour: 'pink', wide: true, sweep: ['lp', t => 240 + 1500 * exp(Math.abs(t - 0.2), 0.16), 0.3] });
  breath(p, back); p.tone(t => 36 + 20 * ease(t / 0.5), hump(0.07, 0.55), { gain: 1.5, at: back, wave: 2.6 }); smack(p, r, 0.05, 45, 420, 1.2, back); p.metal(20, 90, 900, 0.3, { gain: 0.8, at: back }); return p.drive(1.6).room('hall', 0.18).eq(['hp', 30, 0.7], ['pk', 320, 0.6, 5], ['pk', 1800, 0.6, 3], ['lp', 7000, 0.6]).out(0.9);
}
function aimed(r) {
  const p = new Patch(0.52, r); for (const [at, f] of [[0.0001, 1950], [0.1, 1950], [0.2, 2600]]) { smack(p, r, 0.002, 900, 7000, 0.5, at); for (const [m, g] of [[1, 0.6], [1.5, 0.3], [0.5, 0.3]]) p.tone(f * m * (1 + 0.01 * r.bi()), pop(at > 0.15 ? 0.07 : 0.028, 0.0015), { gain: g, at, len: 0.3, wave: 1.8 }); }
  return p.drive(1.4).room('field', 0.22).eq(['hp', 420, 0.7], ['lp', 6200, 0.6]).out(0.1);
}
function incoming(r, from, to, len) {
  const p = new Patch(len + 0.12, r), env = t => ease(t / (len * 0.35)) * (1 - ease((t - len + 0.22) / 0.22)), f = t => from * (to / from) ** ease(t / len) * (1 + 0.014 * Math.sin(TAU * 11 * t));
  for (const [m, g] of [[1, 0.5], [1.26, 0.34], [2.02, 0.16]]) p.tone(t => m * f(t), env, { gain: g, wave: 2.6 }); p.hiss(env, null, { gain: 0.7, sweep: ['bp', t => 2.2 * f(t), 0.6] }); return p.drive(1.5).room('field', 0.26).eq(['hp', 260, 0.7], ['pk', 1700, 1, 3], ['lp', 5600, 0.6]).out(0.1);
}
export default { 'alert.aim': { n: 2, make: aimed, bank: 'combat' }, 'alert.dive': { n: 1, make: r => incoming(r, 1320, 440, 1.05), bank: 'combat' }, 'alert.climb': { n: 1, make: r => incoming(r, 360, 1180, 1), bank: 'combat' }, 'alert.flank': { n: 1, make: r => incoming(r, 700, 760, 0.85), bank: 'combat' },
  'alert.boss': { n: 1, make: quarters, bank: 'boss' }, 'boss.phase': { n: 1, make: sheared, bank: 'boss' }, 'boss.last': { n: 1, make: gutted, bank: 'boss' } };
