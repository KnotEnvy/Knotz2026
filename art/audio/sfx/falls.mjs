import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { anvil, clank, ease, glide, grain, swell } from './bosses.mjs';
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
const jet = (p, r, at, len, gain, pan, from = 6800, to = 2400) =>
  p.hiss(t => ease(t / 0.012) * exp(t, len * 0.3), null, { gain, at, len, pan, sweep: ['bp', glide(from, to, len), 0.35] });

function engines(r) {
  const p = new Patch(1.62, r, 2), end = 1.4, flap = grain(r, 78, 0);
  for (const [from, stop, pan] of [[88, 0.62, -0.65], [97, 0.98, 0.6], [79, 1.36, -0.1]]) {
    const turn = t => from * (1 - 0.62 * ease((t - stop + 0.5) / 0.5)), miss = grain(r, 19, 0);
    let phase = 0;
    const beat = t => { phase += turn(t) / 48000; return exp((phase % 1) / turn(t), 0.0032); };
    p.hiss(t => beat(t) * between(0, stop, 0.03, 0.06)(t) * (miss(t) > 0.36 ? 1 : 0.15), [['hp', 260, 0.6], ['pk', 1500, 0.7, 5], ['lp', 6500, 0.6]], { gain: 1.4, pan });
    p.tone(t => turn(t), t => between(0, stop, 0.03, 0.06)(t) * (miss(t) > 0.36 ? 1 : 0.4), { gain: 0.4, pan, wave: 7 });
    clank(p, r, stop + 0.01, 0.8, 610 * j(r, 0.1), 0.03);
  }
  for (const [i, at] of [0.0001, 0.33, 0.55, 0.74, 0.9, 1.03, 1.15, 1.25].entries()) {
    const pan = (i % 2 ? 0.6 : -0.6) * j(r, 0.3);
    crack(p, r, at, 0.62 + 0.05 * i, { lo: 700, hi: 8500, tau: 0.003, pan, body: 230 });
    p.hiss(pop(0.04, 0.002), [['hp', 380, 0.6], ['lp', 4200, 0.6]], { gain: 0.8, at: at + 0.004, len: 0.3, pan });
  }
  p.hiss(t => swell(end, 1.5, 0.03)(t) * flap(t) ** 1.5, [['hp', 900, 0.6], ['pk', 2600, 0.7, 4], ['lp', 9500, 0.6]], { gain: 1.3, wide: true });
  p.hiss(swell(end, 1.4, 0.03), null, { gain: 0.35, wide: true, sweep: ['bp', glide(900, 2900, end, 1.3), 0.93] });
  p.drive(1.5).room('field', 0.12).eq(['hp', 90, 0.7], ['hs', 3000, 0.7, -2]);
  lift(p.c, t => -19 + 4 * (t / end) - 30 * ease((t - end) / 0.1), 0.1);
  return p.out(0.12);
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
  splinter(p, r, 0.03, 0.34, 1, -0.4);
  for (const [at, len, pan, gain, top] of [[0.03, 0.5, 0.1, 2.4, 3400], [0.4, 0.34, -0.7, 1.7, 3900]])
    p.hiss(t => ease(t / 0.01) * (1 - ease((t - len * 0.75) / (len * 0.25))) * thread(t) ** 1.5, [['pk', 900, 0.6, 5]], { gain, at, len, pan, wide: Math.abs(pan) < 0.2, sweep: ['bp', glide(top, 1100, len), 0.3] });
  for (const [k, from, to, pan, at, len] of [[0, 19, 8, -0.65, 0.22, 0.86], [1, 15, 6, 0.65, 0.34, 1.5]])
    p.hiss(t => { sail[k] += (from + (to - from) * t / len) / 48000; return ease(t / 0.08) * (1 - ease((t - len + 0.2) / 0.2)) * Math.max(0, Math.sin(TAU * sail[k])) ** 5; }, [['hp', 170, 0.6], ['pk', 480, 0.7, 5], ['lp', 3200, 0.6]], { gain: 2, at, len, pan, colour: 'pink' });
  creak(p, r, 0.2, 0.5, 34, 92, 1.3, 0.35);
  timber(p, r, 0.46, 1.7, 0.6, 0.94, 1.2);
  splinter(p, r, 0.475, 0.26, 0.85, 0.55);
  creak(p, r, 0.56, 0.4, 42, 120, 1.2, -0.4);
  timber(p, r, 0.78, 1.5, -0.6, 1.08);
  crack(p, r, 1, 0.8, { lo: 700, hi: 8000, tau: 0.003, body: 0 });
  timber(p, r, 1, 3.2, 0, 0.62, 2);
  timber(p, r, 1.045, 2.2, -0.45, 0.78, 1.5);
  timber(p, r, 1.1, 1.8, 0.5, 0.9, 1.4);
  splinter(p, r, 1.02, 0.6, 1, 0.1);
  slap(p, r, 1.01, 1.3, 0, { size: 0.85, dark: 130 });
  airscrew(p, r, 0.0001, 0.9, 62, 54, 1.5, -0.4);
  airscrew(p, r, 1.12, 1.75, 44, 8, 2.4, 0.35);
  for (const [at, gain, pan, k] of [[1.42, 0.8, -0.6, 1], [1.66, 0.6, 0.6, 1.3], [2.02, 0.6, -0.2, 0.86], [2.5, 0.45, 0.5, 1.12], [2.93, 0.5, -0.4, 0.8], [3.4, 0.3, 0.3, 1]]) timber(p, r, at, gain, pan, k, 1.4);
  p.hiss(t => ease(t / 0.2) * exp(Math.max(0, t - 0.3), 0.6), [['hp', 130, 0.6], ['lp', 1500, 0.6]], { gain: 0.8, at: 1.15, wide: true, colour: 'pink' });
  weight(p, 0.0001, 1.1, 140, 50, 0.3);
  weight(p, 1, 1.7, 150, 42, 0.42);
  p.drive(1.6).room('field', 0.11).eq(['hp', 60, 0.7], ['hs', 4200, 0.7, -5]);
  lift(p.c, t => (t < 0.8 ? -9.5 - 3 * t : t < 0.92 ? -15 : -8.5 - 5 * (t - 1)), 0.12);
  return p.out(0.5);
}

