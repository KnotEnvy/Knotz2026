import { secs } from '../lib/dsp.mjs';
import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack, splash } from './impacts.mjs';
import { clank, ease, glide, grain, swell } from './bosses.mjs';
import { groan } from './player.mjs';
import { bubbles, lift } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k;

function pass(r) {
  const p = new Patch(2.9, r), over = t => ease(t / 1.15) * (1 - ease((t - 1.35) / 1.3)), turn = t => 0.62 + 0.38 * Math.sin(TAU * 9.5 * t), wash = grain(r, 17, 0.45);
  for (const [m, g] of [[1, 0.6], [1.507, 0.4], [2.99, 0.26], [4.02, 0.14]]) p.tone(t => m * (72 - 9 * ease((t - 0.8) / 1.2)), t => over(t) * turn(t), { gain: g, wave: 3 });
  p.hiss(t => over(t) * wash(t), null, { gain: 1.7, colour: 'pink', sweep: ['lp', t => 500 + 2500 * over(t), 0.15] });
  groan(p, r, { at: 0.35, len: 1.1, from: 210, to: 150, gain: 0.8 });
  groan(p, r, { at: 1.2, len: 1.4, from: 260, to: 110, gain: 0.9 });
  return p.drive(1.7).room('field', 0.2).eq(['hp', 44, 0.7], ['pk', 1100, 0.6, 5], ['lp', 5200, 0.6]).out(0.7);
}
function strain(r) {
  const p = new Patch(1.5, r), len = 1.26, up = swell(len, 1.5, 0.02), arc = grain(r, 90, 0), shake = grain(r, 23, 0.4);
  for (const [i, at] of [0.0001, 0.36, 0.66, 0.9, 1.08].entries()) {
    const k = 1 + 0.09 * i, gain = 0.8 + 0.12 * i;
    p.tone(fall(150 * k, 58 * k, 0.03), pop(0.1), { gain: 0.9 * gain, at, len: 0.6, wave: 2.4 });
    p.hiss(pop(0.06, 0.002), [['hp', 160, 0.6], ['lp', 2600, 0.6]], { gain: 1.3 * gain, at, len: 0.4, colour: 'pink' });
    smack(p, r, 0.0018, 1600, 10000, 1.1 * gain, at);
    p.metal(24, 900 * k, 5200, 0.09, { gain: 0.7 * gain, at: at + 0.004, len: 0.7 });
  }
  groan(p, r, { at: 0.12, len: 0.6, from: 420, to: 600, gain: 1.3 });
  groan(p, r, { at: 0.55, len: 0.75, from: 540, to: 980, gain: 1.6 });
  for (const [m, g] of [[1, 0.3], [1.012, 0.24], [2.03, 0.14]]) p.tone(glide(110 * m, 430 * m, len, 1.6), t => up(t) * shake(t), { gain: g * 0.4, wave: 2.4 });
  p.hiss(t => up(t) * arc(t) ** 2, [['hp', 2200, 0.6], ['lp', 10000, 0.6]], { gain: 1.3 });
  p.clicks(70, up, { gain: 0.5, lo: 2400, hi: 8000, tau: 0.0014 });
  return p.drive(1.5).room('hall', 0.2).eq(['hp', 60, 0.7], ['hs', 3000, 0.7, 0]).out(0.14);
}
function rend(r) {
  const p = new Patch(2, r), slip = grain(r, 62, 0), chatter = grain(r, 27, 0.1);
  smack(p, r, 0.0009, 1800, 11500, 2.6);
  smack(p, r, 0.006, 500, 8000, 1.5, 0.002);
  p.tone(fall(190, 62, 0.02), pop(0.07), { gain: 0.9, wave: 2 });
  p.metal(60, 1100, 9000, 0.22, { gain: 1.5, at: 0.003 });
  p.hiss(t => ease(t / 0.02) * exp(Math.max(0, t - 0.45), 0.22) * slip(t), null, { gain: 2.6, at: 0.03, sweep: ['bp', glide(5600, 1700, 0.95), 0.72] });
  p.hiss(t => ease(t / 0.03) * exp(Math.max(0, t - 0.4), 0.3) * chatter(t), [['hp', 3000, 0.6], ['lp', 11000, 0.6]], { gain: 0.9, at: 0.05 });
  for (const [m, g] of [[1, 0.5], [1.27, 0.4], [1.93, 0.3]]) p.tone(t => m * (1450 - 760 * ease(t / 0.9)) * (1 + 0.04 * slip(t)), t => ease(t / 0.05) * exp(Math.max(0, t - 0.4), 0.2) * slip(t), { gain: g * 0.55, at: 0.06, wave: 3 });
  for (const [at, base] of [[0.2, 520], [0.36, 410], [0.57, 640], [0.83, 360]]) {
    smack(p, r, 0.002, 1200, 10000, 1, at);
    clank(p, r, at, 0.9, base, 0.07);
  }
  p.clicks(60, t => exp(t, 0.5), { gain: 0.5, at: 0.12, lo: 2200, hi: 8000, tau: 0.002 });
  return p.drive(2.6).room('hall', 0.2).eq(['hp', 110, 0.7], ['hs', 4000, 0.7, -3], ['lp', 11500, 0.6]).out(0.7);
}
const travel = (p, x, gain, at, from, to) => {
  for (let i = 0, s = secs(at); i < x.length && s + i < p.n; i++) {
    const a = (from + (to - from) * i / x.length + 1) * Math.PI / 4;
    p.c[0][s + i] += x[i] * gain * Math.cos(a);
    p.c[1][s + i] += x[i] * gain * Math.sin(a);
  }
};
function complain(r, from, to, len) {
  const p = new Patch(len + 0.5, r), rub = grain(r, 43, 0), stick = grain(r, 97, 0), body = t => ease(t / 0.12) * (1 - ease((t - len * 0.6) / (len * 0.4))), pitch = t => from * (to / from) ** (t / len);
  const bite = t => body(t) * (0.08 + 0.92 * rub(t) ** 1.6) * (0.35 + 0.65 * stick(t));
  for (const [m, gain, q] of [[1, 1.3, 0.8], [2.01, 1.5, 0.84], [3.03, 1.3, 0.86], [4.98, 1.1, 0.88], [7.1, 0.8, 0.88]])
    p.hiss(bite, null, { gain, sweep: ['bp', t => m * pitch(t) * (1 + 0.05 * (stick(t) - 0.5)), q] });
  p.clicks(130, bite, { gain: 1.1, lo: 1300, hi: 7500, tau: 0.0016 });
  p.hiss(t => bite(t) * stick(t), [['hp', 1800, 0.6], ['lp', 8500, 0.6]], { gain: 1.4 });
  return p.drive(2.2).eq(['hp', 210, 0.8], ['hp', 180, 0.7], ['hs', 1800, 0.7, 2]).out(0.3)[0];
}
function girder(r) {
  const p = new Patch(0.9, r), k = j(r, 0.14);
  smack(p, r, 0.0012, 1500, 11000, 2);
  p.metal(30, 800 * k, 6500, 0.13, { gain: 1.3 });
  p.tone(t => k * (2600 - 1500 * ease(t / 0.12)), pop(0.05), { gain: 0.4, len: 0.3 });
  clank(p, r, 0.12, 0.9, 690 * k, 0.05);
  clank(p, r, 0.24, 0.6, 520 * k, 0.05);
  return p.drive(1.4).eq(['hp', 260, 0.7]).out(0.3)[0];
}
function roll(r) {
  const len = 5.6, p = new Patch(len, r, 2), gulp = grain(r, 13, 0.1), sheet = grain(r, 44, 0.1), froth = grain(r, 21, 0.3);
  for (const [at, span, pan, top] of [[0.0001, 1.9, -0.55, 4200], [1.1, 2, -0.15, 3400]]) {
    p.hiss(t => ease(t / 0.25) * (1 - ease((t - span * 0.5) / (span * 0.5))) * (0.4 + 0.6 * gulp(t)), null, { gain: 1.5, at, len: span, pan, sweep: ['bp', glide(top, 1500, span), 0.25] });
    p.hiss(t => ease(t / 0.2) * (1 - ease((t - span * 0.5) / (span * 0.5))) * froth(t), [['hp', 200, 0.7], ['lp', 1700, 0.6]], { gain: 1.9, at, len: span, pan, colour: 'pink' });
  }
  p.hiss(t => ease((t - 1.5) / 0.9) * (1 - ease((t - 3.6) / 1.5)) * sheet(t), [['hp', 1800, 0.6], ['lp', 6500, 0.6]], { gain: 0.45, wide: true });
  for (const [at, span, pan] of [[0.2, 1, 0.65], [1.25, 0.8, -0.6], [2.2, 1.1, 0.4], [3.4, 0.9, 0.75]])
    p.hiss(t => ease(t / 0.03) * exp(t, span * 0.34), null, { gain: 0.5, at, len: span, pan, sweep: ['bp', glide(6800, 3200, span), 0.55] });
  travel(p, complain(r, 262, 186, 1.8), 1, 0.35, 0.6, -0.3);
  travel(p, complain(r, 226, 318, 1.5), 0.9, 2, -0.7, 0.2);
  travel(p, complain(r, 284, 158, 1.9), 1, 3.35, 0.7, -0.2);
  for (const [at, gain, pan] of [[0.55, 1, -0.7], [1.45, 0.9, 0.55], [2.45, 0.8, -0.35], [3.2, 0.7, 0.7], [4.2, 0.5, -0.6]]) p.add(girder(r), gain * 1.35, at, pan);
  for (let t = 0.05; t < 4.9; t += -Math.log(1 - r()) / (11 * exp(t, 2.4) + 1.6)) {
    const f = 2100 + 2600 * r(), gain = 0.7 + 0.8 * r(), pan = r.bi() * 0.9;
    p.ring([[f, 0.6, 0.008], [f * 1.71, 0.5, 0.005], [f * 0.43, 0.4, 0.012]], { gain, at: t, len: 0.1, pan });
    p.hiss(pop(0.0008, 0.0001), [['hp', 2500, 0.6]], { gain, at: t, len: 0.02, pan });
  }
  for (const [at, len, pan, top] of [[0.9, 0.5, 0.5, 5400], [2.0, 0.6, -0.6, 4600], [3.05, 0.5, 0.35, 5800], [3.9, 0.6, -0.2, 4200]])
    p.hiss(t => ease(t / 0.012) * exp(Math.max(0, t - len * 0.5), len * 0.2) * sheet(t) ** 1.5, null, { gain: 2, at, len: len * 1.8, pan, sweep: ['bp', glide(top, top * 0.36, len), 0.5] });
  bubbles(p, r, 40, { at: 0.6, spread: 4.6, lo: 320, hi: 1100, gain: 0.16 });
  p.drive(1.3).room('field', 0.16).eq(['hp', 140, 0.7], ['hs', 4200, 0.7, -5]);
  lift(p.c, t => -21 - 0.8 * t - 7 * ease((t - 4.1) / 1.3));
  return p.out(0.5);
}
function close(r) {
  const p = new Patch(6.6, r, 2), up = 0.7, seethe = grain(r, 21, 0.3), rain = grain(r, 60, 0.15), gulp = grain(r, 8, 0), turn = grain(r, 5, 0.3), boil = swell(up - 0.1, 1.3, 0.08);
  p.hiss(t => boil(t) * seethe(t), null, { gain: 0.7, wide: true, sweep: ['bp', glide(500, 2600, up), 0.3] });
  p.tone(t => 118 - 60 * ease(t / 0.6), boil, { gain: 0.35, wave: 2 });
  smack(p, r, 0.004, 900, 11500, 3, up);
  p.tone(fall(150, 44, 0.04), pop(0.24, 0.002), { gain: 1.5, at: up, wave: 2 });
  for (const [f, pan] of [[88, -0.3], [79, 0.3]]) p.tone(t => f * (0.46 + 0.54 * exp(t, 0.8)), t => ease(t / 0.14) * exp(Math.max(0, t - 0.4), 0.7), { gain: 0.9, at: up + 0.06, pan, wave: 2.4 });
  p.hiss(t => ease(t / 0.1) * exp(Math.max(0, t - 0.5), 0.85) * (0.5 + 0.5 * gulp(t)), [['hp', 46, 0.6], ['lp', 340, 0.6]], { gain: 3, at: up + 0.05, colour: 'brown', wide: true });
  p.hiss(t => (1 - exp(t, 0.006)) * (0.6 * exp(t, 0.15) + 0.4 * exp(t, 0.6)), [['hp', 420, 0.6], ['lp', 11500, 0.6]], { gain: 3.6, at: up, wide: true });
  for (const [at, pan, gain, size] of [[0.0001, 0, 3.8, 1.5], [0.24, -0.75, 2.6, 1.2], [0.4, 0.75, 2.6, 1.2], [0.72, -0.35, 2.2, 1.4], [1.12, 0.45, 2, 1.6]]) {
    p.hiss(t => (1 - exp(t, 0.012)) * exp(t, 0.26 * size), [['hp', 130, 0.6], ['lp', 1600, 0.6]], { gain, at: up + at, colour: 'pink', wide: !pan, pan });
    p.hiss(t => hump(0.16 * size, 0.24 * size)(t) * rain(t), [['hp', 1900, 0.6], ['lp', 10000, 0.6]], { gain: gain * 0.5, at: up + at, wide: !pan, pan });
  }
  p.clicks(190, t => ease(t / 0.5) * exp(Math.max(0, t - 0.5), 0.8), { gain: 0.45, at: up + 0.3, lo: 1500, hi: 8000, tau: 0.0016, spread: 0.95 });
  splash(p, r, 3, up);
  const back = t => ease((t - 0.9) / 0.5) * exp(Math.max(0, t - 1.5), 0.55);
  p.hiss(t => back(t) * turn(t), null, { gain: 2.2, at: up, wide: true, colour: 'pink', sweep: ['lp', t => 500 + 2600 * back(t), 0.1] });
  p.hiss(t => back(t), [['hp', 44, 0.6], ['lp', 190, 0.6]], { gain: 1.4, at: up, wide: true, colour: 'brown' });
  p.hiss(t => ease(t / 0.35) * exp(Math.max(0, t - 0.8), 0.7) * gulp(t), null, { gain: 1.8, at: up + 0.55, wide: true, sweep: ['bp', glide(1500, 300, 2.4), 0.6] });
  p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 1), 1.7) * turn(t) * seethe(t), [['hp', 700, 0.6], ['lp', 8500, 0.6]], { gain: 1.6, at: up + 0.5, wide: true });
  p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 0.8), 1.4) * turn(t + 9), [['hp', 110, 0.6], ['lp', 800, 0.6]], { gain: 1.9, at: up + 0.4, colour: 'pink', wide: true });
  bubbles(p, r, 130, { at: up + 0.7, spread: 4.4, lo: 180, hi: 850, gain: 0.32, shape: 1.2 });
  return p.drive(1.6).room('field', 0.2).eq(['hp', 38, 0.7], ['hs', 4200, 0.7, -6]).out(2);
}
const c = (n, make, bank = 'leviathan') => ({ n, make, bank });
export default {
  'leviathan.pass': c(1, pass), 'leviathan.strain': c(1, strain), 'leviathan.rend': c(1, r => [rend(r)[0], rend(r)[0]], 'leviathan-wide'),
  'leviathan.roll': c(1, roll, 'leviathan-wide'), 'leviathan.close': c(1, close, 'leviathan-wide'),
};
