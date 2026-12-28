import { eq, normalise, secs } from '../lib/dsp.mjs';
import { Patch, SR, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { steady } from './guns.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { groan } from './player.mjs';
import { bubbles } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k, BLADES = 73, FIRING = 36.5, TURNS = 2;

function radial(r) {
  const n = secs(TURNS), out = new Float32Array(n), beats = FIRING * TURNS, kicks = Array.from({ length: beats }, () => 0.72 + 0.28 * r()), phase = Array.from({ length: 12 }, () => TAU * r()), slow = TAU * r();
  for (let i = 0; i < n; i++) {
    const t = i / SR, q = t * FIRING, u = q % 1, fire = (1 - exp(u, 0.03)) * exp(u, 0.3) * kicks[Math.floor(q) % beats], wash = 0.7 + 0.3 * Math.sin(TAU * t / TURNS + slow); let v = 0;
    [0.5, 0.62, 0.5, 0.36, 0.26, 0.18, 0.12, 0.09, 0.06, 0.05, 0.04, 0.03].forEach((g, k) => { v += g * Math.sin(TAU * BLADES * (k + 1) * t + phase[k]); });
    out[i] = v * (0.45 + 0.75 * fire) * wash + 0.5 * Math.tanh(3 * Math.sin(TAU * FIRING * t)) * fire;
  }
  const done = steady([out], ([x]) => { const p = new Patch(x.length / SR, r); p.add(x, 1, 0.0001); p.hiss(t => 0.6 + 0.4 * Math.sin(TAU * FIRING * t), [['bp', 520, 0.5]], { gain: 0.16, colour: 'pink' }); return eq(p.drive(1.5).c, ['hp', 40, 0.7], ['pk', 150, 0.8, 3], ['lp', 1500, 0.6]); });
  normalise(done, 0.92); return done;
}
function looming(r) {
  const len = 5.1, crest = 3.2, p = new Patch(len, r, 2), rise = t => (t < crest ? (t / crest) ** 2.1 : exp(t - crest, 0.7)) * (1 - ease((t - len + 0.6) / 0.6)), flutter = grain(r, 11, 0.55), bend = t => 1.02 - 0.05 * ease((t - crest + 0.5) / 1.2);
  for (const [f, g, pan] of [[36.7, 0.9, 0], [38.9, 0.55, -0.5], [55, 0.5, 0.5], [73.4, 0.46, -0.3], [77.8, 0.3, 0.4], [110, 0.2, 0]]) p.tone(t => f * bend(t), t => rise(t) * flutter(t + f / 50), { gain: g, wave: 2.6, pan });
  p.hiss(t => rise(t) * flutter(t), null, { gain: 1.5, colour: 'brown', wide: true, sweep: ['lp', t => 120 + 760 * rise(t), 0.2] });
  p.hiss(t => rise(t) ** 1.8, null, { gain: 0.55, colour: 'pink', wide: true, sweep: ['bp', t => (420 + 700 * rise(t)) * bend(t), 0.4] });
  return p.drive(1.5).room('sky', 0.16).eq(['hp', 30, 0.7], ['pk', 210, 0.7, 3], ['lp', 2400, 0.6]).out(0.5);
}
function volleyed(r) {
  const p = new Patch(0.38, r), k = j(r, 0.08); for (const [at, g] of [[0.0001, 1], [0.062, 0.8]]) { smack(p, r, 0.004, 300, 4200, g, at); p.tone(fall(320 * k, 92 * k, 0.014), pop(0.045), { gain: 1.1 * g, at, len: 0.2, wave: 1.8 }); p.hiss(pop(0.032, 0.002), [['bp', 620 * k, 0.6]], { gain: 0.9 * g, at, len: 0.2, colour: 'pink' }); }
  clank(p, r, 0.11, 0.22, 780 * k, 0.018); return p.drive(1.6).room('field', 0.2).eq(['hp', 80, 0.7], ['lp', 4200, 0.6]).out(0.12);
}
function seizing(r, take) {
  const p = new Patch(1.02, r), k = take ? 0.88 : 1, stop = [0.66, 0.74][take], fits = take ? [0.0001, 0.24, 0.43] : [0.0001, 0.15, 0.41];
  fits.forEach((at, i) => { const len = 0.13 - 0.02 * i; p.hiss(pop(0.03, 0.0015), [['hp', 190, 0.6], ['lp', 2700, 0.6]], { gain: 1.5, at, len: 0.18, colour: 'pink' }); p.tone(t => k * (330 - 60 * i) * (1 - 0.45 * t / len), t => ease(t / 0.005) * (1 - ease((t - len + 0.03) / 0.03)) * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * 34 * t))), { gain: 1 - 0.12 * i, at, len: 0.2, wave: 3 }); p.tone(fall(190 * k, 84, 0.018), pop(0.05), { gain: 0.9, at, len: 0.25 }); });
  p.hiss(t => ease(t / 0.1) * (1 - ease((t - stop + 0.48) / 0.04)), null, { gain: 0.5, at: 0.45, len: 0.32, sweep: ['bp', t => k * (1900 - 2600 * t), 0.9] }); clank(p, r, stop, 0.9, 262 * k, 0.07); p.tone(fall(150, 60, 0.03), pop(0.08), { gain: 0.9, at: stop, len: 0.3 }); return p.drive(1.6).room('field', 0.18).eq(['hp', 62, 0.7], ['lp', 4800, 0.6]).out(0.18);
}
function bladed(r) {
  const p = new Patch(0.2, r), by = hump(0.035, 0.035); p.hiss(by, null, { gain: 1.4, colour: 'pink', sweep: ['bp', t => 380 + 520 * by(t), 0.7] }); for (const [m, g] of [[1, 0.7], [2.02, 0.5], [3.01, 0.4]]) p.tone(t => m * (176 - 190 * t), by, { gain: g, wave: 2.4 });
  return p.drive(1.4).eq(['hp', 260, 0.8], ['pk', 540, 1.1, 6], ['lp', 1300, 0.7]).out(0.04);
}
function spunOff(r) {
  const p = new Patch(1, r); let q = 0; const turn = t => 17 - 9 * ease(t / 0.8), blade = t => Math.max(0, Math.sin(TAU * (q += turn(t) / SR))) ** 2; clank(p, r, 0.0001, 0.8, 690, 0.06);
  p.hiss(t => blade(t) * ease(t / 0.03) * exp(t, 0.42) * (1 - ease((t - 0.8) / 0.15)), null, { gain: 1.6, colour: 'pink', sweep: ['bp', t => 1500 - 900 * t, 0.5] }); q = 0; p.tone(t => 330 - 130 * t, t => blade(t) * exp(t, 0.4) * (1 - ease((t - 0.8) / 0.15)), { gain: 0.6, wave: 2 });
  return p.drive(1.2).room('field', 0.24).eq(['hp', 170, 0.7], ['lp', 5000, 0.6]).out(0.14);
}
function blister(r) {
  const p = new Patch(0.72, r); smack(p, r, 0.004, 420, 6800, 1.1); p.tone(fall(210, 96, 0.016), pop(0.05), { gain: 0.8 }); clank(p, r, 0.004, 0.7, 520, 0.05);
  for (let i = 0; i < 26; i++) { const f = 1500 * 3.4 ** r(), at = 0.004 + r() ** 1.7 * 0.36; p.ring([[f, 0.5, 0.02 + 0.03 * r()], [f * 1.53, 0.35, 0.02], [f * 2.4, 0.2, 0.012]], { gain: 0.24, at, len: 0.24 }); } return p.drive(1.4).room('field', 0.2).eq(['hp', 110, 0.7], ['lp', 8000, 0.6]).out(0.16);
}
function torn(r) {
  const p = new Patch(1.8, r, 2), teeth = grain(r, 38, 0), sag = t => ease(t / 0.08) * exp(Math.max(0, t - 0.9), 0.3), mouth = t => 1 + 0.5 * ease((t - 0.2) / 0.8) - 0.75 * ease((t - 0.95) / 0.9);
  for (const [f, g, pan] of [[92, 0.7, 0], [138, 0.5, -0.4], [217, 0.42, 0.4], [334, 0.3, -0.2], [520, 0.16, 0.3]]) p.tone(t => f * mouth(t) * (1 + 0.03 * teeth(t) + 0.012 * Math.sin(TAU * 7 * t)), t => sag(t) * (0.35 + 0.65 * teeth(t + f / 90)), { gain: g, wave: 3.4, pan });
  p.hiss(t => sag(t) * teeth(t), null, { gain: 1.2, wide: true, sweep: ['bp', t => 1300 * mouth(t), 0.6] });
  for (const [at, pan] of [[0.15, 0.6], [0.55, -0.6]]) { p.add(blast(r, { len: 1, low: 58, tau: 0.15, bright: 2800, debris: 1, lumps: 4, wet: 0.15, front: 0.7, earthy: true })[0], 0.8, at, pan); p.tone(t => 190 + 330 * ease(t / 0.55), t => ease(t / 0.03) * (1 - ease((t - 0.42) / 0.16)) * (0.55 + 0.45 * Math.sin(TAU * 31 * t)), { gain: 0.5, at: at + 0.03, len: 0.6, wave: 3, pan: pan * 0.8 }); }
  return p.drive(1.7).room('sky', 0.12).eq(['hp', 42, 0.7], ['pk', 2600, 0.7, -2], ['lp', 5200, 0.6]).out(0.5);
}
function wall(r) {
  const p = new Patch(2.1, r, 2), curl = t => ease(t / 0.42) * exp(Math.max(0, t - 0.55), 0.38), chop = grain(r, 21, 0.45);
  smack(p, r, 0.012, 110, 1800, 1.4); p.tone(fall(118, 38, 0.09), t => ease(t / 0.004) * exp(t, 0.3), { gain: 1.2, wave: 1.8 });
  for (const pan of [-0.6, 0.6]) { p.hiss(t => curl(t) * chop(t + 1 + pan), null, { gain: 1.6, colour: 'pink', pan, sweep: ['bp', t => 330 + 1900 * curl(t), 0.25] }); p.hiss(t => curl(t), null, { gain: 1.2, colour: 'brown', pan, sweep: ['lp', t => 150 + 500 * curl(t), 0.2] }); }
  for (let i = 0; i < 7; i++) splash(p, r, 1.5 + 0.7 * r(), 0.02 + i * 0.075, false); p.hiss(t => curl(t) * (0.6 + 0.4 * chop(t)), null, { gain: 1.7, colour: 'pink', wide: true, sweep: ['bp', t => 360 + 300 * curl(t), 0.8] }); p.clicks(170, t => ease((t - 0.35) / 0.3) * exp(Math.max(0, t - 0.65), 0.5), { gain: 0.13, at: 0.3, lo: 900, hi: 4600, tau: 0.0018 });
  return p.drive(1.5).room('sky', 0.1).eq(['hp', 34, 0.7], ['lp', 6600, 0.6]).out(0.7);
}
function parted(r) {
  const p = new Patch(1.6, r, 2), teeth = grain(r, 30, 0); smack(p, r, 0.006, 180, 6000, 1.6); p.add(blast(r, { len: 1.8, low: 40, tau: 0.34, bright: 2600, debris: 1.2, stereo: true, lumps: 5, wet: 0.16, front: 0.8, earthy: true }), 1, 0.0001);
  p.ring([[118, 0.7, 0.42], [171, 0.55, 0.34], [263, 0.42, 0.24], [431, 0.28, 0.14], [702, 0.16, 0.08]].map(([f, g, t]) => [f, g, t, r() * TAU]), { gain: 1.1 }); p.hiss(t => ease(t / 0.02) * exp(t, 0.26) * teeth(t), null, { gain: 1.5, at: 0.04, len: 1, wide: true, sweep: ['bp', glide(1500, 380, 0.7), 0.5] });
  for (const at of [0.05, 0.11, 0.2]) splash(p, r, 2.1, at, false); return p.drive(1.8).room('sky', 0.1).eq(['hp', 30, 0.7], ['lp', 5600, 0.6]).out(0.6);
}
function rearing(r) {
  const len = 1.75, p = new Patch(len, r), slip = grain(r, 27, 0.2), up = t => ease(t / 0.18) * (1 - ease((t - 1.12) / 0.5)), climb = t => 1 + 0.72 * ease((t - 0.1) / 0.55) - 0.5 * ease((t - 0.85) / 0.7);
  for (const [f, g] of [[98, 0.7], [147, 0.6], [233, 0.42], [371, 0.26], [588, 0.12]]) p.tone(t => f * climb(t) * (1 + 0.02 * slip(t) + 0.01 * Math.sin(TAU * 5.5 * t)), t => up(t) * (0.45 + 0.55 * slip(t + f / 77)), { gain: g, wave: 2.4 });
  groan(p, r, { at: 0.42, len: 1.1, from: 610, to: 290, gain: 0.6 }); p.hiss(t => up(t) * slip(t), null, { gain: 0.6, colour: 'pink', sweep: ['bp', t => 700 * climb(t), 0.6] }); return p.drive(1.5).room('hall', 0.24).eq(['hp', 62, 0.7], ['lp', 3400, 0.6]).out(0.3);
}
function lastBubble(r) {
  const p = new Patch(1.15, r); p.tone(t => 105 + 190 * (t / 0.2) ** 1.6, t => ease(t / 0.05) * (1 - ease((t - 0.16) / 0.06)), { gain: 1, len: 0.3 }); p.tone(t => 330 + 900 * t, pop(0.03, 0.004), { gain: 0.4, at: 0.24, len: 0.14 });
  bubbles(p, r, 5, { at: 0.3, spread: 0.4, lo: 260, hi: 560, gain: 0.14, shape: 1.4 }); p.hiss(hump(0.1, 0.2), [['bp', 420, 0.6]], { gain: 0.2, at: 0.16, colour: 'pink' }); return p.room('hall', 0.3).eq(['hp', 90, 0.7], ['lp', 2600, 0.6]).out(0.3);
}

const c = (n, make, bank = 'giant') => ({ n, make, bank }), w = (n, make) => c(n, make, 'giant-wide');
export default {
  'giant.engine': { ...c(1, radial), loop: true }, 'giant.fire': c(2, volleyed), 'giant.seize': c(2, seizing), 'giant.beat': c(1, bladed), 'giant.screw': c(1, spunOff), 'giant.glass': c(1, blister), 'giant.rear': c(1, rearing), 'giant.bubble': c(1, lastBubble),
  'giant.loom': w(1, looming), 'giant.tear': w(1, torn), 'giant.wall': w(1, wall), 'giant.snap': w(1, parted),
};