function furnace(r) {
  const p = new Patch(1.62, r, 2), end = 1.4, lick = grain(r, 48, 0.25), up = swell(end, 1.3, 0.03);
  p.hiss(t => up(t) * lick(t), null, { gain: 1.8, colour: 'pink', wide: true, sweep: ['bp', glide(260, 2100, end, 1.2), 0.25] });
  for (const [f, pan] of [[1480, -0.5], [1930, 0.5]]) p.hiss(t => swell(end, 2, 0.03)(t), null, { gain: 0.6, pan, sweep: ['bp', glide(f, f * 2.1, end, 1.4), 0.9] });
  for (const [i, at] of [0.0001, 0.3, 0.53, 0.72, 0.88, 1.02, 1.13, 1.23].entries()) {
    const k = 1 + 0.05 * i, pan = (i % 2 ? 0.55 : -0.55) * j(r, 0.3);
    crack(p, r, at, 0.6 + 0.05 * i, { lo: 1100, hi: 9500, tau: 0.0016, pan, body: 160 });
    p.ring([[318, 0.5, 0.07], [503, 0.5, 0.06], [811, 0.44, 0.05], [1370, 0.36, 0.035], [2290, 0.3, 0.024]].map(([f, g, tau]) => [f * k * j(r, 0.05), g, tau, r() * TAU]), { gain: 1.1, at, len: 0.5, pan });
    if (i % 2) jet(p, r, at + 0.01, 0.5, 0.7, pan, 6200, 3000);
  }
  p.clicks(70, up, { gain: 0.5, lo: 2200, hi: 8000, tau: 0.0016, spread: 0.9 });
  p.drive(1.5).room('field', 0.14).eq(['hp', 90, 0.7], ['hs', 3000, 0.7, -2]);
  lift(p.c, t => -19 + 4 * (t / end) - 30 * ease((t - end) / 0.1), 0.1);
  return p.out(0.12);
}
const link = (p, r, at, gain, base, pan) => {
  p.hiss(t => (1 - exp(t, 0.0003)) * exp(t, 0.004), [['hp', 500, 0.5], ['lp', 6500, 0.6]], { gain: 1.2 * gain, at, len: 0.05, pan });
  p.ring([[base, 0.5, 0.05], [base * 1.47, 0.5, 0.04], [base * 2.31, 0.4, 0.028], [base * 3.9, 0.26, 0.016], [base * 6.3, 0.14, 0.009]].map(([f, g, tau]) => [f * j(r, 0.05), g, tau, r() * TAU]), { gain, at, len: 0.35, pan });
};
function crucible(r) {
  const p = new Patch(4.6, r, 2), roar = grain(r, 19, 0.35), boil = grain(r, 12, 0.15), spit = grain(r, 70, 0.1), fallAt = 1.3;
  crack(p, r, 0.0001, 1.5, { lo: 600, hi: 9500, tau: 0.0026, body: 130 });
  for (const [f, pan] of [[97, 0], [143, -0.4], [211, 0.4]]) p.ring([[1, 0.5, 0.34], [1.52, 0.5, 0.26], [2.43, 0.44, 0.18], [3.9, 0.34, 0.1], [6.1, 0.24, 0.06]].map(([m, g, tau]) => [f * m * j(r, 0.02), g, tau, r() * TAU]), { gain: 1.1, pan });
  p.hiss(t => ease(t / 0.02) * exp(Math.max(0, t - 0.3), 0.3) * roar(t), [['hp', 48, 0.6]], { gain: 3.4, len: 1.25, wide: true, colour: 'pink', sweep: ['lp', glide(2600, 620, 0.9), 0.12] });
  p.hiss(t => ease(t / 0.015) * exp(Math.max(0, t - 0.4), 0.26), null, { gain: 1.5, at: 0.02, len: 1.2, wide: true, sweep: ['bp', glide(5200, 2100, 1), 0.3] });
  for (let t = 0.2, rate = 11; t < fallAt - 0.06; t += j(r, 0.12) / rate, rate *= 1.075) {
    const u = (t - 0.2) / (fallAt - 0.26);
    link(p, r, t, 0.8 + 0.9 * u, (rate % 2 > 1 ? 286 : 344) * (1 + 0.25 * u), -0.75 + 1.1 * u);
  }
  crack(p, r, fallAt, 1.6, { lo: 500, hi: 10000, tau: 0.003, body: 120 });
  anvil(p, r, fallAt, 1.7, 104, 0.5);
  anvil(p, r, fallAt + 0.05, 1, 163, 0.3);
  p.hiss(hump(0.03, 0.3), [['hp', 90, 0.6], ['lp', 1200, 0.6]], { gain: 2.4, at: fallAt, colour: 'pink', wide: true, len: 1.6 });
  p.hiss(t => ease(t / 0.05) * (0.45 * exp(t, 0.3) + 0.55 * exp(Math.max(0, t - 0.5), 1)) * spit(t), null, { gain: 3.6, at: fallAt + 0.03, wide: true, sweep: ['bp', glide(5600, 2300, 2.6), 0.12] });
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.7), 0.9) * boil(t), [['hp', 120, 0.6], ['pk', 340, 0.7, 5], ['lp', 1700, 0.6]], { gain: 2.2, at: fallAt + 0.15, wide: true, colour: 'pink' });
  bubbles(p, r, 60, { at: fallAt + 0.2, spread: 2.6, lo: 120, hi: 520, gain: 0.36, shape: 1.2 });
  for (const [at, gain, base, pan] of [[2.25, 0.5, 178, -0.5], [2.9, 0.5, 131, 0.4], [3.65, 0.36, 156, -0.1]]) p.ring([[1, 0.5, 0.2], [1.53, 0.4, 0.14], [2.36, 0.24, 0.08]].map(([m, g, tau]) => [base * m, g, tau, r() * TAU]), { gain: 1.4 * gain, at, len: 0.8, pan });
  weight(p, 0.0001, 1.5, 110, 38, 0.5);
  weight(p, fallAt, 1.8, 115, 34, 0.6);
  p.drive(1.6).room('hall', 0.12).eq(['hp', 44, 0.7], ['hs', 4200, 0.7, -5]);
  lift(p.c, t => (t < 1 ? -8.5 - 5 * t : t < fallAt - 0.1 ? -16 : -9.5 - 4.2 * (t - fallAt)), 0.15);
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
  const p = new Patch(1.4, r, 2), end = 1.18, up = swell(end, 1.5, 0.02), shake = grain(r, 33, 0.3);
  winding(p, r, 0.0001, end, 11, 62, 1500, 0.55, -0.45);
  winding(p, r, 0.05, end - 0.05, 7, 41, 2300, 0.45, 0.5);
  for (const [i, f] of [294, 311, 440, 622, 880].entries()) p.fm(glide(f * 0.94, f * 1.26, end, 2), 2.76, t => 0.5 + 2.6 * (t / end) ** 2, t => up(t) * shake(t), { gain: 0.22, pan: (i - 2) * 0.35 });
  for (let i = 0; i < 8; i++) {
    const at = 0.0001 + i * 0.145, pan = (i % 2 ? 0.7 : -0.7) * (1 - i * 0.06);
    crack(p, r, at, 0.6, { lo: 900, hi: 8500, tau: 0.002, pan, body: 200 });
    block(p, r, at + 0.004, 0.9, pan, 1 + 0.06 * i);
  }
  p.hiss(t => up(t), null, { gain: 0.8, wide: true, sweep: ['bp', glide(500, 5200, end, 1.5), 0.45] });
  p.drive(1.4).room('hall', 0.12).eq(['hp', 100, 0.7], ['hs', 3000, 0.7, -2]);
  lift(p.c, t => -19 + 4.5 * (t / end) - 30 * ease((t - end) / 0.1), 0.1);
  return p.out(0.12);
}
function mainspring(r) {
  const p = new Patch(4.6, r, 2), grit = grain(r, 37, 0), churn = grain(r, 14, 0.2);
  crack(p, r, 0.0001, 2.2, { lo: 1000, hi: 11500, body: 180 });
  for (const [f, pan, len] of [[520, -0.5, 0.7], [655, 0.5, 0.58]])
    p.tone(t => f * (0.3 + 0.7 * exp(t, 0.22)) * (1 + 0.16 * exp(t, 0.3) * Math.sin(TAU * (38 * t - 14 * t * t))), t => ease(t / 0.004) * exp(t, len * 0.36), { gain: 0.8, len, pan, wave: 4 });
  winding(p, r, 0.03, 1.1, 85, 12, 1900, 0.5, -0.35);
  winding(p, r, 0.1, 1.2, 60, 9, 1250, 0.5, 0.4);
  for (const [i, f] of [587, 622, 880, 1245, 1760, 2349].entries()) p.ring([[f, 0.5, 0.3], [f * 2.76, 0.3, 0.12], [f * 5.4, 0.16, 0.05]], { gain: 0.42, at: 0.02 + 0.03 * i, len: 1.4, pan: (i % 2 ? 1 : -1) * 0.6 });
  for (let i = 0; i < 16; i++) block(p, r, 0.05 + 0.055 * i * j(r, 0.3), 0.75 * exp(i, 14), r.bi() * 0.8, 0.8 + 0.6 * r());
  p.hiss(t => ease(t / 0.05) * (1 - ease((t - 1) / 0.5)) * grit(t), [['hp', 260, 0.6], ['pk', 1400, 0.6, 4], ['lp', 5200, 0.6]], { gain: 1.4, at: 0.02, len: 1.6, wide: true });
  for (const [at, gain, pan] of [[0.7, 0.5, 0], [1, 0.45, -0.5], [1.14, 0.5, 0.6], [1.35, 0.5, -0.7]]) {
    block(p, r, at, 1.3 * gain, pan, 0.8);
    slap(p, r, at, 0.9 * gain, pan, { size: 0.7, dark: 200 });
  }
  crack(p, r, 1.6, 1.5, { lo: 700, hi: 9500, tau: 0.003, body: 130 });
  block(p, r, 1.6, 2, -0.2, 0.7);
  block(p, r, 1.64, 1.4, 0.3, 0.85);
  for (const [m, g, tau, pan] of [[1, 0.5, 0.9, 0], [1.19, 0.5, 0.8, -0.4], [2.02, 0.5, 0.6, 0.4], [2.97, 0.42, 0.42, -0.2], [4.3, 0.3, 0.26, 0.3], [6.4, 0.2, 0.14, -0.5]]) p.ring([[220 * m, g, tau, r() * TAU], [222.6 * m, g * 0.8, tau, r() * TAU]], { gain: 0.9, at: 1.6, pan });
  slap(p, r, 1.61, 1.3, 0, { size: 1.2, dark: 200 });
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.3), 0.6) * churn(t), [['hp', 240, 0.6], ['lp', 3600, 0.6]], { gain: 1.2, at: 1.7, wide: true });
  for (let i = 0; i < 26; i++) block(p, r, 1.75 + 1.7 * r() ** 1.4, 0.3 * (0.5 + r()), r.bi() * 0.9, 1.3 + 0.9 * r());
  bubbles(p, r, 26, { at: 1.8, spread: 1.6, lo: 260, hi: 800, gain: 0.2 });
  for (const [i, at] of [1.98, 2.2, 2.46, 2.78, 3.2].entries()) {
    clank(p, r, at, 0.9, i % 2 ? 1420 : 1680, 0.02);
    p.hiss(pop(0.0012, 0.0001), [['hp', 1600, 0.6]], { gain: 1, at, len: 0.03, pan: i % 2 ? 0.2 : -0.2 });
  }
  weight(p, 0.0001, 0.9);
  weight(p, 1.6, 1.2, 130, 40, 0.45);
  p.drive(1.4).room('hall', 0.14).eq(['hp', 75, 0.7], ['hs', 4200, 0.7, -4]);
  lift(p.c, t => (t < 0.6 ? -11 - 7 * t : t < 1.5 ? -15.5 - 1.5 * (t - 0.6) : -12 - 6 * (t - 1.6)), 0.15);
  return p.out(0.7);
}

