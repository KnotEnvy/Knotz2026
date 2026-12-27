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
function complain(r, from, to, len, floor = 210) {
  const p = new Patch(len + 0.5, r), rub = grain(r, 43, 0), stick = grain(r, 97, 0), body = t => ease(t / 0.12) * (1 - ease((t - len * 0.6) / (len * 0.4))), pitch = t => from * (to / from) ** (t / len);
  const bite = t => body(t) * (0.08 + 0.92 * rub(t) ** 1.6) * (0.35 + 0.65 * stick(t));
  for (const [m, gain, q] of [[1, 1.3, 0.8], [2.01, 1.5, 0.84], [3.03, 1.3, 0.86], [4.98, 1.1, 0.88], [7.1, 0.8, 0.88]])
    p.hiss(bite, null, { gain, sweep: ['bp', t => m * pitch(t) * (1 + 0.05 * (stick(t) - 0.5)), q] });
  p.clicks(130, bite, { gain: 1.1, lo: 1300, hi: 7500, tau: 0.0016 });
  p.hiss(t => bite(t) * stick(t), [['hp', 1800, 0.6], ['lp', 8500, 0.6]], { gain: 1.4 });
  return p.drive(2.2).eq(['hp', floor, 0.8], ['hp', floor * 0.86, 0.7], ['hs', 1800, 0.7, floor < 100 ? -4 : 2]).out(0.3)[0];
}
const creak = (p, r, at, len, from, peak, to, k, gain, a, b) => {
  const rate = t => { const u = t / len; return u < 0.4 ? from + (peak - from) * ease(u / 0.4) : peak + (to - peak) * ease((u - 0.4) / 0.6); };
  for (let t = 0; t < len; t += j(r, 0.16) / rate(t)) {
    const u = t / len, bend = (0.9 + 0.22 * (rate(t) - to) / Math.max(1, peak - to)) * k, pan = a + (b - a) * u;
    p.ring([[104, 0.5, 0.06], [178, 0.6, 0.055], [297, 0.6, 0.045], [492, 0.55, 0.032], [823, 0.4, 0.02], [1370, 0.24, 0.011]].map(([f, g, tau]) => [f * bend, g, tau]), { gain: gain * Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) ** 0.6 * j(r, 0.3), at: at + t, len: 0.3, pan });
    if (r() < 0.5) p.hiss(pop(0.002, 0.0002), [['hp', 900, 0.6], ['lp', 5200, 0.6]], { gain: 0.35 * gain, at: at + t, len: 0.02, pan });
  }
};
const frame = (p, r, at, gain, pan, k = 1) => {
  smack(p, r, 0.004, 260, 5200, 1.5 * gain, at);
  p.tone(fall(165 * k, 52 * k, 0.045), t => ease(t / 0.002) * exp(t, 0.17), { gain: 1.5 * gain, at, len: 1, pan: pan * 0.4, wave: 2.6 });
  p.ring([[138, 0.5, 0.26], [211, 0.5, 0.22], [347, 0.42, 0.16], [562, 0.34, 0.1], [934, 0.24, 0.06], [1610, 0.14, 0.03]].map(([f, g, tau]) => [f * k * j(r, 0.05), g, tau, r() * TAU]), { gain: 1.2 * gain, at, len: 1.2, pan });
  p.hiss(t => ease(t / 0.01) * exp(t, 0.12), [['hp', 90, 0.6], ['lp', 900, 0.6]], { gain: 1.1 * gain, at, len: 0.7, pan, colour: 'pink' });
};
function roll(r) {
  const len = 5.9, over = 4.75, slab = 3.5, p = new Patch(len, r, 2), gulp = grain(r, 9, 0.2), flutter = grain(r, 26, 0.35), froth = grain(r, 21, 0.3), scrape = grain(r, 38, 0.05), sheet = grain(r, 44, 0.1);
  const grow = t => (0.16 + 0.84 * ease((t - 0.5) / (over - 0.5)) ** 1.3) * (1 - ease((t - over - 0.1) / 0.5)), last = t => ease((t - over + 0.5) / 0.4) * (1 - ease((t - over - 0.15) / 0.75));
  p.hiss(t => grow(t) * (0.6 + 0.4 * gulp(t)), [['hp', 36, 0.6], ['lp', 210, 0.6]], { gain: 2.6, colour: 'brown', wide: true });
  p.hiss(t => ease((t - 1.1) / 1.4) * grow(t) * flutter(t), null, { gain: 3.1, colour: 'pink', wide: true, sweep: ['bp', t => 230 + 1150 * ease((t - 1) / (over - 1)) ** 1.5, 0.15] });
  p.hiss(t => ease((t - 0.1) / 0.3) * (1 - 0.6 * ease((t - 1.6) / 1)) * grow(t + 1.2) * froth(t), [['hp', 160, 0.6], ['lp', 1900, 0.6]], { gain: 1.4, colour: 'pink', wide: true });
  for (const [from, to, at, span, a, b, gain] of [[94, 66, 0.1, 1.9, 0.5, -0.2, 1.1], [71, 112, 1.35, 1.9, -0.6, 0.3, 1.35], [118, 57, 2.95, 2.4, 0.4, -0.3, 1.7]]) travel(p, complain(r, from, to, span, 58), gain, at, a, b);
  for (const [from, to, at, span, a, b, gain] of [[262, 186, 0.5, 1.5, 0.7, 0.1, 0.45], [226, 330, 2.1, 1.3, -0.7, 0.1, 0.55], [310, 148, 3.3, 1.5, 0.6, -0.3, 0.65]]) travel(p, complain(r, from, to, span), gain, at, a, b);
  for (const [i, at] of [0.32, 1.05, 1.68, 2.24, 2.72, 3.14, 3.5, 3.82, 4.1, 4.34, 4.56, 4.76].entries()) frame(p, r, at, 0.62 + 0.085 * i, (i % 2 ? 0.7 : -0.7) * j(r, 0.3), 1.12 - 0.022 * i);
  p.hiss(t => ease(t / 0.03) * exp(Math.max(0, t - 0.08), 0.24), [['hp', 70, 0.6], ['lp', 1500, 0.6]], { gain: 2.6, at: slab, colour: 'pink', wide: true });
  p.hiss(t => hump(0.2, 0.34)(t) * sheet(t), [['hp', 1300, 0.6], ['lp', 6500, 0.6]], { gain: 1.3, at: slab + 0.02, wide: true });
  p.tone(fall(104, 41, 0.07), pop(0.26, 0.004), { gain: 2, at: slab, wave: 2.2 });
  for (const [at, span, from, to, gain] of [[1.2, 0.85, -0.8, 0.5, 0.7], [2.1, 0.8, 0.8, -0.5, 0.85], [3.05, 0.85, -0.7, 0.7, 1], [3.9, 0.76, 0.8, -0.4, 1.1]]) {
    const slide = new Patch(span + 0.3, r), rub = t => ease(t / 0.15) * (0.4 + 0.6 * t / span) * (1 - ease((t - span) / 0.03));
    slide.hiss(t => rub(t) * scrape(t + at), null, { gain: 2, sweep: ['bp', glide(420, 980, span), 0.35] });
    slide.hiss(t => rub(t) * scrape(t + at) ** 2, [['hp', 1200, 0.6], ['lp', 5200, 0.6]], { gain: 0.7 });
    travel(p, slide.c[0], gain * 1.3, at, from, to);
    for (const [k, base] of [[0, 330], [0.06, 520], [0.13, 410], [0.23, 640], [0.31, 470]]) clank(p, r, at + span + k, gain * (1.1 - 1.8 * k), base * j(r, 0.1), 0.06);
    p.hiss(t => ease(t / 0.004) * exp(t, 0.07), [['hp', 200, 0.6], ['lp', 3800, 0.6]], { gain: 1.5 * gain, at: at + span, len: 0.4, pan: to, colour: 'pink' });
  }
  for (let t = 0.05; t < over; t += -Math.log(1 - r()) / (3 + 9 * (t / over) ** 2)) {
    const f = 1500 + 2400 * r();
    p.ring([[f, 0.6, 0.008], [f * 1.71, 0.5, 0.005], [f * 0.43, 0.5, 0.014]], { gain: 0.5 + 0.7 * r(), at: t, len: 0.1, pan: r.bi() * 0.9 });
  }
  for (const [at, span, pan, top] of [[1.75, 0.8, 0.6, 3600], [2.7, 0.9, -0.6, 3100], [3.4, 0.9, 0.2, 3900]])
    p.hiss(t => ease(t / 0.02) * exp(Math.max(0, t - span * 0.5), span * 0.25) * sheet(t), null, { gain: 1.5, at, len: span * 1.7, pan, sweep: ['bp', glide(top, top * 0.32, span), 0.35] });
  p.hiss(t => last(t) * gulp(t + 2), null, { gain: 2.4, wide: true, colour: 'pink', sweep: ['bp', t => 1300 - 1080 * ease((t - over) / 0.8), 0.35] });
  bubbles(p, r, 34, { at: 4, spread: 1.6, lo: 130, hi: 520, gain: 0.3 });
  p.drive(1.6);
  const iron = 1.25, aside = t => 1 - 0.55 * ease((t - iron) / 0.4) * (1 - ease((t - iron - 3.1) / 0.6));
  for (const x of p.c) for (let i = 0; i < p.n; i++) x[i] *= aside(i / secs(1));
  for (const [at, len, from, peak, to, k, gain, a, b] of [[1.2, 0.85, 19, 46, 30, 1, 1, -0.6, -0.3], [2.16, 0.42, 52, 78, 60, 1.62, 0.7, 0.7, 0.6], [2.66, 1.15, 14, 34, 11, 0.7, 1.35, -0.2, 0.2], [3.5, 0.34, 70, 88, 58, 1.9, 0.6, -0.7, -0.6], [3.86, 0.7, 24, 58, 20, 1.18, 1.05, 0.6, 0.2], [4.44, 0.5, 40, 44, 12, 0.82, 1.2, -0.3, 0]]) creak(p, r, at, len, from, peak, to, k, gain, a, b);
  for (const [at, f, pan] of [[1.98, 1480, 0.4], [2.07, 1120, -0.5], [2.58, 1760, 0.7], [3.4, 980, 0.2], [3.78, 1330, -0.6], [3.83, 1610, -0.4], [4.4, 890, 0.5]]) {
    p.hiss(pop(0.0015, 0.0001), [['hp', 1100, 0.6], ['lp', 8000, 0.6]], { gain: 1.3, at, len: 0.02, pan });
    p.ring([[f, 0.5, 0.035], [f * 1.57, 0.36, 0.022], [f * 0.41, 0.5, 0.05]], { gain: 0.9, at, len: 0.3, pan });
  }
  const spill = t => ease(t / 1.1) * (1 - ease((t - 3) / 0.5)), pour = grain(r, 12, 0.3);
  p.hiss(t => spill(t) * pour(t), null, { gain: 1.5, at: iron + 0.2, len: 3.5, wide: true, colour: 'pink', sweep: ['bp', t => 380 + 620 * pour(t * 0.7 + 5), 0.55] });
  for (let i = 0; i < 110; i++) {
    const at = 3.1 * r() ** 0.7, f = 260 + 900 * r() ** 1.5, tau = 0.012 + 0.016 * r();
    p.tone(t => f * (1 + 7 * t), pop(tau, 0.002), { gain: 0.3 * spill(at) * (0.4 + r()), at: iron + 0.2 + at, len: tau * 8, pan: r.bi() * 0.8 });
  }
  p.room('field', 0.16).eq(['hp', 38, 0.7], ['hs', 3600, 0.7, -2.5]);
  lift(p.c, t => (t < 0.9 ? -18 : t < over ? -18 + 7 * ((t - 0.9) / (over - 0.9)) ** 0.7 : -11 - 24 * ease((t - over) / 0.6)), 0.2);
  return p.out(0.35);
}
function close(r) {
  const p = new Patch(6.6, r, 2), up = 0.7, seethe = grain(r, 21, 0.3), rain = grain(r, 60, 0.15), gulp = grain(r, 8, 0), turn = grain(r, 5, 0.3), boil = swell(up - 0.1, 1.3, 0.08);
  p.hiss(t => boil(t) * seethe(t), null, { gain: 0.7, wide: true, sweep: ['bp', glide(500, 2600, up), 0.3] });
  p.tone(t => 118 - 60 * ease(t / 0.6), boil, { gain: 0.35, wave: 2 });
  smack(p, r, 0.004, 900, 11500, 3, up);
  p.tone(fall(150, 44, 0.04), pop(0.24, 0.002), { gain: 1.5, at: up, wave: 2 });
  for (const [f, pan] of [[88, -0.3], [79, 0.3]]) p.tone(t => f * (0.46 + 0.54 * exp(t, 0.8)), t => ease(t / 0.14) * exp(Math.max(0, t - 0.4), 0.7), { gain: 0.9, at: up + 0.06, pan, wave: 2.4 });
  p.hiss(t => ease(t / 0.1) * exp(Math.max(0, t - 0.5), 0.85) * (0.5 + 0.5 * gulp(t)), [['hp', 46, 0.6], ['lp', 340, 0.6]], { gain: 3, at: up + 0.05, colour: 'brown', wide: true });
  p.hiss(t => (1 - exp(t, 0.006)) * (0.6 * exp(t, 0.15) + 0.4 * exp(t, 0.6)), [['hp', 420, 0.6], ['lp', 11500, 0.6]], { gain: 1.7, at: up, wide: true });
  const wall = (at, pan, gain, size) => {
    p.hiss(t => (1 - exp(t, 0.012)) * exp(t, 0.26 * size), [['hp', 130, 0.6], ['lp', 1600, 0.6]], { gain, at: up + at, colour: 'pink', wide: !pan, pan });
    p.hiss(t => hump(0.16 * size, 0.24 * size)(t) * rain(t), [['hp', 1900, 0.6], ['lp', 10000, 0.6]], { gain: gain * 0.26, at: up + at, wide: !pan, pan });
    p.hiss(t => hump(0.1 * size, 0.3 * size)(t) * gulp(t * 2.3 + at), null, { gain: gain * 0.75, at: up + at, wide: !pan, pan, colour: 'pink', sweep: ['bp', t => 420 + 900 * gulp(t * 1.7 + 3 * at), 0.72] });
    for (let i = 0; i < 70 * size; i++) {
      const f = 330 + 1900 * r() ** 1.7, tau = 0.007 + 0.016 * r();
      p.tone(t => f * (1 + 8 * t), pop(tau, 0.0012), { gain: gain * 0.13 * (0.3 + r()), at: up + at + 0.05 + 0.75 * size * r() ** 1.4, len: tau * 8, pan: Math.max(-1, Math.min(1, pan + r.bi() * 0.9)) });
    }
  };
  for (const [at, pan, gain, size] of [[0.0001, 0, 3.8, 1.5], [0.16, -0.75, 2.6, 1.2], [0.28, 0.75, 2.6, 1.2], [0.44, -0.2, 2.2, 1.3]]) wall(at, pan, gain, size);
  p.clicks(190, t => ease(t / 0.5) * exp(Math.max(0, t - 0.5), 0.8), { gain: 0.45, at: up + 0.3, lo: 900, hi: 5200, tau: 0.003, spread: 0.95 });
  splash(p, r, 3, up);
  const back = t => ease((t - 0.5) / 0.45) * exp(Math.max(0, t - 1), 0.32);
  p.hiss(t => back(t) * turn(t), null, { gain: 2.2, at: up, wide: true, colour: 'pink', sweep: ['lp', t => 500 + 2600 * back(t), 0.1] });
  p.hiss(t => back(t), [['hp', 44, 0.6], ['lp', 190, 0.6]], { gain: 1.4, at: up, wide: true, colour: 'brown' });
  p.hiss(t => ease(t / 0.35) * exp(Math.max(0, t - 0.6), 0.5) * gulp(t), null, { gain: 1.5, at: up + 0.45, wide: true, sweep: ['bp', glide(1500, 300, 2.4), 0.6] });
  p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 0.8), 1) * turn(t) * seethe(t), [['hp', 700, 0.6], ['lp', 8500, 0.6]], { gain: 1.6, at: up + 0.5, wide: true });
  p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 0.8), 1.4) * turn(t + 9), [['hp', 110, 0.6], ['lp', 800, 0.6]], { gain: 1.9, at: up + 0.4, colour: 'pink', wide: true });
  bubbles(p, r, 130, { at: up + 0.7, spread: 4.4, lo: 180, hi: 850, gain: 0.32, shape: 1.2 });
  for (const x of p.c)
    for (let i = secs(up + 0.36); i < p.n; i++) {
      const t = i / secs(1) - up;
      x[i] *= 1 - 0.5 * ease((t - 0.36) / 0.25) * (1 - 0.5 * ease((t - 0.86) / 0.1));
    }
  for (const [at, pan, gain, size] of [[0.76, 0.5, 2.4, 0.9], [0.87, -0.5, 3.2, 1], [0.96, 0, 4.4, 1.2]]) wall(at, pan, gain, size);
  smack(p, r, 0.005, 700, 9000, 1.6, up + 0.96);
  p.tone(fall(112, 40, 0.06), pop(0.22, 0.004), { gain: 1.6, at: up + 0.96, wave: 2 });
  return p.drive(1.6).room('field', 0.2).eq(['hp', 38, 0.7], ['hs', 4200, 0.7, -6]).out(2);
}
function deflect(r) {
  const p = new Patch(0.3, r), k = 1 + r.bi() * 0.12, side = r() < 0.5 ? 1 : -1;
  smack(p, r, 0.0022, 420, 3600, 1.5);
  p.ring([[415, 0.5, 0.018], [683, 0.5, 0.014], [1130, 0.4, 0.009], [1870, 0.22, 0.006]].map(([f, g, tau]) => [f * k, g, tau, r() * TAU]), { gain: 1.5, len: 0.14 });
  p.tone(fall(330 * k, 170, 0.008), pop(0.022, 0.0006), { gain: 1, len: 0.15 });
  p.hiss(t => ease(t / 0.006) * exp(t, 0.035), null, { gain: 0.65, at: 0.014, len: 0.2, sweep: ['bp', t => k * (side > 0 ? 1500 - 700 * ease(t / 0.12) : 820 + 760 * ease(t / 0.12)), 0.86] });
  return p.drive(1.3).room('field', 0.05).eq(['hp', 240, 0.7], ['lp', 4600, 0.7]).out(0.06);
}
const c = (n, make, bank = 'leviathan') => ({ n, make, bank });
export default {
  'leviathan.deflect': c(4, deflect), 'leviathan.pass': c(1, pass), 'leviathan.strain': c(1, strain), 'leviathan.rend': c(1, r => [rend(r)[0], rend(r)[0]], 'leviathan-wide'),
  'leviathan.roll': c(1, roll, 'leviathan-wide'), 'leviathan.close': c(1, close, 'leviathan-wide'),
};
