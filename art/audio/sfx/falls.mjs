import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain, swell } from './bosses.mjs';
import { bubbles, lift } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k;
const between = (from, to, lead = 0.05, tail = 0.05) => t => ease((t - from) / lead) * (1 - ease((t - to + tail) / tail));
const crack = (p, r, at, gain, { lo = 1400, hi = 11000, tau = 0.0012, pan = 0, body = 180 } = {}) => {
  for (const side of [-1, 1]) {
    p.hiss(t => (1 - exp(t, 0.0001)) * (0.8 * exp(t, tau) + 0.2 * exp(t, tau * 5)), [['hp', lo, 0.5], ['lp', hi, 0.6]], { gain: gain * 1.3, at, len: tau * 26, pan: pan + side * 0.55 });
    p.metal(14, lo * 0.6, hi * 0.8, 0.03, { gain: gain * 0.5, at, len: 0.3, pan: pan + side * 0.6 });
  }
  if (body) p.tone(fall(body, body * 0.36, 0.022), pop(0.06), { gain: gain * 0.7, at, len: 0.4, pan, wave: 2 });
};
const slap = (p, r, at, gain, pan, { dark = 260, size = 1 } = {}) => {
  p.hiss(t => (1 - exp(t, 0.0006)) * (0.75 * exp(t, 0.012) + 0.25 * exp(t, 0.06 * size)), [['hp', dark, 0.6], ['lp', 10500, 0.6]], { gain: 1.5 * gain, at, len: 0.5, wide: Math.abs(pan) < 0.1, pan });
  p.hiss(t => hump(0.05 * size, 0.17 * size)(t), [['hp', 1500, 0.6], ['lp', 10500, 0.6]], { gain: 0.8 * gain, at: at + 0.02, len: 1.4 * size, wide: Math.abs(pan) < 0.1, pan });
  p.hiss(t => hump(0.02, 0.13 * size)(t), [['hp', 170, 0.6], ['lp', 1300, 0.6]], { gain: 1.2 * gain, at, len: size, colour: 'pink', pan });
};
const weight = (p, at, gain, from = 120, to = 44, tau = 0.34) => p.tone(fall(from, to, 0.06), t => ease(t / 0.004) * (0.6 * exp(t, tau * 0.5) + 0.4 * exp(t, tau * 1.4)), { gain, at, wave: 2.4 });
const land = (p, r, at, gain, { from = 150, to = 42, tau = 0.5, knock = 1, dark = 420 } = {}) => {
  p.tone(fall(from, to, 0.035), t => ease(t / 0.0025) * (0.55 * exp(t, tau * 0.45) + 0.45 * exp(t, tau * 1.3)), { gain: gain * 0.34, at, wave: 1.6 });
  p.tone(fall(from * 2.2, to * 3.1, 0.03), t => ease(t / 0.002) * exp(t, tau * 0.42), { gain: gain * 0.42, at, wave: 1.4 });
  p.hiss(t => ease(t / 0.004) * exp(t, tau * 0.5), [['hp', 90, 0.6], ['lp', dark * 1.6, 0.6]], { gain: gain * 0.75, at, colour: 'pink', wide: true });
  if (knock) p.hiss(t => (1 - exp(t, 0.0002)) * exp(t, 0.0035), [['hp', 300, 0.5], ['lp', 7500, 0.6]], { gain: gain * 0.9 * knock, at, len: 0.05 });
};
const edge = (p, r, gain, lo, hi, tau) => {
  p.hiss(t => (1 - exp(t, 0.0002)) * (0.75 * exp(t, tau) + 0.25 * exp(t, tau * 6)), [['hp', lo, 0.5], ['lp', hi, 0.6]], { gain, len: tau * 34, wide: true });
};
const clear = p => p.eq(['pk', 1900, 0.45, -5]);

