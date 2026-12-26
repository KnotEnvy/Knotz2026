import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack, splash } from './impacts.mjs';
import { anvil, clank, ease, glide, grain, swell } from './bosses.mjs';
import { groan } from './player.mjs';
import { bubbles } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k;
const over = (from, to, lead, tail) => t => ease((t - from) / lead) * (1 - ease((t - to) / tail));

function dropIn(r) {
  const p = new Patch(2.5, r), hit = 1.2, wind = grain(r, 24, 0.4);
  p.hiss(t => swell(hit, 1.2, 0.02)(t) * wind(t), null, { gain: 1, sweep: ['bp', glide(3200, 900, hit), 0.5] });
  for (const [m, g] of [[1, 0.4], [1.5, 0.3], [2.02, 0.2], [3.98, 0.14]]) p.tone(t => m * (188 - 70 * ease(t / hit)), t => swell(hit, 0.9, 0.02)(t) * (0.7 + 0.3 * Math.sin(TAU * 23 * t)), { gain: g * 0.7, wave: 3 });
  smack(p, r, 0.005, 600, 9500, 2.2, hit);
  p.tone(fall(150, 50, 0.03), pop(0.14), { gain: 1.1, at: hit, wave: 2, len: 0.7 });
  splash(p, r, 1.7, hit);
  p.hiss(t => hump(0.06, 0.24)(t), [['hp', 1500, 0.6], ['lp', 9500, 0.6]], { gain: 1.2, at: hit + 0.02 });
  for (let t = hit + 0.12, d = 0.034; t < 2.05; t += d * j(r, 0.2), d *= 1.09) clank(p, r, t, 0.5 * exp(t - hit, 0.8), 620 * j(r, 0.14), 0.024);
  return p.drive(1.5).room('field', 0.2).eq(['hp', 60, 0.7], ['hs', 3000, 0.7, 2], ['lp', 10000, 0.6]).out(0.5);
}
function railIn(r) {
  const p = new Patch(2.2, r), stop = 1.5, slip = grain(r, 53, 0.1), roll = grain(r, 15, 0.3), up = over(0, stop, 0.25, 0.05);
  p.hiss(t => up(t) * roll(t), [['hp', 90, 0.6], ['pk', 380, 0.8, 4], ['lp', 1700, 0.6]], { gain: 1.4, colour: 'pink' });
  for (let t = 0.05, d = 0.085; t < stop - 0.05; t += d, d *= 1.07) { clank(p, r, t, 0.55 * up(t), 380 * j(r, 0.05), 0.03); clank(p, r, t + 0.03, 0.4 * up(t), 455 * j(r, 0.05), 0.025); }
  for (const m of [1, 1.41, 2.27]) p.tone(t => m * (1900 - 700 * ease((t - 0.7) / 0.8)) * (1 + 0.02 * slip(t)), t => over(0.6, stop, 0.3, 0.04)(t) * slip(t), { gain: 0.24 / m, wave: 3 });
  p.clicks(80, over(0.5, stop, 0.3, 0.1), { gain: 0.5, lo: 2600, hi: 8500, tau: 0.0014 });
  anvil(p, r, stop, 1.1, 236, 0.18);
  smack(p, r, 0.003, 700, 9000, 1.4, stop);
  p.tone(fall(160, 60, 0.03), pop(0.1), { gain: 1, at: stop, len: 0.5, wave: 2 });
  p.hiss(t => ease(t / 0.02) * exp(t, 0.2), null, { gain: 1, at: stop + 0.1, len: 0.6, sweep: ['bp', glide(5800, 2400, 0.5), 0.4] });
  return p.drive(1.5).room('field', 0.16).eq(['hp', 80, 0.7], ['hs', 3000, 0.7, 1], ['lp', 10000, 0.6]).out(0.35);
}
function standUp(r) {
  const p = new Patch(2.2, r), set = 1.3, arc = grain(r, 150, 0), up = swell(set, 1.3, 0.03);
  for (const [f, g] of [[146.8, 0.4], [155.6, 0.34], [220, 0.3], [440, 0.2]]) p.fm(t => f * (1.12 - 0.12 * ease(t / set)), 2.003, t => 0.5 + 2 * t / set, up, { gain: g });
  p.hiss(t => up(t) * arc(t) ** 2, [['hp', 1900, 0.6], ['lp', 9500, 0.6]], { gain: 1.6 });
  p.hiss(t => up(t), null, { gain: 0.7, sweep: ['bp', glide(3600, 1100, set), 0.5] });
  smack(p, r, 0.004, 500, 9000, 1.5, set);
  p.ring([[293.7, 0.5, 0.4], [622, 0.45, 0.32], [1179, 0.4, 0.22], [1893, 0.3, 0.14], [3105, 0.2, 0.07]].map(([f, g, tau]) => [f, g, tau, r() * TAU]), { gain: 1, at: set });
  p.tone(fall(140, 55, 0.03), pop(0.1), { gain: 0.9, at: set, len: 0.5, wave: 2 });
  p.hiss(t => exp(t, 0.09) * arc(t), [['hp', 2200, 0.6], ['lp', 9500, 0.6]], { gain: 1.3, at: set, len: 0.5 });
  return p.drive(1.4).room('hall', 0.2).eq(['hp', 90, 0.7], ['hs', 3000, 0.7, 1], ['lp', 10000, 0.6]).out(0.5);
}
function chainSlips(r) {
  const p = new Patch(1.2, r);
  smack(p, r, 0.0022, 900, 10000, 2);
  p.tone(fall(210, 62, 0.025), pop(0.09), { gain: 1, len: 0.5, wave: 2 });
  p.metal(26, 480, 5200, 0.09, { gain: 1.1, len: 0.8 });
  for (let t = 0.06, d = 0.021; t < 0.72; t += d * j(r, 0.2), d *= 1.045) clank(p, r, t, 0.75 * (1 - 0.6 * t), 700 * (1 - 0.35 * t) * j(r, 0.1), 0.018);
  groan(p, r, { at: 0.08, len: 0.8, from: 520, to: 240, gain: 1.4 });
  return p.drive(1.6).room('field', 0.16).eq(['hp', 90, 0.7], ['hs', 3000, 0.7, 2], ['lp', 10000, 0.6]).out(0.25);
}
function boilerSplits(r) {
  const p = new Patch(1.25, r), spit = grain(r, 60, 0.2);
  smack(p, r, 0.002, 900, 10000, 1.8);
  p.ring([[349, 0.5, 0.1], [557, 0.5, 0.08], [911, 0.44, 0.06], [1523, 0.36, 0.04], [2610, 0.26, 0.025]].map(([f, g, tau]) => [f, g, tau, r() * TAU]), { gain: 1.2, len: 0.7 });
  p.ring([[362, 0.5, 0.09], [578, 0.5, 0.07], [946, 0.4, 0.05]].map(([f, g, tau]) => [f, g, tau, r() * TAU]), { gain: 0.9, at: 0.05, len: 0.7 });
  p.tone(fall(190, 60, 0.025), pop(0.09), { gain: 1, len: 0.5, wave: 2 });
  p.hiss(t => ease(t / 0.015) * exp(Math.max(0, t - 0.25), 0.2) * spit(t), null, { gain: 2, at: 0.04, sweep: ['bp', glide(6800, 2600, 0.9), 0.4] });
  p.clicks(110, t => exp(t, 0.3), { gain: 0.5, at: 0.03, lo: 2200, hi: 8500, tau: 0.0015 });
  return p.drive(1.5).room('field', 0.16).eq(['hp', 90, 0.7], ['hs', 3000, 0.7, 1], ['lp', 10000, 0.6]).out(0.25);
}
function shortCircuit(r) {
  const p = new Patch(1.2, r), jump = grain(r, 210, 0), trip = grain(r, 17, 0);
  smack(p, r, 0.002, 1000, 10000, 1.8);
  p.ring([[415, 0.5, 0.14], [887, 0.45, 0.1], [1648, 0.36, 0.06], [2790, 0.26, 0.035]].map(([f, g, tau]) => [f, g, tau, r() * TAU]), { gain: 1.1, len: 0.8 });
  p.tone(fall(190, 60, 0.025), pop(0.08), { gain: 0.9, len: 0.5, wave: 2 });
  p.hiss(t => exp(t, 0.3) * jump(t) ** 2 * (trip(t) > 0.35 ? 1 : 0.1), [['hp', 1500, 0.6], ['pk', 4200, 0.8, 4], ['lp', 10000, 0.6]], { gain: 2.4 });
  for (const [f, g] of [[311, 0.4], [330, 0.34], [622, 0.24]]) p.tone(t => f * (0.45 + 0.55 * exp(t, 0.4)), t => ease(t / 0.01) * exp(t, 0.34) * (trip(t) > 0.35 ? 1 : 0.15), { gain: g, wave: 6 });
  return p.drive(1.5).room('hall', 0.16).eq(['hp', 100, 0.7], ['hs', 3000, 0.7, 1], ['lp', 10000, 0.6]).out(0.25);
}