const arc = (p, r, at, len, gain, pan) => {
  const jump = grain(r, 240, 0);
  p.hiss(t => ease(t / 0.002) * exp(t, len * 0.4) * jump(t) ** 2, [['hp', 1700, 0.6], ['pk', 4200, 0.8, 4], ['lp', 10500, 0.6]], { gain: 2 * gain, at, len, pan });
  p.tone(t => 116 * (1 + 0.02 * Math.sin(TAU * 31 * t)), t => ease(t / 0.004) * exp(t, len * 0.4) * (0.3 + 0.7 * jump(t)), { gain: 0.5 * gain, at, len, pan, wave: 9 });
};
function turbines(r) {
  const p = new Patch(1.46, r, 2), end = 1.24, sheet = grain(r, 57, 0);
  for (const [from, pan] of [[640, -0.6], [715, 0.6]]) for (const [m, g] of [[1, 0.5], [2.01, 0.2], [3.02, 0.05]])
    p.tone(t => from * m * (1 - 0.55 * ease(t / end)) * (1 + 0.05 * Math.sin(TAU * (5 + 9 * t) * t)), t => between(0, end, 0.04, 0.05)(t) * (0.55 + 0.45 * Math.sin(TAU * (9 + 8 * t) * t)), { gain: g * 0.42, pan, wave: 1.6 });
  for (const [at, pan, k] of [[0.0001, -0.7, 1], [0.58, 0.7, 0.9], [0.98, 0, 1.12]]) {
    crack(p, r, at, 1.1, { lo: 1200, hi: 10500, pan: pan * 0.6, body: 190 });
    p.hiss(t => ease(t / 0.01) * exp(Math.max(0, t - 0.12), 0.09) * sheet(t), null, { gain: 1.8, at, len: 0.45, pan, sweep: ['bp', glide(5200 * k, 2100, 0.4), 0.55] });
    for (const m of [1, 1.37, 2.08]) p.tone(t => m * k * (1300 - 900 * ease(t / 0.35)), t => ease(t / 0.02) * exp(t, 0.12) * sheet(t), { gain: 0.3, at, len: 0.45, pan, wave: 3 });
    arc(p, r, at + 0.12, 0.26, 0.7, -pan || 0.4);
  }
  p.hiss(swell(end, 1.4, 0.03), null, { gain: 0.9, wide: true, sweep: ['bp', glide(500, 2300, end, 1.3), 0.35] });
  p.drive(1.5).room('sky', 0.1).eq(['hp', 100, 0.7], ['hs', 3000, 0.7, -2]);
  lift(p.c, t => -17 + 2.5 * (t / end) - 30 * ease((t - end) / 0.1), 0.1);
  return p.out(0.12);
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
    for (let i = 0; i < 9; i++) clank(p, r, at + 0.05 + 0.047 * i * j(r, 0.3), 0.9 * exp(i, 9), (420 + 60 * i) * j(r, 0.12), 0.03);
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
  for (let i = 0; i < 12; i++) clank(p, r, bolt + 0.14 + 0.085 * i * j(r, 0.3), 0.75 * exp(i, 8), (900 + 90 * i) * j(r, 0.2), 0.05);
  p.drive(1.5).room('sky', 0.14).eq(['hp', 70, 0.7], ['hs', 4200, 0.7, -6]);
  lift(p.c, t => (t < 0.24 ? -6.5 : t < 0.7 ? -9 : t < bolt - 0.06 ? -19 : -8.6 - 4.8 * (t - bolt)), 0.12);
  return p.out(0.8);
}