function engines(r) {
  const p = new Patch(2.2, r, 2), end = 2.1, flap = grain(r, 23, 0.1);
  for (const [from, stop, pan] of [[64, 0.8, -0.65], [71, 1.5, 0.6], [57, 2.05, -0.1]]) {
    const turn = t => from * (1 - 0.66 * ease((t - stop + 0.75) / 0.75)), miss = grain(r, 13, 0), on = between(0, stop, 0.04, 0.1);
    let phase = 0;
    const beat = t => { phase += turn(t) / 48000; return exp((phase % 1) / turn(t), 0.006); };
    p.hiss(t => beat(t) * on(t) * (miss(t) > 0.3 ? 1 : 0.2), [['hp', 90, 0.6], ['pk', 380, 0.7, 5], ['lp', 1900, 0.6]], { gain: 1.5, pan });
    p.tone(t => turn(t), t => on(t) * (miss(t) > 0.3 ? 1 : 0.5), { gain: 0.9, pan, wave: 3 });
  }
  p.hiss(t => swell(end, 1.4, 0.03)(t) * flap(t), [['hp', 160, 0.6], ['pk', 620, 0.7, 4], ['lp', 2600, 0.6]], { gain: 1.1, wide: true, colour: 'pink' });
  creak(p, r, 1.25, 0.8, 18, 46, 1.1, 0.3);
  p.drive(1.3).room('field', 0.12).eq(['hp', 68, 0.7], ['hs', 3000, 0.7, -1]);
  lift(p.c, t => -19 + 3 * (t / end), 0.2);
  return p.out(0.1);
}
const plank = (p, r, at, gain, pan, k = 1, fibres = 26) => {
  for (const [late, g] of [[0, 1], [0.011 * j(r, 0.3), 0.7], [0.029 * j(r, 0.3), 0.5]]) {
    p.hiss(t => (1 - exp(t, 0.0001)) * (0.75 * exp(t, 0.0014) + 0.25 * exp(t, 0.009)), [['hp', 1000 * k, 0.5], ['lp', 11000, 0.6]], { gain: 2.2 * g * gain, at: at + late, len: 0.09, pan });
    p.ring([[205, 0.34, 0.03], [432, 0.5, 0.024], [768, 0.5, 0.018], [1190, 0.46, 0.012], [1870, 0.36, 0.008], [2740, 0.26, 0.005]].map(([f, q, tau]) => [f * k * j(r, 0.09), q, tau, r() * TAU]), { gain: 1.5 * g * gain, at: at + late, len: 0.25, pan });
  }
  for (let i = 0; i < fibres; i++) {
    const late = 0.03 + 0.3 * r() ** 2, f = (1300 + 3600 * r() ** 1.5) * k, g = gain * (0.25 + 0.6 * r()) * exp(late, 0.2);
    p.hiss(pop(0.0008, 0.0001), [['hp', 1800, 0.6]], { gain: 1.1 * g, at: at + late, len: 0.012, pan: pan + r.bi() * 0.4 });
    p.ring([[f, 0.5, 0.0045], [f * 1.63, 0.36, 0.003], [f * 0.44, 0.4, 0.008]], { gain: 1.2 * g, at: at + late, len: 0.06, pan: pan + r.bi() * 0.4 });
  }
};
const rip = (p, r, at, len, gain, from, to, pan) => {
  for (let t = 0; t < len; t += j(r, 0.35) / (from + (to - from) * Math.sin(Math.PI * t / len))) {
    const f = 620 + 900 * r() + 700 * t / len, g = gain * (0.35 + 0.65 * r()) * (1 - 0.6 * t / len);
    p.hiss(pop(0.001, 0.0001), [['hp', 1100, 0.6], ['lp', 10000, 0.6]], { gain: 1.3 * g, at: at + t, len: 0.015, pan: pan + r.bi() * 0.5 });
    p.ring([[f, 0.5, 0.009], [f * 1.7, 0.42, 0.006], [f * 2.9, 0.28, 0.0035]], { gain: g, at: at + t, len: 0.09, pan: pan + r.bi() * 0.5 });
  }
};
const lash = (p, r, at, gain, pan, f = 230) => {
  p.hiss(pop(0.0011, 0.0001), [['hp', 2300, 0.6]], { gain: 2.6 * gain, at, len: 0.02, pan });
  p.tone(t => 780 + 6900 * exp(t, 0.016), t => ease(t / 0.0008) * exp(t, 0.028), { gain: 0.8 * gain, at, len: 0.2, pan });
  for (let m = 1; m < 12; m++) {
    const q = f * m * Math.sqrt(1 + 0.0016 * m * m), flat = 0.11 + 0.02 * r();
    p.tone(t => q * (1 - flat + (0.34 + flat) * exp(t, 0.035)), t => ease(t / 0.0012) * exp(t, 0.24 / m ** 0.45), { gain: 0.62 * gain / m ** 0.55, at, len: 0.8, pan: pan * (1 - 0.05 * m) });
  }
  p.hiss(hump(0.075, 0.03), null, { gain: 1.1 * gain, at: at + 0.05, len: 0.25, pan: -pan * 0.4, sweep: ['bp', t => 900 + 5200 * ease(t / 0.09), 0.5] });
  p.hiss(pop(0.0016, 0.0001), [['hp', 1500, 0.6]], { gain: 2 * gain, at: at + 0.135, len: 0.03, pan: -pan * 0.6 });
  p.ring([[610, 0.5, 0.014], [1040, 0.4, 0.009], [1720, 0.3, 0.006]], { gain: 0.9 * gain, at: at + 0.135, len: 0.1, pan: -pan * 0.6 });
};
function spar(r) {
  const p = new Patch(0.95, r, 2);
  plank(p, r, 0.0001, 1.3, -0.15, 0.9, 34);
  plank(p, r, 0.047, 0.8, 0.35, 1.2, 22);
  rip(p, r, 0.06, 0.2, 0.7, 60, 190, 0.1);
  plank(p, r, 0.21, 0.5, -0.4, 1.35, 12);
  p.drive(1.3).room('field', 0.12).eq(['hp', 90, 0.7], ['pk', 420, 0.7, -3], ['hs', 1500, 0.7, 5]);
  land(p, r, 0.0001, 0.6, { from: 135, to: 52, tau: 0.26, knock: 0 });
  return p.out(0.35);
}
function rigging(r) {
  const p = new Patch(1, r, 2);
  lash(p, r, 0.0001, 1, -0.35, 214);
  lash(p, r, 0.052, 0.7, 0.4, 287);
  plank(p, r, 0.19, 0.5, 0.2, 1.3, 10);
  p.drive(1.2).room('field', 0.12).eq(['hp', 130, 0.7]);
  land(p, r, 0.0001, 0.22, { from: 130, to: 58, tau: 0.2, knock: 0 });
  return p.out(0.3);
}
function plunge(r) {
  const p = new Patch(2, r, 2), seethe = grain(r, 34, 0.25), slow = grain(r, 7, 0.4);
  slap(p, r, 0.0001, 1.1, 0, { size: 0.9, dark: 190 });
  p.hiss(t => ease(t / 0.02) * exp(t, 0.16), [['hp', 70, 0.6], ['lp', 700, 0.6]], { gain: 2.2, colour: 'pink', wide: true, len: 1 });
  for (const [at, from, to, len, pan] of [[0.13, 62, 170, 0.2, 0], [0.31, 96, 260, 0.13, 0.4], [0.44, 120, 330, 0.1, -0.4]])
    p.tone(t => from * (to / from) ** Math.min(1.2, t / len), t => ease(t / 0.035) * exp(Math.max(0, t - len * 0.6), len * 0.35), { gain: 1.1, at, len: len * 3, pan, wave: 1.3 });
  p.hiss(t => ease(t / 0.18) * exp(Math.max(0, t - 0.2), 0.42) * seethe(t) * slow(t), [['hp', 900, 0.6], ['pk', 2600, 0.6, 3], ['lp', 8500, 0.6]], { gain: 1.7, at: 0.12, wide: true });
  for (let i = 0; i < 90; i++) {
    const f = 420 + 2300 * r() ** 1.6, tau = 0.006 + 0.012 * r();
    p.tone(t => f * (1 + 9 * t), pop(tau, 0.001), { gain: 0.42 * (0.3 + r()), at: 0.16 + 1.25 * r() ** 1.5, len: tau * 8, pan: r.bi() * 0.85 });
  }
  bubbles(p, r, 24, { at: 0.2, spread: 1.2, lo: 150, hi: 620, gain: 0.26 });
  p.drive(1.3).room('field', 0.12).eq(['hp', 40, 0.7]);
  land(p, r, 0.0001, 0.8, { from: 118, to: 38, tau: 0.46, knock: 0.3, dark: 300 });
  return p.out(0.6);
}
const creak = (p, r, at, len, from, to, gain, pan) => {
  for (let t = 0; t < len; t += (1 / (from * (to / from) ** (t / len))) * j(r, 0.18)) {
    const k = 1 + 0.35 * t / len;
    p.ring([[318 * k, 0.5, 0.012], [507 * k, 0.5, 0.01], [842 * k, 0.4, 0.007], [1390 * k, 0.26, 0.005]], { gain: gain * Math.sin(Math.PI * Math.min(1, (t + 0.02) / len)) ** 0.7 * j(r, 0.3), at: at + t, len: 0.08, pan });
  }
};
function fabric(r) {
  const p = new Patch(2.9, r, 2);
  for (const [at, gain, pan, k, fibres] of [[0.0001, 2.4, -0.1, 0.72, 44], [0.024, 1.7, 0.35, 0.95, 30], [0.058, 1.4, -0.4, 1.15, 30]]) plank(p, r, at, gain, pan, k, fibres);
  rip(p, r, 0.07, 0.62, 1.5, 46, 210, 0);
  creak(p, r, 0.12, 0.55, 60, 24, 1.2, -0.3);
  for (const [at, gain, pan, f] of [[0.17, 0.95, -0.65, 188], [0.39, 0.85, 0.65, 246], [0.72, 0.6, -0.3, 305]]) lash(p, r, at, gain, pan, f);
  for (const [at, gain, pan, k] of [[0.31, 1.5, 0.5, 0.85], [0.56, 1.2, -0.55, 1], [0.84, 0.8, 0.3, 1.2]]) plank(p, r, at, gain, pan, k, 22);
  for (let i = 0; i < 26; i++) {
    const u = i / 26, at = 0.7 + 1.5 * u ** 1.15 + 0.05 * r(), k = 0.8 + 1.1 * r(), g = 0.62 * exp(at - 0.7, 0.75) * (0.4 + 0.6 * r()), pan = r.bi() * 0.9;
    p.ring([[487 * k, 0.5, 0.022], [795 * k, 0.45, 0.016], [1330 * k, 0.34, 0.01], [2210 * k, 0.2, 0.006]], { gain: g, at, len: 0.18, pan });
    p.hiss(pop(0.001, 0.0001), [['hp', 1400, 0.6]], { gain: g, at, len: 0.015, pan });
  }
  p.drive(1.35).room('field', 0.12).eq(['hp', 60, 0.7], ['pk', 420, 0.7, -3], ['hs', 1500, 0.7, 5]);
  lift(p.c, t => (t < 0.5 ? -9 - 4 * t : -11 - 7.5 * (t - 0.5)), 0.12);
  land(p, r, 0.0001, 0.8, { from: 150, to: 44, tau: 0.5, knock: 0.6 });
  land(p, r, 0.31, 0.3, { from: 128, to: 50, tau: 0.26, knock: 0.4 });
  return p.out(0.5);
}

