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
function overload(r) {
  const p = new Patch(1.42, r), len = 1.24, up = swell(len, 1.1, 0.02), arc = grain(r, 90, 0.05), shake = grain(r, 34, 0.5);
  for (const [m, g] of [[1, 0.5], [1.012, 0.4], [2.03, 0.3], [3.6, 0.14]]) p.tone(glide(150 * m, 640 * m, len, 1.5), t => up(t) * shake(t), { gain: g, wave: 3 });
  p.hiss(t => up(t) * arc(t), [['hp', 900, 0.6], ['lp', 6500, 0.6]], { gain: 1.1 });
  p.hiss(up, null, { gain: 1, colour: 'pink', sweep: ['bp', glide(260, 2400, len), 0.4] });
  for (let i = 0; i < 11; i++) clank(p, r, 0.0001 + 1.2 * (i / 11) ** 0.7, 0.5, 280 + 55 * i, 0.03);
  return p.drive(1.8).room('field', 0.18).eq(['hp', 80, 0.7], ['pk', 1500, 0.6, 3], ['lp', 7000, 0.6]).out(0.12);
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
function flood(r) {
  const p = new Patch(3.4, r), gulp = grain(r, 8, 0.2), body = t => ease(t / 0.5) * exp(Math.max(0, t - 1.7), 0.6);
  p.hiss(t => body(t) * gulp(t), [['hp', 60, 0.6], ['pk', 210, 0.9, 6], ['lp', 900, 0.6]], { gain: 2.2, colour: 'brown' });
  p.hiss(body, null, { gain: 1.1, colour: 'pink', sweep: ['bp', t => 1500 - 800 * ease(t / 2.6), 0.3] });
  for (const [at, len] of [[0.1, 1.2], [0.9, 1.4], [1.7, 1.3]]) p.hiss(t => ease(t / 0.08) * exp(t, len * 0.3), null, { gain: 0.65, at, len, sweep: ['bp', glide(5000 * j(r, 0.15), 2000, len), 0.5] });
  bubbles(p, r, 60, { at: 0.4, spread: 2.5, gain: 0.26 });
  groan(p, r, { at: 1.1, len: 1.8, from: 190, to: 74, gain: 0.8 });
  return p.drive(1.5).room('hall', 0.2).eq(['hp', 42, 0.7], ['pk', 1100, 0.6, 4], ['lp', 6000, 0.6]).out(1);
}
function close(r) {
  const p = new Patch(3.4, r), up = 0.7, seethe = grain(r, 21, 0.3), rain = grain(r, 60, 0.5);
  p.hiss(t => swell(up, 1.2, 0.05)(t) * seethe(t), null, { gain: 1.5, colour: 'pink', sweep: ['lp', glide(420, 2600, up), 0.2] });
  bubbles(p, r, 34, { at: 0.05, spread: up, lo: 130, hi: 420, gain: 0.3, shape: 0.6 });
  p.add(blast(r, { len: 1.4, low: 44, tau: 0.3, bright: 1500, lumps: 4, wet: 0.16, earthy: true })[0], 1.1, up);
  splash(p, r, 2.6, up, false);
  p.hiss(t => hump(0.4, 0.42)(t) * rain(t), [['hp', 500, 0.6], ['lp', 6500, 0.6]], { gain: 0.9, at: up + 0.25 });
  bubbles(p, r, 26, { at: up + 0.9, spread: 1.6, gain: 0.2, shape: 1.6 });
  return p.drive(1.6).room('field', 0.2).eq(['hp', 38, 0.7], ['pk', 1300, 0.6, 4], ['lp', 7000, 0.6]).out(1.1);
}
const c = make => ({ n: 1, make, bank: 'leviathan' });
export default { 'leviathan.pass': c(pass), 'leviathan.overload': c(overload), 'leviathan.rend': c(rend), 'leviathan.flood': c(flood), 'leviathan.close': c(close) };
