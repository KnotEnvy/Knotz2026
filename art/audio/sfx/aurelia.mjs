import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack } from './impacts.mjs';

function steam(p, r, at, len, gain, from = 5200, to = 1500) {
  p.hiss(t => Math.min(1, t / 0.03) * exp(t, len * 0.38) * (0.82 + 0.18 * Math.sin(47 * t + 5 * Math.sin(9 * t))), null, { gain, at, len, wide: true, sweep: ['bp', t => to + (from - to) * exp(t, len * 0.3), 0.55] });
}
function clang(p, r, at, gain, lo = 170) { smack(p, r, 0.004, 300, 5200, gain * 0.9, at); p.metal(34, lo, 2300, 0.17, { gain: gain * 1.1, at, len: 1.1 }); p.tone(fall(210, 62, 0.03), pop(0.12), { gain: gain * 0.9, at, len: 0.7, wave: 1.6 }); }
function door(r) {
  const p = new Patch(2.2, r, 2); clang(p, r, 0.0001, 0.75, 240); clang(p, r, 0.2, 1);
  p.hiss(t => Math.min(1, t / 0.35) * exp(Math.max(0, t - 0.5), 0.4) * (0.75 + 0.25 * Math.sin(23 * t + 4 * Math.sin(11 * t))), [['hp', 60, 0.6], ['lp', 900, 0.6]], { gain: 1.5, at: 0.22, colour: 'pink', wide: true }); steam(p, r, 0.26, 1.5, 0.6);
  return p.drive(1.9).room('field', 0.2).eq(['hp', 42, 0.7], ['lp', 6500, 0.6]).out(0.6);
}
function boiler(r) {
  const p = new Patch(3, r, 2); p.add(blast(r, { len: 2.4, low: 50, tau: 0.42, bright: 2500, debris: 1.8, stereo: true, lumps: 7, wet: 0.14, earthy: true, front: 0.6 }), 1, 0.0001);
  clang(p, r, 0.0001, 0.5, 140); steam(p, r, 0.12, 2.6, 0.75, 6500, 1100); for (let i = 0; i < 5; i++) p.metal(12, 260 + 300 * r(), 2600, 0.12, { gain: 0.24, at: 0.35 + r() * 1.3, len: 0.9, pan: r.bi() * 0.8 });
  return p.drive(1.7).room('field', 0.14).eq(['hp', 32, 0.7], ['lp', 8000, 0.6]).out(0.9);
}
function stoke(r) {
  const p = new Patch(0.62, r), k = 1 + r.bi() * 0.1; smack(p, r, 0.003, 260, 4200, 0.8); p.tone(fall(330 * k, 78, 0.03), pop(0.075), { gain: 1, wave: 1.8 });
  p.hiss(t => (1 - exp(t, 0.002)) * (0.7 * exp(t, 0.05) + 0.3 * exp(t, 0.16)), null, { gain: 1.2, colour: 'pink', sweep: ['lp', t => 380 + 2800 * k * exp(t, 0.06), 0.1] }); p.metal(18, 230 * k, 1700, 0.05, { gain: 0.45 });
  return p.drive(1.9).room('field', 0.16).eq(['hp', 60, 0.7], ['lp', 5600, 0.6]).out(0.2);
}
function thunder(r) {
  const p = new Patch(4, r), rolls = 9 + Math.floor(r() * 4);
  p.hiss(t => pop(0.07, 0.004)(t) * (0.7 + 0.3 * Math.sin(70 * t)), [['hp', 120, 0.6], ['lp', 2600, 0.6]], { gain: 0.8, len: 0.6, colour: 'pink' });
  for (let i = 0; i < rolls; i++) { const at = i ? 0.05 + 2.2 * r() ** 1.4 : 0.0001; p.hiss(hump(0.05 + 0.1 * r(), 0.22 + 0.4 * r()), [['hp', 38, 0.6], ['lp', (260 + 520 * r()) * exp(at, 2.4), 0.6]], { gain: (0.6 + 0.7 * r()) * exp(at, 1.7), at, len: 1.7, colour: 'brown' }); }
  return p.drive(1.5).room('sky', 0.3).eq(['hp', 36, 0.7], ['lp', 3600, 0.6]).out(1.4);
}
const c = (n, make, bank = 'aurelia') => ({ n, make, bank });
export default { 'reactor.open': c(1, door), 'reactor.break': c(1, boiler), 'aurelia.shot': c(4, r => { const [x] = stoke(r); return [x, x.slice()]; }), thunder: c(3, thunder, 'weather') };
