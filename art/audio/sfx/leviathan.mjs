import { secs } from '../lib/dsp.mjs';
import { kWeight } from '../lib/meter.mjs';
import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack, splash } from './impacts.mjs';
import { clank, ease, glide, grain, swell } from './bosses.mjs';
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
  return p.drive(1.5).room('hall', 0.2).eq(['hp', 60, 0.7], ['hs', 2600, 0.7, 4]).out(0.14);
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
  return p.drive(2.6).room('hall', 0.2).eq(['hp', 110, 0.7], ['hs', 3000, 0.7, 2], ['lp', 11500, 0.6]).out(0.7);
}
const lift = (chans, curve, win = 0.25) => {
  const w = secs(win), n = chans[0].length, heard = chans.map(kWeight), count = Math.ceil(n / w), gain = [];
  for (let k = 0; k < count; k++) {
    let s = 0;
    for (const x of heard) for (let i = Math.max(0, (k - 1) * w); i < Math.min(n, (k + 2) * w); i++) s += x[i] * x[i];
    gain.push(Math.min(14, curve((k + 0.5) * win) - 10 * Math.log10(s / (3 * w) + 1e-7)));
  }
  for (const x of chans) for (let i = 0; i < n; i++) {
    const q = Math.max(0, Math.min(count - 1, i / w - 0.5)), k = Math.floor(q), u = q - k;
    x[i] *= 10 ** ((gain[k] * (1 - u) + gain[Math.min(count - 1, k + 1)] * u) / 20);
  }
};
const travel = (p, x, gain, at, from, to) => {
  for (let i = 0, s = secs(at); i < x.length && s + i < p.n; i++) {
    const a = (from + (to - from) * i / x.length + 1) * Math.PI / 4;
    p.c[0][s + i] += x[i] * gain * Math.cos(a);
    p.c[1][s + i] += x[i] * gain * Math.sin(a);
  }
};
function complain(r, from, to, len) {
  const p = new Patch(len + 0.5, r), rub = grain(r, 31, 0), body = t => ease(t / 0.2) * (1 - ease((t - len * 0.6) / (len * 0.4)));
  for (const [m, g, q] of [[1, 0.24, 2.4], [2.01, 0.4, 2], [3.03, 0.36, 1.8], [4.98, 0.26, 1.6], [7.1, 0.16, 1.4]]) {
    const wander = 3 + 3 * r();
    p.tone(t => m * from * (to / from) ** (t / len) * (1 + 0.02 * Math.sin(TAU * wander * t)), t => body(t) * (0.15 + 0.85 * rub(t)), { gain: g, wave: q });
  }
  groan(p, r, { at: 0.02, len, from: from * 3, to: to * 2.6, gain: 1.4 });
  return p.drive(1.5).eq(['hp', 210, 0.8], ['hp', 180, 0.7], ['hs', 1800, 0.7, 3]).out(0.3)[0];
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
  travel(p, complain(r, 262, 186, 1.8), 1.42, 0.35, 0.6, -0.3);
  travel(p, complain(r, 226, 318, 1.5), 1.2, 2, -0.7, 0.2);
  travel(p, complain(r, 284, 158, 1.9), 1.42, 3.35, 0.7, -0.2);
  for (const [at, gain, pan] of [[0.55, 1, -0.7], [1.45, 0.9, 0.55], [2.45, 0.8, -0.35], [3.2, 0.7, 0.7], [4.2, 0.5, -0.6]]) p.add(girder(r), gain, at, pan);
  for (let t = 0.05; t < 4.9; t += -Math.log(1 - r()) / (11 * exp(t, 2.4) + 1.6)) {
    const f = 2100 + 2600 * r(), gain = 0.35 + 0.55 * r(), pan = r.bi() * 0.9;
    p.ring([[f, 0.6, 0.008], [f * 1.71, 0.5, 0.005], [f * 0.43, 0.4, 0.012]], { gain, at: t, len: 0.1, pan });
    p.hiss(pop(0.0008, 0.0001), [['hp', 2500, 0.6]], { gain, at: t, len: 0.02, pan });
  }
  bubbles(p, r, 40, { at: 0.6, spread: 4.6, lo: 320, hi: 1100, gain: 0.16 });
  p.drive(1.3).room('field', 0.16).eq(['hp', 140, 0.7], ['hs', 5200, 0.7, -2]);
  lift(p.c, t => -21 - 0.8 * t - 7 * ease((t - 4.1) / 1.3));
  return p.out(0.5);
}
function close(r) {
  const p = new Patch(3.4, r, 2), up = 0.7, seethe = grain(r, 21, 0.3), rain = grain(r, 60, 0.15), gulp = grain(r, 8, 0), boil = swell(up - 0.1, 1.3, 0.08);
  p.hiss(t => boil(t) * seethe(t), null, { gain: 0.7, wide: true, sweep: ['bp', glide(500, 2600, up), 0.3] });
  smack(p, r, 0.004, 900, 11500, 3, up);
  p.tone(fall(150, 48, 0.03), pop(0.16, 0.002), { gain: 1.1, at: up, wave: 2 });
  p.hiss(t => (1 - exp(t, 0.006)) * (0.7 * exp(t, 0.13) + 0.3 * exp(t, 0.42)), [['hp', 420, 0.6], ['lp', 11500, 0.6]], { gain: 3.6, at: up, wide: true });
  p.hiss(t => (1 - exp(t, 0.012)) * exp(t, 0.22), [['hp', 150, 0.6], ['lp', 1600, 0.6]], { gain: 3.4, at: up, colour: 'pink', wide: true });
  p.hiss(t => hump(0.3, 0.3)(t) * rain(t), [['hp', 2600, 0.6], ['lp', 11500, 0.6]], { gain: 2.1, at: up + 0.14, wide: true });
  p.clicks(170, t => ease(t / 0.35) * exp(Math.max(0, t - 0.35), 0.32), { gain: 0.45, at: up + 0.25, lo: 1500, hi: 8000, tau: 0.0016, spread: 0.95 });
  splash(p, r, 2.4, up);
  p.hiss(t => ease(t / 0.35) * exp(Math.max(0, t - 0.6), 0.36) * gulp(t), null, { gain: 1.3, at: up + 0.55, wide: true, sweep: ['bp', glide(1500, 330, 1.5), 0.72] });
  bubbles(p, r, 46, { at: up + 0.7, spread: 1.35, lo: 240, hi: 1000, gain: 0.3, shape: 0.8 });
  return p.drive(1.5).room('field', 0.16).eq(['hp', 60, 0.7], ['hs', 5000, 0.7, -1]).out(0.8);
}
const c = (n, make, bank = 'leviathan') => ({ n, make, bank });
export default {
  'leviathan.pass': c(1, pass), 'leviathan.strain': c(1, strain), 'leviathan.rend': c(1, r => [rend(r)[0], rend(r)[0]], 'leviathan-wide'),
  'leviathan.roll': c(1, roll, 'leviathan-wide'), 'leviathan.close': c(1, close, 'leviathan-wide'),
};