function furnace(r) {
  const p = new Patch(2.25, r, 2), end = 2.15, up = t => 0.12 + 0.88 * ease(t / end) ** 1.5;
  p.hiss(t => up(t), [['hp', 34, 0.6]], { gain: 3, colour: 'brown', wide: true, sweep: ['lp', glide(90, 420, end, 1.5), 0.2] });
  for (const [f, g, pan] of [[41, 1, 0], [61.5, 0.7, -0.3], [82.6, 0.5, 0.3]]) p.tone(t => f * (1 + 0.32 * ease(t / end) ** 1.6), up, { gain: 0.8 * g, pan, wave: 1.4 });
  p.hiss(t => ease((t - 0.3) / 1.7) ** 1.6, null, { gain: 1.5, colour: 'pink', wide: true, sweep: ['bp', glide(260, 1500, end, 1.6), 0.25] });
  p.hiss(t => ease((t - 0.7) / 1.45) ** 2, null, { gain: 0.5, wide: true, sweep: ['bp', glide(1800, 5200, end, 1.4), 0.12] });
  p.drive(1.2);
  p.room('hall', 0.1).eq(['hp', 32, 0.7]);
  lift(p.c, t => -25 + 11.5 * ease(t / end) ** 1.1, 0.25);
  return p.out(0.05);
}
function crucible(r) {
  const p = new Patch(4.6, r, 2), fallAt = 1.3, wash = grain(r, 5, 0.6), boil = grain(r, 8, 0.4);
  p.hiss(t => ease(t / 0.012) * (0.5 * exp(t, 0.28) + 0.5 * exp(t, 0.95)), [['hp', 60, 0.6]], { gain: 3.6, wide: true, colour: 'pink', sweep: ['lp', t => 380 + 3000 * exp(t, 0.34), 0.1] });
  p.hiss(t => ease(t / 0.03) * exp(t, 0.55), null, { gain: 1.2, wide: true, sweep: ['bp', t => 2400 + 3600 * exp(t, 0.5), 0.12] });
  p.hiss(t => ease(t / 0.02) * exp(t, 0.8), [['hp', 34, 0.6], ['lp', 170, 0.6]], { gain: 2.8, wide: true, colour: 'brown' });
  p.hiss(t => ease(t / 0.28) * exp(Math.max(0, t - 0.4), 1.05) * wash(t), null, { gain: 2.4, at: fallAt + 0.04, wide: true, sweep: ['bp', glide(5200, 2600, 2.6), 0.1] });
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.6), 0.9) * boil(t), [['hp', 60, 0.6], ['pk', 210, 0.7, 4], ['lp', 900, 0.6]], { gain: 2.6, at: fallAt + 0.08, wide: true, colour: 'pink' });
  clear(p).drive(1.25);
  p.room('hall', 0.14).eq(['hp', 34, 0.7], ['hs', 4200, 0.7, -4]);
  lift(p.c, t => (t < fallAt - 0.1 ? -8.5 - 5 * t : -13 - 3.6 * (t - fallAt)), 0.2);
  land(p, r, 0.0001, 0.95, { from: 120, to: 33, tau: 0.95, dark: 300 });
  land(p, r, fallAt, 0.5, { from: 96, to: 36, tau: 0.7, knock: 0.35, dark: 260 });
  return p.out(0.7);
}

