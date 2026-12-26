import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { anvil, clank, ease, glide, grain, swell } from './bosses.mjs';
import { groan } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k;
const bubbles = (p, r, count, { at, spread, lo = 170, hi = 620, gain = 0.18, shape = 1 }) => {
  for (let i = 0; i < count; i++) {
    const f = lo * (hi / lo) ** r();
    p.tone(t => f * (1 + 7 * t), pop(0.03, 0.004), { gain: gain * (0.5 + r()), at: at + spread * r() ** shape, len: 0.14 });
  }
};

function pass(r) {
  const p = new Patch(2.9, r), over = t => ease(t / 1.15) * (1 - ease((t - 1.35) / 1.3)), turn = t => 0.62 + 0.38 * Math.sin(TAU * 9.5 * t), wash = grain(r, 17, 0.45);
  for (const [m, g] of [[1, 0.6], [1.507, 0.4], [2.99, 0.26], [4.02, 0.14]]) p.tone(t => m * (72 - 9 * ease((t - 0.8) / 1.2)), t => over(t) * turn(t), { gain: g, wave: 3 });
  p.hiss(t => over(t) * wash(t), null, { gain: 1.7, colour: 'pink', sweep: ['lp', t => 500 + 2500 * over(t), 0.15] });
  groan(p, r, { at: 0.35, len: 1.1, from: 210, to: 150, gain: 0.8 });
  groan(p, r, { at: 1.2, len: 1.4, from: 260, to: 110, gain: 0.9 });
  return p.drive(1.7).room('field', 0.2).eq(['hp', 44, 0.7], ['pk', 1100, 0.6, 5], ['lp', 5200, 0.6]).out(0.7);
}
function strain(r) {
  const p = new Patch(1.5, r), len = 1.26, up = swell(len, 1.5, 0.02), arc = grain(r, 90, 0.05), shake = grain(r, 23, 0.4);
  for (const [i, at] of [0.0001, 0.36, 0.66, 0.9, 1.08].entries()) {
    const k = 1 + 0.09 * i, gain = 0.8 + 0.12 * i;
    p.tone(fall(150 * k, 52 * k, 0.03), pop(0.13), { gain: 1.2 * gain, at, len: 0.6, wave: 2.4 });
    p.hiss(pop(0.07, 0.003), [['hp', 130, 0.6], ['lp', 1300, 0.6]], { gain: 1.5 * gain, at, len: 0.45, colour: 'pink' });
    p.ring([[168, 0.5, 0.1], [259, 0.4, 0.09], [431, 0.3, 0.07], [702, 0.2, 0.05]].map(([f, g, tau]) => [f * k * j(r, 0.03), g, tau, r() * TAU]), { gain: 1.1 * gain, at, len: 0.6 });
  }
  groan(p, r, { at: 0.12, len: 0.6, from: 300, to: 420, gain: 1.4 });
  groan(p, r, { at: 0.55, len: 0.75, from: 380, to: 640, gain: 1.7 });
  for (const [m, g] of [[1, 0.3], [1.012, 0.24], [2.03, 0.14]]) p.tone(glide(110 * m, 430 * m, len, 1.6), t => up(t) * shake(t), { gain: g * 0.6, wave: 2.4 });
  p.hiss(t => up(t) * arc(t), [['hp', 900, 0.6], ['lp', 5200, 0.6]], { gain: 0.5 });
  return p.drive(1.7).room('hall', 0.22).eq(['hp', 44, 0.7], ['pk', 1300, 0.6, 5], ['lp', 6500, 0.6]).out(0.14);
}
function rend(r) {
  const p = new Patch(2.6, r), tear = grain(r, 48, 0);
  anvil(p, r, 0.0001, 1.3, 88, 0.5);
  smack(p, r, 0.004, 400, 7000, 1.6);
  p.tone(fall(170, 38, 0.05), pop(0.3), { gain: 1.5, wave: 2.4 });
  p.hiss(t => ease(t / 0.05) * exp(Math.max(0, t - 0.5), 0.3) * tear(t), null, { gain: 2, at: 0.05, sweep: ['bp', glide(2600, 520, 1.2), 0.5] });
  for (const [at, base] of [[0.17, 141], [0.31, 118], [0.52, 97]]) {
    anvil(p, r, at, 0.8, base, 0.24);
    smack(p, r, 0.006, 260, 5200, 0.9, at);
  }
  groan(p, r, { at: 0.25, len: 1.5, from: 420, to: 120, gain: 1.5 });
  groan(p, r, { at: 0.8, len: 1.7, from: 250, to: 80, gain: 1.2 });
  for (let i = 0; i < 9; i++) clank(p, r, 0.7 + 1.3 * r(), 0.45, 260 + 420 * r(), 0.05);
  return p.drive(1.9).room('hall', 0.22).eq(['hp', 40, 0.7], ['pk', 1300, 0.6, 5], ['lp', 6500, 0.6]).out(0.9);
}
const STRESS = [[340, 150, 0.95], [230, 430, 0.8], [290, 105, 1.05]];
function moan(r, take) {
  const [from, to, len] = STRESS[take], p = new Patch(len + 0.4, r), rub = grain(r, 26, 0.15), body = t => ease(t / 0.12) * (1 - ease((t - len * 0.55) / (len * 0.45)));
  for (const [m, g, q] of [[1, 0.5, 2.6], [2.01, 0.42, 2], [3.03, 0.3, 1.6], [4.98, 0.14, 1.4]]) {
    const wander = 5 + 3 * r();
    p.tone(t => m * from * (to / from) ** (t / len) * (1 + 0.018 * Math.sin(TAU * wander * t)), t => body(t) * (0.25 + 0.75 * rub(t)), { gain: g, wave: q });
  }
  groan(p, r, { at: 0.02, len, from: from * 1.5, to: to * 1.5, gain: 1.2 });
  return p.drive(1.5).room('hall', 0.3).eq(['hp', 85, 0.7], ['pk', 1100, 0.6, 5], ['lp', 5200, 0.6]).out(0.3);
}
function snap(r) {
  const p = new Patch(1.1, r), k = j(r, 0.12);
  smack(p, r, 0.0025, 700, 8500, 1.6);
  anvil(p, r, 0.0001, 1.1, 138 * k, 0.16);
  p.tone(fall(210 * k, 58, 0.025), pop(0.11), { gain: 1.2, wave: 2 });
  clank(p, r, 0.13, 0.8, 410 * k, 0.05);
  clank(p, r, 0.27, 0.6, 300 * k, 0.06);
  for (let i = 0; i < 4; i++) clank(p, r, 0.36 + 0.4 * r(), 0.3, 520 + 500 * r(), 0.03);
  return p.drive(1.7).room('hall', 0.3).eq(['hp', 55, 0.7], ['pk', 1700, 0.6, 5], ['lp', 8000, 0.6]).out(0.35);
}
function gush(r) {
  const p = new Patch(1.5, r), gulp = grain(r, 11, 0.1), body = t => ease(t / 0.1) * exp(Math.max(0, t - 0.35), 0.28);
  p.hiss(t => body(t) * (0.4 + 0.6 * gulp(t)), null, { gain: 1.6, colour: 'pink', sweep: ['bp', t => 2400 - 1500 * ease(t / 0.9), 0.35] });
  p.hiss(t => body(t) * gulp(t), [['hp', 120, 0.6], ['pk', 380, 0.9, 5], ['lp', 1100, 0.6]], { gain: 1, colour: 'pink' });
  bubbles(p, r, 26, { at: 0.2, spread: 0.95, lo: 260, hi: 900, gain: 0.4 });
  return p.drive(1.4).room('hall', 0.18).eq(['hp', 110, 0.7], ['pk', 1800, 0.6, 4], ['lp', 8000, 0.6]).out(0.4);
}
function close(r) {
  const p = new Patch(2.7, r, 2), up = 0.7, seethe = grain(r, 21, 0.3), rain = grain(r, 70, 0.4), boil = swell(up - 0.12, 1.3, 0.1);
  p.hiss(t => boil(t) * seethe(t), null, { gain: 0.4, colour: 'pink', wide: true, sweep: ['lp', glide(420, 2600, up), 0.2] });
  bubbles(p, r, 30, { at: 0.05, spread: up - 0.15, lo: 130, hi: 420, gain: 0.12, shape: 0.6 });
  p.tone(fall(130, 36, 0.06), pop(0.34, 0.003), { gain: 1.5, at: up, wave: 2.4 });
  smack(p, r, 0.02, 120, 4200, 1.6, up);
  p.hiss(t => (1 - exp(t, 0.012)) * exp(t, 0.3), null, { gain: 3.4, at: up, colour: 'pink', wide: true, sweep: ['lp', t => 700 + 7500 * exp(t, 0.32), 0.1] });
  p.hiss(t => hump(0.1, 0.24)(t), [['hp', 900, 0.6], ['lp', 9000, 0.6]], { gain: 1.5, at: up + 0.05, wide: true });
  splash(p, r, 2.4, up);
  p.hiss(t => hump(0.28, 0.26)(t) * rain(t), [['hp', 1400, 0.6], ['lp', 9000, 0.6]], { gain: 1.1, at: up + 0.4, wide: true });
  bubbles(p, r, 14, { at: up + 0.75, spread: 0.7, lo: 300, hi: 900, gain: 0.16 });
  return p.drive(1.6).room('field', 0.18).eq(['hp', 36, 0.7], ['pk', 1800, 0.6, 5], ['lp', 10000, 0.6]).out(0.7);
}
const c = (n, make, bank = 'leviathan') => ({ n, make, bank });
export default {
  'leviathan.pass': c(1, pass), 'leviathan.strain': c(1, strain), 'leviathan.rend': c(1, rend), 'leviathan.moan': c(3, moan), 'leviathan.snap': c(2, snap), 'leviathan.gush': c(2, gush),
  'leviathan.close': c(1, close, 'leviathan-wide'),
};
