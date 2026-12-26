import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { anvil, clank, ease, grain } from './bosses.mjs';
import { groan, phrase, thunk, tidy } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k;
function volley(r) {
  const p = new Patch(0.62, r), k = j(r, 0.07); for (const [i, at] of [0.0001, 0.034, 0.066].entries()) { p.tone(fall(430 * k * 1.09 ** i, 128 * k, 0.045), pop(0.1, 0.002), { gain: 0.8 - 0.2 * i, at, wave: 1.6 }); p.hiss(pop(0.075, 0.003), [['hp', 150, 0.6], ['lp', 1500, 0.6]], { gain: 0.9 - 0.2 * i, at, colour: 'pink', len: 0.45 }); }
  p.tone(fall(150, 62, 0.04), pop(0.11), { gain: 0.8 }); p.hiss(hump(0.09, 0.09), [['bp', 820 * k, 0.6]], { gain: 0.5, colour: 'pink' }); return p.drive(1.6).room('field', 0.24).eq(['hp', 74, 0.7], ['pk', 700, 0.6, 5], ['lp', 3400, 0.7]).out(0.2);
}
function plate(r) {
  const p = new Patch(0.42, r), k = j(r, 0.07); smack(p, r, 0.0022, 600, 5200, 0.8); smack(p, r, 0.01, 110, 800, 1); p.tone(fall(200 * k, 74, 0.018), pop(0.045), { gain: 1, wave: 1.6 });
  p.ring([[236, 0.5, 0.05], [371, 0.45, 0.06], [548, 0.35, 0.045], [917, 0.22, 0.028], [1480, 0.12, 0.015]].map(([f, g, tau]) => [f * k * j(r, 0.02), g, tau, r() * TAU]), { gain: 1.1 }); return p.drive(1.6).room('hall', 0.16).eq(['hp', 85, 0.7], ['pk', 1250, 0.7, 6], ['hs', 2600, 0.7, 6], ['lp', 6500, 0.6]).out(0.16);
}
function crack(r) {
  const p = new Patch(1.15, r), k = j(r, 0.06), split = grain(r, 85, 0); smack(p, r, 0.003, 500, 8000, 1.4); smack(p, r, 0.02, 80, 1200, 1.1); anvil(p, r, 0.0001, 0.9, 126 * k, 0.24); p.tone(fall(190, 48, 0.03), pop(0.15), { gain: 1.3, wave: 2 });
  p.hiss(t => ease(t / 0.01) * exp(t, 0.16) * split(t), null, { gain: 1.4, at: 0.02, sweep: ['bp', t => 700 + 2300 * exp(t, 0.12), 0.55] }); for (let i = 0; i < 4; i++) clank(p, r, 0.1 + 0.36 * r(), 0.45, 330 + 380 * r(), 0.035); groan(p, r, { at: 0.08, len: 0.7, from: 360 * k, to: 170, gain: 0.9 });
  return p.drive(1.8).room('field', 0.2).eq(['hp', 46, 0.7], ['pk', 1500, 0.6, 4], ['lp', 7000, 0.6]).out(0.35);
}
function broken(r) {
  const p = new Patch(2, r); for (const [at, gain, base] of [[0.0001, 0.8, 112], [0.09, 0.8, 137], [0.2, 1.1, 88]]) { anvil(p, r, at, gain, base, 0.28); smack(p, r, 0.016, 90, 2200, gain, at); p.tone(fall(200, 42, 0.03), pop(0.18), { gain: 1.2 * gain, at, len: 0.9, wave: 2.2 }); }
  p.add(blast(r, { len: 1.3, low: 50, tau: 0.26, bright: 2300, debris: 0.8, lumps: 4, wet: 0.14, front: 0.5, earthy: true })[0], 0.9, 0.2); for (const [at, base] of [[0.42, 420], [0.55, 310], [0.71, 365], [0.92, 255]]) clank(p, r, at, 0.7, base * j(r, 0.06), 0.06); splash(p, r, 1.3, 0.95, false);
  return p.drive(1.8).room('field', 0.2).eq(['hp', 38, 0.7], ['pk', 1300, 0.6, 5], ['hs', 2800, 0.7, 4], ['lp', 7000, 0.6]).out(0.6);
}
function route(r) {
  const p = new Patch(1.35, r); thunk(p, 0.5); phrase(p, 'A4 D5 F#5 A5 D6 A6', { step: 0.05, gain: 0.5, body: 0.45 }); phrase(p, 'D5 F#5 A5', { step: 0.0004, gain: 0.34, kind: 'keys', body: 0.5 });
  for (let i = 0; i < 9; i++) { const f = 2349 * [1, 1.26, 1.5, 2][Math.floor(r() * 4)]; p.ring([[f, 0.4, 0.07], [f * 2.76, 0.12, 0.03]], { gain: 0.16, at: 0.26 + 0.045 * i, len: 0.5 }); } return tidy(p, 0.2, 'hall');
}
const CRIES = [[[0, 0.42, 1]], [[0, 0.15, 0.8], [0.19, 0.14, 0.85], [0.37, 0.14, 0.8], [0.55, 0.13, 0.65]], [[0, 0.2, 0.7], [0.26, 0.5, 1]], [[0, 0.34, 0.9], [0.42, 0.26, 0.6]]];
function gull(r, take) {
  const p = new Patch(1.3, r), k = j(r, 0.09), rasp = grain(r, 150, 0.55); for (const [at, len, size] of CRIES[take]) {
    const u = t => t / len, f = t => k * (680 + 520 * size * Math.sin(Math.PI * Math.min(1, u(t) * 1.25 + 0.12) ** 0.75)) * (1 + 0.018 * Math.sin(TAU * 27 * t)), env = t => ease(t / (0.12 * len)) * (1 - ease((u(t) - 0.55) / 0.45)) * rasp(at + t);
    for (const [m, g] of [[1, 0.3], [2, 0.6], [3, 0.42], [4, 0.2], [5, 0.1]]) p.tone(t => m * f(t), env, { gain: g * size, at: at + 0.0001, len: len + 0.02 }); p.hiss(env, null, { gain: 0.14 * size, at: at + 0.0001, len, sweep: ['bp', t => 2.2 * f(t), 0.7] });
  }
  return p.room('sky', 0.4).eq(['hp', 520, 0.7], ['pk', 2300, 1, 3], ['lp', 4200, 0.6]).out(0.35);
}
const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default { 'shot.volley': c(3, volley), 'plate.hit': c(4, plate), 'plate.crack': c(2, crack), 'plate.break': c(1, broken), route: c(1, route), gull: c(4, gull, 'gull') };
export { gull };
