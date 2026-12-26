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
function spar(r) {
  const p = new Patch(1.25, r, 2);
  timber(p, r, 0.0001, 2, -0.15, 0.46, 2.6);
  timber(p, r, 0.028, 1.2, 0.3, 0.62, 2);
  p.hiss(t => ease(t / 0.006) * exp(t, 0.1), [['hp', 120, 0.6], ['pk', 420, 0.7, 5], ['lp', 1500, 0.6]], { gain: 1.4, colour: 'pink', wide: true, len: 0.7 });
  for (const [at, gain, pan] of [[0.15, 0.55, 0.45], [0.27, 0.35, -0.4]]) timber(p, r, at, gain, pan, 0.8, 1.4);
  p.drive(1.25).room('field', 0.14).eq(['hp', 44, 0.7], ['hs', 2600, 0.7, 1]);
  land(p, r, 0.0001, 1.15, { from: 135, to: 50, tau: 0.42, knock: 0 });
  edge(p, r, 1.1, 700, 6500, 0.007);
  splinter(p, r, 0.03, 0.2, 0.5, 0.2);
  return p.out(0.5);
}
const timber = (p, r, at, gain, pan, k = 1, dry = 1) => {
  p.hiss(t => (1 - exp(t, 0.0003)) * (0.8 * exp(t, 0.005) + 0.2 * exp(t, 0.03)), [['hp', 420, 0.5], ['pk', 1250 * k, 0.8, 6], ['lp', 7000, 0.6]], { gain: 1.9 * gain, at, len: 0.25, pan });
  p.ring([[152, 0.5, 0.05], [243, 0.5, 0.045], [391, 0.46, 0.034], [618, 0.4, 0.024], [977, 0.32, 0.016], [1540, 0.22, 0.01]].map(([f, g, tau]) => [f * k * j(r, 0.07), g, tau * dry, r() * TAU]), { gain: 1.5 * gain, at, len: 0.4, pan });
};
const splinter = (p, r, at, len, gain, pan) => {
  for (let t = 0.004, d = 0.007; t < len; t += d * (0.5 + r()), d *= 1.09) timber(p, r, at + t, gain * exp(t, len * 0.6) * (0.5 + 0.6 * r()), pan + r.bi() * 0.35, 1.5 + 1.3 * r(), 0.6);
};
const creak = (p, r, at, len, from, to, gain, pan) => {
  for (let t = 0; t < len; t += (1 / (from * (to / from) ** (t / len))) * j(r, 0.18)) {
    const k = 1 + 0.35 * t / len;
    p.ring([[318 * k, 0.5, 0.012], [507 * k, 0.5, 0.01], [842 * k, 0.4, 0.007], [1390 * k, 0.26, 0.005]], { gain: gain * Math.sin(Math.PI * Math.min(1, (t + 0.02) / len)) ** 0.7 * j(r, 0.3), at: at + t, len: 0.08, pan });
  }
};
const airscrew = (p, r, at, len, from, to, gain, pan) => {
  let turn = 0;
  const rate = t => from * (to / from) ** (t / len), miss = grain(r, 11, 0), blade = t => { turn += rate(t) / 48000; return exp((turn % 1) / rate(t), 0.004 + 0.2 / rate(t) * 0.05); };
  p.hiss(t => ease(t / 0.05) * (1 - ease((t - len + 0.06) / 0.06)) * blade(t) * (miss(t) > 0.28 + 0.3 * t / len ? 1 : 0.2), [['hp', 110, 0.6], ['pk', 520, 0.7, 6], ['lp', 3000, 0.6]], { gain, at, len, pan, colour: 'pink' });
};
function fabric(r) {
  const p = new Patch(4.2, r, 2), thread = grain(r, 150, 0), sail = [0, 0];
  crack(p, r, 0.0001, 0.9, { lo: 900, hi: 9000, body: 0 });
  timber(p, r, 0.0001, 2.6, -0.1, 0.8, 1.6);
  timber(p, r, 0.021, 1.8, 0.3, 1, 1.3);
  splinter(p, r, 0.03, 0.2, 0.7, -0.4);
  for (const [at, len, pan, gain, top] of [[0.03, 0.5, 0.1, 2.4, 3400], [0.4, 0.34, -0.7, 1.7, 3900]])
    p.hiss(t => ease(t / 0.01) * (1 - ease((t - len * 0.75) / (len * 0.25))) * thread(t) ** 1.5, [['pk', 900, 0.6, 5]], { gain, at, len, pan, wide: Math.abs(pan) < 0.2, sweep: ['bp', glide(top, 1100, len), 0.3] });
  for (const [k, from, to, pan, at, len] of [[0, 19, 8, -0.65, 0.22, 0.86], [1, 15, 6, 0.65, 0.34, 1.5]])
    p.hiss(t => { sail[k] += (from + (to - from) * t / len) / 48000; return ease(t / 0.08) * (1 - ease((t - len + 0.2) / 0.2)) * Math.max(0, Math.sin(TAU * sail[k])) ** 5; }, [['hp', 170, 0.6], ['pk', 480, 0.7, 5], ['lp', 3200, 0.6]], { gain: 2, at, len, pan, colour: 'pink' });
  creak(p, r, 0.2, 0.5, 34, 92, 1.3, 0.35);
  timber(p, r, 0.46, 1.9, 0.6, 0.7, 1.8);
  crack(p, r, 1, 0.8, { lo: 700, hi: 8000, tau: 0.003, body: 0 });
  timber(p, r, 1, 3.2, 0, 0.62, 2);
  timber(p, r, 1.045, 2.2, -0.45, 0.78, 1.5);
  timber(p, r, 1.1, 1.8, 0.5, 0.9, 1.4);
  splinter(p, r, 1.02, 0.4, 0.8, 0.1);
  slap(p, r, 1.01, 1.3, 0, { size: 0.85, dark: 130 });
  airscrew(p, r, 0.0001, 0.9, 62, 54, 1.5, -0.4);
  airscrew(p, r, 1.12, 1.75, 44, 8, 2.4, 0.35);
  for (const [at, gain, pan, k] of [[1.5, 0.8, -0.6, 0.8], [2.05, 0.7, 0.5, 0.66]]) timber(p, r, at, gain, pan, k, 1.4);
  p.hiss(t => ease(t / 0.2) * exp(Math.max(0, t - 0.3), 0.6), [['hp', 130, 0.6], ['lp', 1500, 0.6]], { gain: 0.8, at: 1.15, wide: true, colour: 'pink' });
  weight(p, 1, 1, 150, 42, 0.42);
  clear(p).drive(1.3);
  p.room('field', 0.11).eq(['hp', 46, 0.7], ['hs', 4200, 0.7, -5]);
  lift(p.c, t => (t < 0.8 ? -10.5 - 3 * t : t < 0.92 ? -16 : -8.5 - 5 * (t - 1)), 0.12);
  land(p, r, 0.0001, 0.62, { from: 150, to: 52, tau: 0.4 });
  land(p, r, 0.46, 0.34, { from: 120, to: 48, tau: 0.3, knock: 0.6 });
  land(p, r, 1, 0.8, { from: 140, to: 41, tau: 0.6 });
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
function mainspring(r) {
  const p = new Patch(4.6, r, 2), grit = grain(r, 37, 0), churn = grain(r, 14, 0.2);
  crack(p, r, 0.0001, 2.2, { lo: 1000, hi: 11500, body: 180 });
  for (const [f, pan, len] of [[520, -0.5, 0.7], [655, 0.5, 0.58]])
    p.tone(t => f * (0.3 + 0.7 * exp(t, 0.22)) * (1 + 0.16 * exp(t, 0.3) * Math.sin(TAU * (38 * t - 14 * t * t))), t => ease(t / 0.004) * exp(t, len * 0.36), { gain: 0.8, len, pan, wave: 4 });
  winding(p, r, 0.08, 1.2, 44, 7, 620, 0.5, -0.3);
  for (const [i, f] of [587, 622, 880, 1245, 1760, 2349].entries()) p.ring([[f, 0.5, 0.3], [f * 2.76, 0.3, 0.12], [f * 5.4, 0.16, 0.05]], { gain: 0.42, at: 0.02 + 0.03 * i, len: 1.4, pan: (i % 2 ? 1 : -1) * 0.6 });
  for (const [at, pan, gain, k] of [[0.14, 0.5, 0.8, 0.62], [0.3, -0.5, 0.9, 0.55], [0.5, 0.1, 1.1, 0.48]]) block(p, r, at, 1.5 * gain, pan, k);
  for (let i = 0; i < 18; i++) p.ring([[(1500 + 2600 * r()) * 1, 0.4, 0.05 + 0.05 * r()]], { gain: 0.34 * (0.5 + r()), at: 0.01 + 0.4 * r() ** 2, len: 0.5, pan: r.bi() * 0.9 });
  p.hiss(t => ease(t / 0.05) * (1 - ease((t - 1) / 0.5)) * grit(t), [['hp', 260, 0.6], ['pk', 1400, 0.6, 4], ['lp', 5200, 0.6]], { gain: 1.4, at: 0.02, len: 1.6, wide: true });
  for (const [at, gain, pan] of [[0.95, 0.6, 0.4]]) {
    block(p, r, at, 1.3 * gain, pan, 0.8);
    slap(p, r, at, 0.9 * gain, pan, { size: 0.7, dark: 200 });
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
  clear(p).drive(1.25);
  p.room('hall', 0.14).eq(['hp', 44, 0.7], ['hs', 4200, 0.7, -4]);
  lift(p.c, t => (t < 0.6 ? -10.5 - 6 * t : t < 1.5 ? -16 - 1.5 * (t - 0.6) : -11.5 - 6 * (t - 1.6)), 0.15);
  land(p, r, 0.0001, 0.85, { from: 145, to: 43, tau: 0.6 });
  land(p, r, 0.3, 0.36, { from: 110, to: 46, tau: 0.32, knock: 0.5 });
  land(p, r, 0.5, 0.44, { from: 105, to: 42, tau: 0.38, knock: 0.5 });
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
  const p = new Patch(1.35, r, 2), sheet = grain(r, 33, 0);
  p.ring([[88, 0.6, 0.3], [139, 0.5, 0.26], [226, 0.44, 0.18], [371, 0.34, 0.12], [640, 0.24, 0.07]].map(([f, g, tau]) => [f * j(r, 0.04), g, tau, r() * TAU]), { gain: 1.6 });
  p.hiss(t => ease(t / 0.012) * exp(Math.max(0, t - 0.2), 0.12) * sheet(t), [['pk', 420, 0.6, 5]], { gain: 2, len: 0.9, wide: true, colour: 'pink', sweep: ['bp', glide(1700, 260, 0.6), 0.2] });
  for (const m of [1, 1.33]) p.tone(t => m * (310 - 190 * ease(t / 0.55)) * (1 + 0.05 * sheet(t)), t => ease(t / 0.04) * exp(Math.max(0, t - 0.25), 0.14) * (0.4 + 0.6 * sheet(t)), { gain: 0.45, len: 0.9, wave: 2.4 });
  p.drive(1.25);
  p.room('sky', 0.14).eq(['hp', 44, 0.7], ['hs', 2600, 0.7, 1]);
  land(p, r, 0.0001, 1.05, { from: 150, to: 47, tau: 0.42, knock: 0 });
  edge(p, r, 1, 900, 9500, 0.006);
  p.hiss(t => ease(t / 0.02) * exp(Math.max(0, t - 0.12), 0.1) * sheet(t + 1), null, { gain: 0.5, len: 0.7, wide: true, sweep: ['bp', glide(4200, 1300, 0.5), 0.35] });
  return p.out(0.5);
}
function thunderhead(r) {
  const p = new Patch(4.6, r, 2), sheet = grain(r, 51, 0), gust = grain(r, 6, 0.35), roll = grain(r, 9, 0.12), rain = grain(r, 70, 0.3);
  for (const [at, pan, k, gain] of [[0.0001, -0.6, 1, 1], [0.36, 0.6, 0.88, 1.1]]) {
    crack(p, r, at, 2 * gain, { lo: 800, hi: 10500, tau: 0.002, pan: pan * 0.5, body: 0 });
    weight(p, at, 1.9 * gain, 165 * k, 45 * k, 0.36);
    p.ring([[118, 0.5, 0.3], [187, 0.5, 0.25], [301, 0.44, 0.18], [522, 0.36, 0.11], [905, 0.26, 0.07], [1480, 0.16, 0.04]].map(([f, g, tau]) => [f * k * j(r, 0.04), g, tau, r() * TAU]), { gain: 1.5 * gain, at, len: 1.1, pan });
    p.hiss(t => ease(t / 0.01) * exp(Math.max(0, t - 0.34), 0.1) * sheet(t + at) ** 1.3, [['pk', 700, 0.6, 6]], { gain: 3 * gain, at: at + 0.005, len: 0.7, pan, sweep: ['bp', glide(3600 * k, 620, 0.55), 0.35] });
    p.hiss(t => ease(t / 0.02) * exp(Math.max(0, t - 0.2), 0.2), [['hp', 60, 0.6], ['lp', 620, 0.6]], { gain: 2 * gain, at, len: 0.9, pan, colour: 'pink' });
    for (const m of [1, 1.31, 2.12]) p.tone(t => m * k * (560 - 330 * ease(t / 0.5)) * (1 + 0.05 * sheet(t)), t => ease(t / 0.03) * exp(Math.max(0, t - 0.25), 0.12) * sheet(t + at), { gain: 0.5, at: at + 0.01, len: 0.7, pan, wave: 4 });
  }
  arc(p, r, 0.3, 0.26, 0.6, 0.7);
  arc(p, r, 0.62, 0.24, 0.6, -0.4);
  const bolt = 1.05;
  for (const [at, gain, pan] of [[bolt - 0.05, 0.5, 0.5], [bolt, 2.2, 0], [bolt + 0.07, 1.4, -0.5], [bolt + 0.16, 1, 0.55], [bolt + 0.3, 0.6, -0.3]]) crack(p, r, at, gain, { lo: 900, hi: 11500, tau: 0.0018, pan, body: at === bolt ? 150 : 0 });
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
  lift(p.c, t => (t < 0.24 ? -7 : t < 0.7 ? -9.5 : t < bolt - 0.06 ? -20 : -8.6 - 4.8 * (t - bolt)), 0.12);
  land(p, r, 0.0001, 0.8, { from: 160, to: 46, tau: 0.42 });
  land(p, r, 0.36, 0.72, { from: 140, to: 42, tau: 0.46 });
  land(p, r, bolt, 0.95, { from: 130, to: 37, tau: 0.75 });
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
  'vesper.fail': c(engines, 'vesper'), 'vesper.blow': c(spar, 'vesper'), 'vesper.end': c(fabric, 'vesper'), 'aurelia.fail': c(furnace, 'aurelia'), 'aurelia.end': c(crucible, 'aurelia'),
  'crown.fail': c(escapement, 'crown-wide'), 'crown.blow': c(pier, 'crown-wide'), 'crown.end': c(mainspring, 'crown-wide'), 'halcyon.fail': c(turbines, 'halcyon-wide'), 'halcyon.blow': c(wing, 'halcyon-wide'), 'halcyon.end': c(thunderhead, 'halcyon-wide'),
  'sovereign.fail': c(mirrored, 'sovereign-wide'), 'sovereign.blow': c(faraway, 'sovereign-wide'), 'sovereign.end': c(lastShip, 'sovereign-wide'),
};
