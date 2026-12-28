import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { groan } from './player.mjs';
import { bubbles } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k;
const buzz = (p, note, env, gain, at = 0) => { for (const [m, g] of [[1, 0.34], [2.01, 0.34], [3.02, 0.26], [5.03, 0.12]]) p.tone(t => m * note(t), env, { gain: g * gain, at, wave: 2.6 }); };
const flown = (p, wet, lo, hi, tail = 0.12) => p.room('field', wet).eq(['hp', lo, 0.7], ['lp', hi, 0.6]).out(tail);

function spinning(r, take) {
  const p = new Patch(1.3, r), k = j(r, 0.06), rate = [2.3, 2.9, 2.6, 2][take], lag = TAU * r(), turn = t => Math.sin(TAU * (rate * t + 0.45 * t * t) + lag), env = t => ease(t / 0.05) * (0.36 + 0.64 * (0.5 + 0.5 * turn(t)) ** 1.5) * (1 - ease((t - 1.02) / 0.14)), note = t => k * [330, 290, 370, 310][take] * (1 - 0.34 * t / 1.15) * (1 + 0.17 * turn(t + 0.05));
  smack(p, r, 0.003, 700, 5200, 0.7); clank(p, r, 0.001, 0.6, 980 * k, 0.018); buzz(p, note, env, 0.9); p.hiss(env, null, { gain: 0.8, sweep: ['bp', t => 3.2 * note(t), 0.5] }); return flown(p.drive(1.2), 0.2, 210, 4600);
}
function coughing(r, take) {
  const p = new Patch(1.5, r), k = j(r, 0.07), note = t => k * (158 - 66 * ease(t / 1.2)), runs = grain(r, 11 + take, 0), live = t => ease(t / 0.03) * (1 - ease((t - 1.2) / 0.15)), gate = t => live(t) * (runs(t) > 0.36 + 0.16 * t ? 1 : 0.16);
  buzz(p, note, t => gate(t) * (0.7 + 0.3 * Math.sin(TAU * 26 * t)), 1); const lick = grain(r, 17, 0.35); p.hiss(t => live(t) * lick(t), null, { gain: 0.8, colour: 'pink', sweep: ['bp', t => 620 - 220 * t, 0.4] });
  for (const at of [0.18, 0.52, 0.86, 1.08].slice(take % 2, 3 + (take % 2))) { const on = at * j(r, 0.16), g = 0.7 + 0.5 * r(); p.hiss(pop(0.019, 0.0012), [['hp', 200, 0.6], ['lp', 2300, 0.6]], { gain: 1.3 * g, at: on, len: 0.16, colour: 'pink' }); p.tone(fall(240, 96, 0.012), pop(0.03, 0.001), { gain: 0.8 * g, at: on, len: 0.2 }); } return flown(p.drive(1.4), 0.18, 120, 3900);
}
function stooping(r, take) {
  const p = new Patch(1.65, r), k = j(r, 0.05) * (take ? 0.86 : 1), env = t => ease(t / 0.2) * (0.45 + 0.55 * t / 1.45) * (1 - ease((t - 1.4) / 0.1)), note = t => k * glide(940, 430, 1.45, 1.3)(t) * (1 + 0.012 * Math.sin(TAU * 7 * t));
  p.tone(note, env, { gain: 0.34 }); p.tone(t => 0.5 * note(t), env, { gain: 0.3, wave: 2 }); p.hiss(env, null, { gain: 0.9, sweep: ['bp', t => 1.9 * note(t), 0.55] }); buzz(p, t => k * (128 - 40 * t), t => env(t) * 0.8, 0.45); return flown(p, 0.26, 170, 3600);
}
function gliding(r, take) {
  const p = new Patch(2.3, r), k = j(r, 0.1), gust = grain(r, 3.2, 0.5), env = t => ease(t / 0.2) * (1 - ease((t - 1.95) / 0.25)); p.hiss(t => env(t) * gust(t), null, { gain: 1, colour: 'pink', sweep: ['bp', t => k * (980 - 210 * t), 0.4] });
  for (let at = 0.05, gap = take ? 0.075 : 0.085; at < 1.9; at += gap * j(r, 0.1), gap *= 1.11) { const g = 0.9 - 0.3 * at; p.tone(fall(210 * k, 120 * k, 0.012), pop(0.024, 0.002), { gain: 0.6 * g, at, len: 0.12 }); p.ring([[520 * k, 0.4, 0.012], [890 * k, 0.24, 0.008]], { gain: 0.6 * g, at, len: 0.08 }); }
  groan(p, r, { at: 0.95, len: 0.6, from: 520 * k, to: 430 * k, gain: 0.3 }); return flown(p, 0.2, 140, 3200, 0.2);
}
function skipping(r, take) {
  const p = new Patch(1.75, r); for (const [at, size, g] of [[0.0001, 0.7, 0.8], [0.36, 0.55, 0.7], [0.62, 1, 1]]) { splash(p, r, size * j(r, 0.1), at, false); smack(p, r, 0.007, 190, 2300, 0.9 * g, at); p.tone(fall(210, 84, 0.02), pop(0.05, 0.002), { gain: 0.7 * g, at, len: 0.3 }); }
  clank(p, r, 0.364, 0.25, 560 * j(r, 0.1), 0.03); p.hiss(t => ease(t / 0.2) * exp(Math.max(0, t - 0.2), 0.26), [['bp', 1500 - 300 * take, 0.5]], { gain: 0.4, at: 0.7 }); bubbles(p, r, 8, { at: 0.95, spread: 0.6, lo: 240, hi: 700, gain: 0.1 }); return flown(p.drive(1.2), 0.14, 90, 4600, 0.3);
}
function batted(r, take) {
  const p = new Patch(1, r), k = j(r, 0.08), turn = t => Math.max(0, Math.sin(TAU * ((take ? 4.6 : 5.4) * t - 1.4 * t * t))) ** 1.6, env = t => ease(t / 0.04) * exp(t, 0.55) * (1 - ease((t - 0.78) / 0.1));
  smack(p, r, 0.006, 260, 3600, 1.2); p.tone(fall(270 * k, 92, 0.018), pop(0.06), { gain: 1.2, wave: 1.6 }); clank(p, r, 0.001, 0.7, 610 * k, 0.03); p.hiss(t => env(t) * turn(t), null, { gain: 1.5, colour: 'pink', sweep: ['bp', t => k * (520 + 760 * turn(t)), 0.5] }); buzz(p, t => k * 240 * (1 - 0.3 * t) * (1 + 0.12 * turn(t)), t => env(t) * turn(t), 0.55); return flown(p.drive(1.3), 0.18, 120, 4200);
}
function sheared(r, take) {
  const p = new Patch(0.7, r), k = j(r, 0.07); p.hiss(t => ease(t / 0.004) * exp(t, 0.045), null, { gain: 1.4, len: 0.3, sweep: ['bp', glide(6200 * k, 1500 * k, 0.13), 0.7] }); p.ring([[1240, 0.4, 0.1], [1930, 0.5, 0.14], [2870, 0.34, 0.08], [4310, 0.18, 0.04]].map(([f, g, t]) => [f * k * j(r, 0.02), g, t, r() * TAU]), { gain: 0.6 }); p.hiss(t => ease(t / 0.004) * exp(t, 0.03), null, { gain: 0.9, at: take ? 0.07 : 0.05, len: 0.2, sweep: ['bp', glide(4300 * k, 1100 * k, 0.1), 0.7] });
  clank(p, r, 0.14, 0.4, 720 * k, 0.03); clank(p, r, 0.25 * j(r, 0.2), 0.3, 540 * k, 0.03); return flown(p.drive(1.2), 0.18, 240, 6400);
}
function ripped(r) {
  const p = new Patch(0.85, r), k = j(r, 0.1), teeth = grain(r, 70, 0); p.hiss(t => ease(t / 0.008) * exp(t, 0.13) * teeth(t) ** 1.4, null, { gain: 1.9, len: 0.6, sweep: ['bp', glide(3000 * k, 900 * k, 0.34), 0.5] }); p.metal(20, 380 * k, 3400, 0.05, { gain: 0.8, at: 0.002 });
  for (let i = 0; i < 6; i++) clank(p, r, 0.05 + 0.45 * r() ** 1.3, 0.35 + 0.3 * r(), k * (600 + 900 * r()), 0.022); return flown(p.drive(1.4), 0.18, 170, 5200, 0.2);
}
function slammed(r) {
  const p = new Patch(0.8, r), k = j(r, 0.12); p.add(blast(r, { len: 0.7, low: 70, tau: 0.1, bright: 2600, debris: 0.8, lumps: 3, wet: 0.12, front: 0.7, earthy: true })[0], 0.7, 0.0001); clank(p, r, 0.0001, 1.2, 318 * k, 0.09); clank(p, r, 0.012, 0.9, 467 * k, 0.07); p.metal(24, 260 * k, 2900, 0.11, { gain: 0.8, at: 0.003 }); clank(p, r, 0.16 * j(r, 0.3), 0.4, 640 * k, 0.04); return flown(p.drive(1.6), 0.18, 85, 5600, 0.25);
}
function foundering(r) {
  const p = new Patch(3.1, r), k = j(r, 0.05), env = t => ease(t / 0.15) * (1 - ease((t - 2.85) / 0.2)), roar = grain(r, 13, 0.4), runs = grain(r, 9, 0); p.hiss(t => env(t) * roar(t), null, { gain: 1.2, colour: 'pink', sweep: ['lp', t => 520 + 260 * roar(t + 0.4), 0.15] }); p.clicks(20, env, { gain: 0.3, lo: 900, hi: 3600, tau: 0.003 });
  buzz(p, t => k * (112 - 14 * t), t => env(t) * (runs(t) > 0.2 + 0.14 * t ? 1 : 0.2) * (0.72 + 0.28 * Math.sin(TAU * 19 * t)), 0.9); for (const at of [0.45, 0.95, 1.4, 1.75]) p.add(blast(r, { len: 0.5, low: 80, tau: 0.07, bright: 2200, debris: 0.4, lumps: 2, wet: 0.1, earthy: true })[0], 0.5 + 0.2 * r(), at * j(r, 0.12));
  groan(p, r, { at: 0.7, len: 1.5, from: 330 * k, to: 190 * k, gain: 0.8 }); return flown(p.drive(1.4), 0.2, 70, 3400, 0.2);
}
function snapped(r, take) {
  const p = new Patch(1.5, r), k = j(r, 0.06) * (take ? 0.86 : 1), teeth = grain(r, 42, 0); smack(p, r, 0.005, 220, 5200, 1.2); p.add(blast(r, { len: 1, low: 56 * k, tau: 0.16, bright: 2300, debris: 1, lumps: 4, wet: 0.16, front: 0.4, earthy: true })[0], 0.8, 0.0001); p.ring([[172, 0.6, 0.3], [259, 0.5, 0.24], [391, 0.4, 0.17], [640, 0.24, 0.09]].map(([f, g, t]) => [f * k, g, t, r() * TAU]), { gain: 0.9 });
  p.hiss(t => ease(t / 0.02) * exp(t, 0.2) * teeth(t), null, { gain: 1.5, at: 0.05, len: 0.7, sweep: ['bp', glide(1900 * k, 520 * k, 0.5), 0.55] }); groan(p, r, { at: 0.18, len: 1, from: 470 * k, to: 180 * k, gain: 1 }); return flown(p.drive(1.6), 0.2, 60, 4800, 0.4);
}
function swallowed(r) {
  const p = new Patch(2.4, r), env = t => ease(t / 0.2) * exp(Math.max(0, t - 0.5), 0.7), gulp = grain(r, 6, 0.2); p.hiss(t => env(t) * gulp(t), null, { gain: 1, colour: 'pink', sweep: ['bp', t => 640 - 190 * t, 0.45] }); p.hiss(t => ease(t / 0.05) * exp(t, 0.45), [['hp', 1500, 0.6], ['lp', 4600, 0.6]], { gain: 0.35 });
  bubbles(p, r, 34, { at: 0.12, spread: 2, lo: 130, hi: 520, gain: 0.26, shape: 1.3 }); groan(p, r, { at: 0.3, len: 1.1, from: 310, to: 160, gain: 0.5 }); return flown(p.drive(1.2), 0.16, 90, 3400, 0.4);
}
function alight(r) {
  const p = new Patch(2.5, r), lick = grain(r, 12, 0.35), swell = hump(0.16, 0.3); p.hiss(t => swell(t) + 0.32 * ease(t / 0.4) * exp(Math.max(0, t - 0.8), 0.65) * lick(t), null, { gain: 1.4, colour: 'pink', sweep: ['lp', t => 260 + 1500 * swell(t) + 420 * lick(t), 0.15] }); p.tone(fall(120, 62, 0.1), hump(0.09, 0.14), { gain: 0.7 });
  p.clicks(30, t => ease((t - 0.15) / 0.3) * exp(Math.max(0, t - 0.6), 0.7), { gain: 0.5, lo: 900, hi: 4600, tau: 0.003 }); return flown(p, 0.14, 80, 5000, 0.5);
}
function venting(r, take) {
  const p = new Patch(0.42, r), k = j(r, 0.1) * (take ? 0.84 : 1); clank(p, r, 0.001, 0.25, 900 * k, 0.012); p.hiss(t => ease(t / 0.012) * (1 - ease((t - 0.2) / 0.12)) * (0.75 + 0.25 * Math.sin(TAU * 37 * t)), null, { gain: 1.2, sweep: ['bp', t => k * (3600 - 2600 * ease(t / 0.32)), 0.5] });
  p.tone(t => k * (96 - 60 * t), hump(0.02, 0.08), { gain: 0.4, wave: 2 }); return flown(p, 0.12, 240, 6200);
}
function flung(r, take) {
  const p = new Patch(0.75, r), k = j(r, 0.06) * (take ? 0.82 : 1); clank(p, r, 0.0001, 1, 430 * k, 0.09); for (let i = 0, at = 0.11; i < 5; i++, at += 0.085 + 0.012 * i) p.ring([[640 * k, 0.4, 0.05], [1190 * k, 0.3, 0.035], [2070 * k, 0.16, 0.02]], { gain: 0.6 * 0.74 ** i, at, len: 0.2 });
  p.hiss(t => ease(t / 0.05) * exp(t, 0.2) * (0.55 + 0.45 * Math.sin(TAU * (10.5 - 4 * t) * t)), null, { gain: 0.5, colour: 'pink', sweep: ['bp', t => k * (1300 - 700 * t), 0.5] }); return flown(p.drive(1.2), 0.18, 190, 4800);
}
function folding(r) {
  const p = new Patch(0.52, r); for (let i = 0, at = 0.004; at < 0.36; i++, at += 0.058 - 0.004 * i) clank(p, r, at, 0.34 + 0.05 * i, 780 * 0.94 ** i, 0.016); p.tone(t => 300 * (1 - 0.5 * ease(t / 0.36)), t => ease(t / 0.05) * (1 - ease((t - 0.33) / 0.05)), { gain: 0.3, wave: 2.4 }); clank(p, r, 0.385, 0.9, 340, 0.05); return flown(p.drive(1.3), 0.18, 160, 5200);
}

const c = (n, make) => ({ n, make, bank: 'fates' });
export default {
  'fate.clip': c(4, spinning), 'fate.burn': c(3, coughing), 'fate.bail': c(2, stooping), 'fate.glide': c(2, gliding), 'fate.skip': c(2, skipping), 'fate.knock': c(2, batted), 'fate.cut': c(2, sheared), 'fate.shred': c(3, ripped),
  'fate.founder': c(1, foundering), 'fate.break': c(2, snapped), 'fate.sink': c(1, swallowed), 'fate.oil': c(1, alight), 'fate.vent': c(2, venting), 'fate.cap': c(2, flung), 'fate.fold': c(1, folding), 'wreck.hit': c(3, slammed),
};
