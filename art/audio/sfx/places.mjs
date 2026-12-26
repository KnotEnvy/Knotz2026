import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack, splash } from './impacts.mjs';
import { anvil, clank, ease, glide, grain, swell } from './bosses.mjs';
import { N, groan, toll } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k;

function tide(r) {
  const p = new Patch(1.7, r), drag = grain(r, 38, 0.25);
  p.tone(fall(118, 52, 0.08), pop(0.2, 0.01), { gain: 0.8, wave: 1.6 });
  p.hiss(hump(0.16, 0.26), null, { gain: 1.3, colour: 'pink', sweep: ['lp', t => 420 + 4200 * Math.min(1, t / 0.16) * exp(t, 0.3), 0.15] });
  splash(p, r, 1.1, 0.08);
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.3), 0.32) * drag(t), null, { gain: 0.8, at: 0.4, sweep: ['bp', glide(3600, 1100, 1.1), 0.4] });
  p.clicks(150, t => ease(t / 0.25) * exp(Math.max(0, t - 0.25), 0.24), { gain: 0.16, at: 0.45, lo: 1400, hi: 4800, tau: 0.002 });
  return p.drive(1.3).room('field', 0.2).eq(['hp', 60, 0.7], ['pk', 1500, 0.6, 3], ['lp', 9000, 0.6]).out(0.45);
}
function harbour(r) {
  const p = new Patch(1.8, r), roll = grain(r, 11, 0.3);
  smack(p, r, 0.02, 80, 1900, 1.4);
  p.tone(fall(160, 44, 0.035), pop(0.2), { gain: 1.3, wave: 2.2 });
  p.ring([[131, 0.5, 0.1], [207, 0.4, 0.09], [318, 0.3, 0.07], [497, 0.2, 0.05], [840, 0.14, 0.03]].map(([f, g, tau]) => [f * j(r, 0.02), g, tau, r() * TAU]), { gain: 1 });
  p.hiss(pop(0.07, 0.003), [['hp', 200, 0.6], ['lp', 3200, 0.6]], { gain: 1.1, at: 0.2, colour: 'pink', len: 0.5 });
  p.hiss(t => ease(t / 0.06) * exp(t, 0.42) * roll(t), [['hp', 44, 0.6], ['pk', 260, 0.7, 5], ['lp', 900, 0.6]], { gain: 2.1, at: 0.2, colour: 'brown' });
  return p.drive(1.7).room('field', 0.26).eq(['hp', 42, 0.7], ['pk', 900, 0.6, 5], ['lp', 6000, 0.6]).out(0.6);
}
function basalt(r) {
  const p = new Patch(1.5, r), grit = grain(r, 52, 0.1);
  for (const [at, gain, k] of [[0.0001, 0.7, 1.32], [0.13, 0.8, 1.12], [0.29, 1.2, 0.84]]) {
    smack(p, r, 0.006, 240, 4200, gain, at);
    p.ring([[212, 0.6, 0.05], [349, 0.5, 0.042], [586, 0.36, 0.03], [941, 0.2, 0.018]].map(([f, g, tau]) => [f * k * j(r, 0.02), g, tau, r() * TAU]), { gain: 1.3 * gain, at, len: 0.5 });
    p.tone(fall(150 * k, 56, 0.03), pop(0.1), { gain, at, len: 0.6, wave: 1.8 });
  }
  p.hiss(t => ease(t / 0.05) * exp(Math.max(0, t - 0.2), 0.2) * grit(t), [['hp', 160, 0.6], ['pk', 620, 0.8, 5], ['lp', 2600, 0.6]], { gain: 1.2, at: 0.31, colour: 'pink' });
  for (let i = 0; i < 7; i++) p.ring([[1300 + 1900 * r(), 0.4, 0.016], [640 + 500 * r(), 0.4, 0.024]], { gain: 0.35, at: 0.42 + 0.5 * r(), len: 0.2 });
  return p.drive(1.6).room('hall', 0.3).eq(['hp', 50, 0.7], ['pk', 1300, 0.6, 4], ['lp', 6500, 0.6]).out(0.45);
}
function plate(r) {
  const p = new Patch(1.7, r);
  for (let i = 0; i < 5; i++) clank(p, r, 0.0001 + i * 0.062, 0.45 + 0.07 * i, 690 * j(r, 0.05), 0.03);
  anvil(p, r, 0.35, 1.1, 104, 0.3);
  p.metal(34, 160, 1900, 0.2, { gain: 1, at: 0.35 });
  p.tone(fall(150, 46, 0.035), pop(0.18), { gain: 1.2, at: 0.35, len: 0.9, wave: 2 });
  groan(p, r, { at: 0.5, len: 0.9, from: 250, to: 150, gain: 0.6 });
  return p.drive(1.7).room('hall', 0.24).eq(['hp', 44, 0.7], ['pk', 1300, 0.6, 3], ['lp', 6000, 0.6]).out(0.6);
}
function iron(r) {
  const p = new Patch(1.7, r), lick = grain(r, 34, 0.3), len = 0.75;
  p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - len), 0.2) * lick(t), null, { gain: 1.8, colour: 'pink', sweep: ['lp', t => 380 + 1500 * ease(t / 0.4), 0.15] });
  for (const [m, g] of [[1, 0.6], [1.5, 0.3], [2.02, 0.24]]) p.tone(t => m * (62 + 14 * ease(t / 0.7)), t => ease(t / 0.1) * exp(Math.max(0, t - len), 0.22), { gain: g, wave: 3 });
  p.hiss(t => ease(t / 0.04) * exp(t, 0.26), null, { gain: 1.9, at: len, sweep: ['bp', glide(5200, 1700, 0.7), 0.4] });
  p.clicks(60, t => exp(t, 0.35), { gain: 0.3, at: len, lo: 1300, hi: 4600, tau: 0.004 });
  clank(p, r, len, 0.8, 236, 0.08);
  return p.drive(1.7).room('hall', 0.2).eq(['hp', 48, 0.7], ['pk', 1500, 0.6, 4], ['lp', 7500, 0.6]).out(0.5);
}
function meridian(r) {
  const p = new Patch(2, r);
  p.hiss(pop(0.03), [['hp', 300, 0.6], ['lp', 4200, 0.6]], { gain: 0.5, len: 0.3, colour: 'pink' });
  for (const [n, g, at] of [['D3', 0.6, 0.0001], ['A3', 0.42, 0.0001], ['D4', 0.4, 0.05], ['A4', 0.36, 0.1], ['E5', 0.26, 0.17], ['A5', 0.16, 0.24]]) for (const k of [0.9985, 1.0018])
    p.fm(N(n) * k, 2.001, t => 1.7 * exp(t, 0.22) + 0.15, t => (1 - exp(t, 0.006)) * exp(t, 0.55), { gain: g * 0.6, at });
  for (let i = 0; i < 9; i++) p.ring([[2349 * [1, 1.5, 2][i % 3] * j(r, 0.004), 0.4, 0.09]], { gain: 0.13, at: 0.24 + 0.05 * i, len: 0.6 });
  return p.room('plate', 0.34).eq(['hp', 110, 0.7], ['lp', 8000, 0.6]).out(0.7);
}
const STRUCK = {
  water: (p, r, f, at, gain) => {
    p.ring([[f, 0.6, 0.16], [f * 3.93, 0.16, 0.05]], { gain: 1.2 * gain, at });
    p.tone(t => 1.5 * f * (1 + 2.4 * t), pop(0.03, 0.003), { gain: 0.5 * gain, at: at + 0.04, len: 0.16 });
  },
  iron: (p, r, f, at, gain) => anvil(p, r, at, 1.2 * gain, f / 2, 0.24),
  glass: (p, r, f, at, gain) => p.ring([[f, 0.6, 0.4], [f * 2.76, 0.26, 0.16], [f * 5.4, 0.1, 0.06], [f / 2, 0.3, 0.12]], { gain: 1.1 * gain, at }),
  bell: (p, r, f, at, gain) => p.ring([[f / 2, 0.34, 0.6], [f, 0.5, 0.5], [f * 1.19, 0.3, 0.34], [f * 2, 0.3, 0.26], [f * 2.74, 0.16, 0.14]], { gain: 1.1 * gain, at }),
  forge: (p, r, f, at, gain) => {
    p.fm(f / 2, 1, t => 3.4 * exp(t, 0.12) + 0.8, t => (1 - exp(t, 0.012)) * exp(t, 0.2), { gain: 0.8 * gain, at });
    clank(p, r, at, 0.8 * gain, f / 1.5, 0.05);
  },
  sine: (p, r, f, at, gain) => {
    for (const k of [0.998, 1.002]) p.tone(f * k, t => (1 - exp(t, 0.02)) * exp(t, 0.42), { gain: 0.5 * gain, at });
  },
};
const CARDS = [
  ['water', ['D2', 'A2', 'D3'], 'A4', 'D5'], ['iron', ['G2', 'D3', 'G3'], 'G4', 'Bb4'], ['glass', ['C#2', 'G#2', 'C#3'], 'G#4', 'D5'],
  ['bell', ['E2', 'B2', 'E3'], 'E4', 'B4'], ['forge', ['B1', 'F#2', 'B2'], 'F#4', 'D#5'], ['sine', ['D2', 'A2', 'D3'], 'E5', 'F5'],
];
const card = index => r => {
  const [material, notes, first, second] = CARDS[index], p = new Patch(1.9, r), hit = STRUCK[material];
  toll(p, r, { gain: 0.62, tau: 0.42, bright: 1.6, notes, crack: 0.6, metal: 0.12 });
  hit(p, r, N(first), 0.26, 0.85);
  hit(p, r, N(second), 0.52, 1);
  return p.drive(1.3).room('hall', 0.28).eq(['hp', 55, 0.7], ['pk', 900, 0.6, 2], ['lp', 8000, 0.6]).out(0.6);
};
function wipe(r) {
  const p = new Patch(0.95, r), len = 0.46;
  p.hiss(t => swell(len, 0.6, 0.12)(t), null, { gain: 0.9, sweep: ['bp', glide(7600, 900, len), 0.62] });
  for (let i = 0; i < 24; i++) {
    const u = (i + r()) / 24, f = 5200 * (900 / 5200) ** u;
    p.ring([[f, 0.5, 0.05], [f * 2.76, 0.16, 0.02]], { gain: 0.3, at: 0.0001 + u * len, len: 0.4 });
  }
  smack(p, r, 0.004, 500, 6000, 0.8, len);
  p.ring([[587, 0.5, 0.14], [1621, 0.3, 0.09], [3170, 0.16, 0.05]], { gain: 0.8, at: len });
  return p.drive(1.3).room('plate', 0.26).eq(['hp', 190, 0.7], ['lp', 9000, 0.6]).out(0.25);
}
function quench(r) {
  const p = new Patch(1.8, r), spit = grain(r, 27, 0.35);
  p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - 0.2), 0.42) * spit(t), null, { gain: 1.2, sweep: ['bp', glide(4600 * j(r, 0.1), 1500, 1.5), 0.3] });
  p.hiss(t => ease(t / 0.2) * exp(Math.max(0, t - 0.3), 0.4), [['hp', 90, 0.6], ['lp', 620, 0.6]], { gain: 0.8, colour: 'pink' });
  for (let i = 0; i < 16; i++) {
    const f = 240 + 460 * r();
    p.tone(t => f * (1 + 7 * t), pop(0.024, 0.004), { gain: 0.2, at: 0.25 + 1.1 * r(), len: 0.12 });
  }
  return p.drive(1.2).room('field', 0.16).eq(['hp', 90, 0.7], ['lp', 7500, 0.6]).out(0.5);
}
const c = (n, make, bank = 'place') => ({ n, make, bank });
export default {
  ...Object.fromEntries(CARDS.map((_, i) => ['card.' + (i + 1), c(1, card(i))])),
  'place.1': c(1, tide), 'place.2': c(1, harbour), 'place.3': c(1, basalt), 'place.4': c(1, plate), 'place.5': c(1, iron), 'place.6': c(1, meridian),
  'mirror.wipe': c(1, wipe, 'sovereign'), 'hull.quench': c(1, quench, 'combat'),
};