function lockBursts(r) {
  const p = new Patch(3.6, r, 2), seethe = grain(r, 23, 0.3), gulp = grain(r, 7, 0.35), up = t => 0.25 + 0.75 * ease((t - 0.2) / 1.1);
  for (const [at, gain, pan] of [[0.0001, 1.3, -0.5], [0.11, 1, 0.5], [0.3, 1.5, 0]]) {
    p.hiss(t => (1 - exp(t, 0.0002)) * (0.75 * exp(t, 0.0022) + 0.25 * exp(t, 0.014)), [['hp', 900, 0.5], ['lp', 10500, 0.6]], { gain: 1.6 * gain, at, len: 0.2, pan });
    p.metal(22, 420, 5200, 0.12, { gain: gain * 0.8, at, len: 0.9, pan });
    p.tone(fall(170, 55, 0.03), pop(0.1), { gain: gain * 0.7, at, len: 0.5, pan, wave: 2 });
  }
  groan(p, r, { at: 0.12, len: 0.9, from: 480, to: 250, gain: 1.3, pan: -0.3 });
  const run = t => ease((t - 0.1) / 0.25) * up(t) * exp(Math.max(0, t - 1.7), 0.75);
  p.hiss(t => run(t) * seethe(t), [['hp', 900, 0.6], ['lp', 9000, 0.6]], { gain: 1.7, wide: true });
  p.hiss(t => run(t) * gulp(t), [['hp', 160, 0.6], ['lp', 1500, 0.6]], { gain: 2, wide: true, colour: 'pink' });
  p.hiss(t => ease((t - 0.2) / 0.5) * exp(Math.max(0, t - 1.5), 0.5), [['hp', 50, 0.6], ['lp', 210, 0.6]], { gain: 0.9, wide: true, colour: 'brown' });
  for (const [at, pan, gain] of [[0.5, -0.8, 0.8], [1, 0.8, 0.9], [1.5, -0.4, 1]]) p.hiss(t => hump(0.05, 0.22)(t), [['hp', 700, 0.6], ['lp', 9500, 0.6]], { gain, at, len: 1.2, pan });
  bubbles(p, r, 40, { at: 0.5, spread: 2.4, lo: 280, hi: 1100, gain: 0.2 });
  return p.drive(1.5).room('field', 0.14).eq(['hp', 50, 0.7], ['hs', 4000, 0.7, -5]).out(1);
}
function fuse(r) {
  const p = new Patch(0.62, r), len = 0.42, spit = grain(r, 170, 0);
  p.hiss(t => ease(t / 0.01) * (1 - ease((t - len) / 0.12)) * (0.25 + 0.75 * spit(t) ** 2), [['hp', 2200, 0.6], ['pk', 4600, 0.8, 3], ['lp', 10500, 0.6]], { gain: 1.6 });
  p.clicks(120, t => (0.5 + t / len) * (1 - ease((t - len) / 0.1)), { gain: 0.8, lo: 1900, hi: 7500, tau: 0.002 });
  for (let k = 1; k < 10; k++) p.hiss(pop(0.004, 0.0003), [['hp', 700, 0.6], ['lp', 5000, 0.6]], { gain: 0.5 + 0.05 * k, at: len * k / 9, len: 0.05 });
  return p.room('field', 0.1).eq(['hp', 420, 0.7], ['lp', 11000, 0.6]).out(0.1);
}
function remembered(r) {
  const p = new Patch(3, r, 2), breath = grain(r, 7, 0.5), pass = t => (t < 1.25 ? ease(t / 1.25) ** 1.6 : exp(t - 1.25, 0.5));
  for (const [pan, k] of [[-0.7, 1], [0.7, 1.004]]) {
    const dop = t => k * (1.05 - 0.1 * ease((t - 0.9) / 0.8));
    for (const [m, g] of [[2, 0.4], [3, 0.34], [4, 0.26], [6, 0.12]]) p.tone(t => 82 * m * dop(t), t => pass(t) * (0.8 + 0.2 * Math.sin(TAU * (0.9 + 0.2 * k) * t + m)), { gain: g * 0.5, pan });
  }
  p.hiss(t => pass(t) * breath(t), null, { gain: 0.8, wide: true, sweep: ['bp', t => 900 + 1300 * pass(t), 0.5] });
  p.hiss(t => pass(t) ** 2, [['hp', 4200, 0.6], ['lp', 9500, 0.6]], { gain: 0.24, wide: true });
  return p.room('hall', 0.7).eq(['hp', 150, 0.7], ['lp', 9500, 0.6]).out(0.9);
}
const c = (n, make, bank) => ({ n, make, bank });
export default {
  'grapnel.come': c(1, dropIn, 'grapnel'), 'grapnel.reel': c(1, chainSlips, 'grapnel'),
  'dropforge.come': c(1, railIn, 'dropforge'), 'dropforge.reel': c(1, boilerSplits, 'dropforge'),
  'rod.come': c(1, standUp, 'rod'), 'rod.reel': c(1, shortCircuit, 'rod'),
  sluice: c(1, lockBursts, 'dropforge-wide'), fuse: c(3, fuse, 'combat'), shades: c(1, remembered, 'wide'),
};