const winding = (p, r, at, len, from, to, base, gain, pan) => {
  let turn = 0, tooth = -1;
  for (let t = 0; t < len; t += 0.0005) {
    turn += from * (to / from) ** (t / len) * 0.0005;
    if (Math.floor(turn) === tooth) continue;
    tooth = Math.floor(turn);
    const k = base * j(r, 0.05) * (tooth % 3 ? 1 : 0.84);
    p.ring([[k, 0.5, 0.012], [k * 1.62, 0.45, 0.009], [k * 2.7, 0.3, 0.006]], { gain: gain * j(r, 0.25), at: at + t, len: 0.08, pan });
    p.hiss(pop(0.0007, 0.0001), [['hp', 1500, 0.6]], { gain, at: at + t, len: 0.02, pan });
  }
};
const block = (p, r, at, gain, pan, k = 1) => {
  p.hiss(t => (1 - exp(t, 0.0008)) * (0.7 * exp(t, 0.012) + 0.3 * exp(t, 0.05)), [['hp', 240 * k, 0.6], ['pk', 900 * k, 0.8, 5], ['lp', 6200, 0.6]], { gain: 1.4 * gain, at, len: 0.35, pan });
  p.ring([[287, 0.5, 0.03], [466, 0.5, 0.025], [791, 0.4, 0.018], [1310, 0.36, 0.012], [2240, 0.24, 0.008]].map(([f, g, tau]) => [f * k * j(r, 0.06), g, tau, r() * TAU]), { gain, at, len: 0.25, pan });
};
function escapement(r) {
  const p = new Patch(2.1, r, 2), end = 2, up = swell(end, 1.4, 0.03), drag = grain(r, 21, 0.25);
  for (const [i, f] of [73.4, 77.8, 110, 155.6, 220].entries()) p.fm(glide(f * 0.94, f * 1.2, end, 2), 1.38, t => 0.4 + 1.6 * (t / end) ** 2, t => up(t) * (0.7 + 0.3 * drag(t)), { gain: 0.5 / (1 + 0.3 * i), pan: (i - 2) * 0.3 });
  p.hiss(t => up(t) * drag(t), null, { gain: 1.5, wide: true, colour: 'pink', sweep: ['bp', glide(140, 560, end, 1.5), 0.3] });
  winding(p, r, 0.3, end - 0.3, 5, 26, 520, 0.7, -0.35);
  p.drive(1.25);
  p.room('hall', 0.16).eq(['hp', 42, 0.7], ['hs', 2600, 0.7, -5]);
  lift(p.c, t => -21 + 5 * (t / end), 0.2);
  return p.out(0.1);
}
function pier(r) {
  const p = new Patch(1.5, r, 2), crumble = grain(r, 31, 0.1);
  for (const [f, g, tau, pan] of [[61, 0.6, 0.42, 0], [92.5, 0.5, 0.36, -0.3], [138, 0.44, 0.3, 0.3], [207, 0.34, 0.2, -0.2], [331, 0.24, 0.13, 0.2], [540, 0.14, 0.07, 0]]) p.ring([[f * j(r, 0.02), g, tau, r() * TAU], [f * 1.013, g * 0.7, tau, r() * TAU]], { gain: 1.5, pan });
  p.hiss(t => ease(t / 0.008) * exp(t, 0.16) * crumble(t), [['hp', 80, 0.6], ['pk', 320, 0.7, 5], ['lp', 1300, 0.6]], { gain: 2, colour: 'pink', wide: true, len: 0.9 });
  block(p, r, 0.0001, 1.2, 0, 0.5);
  p.drive(1.25);
  p.room('hall', 0.18).eq(['hp', 56, 0.7], ['hs', 2400, 0.7, 1]);
  land(p, r, 0.0001, 1, { from: 125, to: 46, tau: 0.45, knock: 0 });
  edge(p, r, 1, 900, 8000, 0.005);
  p.ring([[1210, 0.4, 0.1], [1630, 0.34, 0.08], [2480, 0.26, 0.06], [3390, 0.18, 0.04]].map(([f, g, tau]) => [f * j(r, 0.04), g, tau, r() * TAU]), { gain: 0.5 });
  return p.out(0.6);
}
const shard = (p, r, at, gain, pan, k, len) => {
  const spin = 15 + 5 * r(), side = pan > 0 ? 1 : -1;
  crack(p, r, at, 0.9 * gain, { lo: 1500, hi: 11000, pan, body: 0 });
  for (const [f, g, q] of [[466, 0.5, 1], [1012, 0.5, 0.8], [1693, 0.42, 0.6], [2571, 0.32, 0.42], [3890, 0.2, 0.28]])
    p.tone(t => f * k * (1 - 0.05 * t / len), t => ease(t / 0.0015) * exp(t, len * 0.42 * q) * (0.55 + 0.45 * Math.cos(TAU * (spin * t - 0.22 * spin * t * t / len))), { gain: 0.78 * g * gain, at, len: len * 1.5, pan: side * Math.min(1, Math.abs(pan) + 0.25) });
};
function mainspring(r) {
  const p = new Patch(4.6, r, 2), grit = grain(r, 37, 0), churn = grain(r, 14, 0.2);
  crack(p, r, 0.0001, 2.2, { lo: 1000, hi: 11500, body: 180 });
  for (const [f, g, pan] of [[392, 0.5, 0], [396, 0.4, -0.5], [847, 0.5, 0.5], [1418, 0.46, -0.3], [2150, 0.36, 0.3], [3260, 0.26, 0]])
    p.tone(f, t => ease(t / 0.001) * exp(t, 0.4) * (1 - ease((t - 0.13) / 0.02)), { gain: 1.6 * g, len: 0.16, pan });
  for (const [at, gain, pan, k, len] of [[0.14, 1.5, 0.05, 0.84, 0.9], [0.2, 1.2, 0.6, 1.02, 0.8], [0.28, 1.2, -0.6, 0.93, 0.95], [0.38, 1.1, 0.85, 1.17, 0.75], [0.45, 1.1, -0.85, 1.09, 0.8], [0.6, 1.2, -0.1, 0.76, 0.95]]) shard(p, r, at, gain, pan, k, len);
  winding(p, r, 0.08, 1.2, 44, 7, 620, 0.35, -0.3);
  for (const [at, pan, gain, k] of [[0.14, 0.5, 0.8, 0.62], [0.3, -0.5, 0.9, 0.55], [0.5, 0.1, 1.1, 0.48]]) block(p, r, at, 1.3 * gain, pan, k);
  p.hiss(t => ease(t / 0.05) * (1 - ease((t - 1) / 0.5)) * grit(t), [['hp', 260, 0.6], ['pk', 1400, 0.6, 4], ['lp', 5200, 0.6]], { gain: 0.8, at: 0.02, len: 1.6, wide: true });
  for (const [at, gain, pan, k] of [[0.78, 0.9, 0.2, 1.1], [0.97, 1, -0.6, 0.9], [1.13, 1, 0.65, 0.98], [1.3, 1.1, -0.35, 0.8]]) {
    block(p, r, at, 1.2 * gain, pan, k);
    p.ring([[430, 0.5, 0.09], [905, 0.45, 0.07], [1520, 0.36, 0.05], [2380, 0.24, 0.03]].map(([f, g, tau]) => [f * k * j(r, 0.03), g, tau, r() * TAU]), { gain: 0.9 * gain, at, len: 0.6, pan });
    slap(p, r, at + 0.012, 0.6 * gain, pan, { size: 0.45, dark: 260 });
  }
  crack(p, r, 1.6, 1.5, { lo: 700, hi: 9500, tau: 0.003, body: 130 });
  block(p, r, 1.6, 2, -0.2, 0.7);
  block(p, r, 1.64, 1.4, 0.3, 0.85);
  for (const [m, g, tau, pan] of [[1, 0.5, 0.9, 0], [1.19, 0.5, 0.8, -0.4], [2.02, 0.5, 0.6, 0.4], [2.97, 0.42, 0.42, -0.2], [4.3, 0.3, 0.26, 0.3], [6.4, 0.2, 0.14, -0.5]]) p.ring([[220 * m, g, tau, r() * TAU], [222.6 * m, g * 0.8, tau, r() * TAU]], { gain: 0.9, at: 1.6, pan });
  slap(p, r, 1.61, 1.3, 0, { size: 1.2, dark: 200 });
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.3), 0.6) * churn(t), [['hp', 240, 0.6], ['lp', 3600, 0.6]], { gain: 1.2, at: 1.7, wide: true });
  for (const [at, pan, gain] of [[2.02, 0.5, 0.5], [2.55, -0.5, 0.4]]) block(p, r, at, gain, pan, 0.7);
  bubbles(p, r, 26, { at: 1.8, spread: 1.6, lo: 260, hi: 800, gain: 0.2 });
  for (const [i, at] of [1.98, 2.2, 2.46, 2.78, 3.2].entries()) {
    clank(p, r, at, 0.9, i % 2 ? 1420 : 1680, 0.02);
    p.hiss(pop(0.0012, 0.0001), [['hp', 1600, 0.6]], { gain: 1, at, len: 0.03, pan: i % 2 ? 0.2 : -0.2 });
  }
  p.drive(1.25);
  p.room('hall', 0.14).eq(['hp', 44, 0.7], ['hs', 4800, 0.7, -3]);
  lift(p.c, t => (t < 0.6 ? -9.5 - 5 * t : t < 1.42 ? -12.5 - 1.5 * (t - 0.6) : t < 1.54 ? -19 : -11.5 - 6 * (t - 1.6)), 0.12);
  land(p, r, 0.0001, 0.85, { from: 145, to: 43, tau: 0.6 });
  land(p, r, 0.3, 0.36, { from: 110, to: 46, tau: 0.32, knock: 0.5 });
  land(p, r, 0.5, 0.44, { from: 105, to: 42, tau: 0.38, knock: 0.5 });
  for (const [at, gain] of [[0.97, 0.24], [1.3, 0.3]]) land(p, r, at, gain, { from: 112, to: 46, tau: 0.22, knock: 0.3 });
  land(p, r, 1.6, 0.7, { from: 130, to: 38, tau: 0.7 });
  return p.out(0.7);
}