const pane = (p, r, at, gain, pan, base = 2100, tau = 0.05) => {
  p.hiss(pop(0.0009, 0.0001), [['hp', 1900, 0.6]], { gain: 1.2 * gain, at, len: 0.03, pan });
  p.ring([[base, 0.5, tau], [base * 1.71, 0.45, tau * 0.7], [base * 2.63, 0.36, tau * 0.45], [base * 3.9, 0.24, tau * 0.28]].map(([f, g, q]) => [f * j(r, 0.05), g, q, r() * TAU]), { gain, at, len: tau * 9, pan });
};
function mirrored(r) {
  const p = new Patch(1.78, r, 2), end = 1.58, up = swell(end, 1.7, 0.02), shake = grain(r, 27, 0.35);
  let last = 0;
  for (const [i, at] of [0.0001, 0.57, 0.94, 1.23, 1.48].entries()) {
    const pan = (i % 2 ? 1 : -1) * 0.45, gain = 0.8 + 0.12 * i;
    crack(p, r, at, gain, { lo: 1700, hi: 11500, tau: 0.0011, pan, body: 240 });
    for (let k = 0, t = at + 0.012, d = 0.02; k < 7 + 2 * i; k++, t += d * j(r, 0.4), d *= 1.16) pane(p, r, Math.min(t, end - 0.03), 0.6 * gain * exp(k, 5), pan + r.bi() * 0.5, 1500 + 2100 * r(), 0.03);
    last = at;
  }
  for (const [i, f] of [293.7, 440, 587.3, 659.3, 880].entries()) p.tone(t => f * (0.97 + 0.07 * (t / end) ** 2) * (1 + 0.004 * Math.sin(TAU * (4 + i) * t)), t => up(t) * shake(t), { gain: 0.24, pan: (i - 2) * 0.4, wave: 1.8 });
  p.hiss(t => up(t), null, { gain: 0.7, wide: true, sweep: ['bp', glide(900, 6800, end, 1.3), 0.55] });
  p.clicks(60, t => swell(end - last, 1, 0.02)(t), { gain: 0.6, at: last, len: end - last, lo: 2500, hi: 9000, tau: 0.002, spread: 0.9 });
  p.drive(1.3).room('plate', 0.14).eq(['hp', 150, 0.7], ['lp', 11500, 0.6]);
  lift(p.c, t => -20 + 5 * (t / end) - 30 * ease((t - end) / 0.08), 0.1);
  return p.out(0.1);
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
  weight(p, 0.0001, 1, 130, 40, 0.5);
  p.drive(1.2).room('hall', 0.3).eq(['hp', 90, 0.7], ['hs', 4000, 0.7, -3.5]);
  lift(p.c, t => (t < 0.8 ? -10.5 - 7.5 * t : -16.5 - 2.6 * (t - 0.8)), 0.15);
  return p.out(1.4);
}
const c = (make, bank) => ({ n: 1, make, bank });
export default {
  'vesper.fail': c(engines, 'vesper'), 'vesper.end': c(fabric, 'vesper'), 'aurelia.fail': c(furnace, 'aurelia'), 'aurelia.end': c(crucible, 'aurelia'),
  'crown.fail': c(escapement, 'crown-wide'), 'crown.end': c(mainspring, 'crown-wide'), 'halcyon.fail': c(turbines, 'halcyon-wide'), 'halcyon.end': c(thunderhead, 'halcyon-wide'),
  'sovereign.fail': c(mirrored, 'sovereign-wide'), 'sovereign.end': c(lastShip, 'sovereign-wide'),
};