const arc = (p, r, at, len, gain, pan) => {
  const jump = grain(r, 240, 0);
  p.hiss(t => ease(t / 0.002) * exp(t, len * 0.4) * jump(t) ** 2, [['hp', 1700, 0.6], ['pk', 4200, 0.8, 4], ['lp', 10500, 0.6]], { gain: 2 * gain, at, len, pan });
  p.tone(t => 116 * (1 + 0.02 * Math.sin(TAU * 31 * t)), t => ease(t / 0.004) * exp(t, len * 0.4) * (0.3 + 0.7 * jump(t)), { gain: 0.5 * gain, at, len, pan, wave: 9 });
};
function turbines(r) {
  const p = new Patch(2.1, r, 2), end = 2, shudder = grain(r, 17, 0.35);
  for (const [from, pan] of [[172, -0.6], [193, 0.6]]) for (const [m, g] of [[0.5, 0.6], [1, 0.5], [2.01, 0.18]])
    p.tone(t => from * m * (1 - 0.6 * ease(t / end)) * (1 + 0.03 * Math.sin(TAU * (4 + 5 * t) * t)), t => between(0, end, 0.04, 0.08)(t) * (0.62 + 0.38 * Math.sin(TAU * (7 + 3 * t) * t)), { gain: g * 0.8, pan, wave: 1.8 });
  p.hiss(t => swell(end, 1.3, 0.03)(t) * shudder(t), null, { gain: 1.9, wide: true, colour: 'pink', sweep: ['bp', glide(150, 700, end, 1.3), 0.2] });
  arc(p, r, 1.1, 0.3, 0.45, 0.5);
  p.drive(1.25);
  p.room('sky', 0.12).eq(['hp', 42, 0.7], ['hs', 3000, 0.7, -4]);
  lift(p.c, t => -20 + 3.5 * (t / end), 0.2);
  return p.out(0.1);
}
function wing(r) {
  const p = new Patch(0.9, r, 2);
  for (const [i, at] of [0.0001, 0.055, 0.1, 0.137, 0.168, 0.194, 0.216].entries()) {
    const k = 0.8 + 0.5 * r(), pan = (i % 2 ? 1 : -1) * 0.4, gain = i ? 0.75 : 1.5;
    p.hiss(pop(0.0012, 0.0001), [['hp', 1500, 0.6]], { gain: 1.6 * gain, at, len: 0.02, pan });
    p.ring([[690, 0.5, 0.03], [1310, 0.5, 0.024], [2260, 0.42, 0.016], [3710, 0.28, 0.01]].map(([f, g, tau]) => [f * k * j(r, 0.04), g, tau, r() * TAU]), { gain, at, len: 0.25, pan });
  }
  p.ring([[139, 0.5, 0.2], [226, 0.44, 0.16], [371, 0.36, 0.12], [640, 0.26, 0.08]].map(([f, g, tau]) => [f * j(r, 0.04), g, tau, r() * TAU]), { gain: 0.9 });
  p.drive(1.25);
  p.room('sky', 0.14).eq(['hp', 70, 0.7]);
  land(p, r, 0.0001, 0.7, { from: 150, to: 50, tau: 0.3, knock: 0 });
  return p.out(0.35);
}
function shear(r) {
  const p = new Patch(2.1, r, 2), snap = 0.8, teeth = grain(r, 62, 0), jag = grain(r, 21, 0.3), flap = grain(r, 13, 0.25), pull = t => ease(t / 0.05) * (0.5 + 0.5 * ease(t / snap)) * (1 - ease((t - snap) / 0.03));
  for (const [m, gain, pan] of [[1, 2.4, 0], [1.62, 2, -0.4], [2.7, 1.5, 0.4]])
    p.hiss(t => pull(t) * teeth(t * (1 + 0.5 * t) + m) ** 1.6 * jag(t), null, { gain, len: snap + 0.1, pan, sweep: ['bp', t => m * (640 + 1150 * (t / snap) ** 1.4) * (1 + 0.16 * (teeth(t) - 0.5)), 0.8] });
  for (const [m, pan] of [[1, -0.3], [1.34, 0.3], [2.21, 0]])
    p.tone(t => m * (330 + 460 * (t / snap) ** 1.5) * (1 + 0.09 * (teeth(t) - 0.5)), t => pull(t) * teeth(t * 1.3 + m) * jag(t), { gain: 0.5, len: snap + 0.1, pan, wave: 5 });
  for (let t = 0, rate = 14; t < snap; t += j(r, 0.25) / rate, rate = 14 + 72 * (t / snap) ** 1.6) {
    const f = 1500 + 2300 * r(), g = 0.6 + 0.6 * r(), pan = r.bi() * 0.6;
    p.hiss(pop(0.0009, 0.0001), [['hp', 2200, 0.6]], { gain: 1.4 * g, at: t + 0.0001, len: 0.014, pan });
    p.ring([[f, 0.5, 0.011], [f * 1.52, 0.4, 0.007], [f * 0.37, 0.5, 0.016]], { gain: g, at: t + 0.0001, len: 0.12, pan });
  }
  crack(p, r, snap, 2.6, { lo: 900, hi: 11000, tau: 0.002, body: 0 });
  p.metal(26, 480, 5200, 0.17, { gain: 1.5, at: snap });
  p.ring([[118, 0.5, 0.3], [187, 0.5, 0.25], [301, 0.46, 0.18], [522, 0.4, 0.12], [905, 0.3, 0.08]].map(([f, g, tau]) => [f * j(r, 0.04), g, tau, r() * TAU]), { gain: 1.6, at: snap, len: 1.1 });
  const gale = t => ease(t / 0.07) * exp(Math.max(0, t - 0.14), 0.36);
  p.hiss(t => gale(t) * flap(t), null, { gain: 3.2, at: snap + 0.03, wide: true, colour: 'pink', sweep: ['bp', t => 480 + 1500 * hump(0.12, 0.35)(t), 0.4] });
  p.hiss(t => gale(t) * flap(t + 3), [['hp', 2200, 0.6], ['lp', 9000, 0.6]], { gain: 1, at: snap + 0.03, wide: true });
  p.drive(1.35).room('sky', 0.13).eq(['hp', 60, 0.7], ['hs', 6000, 0.7, -2]);
  lift(p.c, t => (t < snap - 0.04 ? -14.5 + 5 * (t / snap) : -8.5 - 9 * (t - snap)), 0.1);
  land(p, r, snap, 0.8, { from: 160, to: 45, tau: 0.42 });
  return p.out(0.5);
}
function thunderhead(r) {
  const p = new Patch(4.6, r, 2), sheet = grain(r, 51, 0), gust = grain(r, 6, 0.35), roll = grain(r, 9, 0.12), rain = grain(r, 70, 0.3);
  crack(p, r, 0.0001, 1.7, { lo: 800, hi: 10500, tau: 0.002, body: 0 });
  p.metal(20, 420, 4200, 0.13, { gain: 1.1, at: 0.0001 });
  p.hiss(t => ease(t / 0.05) * (1 - ease((t - 0.42) / 0.26)) * gust(t * 2), null, { gain: 3, len: 0.75, wide: true, colour: 'pink', sweep: ['bp', t => 1500 - 900 * ease(t / 0.7), 0.5] });
  for (const [side, from, beat] of [[-1, 1080, 15], [1, 890, 12]]) for (const [m, g] of [[1, 0.5], [2.02, 0.26], [3.05, 0.14]])
    p.tone(t => m * from * (0.24 + 0.76 * exp(t, 0.36)), t => ease(t / 0.06) * (1 - ease((t - 0.3) / 0.42)) * (0.55 + 0.45 * Math.sin(TAU * (beat * t - 4 * t * t))), { gain: 1.1 * g, at: 0.02, len: 0.76, pan: side * 0.8, wave: 1.5 });
  const bolt = 1.05;
  for (const [at, gain, pan] of [[bolt, 2.2, 0], [bolt + 0.07, 1.4, -0.5], [bolt + 0.16, 1, 0.55], [bolt + 0.3, 0.6, -0.3]]) crack(p, r, at, gain, { lo: 900, hi: 11500, tau: 0.0018, pan, body: at === bolt ? 150 : 0 });
  p.hiss(t => ease(t / 0.004) * exp(t, 0.16) * sheet(t), [['hp', 900, 0.6], ['lp', 10500, 0.6]], { gain: 2.6, at: bolt, len: 0.9, wide: true });
  for (const [at, len, pan, top, gain] of [[bolt + 0.02, 1.3, -0.5, 3200, 3.6], [bolt + 0.35, 1.6, 0.45, 2100, 3], [bolt + 1.05, 1.8, -0.1, 1100, 1.5]])
    p.hiss(t => ease(t / 0.06) * exp(t, len * 0.36) * roll(t), null, { gain, at, len, pan, colour: 'pink', sweep: ['lp', glide(top, 420, len), 0.12] });
  p.hiss(t => ease(t / 0.6) * exp(Math.max(0, t - 0.9), 0.9) * rain(t), [['hp', 2400, 0.6], ['lp', 9500, 0.6]], { gain: 0.8, at: bolt + 0.2, wide: true });
  p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 0.9), 0.8) * gust(t), null, { gain: 1, at: bolt + 0.35, wide: true, sweep: ['bp', t => 900 + 700 * gust(t + 3), 0.5] });
  weight(p, bolt, 2.1, 120, 40, 0.6);
  const fire = grain(r, 15, 0.35), burn = t => ease((t - 0.03) / 0.16) * exp(Math.max(0, t - 0.4), 0.42) * fire(t);
  p.hiss(burn, null, { gain: 4.6, at: bolt, colour: 'pink', wide: true, sweep: ['bp', t => 170 + 720 * hump(0.26, 0.6)(t), 0.2] });
  p.hiss(burn, [['hp', 46, 0.6], ['lp', 190, 0.6]], { gain: 4.4, at: bolt + 0.02, colour: 'brown', wide: true });
  for (const [at, pan] of [[bolt + 0.3, -0.5], [bolt + 0.5, 0.5]]) {
    weight(p, at, 1.7, 128, 46, 0.24);
    p.hiss(t => ease(t / 0.02) * exp(t, 0.17), [['hp', 80, 0.6], ['lp', 850, 0.6]], { gain: 2.4, at, len: 0.8, pan, colour: 'pink' });
  }
  clear(p).drive(1.25);
  p.room('sky', 0.14).eq(['hp', 44, 0.7], ['hs', 4200, 0.7, -6]);
  lift(p.c, t => (t < 0.7 ? -10.5 - 9 * t : t < bolt - 0.03 ? -36 : -7.6 - 4.8 * (t - bolt)), 0.08);
  land(p, r, 0.0001, 0.62, { from: 150, to: 46, tau: 0.3 });
  land(p, r, bolt, 1.05, { from: 130, to: 37, tau: 0.75 });
  p.hiss(t => ease(t / 0.0015) * (0.6 * exp(t, 0.05) + 0.4 * exp(t, 0.3)) * sheet(t), [['hp', 1100, 0.5], ['lp', 9500, 0.6]], { gain: 1.9, at: bolt, len: 1.4, wide: true });
  for (const [at, gain, pan] of [[bolt, 0.5, 0], [bolt + 0.07, 0.7, -0.5], [bolt + 0.17, 0.65, 0.55], [bolt + 0.31, 0.5, -0.3]]) crack(p, r, at, gain, { lo: 900, hi: 11000, tau: 0.003, pan, body: 0 });
  p.drive(1.9);
  return p.out(0.8);
}

const pane = (p, r, at, gain, pan, base = 2100, tau = 0.05) => {
  p.hiss(pop(0.0009, 0.0001), [['hp', 1900, 0.6]], { gain: 1.2 * gain, at, len: 0.03, pan });
  p.ring([[base, 0.5, tau], [base * 1.71, 0.45, tau * 0.7], [base * 2.63, 0.36, tau * 0.45], [base * 3.9, 0.24, tau * 0.28]].map(([f, g, q]) => [f * j(r, 0.05), g, q, r() * TAU]), { gain, at, len: tau * 9, pan });
};
function mirrored(r) {
  const p = new Patch(2.75, r, 2), end = 2.65, up = t => ease(t / 0.5) * (0.75 + 0.25 * ease((t - 1.4) / 1.2));
  for (const [f, g, pan] of [[73.4, 0.6, 0], [74.3, 0.4, -0.6], [110.1, 0.4, 0.5], [146.8, 0.5, -0.3], [220.2, 0.3, 0.3]]) p.tone(t => f * (1 - 0.5 * ease((t - 0.2) / 2.2)), up, { gain: 0.8 * g, pan, wave: 1.3 });
  p.hiss(up, null, { gain: 1.1, wide: true, colour: 'brown', sweep: ['lp', glide(420, 90, end), 0.1] });
  p.drive(1.15);
  p.room('hall', 0.12).eq(['hp', 30, 0.7], ['lp', 900, 0.6]);
  lift(p.c, t => -20 - 5 * ease((t - 0.8) / 1.8), 0.25);
  for (const [i, at] of [1.35, 1.95, 2.35].entries()) {
    crack(p, r, at, 0.1 + 0.05 * i, { lo: 900, hi: 6500, tau: 0.002, pan: (i % 2 ? 1 : -1) * 0.3, body: 0 });
    for (const [m, g] of [[1, 0.5], [1.51, 0.3], [2.7, 0.14]]) p.tone(t => m * (420 + 700 * exp(t, 0.03)), pop(0.16, 0.002), { gain: (0.16 + 0.07 * i) * g, at, len: 0.9, pan: (i % 2 ? 1 : -1) * 0.3 });
  }
  return p.out(0.06);
}
function faraway(r) {
  const p = new Patch(1.9, r, 2), roll = grain(r, 9, 0.35);
  p.tone(fall(96, 39, 0.07), t => ease(t / 0.014) * (0.6 * exp(t, 0.3) + 0.4 * exp(t, 0.7)), { gain: 0.75, wave: 2.2 });
  p.tone(fall(210, 118, 0.06), t => ease(t / 0.012) * exp(t, 0.24), { gain: 0.8, wave: 1.6 });
  p.hiss(t => ease(t / 0.02) * exp(t, 0.42) * roll(t), [['hp', 80, 0.6], ['lp', 330, 0.6]], { gain: 2.4, colour: 'pink', wide: true });
  p.hiss(t => ease(t / 0.03) * exp(t, 0.2), [['hp', 120, 0.6], ['lp', 430, 0.7]], { gain: 0.8, colour: 'pink', wide: true });
  p.drive(1.3);
  p.room('hall', 0.2).eq(['hp', 46, 0.7], ['lp', 780, 0.7]);
  return p.out(0.7);
}
function lastShip(r) {
  const p = new Patch(6, r, 2), slip = grain(r, 47, 0), notes = [1174.7, 1318.5, 1480, 1760, 1975.5, 2349.3, 2637, 2960];
  crack(p, r, 0.0001, 2.2, { lo: 1300, hi: 11800, body: 200 });
  crack(p, r, 0.035, 1.3, { lo: 2200, hi: 11800, body: 0 });
  for (let i = 0; i < 60; i++) pane(p, r, 0.004 + 0.55 * r() ** 2, 0.7 * (0.4 + r()), r.bi() * 0.95, 1300 + 3200 * r(), 0.04 + 0.05 * r());
  p.hiss(t => ease(t / 0.004) * exp(t, 0.17), [['hp', 2300, 0.6], ['lp', 11500, 0.6]], { gain: 2.2, wide: true, len: 1.2 });
  p.hiss(t => ease(t / 0.03) * exp(Math.max(0, t - 0.2), 0.2) * slip(t), null, { gain: 1.7, at: 0.03, len: 1.2, wide: true, sweep: ['bp', glide(3600, 900, 0.8), 0.6] });
  for (const [f, pan, at, len] of [[340, -0.5, 0.3, 1.6], [255, 0.5, 0.75, 1.9]]) for (const [m, g] of [[1, 0.3], [2.76, 0.3], [5.4, 0.16]])
    p.tone(t => f * m * (1 - 0.12 * t / len), t => ease(t / 0.12) * exp(t, len * 0.35) * (0.4 + 0.6 * slip(t * 0.6)), { gain: g, at, len, pan, wave: 1.6 });
  for (let i = 0; i < 74; i++) {
    const u = i / 74, at = 0.4 + 4.6 * u ** 1.35, f = notes[Math.floor(r() * notes.length)] * (r() < 0.25 ? 2 : 1);
    p.ring([[f * j(r, 0.003), 0.5, 0.2 * (0.5 + r())], [f * 2.76, 0.2, 0.07], [f * 5.4, 0.08, 0.03]], { gain: 0.6 * exp(at, 2.4) * (0.35 + 0.65 * r()), at, len: 1, pan: r.bi() * 0.95 });
    p.hiss(pop(0.0006, 0.0001), [['hp', 3500, 0.6]], { gain: 0.4 * exp(at, 2.4), at, len: 0.02, pan: r.bi() * 0.9 });
  }
  p.drive(1.2).room('hall', 0.3).eq(['hp', 90, 0.7], ['hs', 4000, 0.7, -3.5]);
  lift(p.c, t => (t < 0.8 ? -10.5 - 7.5 * t : -16.5 - 2.6 * (t - 0.8)), 0.15);
  land(p, r, 0.0001, 0.9, { from: 135, to: 34, tau: 0.8, knock: 0.6 });
  return p.out(1.4);
}
const c = (make, bank) => ({ n: 1, make, bank });
export default {
  'vesper.fail': c(engines, 'vesper'), 'vesper.blow': c(spar, 'vesper'), 'vesper.wire': c(rigging, 'vesper'), 'vesper.plunge': c(plunge, 'vesper'), 'vesper.end': c(fabric, 'vesper'), 'aurelia.fail': c(furnace, 'aurelia'), 'aurelia.end': c(crucible, 'aurelia'),
  'crown.fail': c(escapement, 'crown-wide'), 'crown.blow': c(pier, 'crown-wide'), 'crown.end': c(mainspring, 'crown-wide'), 'halcyon.fail': c(turbines, 'halcyon-wide'), 'halcyon.blow': c(wing, 'halcyon-wide'), 'halcyon.shear': c(shear, 'halcyon-wide'), 'halcyon.end': c(thunderhead, 'halcyon-wide'),
  'sovereign.fail': c(mirrored, 'sovereign-wide'), 'sovereign.blow': c(faraway, 'sovereign-wide'), 'sovereign.end': c(lastShip, 'sovereign-wide'),
};
