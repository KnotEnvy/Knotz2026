import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { smack } from './impacts.mjs';

const j = (r, k) => 1 + r.bi() * k;
function rocket(r, size, body = 1) {
  const p = new Patch(0.95 * size, r), k = j(r, 0.1); smack(p, r, 0.004, 500, 6500, 0.9); smack(p, r, 0.028 * size, 60, 380, 1.1 * body);
  const flutter = Array.from({ length: 64 }, () => 0.55 + 0.45 * r()), crackle = t => { const q = t * 85, i = Math.floor(q); return flutter[i % 64] + (flutter[(i + 1) % 64] - flutter[i % 64]) * (q - i); };
  p.hiss(t => (1 - exp(t, 0.012)) * (0.65 * exp(t, 0.1 * size) + 0.35 * exp(t, 0.26 * size)) * crackle(t), [['hp', 130, 0.6]], { gain: 2, colour: 'pink', sweep: ['lp', t => 520 + 4300 * k * exp(t, 0.13 * size), 0.12] });
  p.hiss(t => Math.min(1, t / 0.05) * exp(t, 0.16 * size), [['hp', 1500, 0.6], ['lp', 6000, 0.6]], { gain: 0.4 * size }); return p.drive(1.8).room('field', 0.26).eq(['hp', 50, 0.7], ['lp', 7000, 0.6]).out(0.25 * size);
}
function torpedo(r) {
  const p = new Patch(1.25, r), k = j(r, 0.08), flutter = Array.from({ length: 48 }, () => 0.5 + 0.5 * r());
  smack(p, r, 0.003, 700, 8000, 1.1); smack(p, r, 0.03, 110, 900, 1.2); p.tone(fall(210 * k, 58, 0.03), pop(0.13), { gain: 0.9, wave: 1.5 });
  p.hiss(t => (1 - exp(t, 0.006)) * (0.6 * exp(t, 0.1) + 0.4 * exp(t, 0.3)) * flutter[Math.floor(t * 64) % 48], [['hp', 160, 0.6]], { gain: 2.1, colour: 'pink', sweep: ['lp', t => 700 + 4800 * k * exp(t, 0.16), 0.12] });
  p.hiss(hump(0.09, 0.2), [['hp', 1400, 0.6], ['lp', 6000, 0.6]], { gain: 0.5 }); return p.drive(1.9).room('field', 0.3).eq(['hp', 46, 0.7], ['pk', 420, 0.8, -2], ['lp', 7600, 0.6]).out(0.35);
}
function dart(r) {
  const p = new Patch(0.7, r), k = j(r, 0.12); smack(p, r, 0.0022, 1200, 9500, 1.1); smack(p, r, 0.014, 180, 900, 0.7);
  p.hiss(t => (1 - exp(t, 0.004)) * (0.7 * exp(t, 0.07) + 0.3 * exp(t, 0.2)), [['hp', 500, 0.6]], { gain: 1.7, sweep: ['bp', t => k * (1500 + 2600 * (1 - exp(t, 0.12))), 0.35] }); return p.drive(1.6).room('field', 0.28).eq(['hp', 130, 0.7], ['lp', 8200, 0.6]).out(0.2);
}
function voiced(p, r, { from, to, tau, gain = 1, at = 0, bend = 0.5, growl = 0 }) {
  const f = fall(from, to, tau * bend), env = t => (1 - exp(t, 0.0045)) * exp(t, tau) * (1 + growl * Math.sin(2 * Math.PI * 34 * t));
  return p.fm(f, 1, t => 1.5 * exp(t, tau) + 0.35, env, { gain: 0.8 * gain, at }).tone(t => f(t) * 0.5, env, { gain: 0.4 * gain, at }).tone(t => f(t) * 1.006, env, { gain: 0.3 * gain, at });
}
const SPEECH = { small: { from: 640, to: 330, tau: 0.05 }, fan: { from: 470, to: 215, tau: 0.065 }, fast: { from: 1050, to: 400, tau: 0.055 }, heavy: { from: 300, to: 98, tau: 0.14, growl: 0.35 } };
function enemyShot(r, kind) {
  const s = SPEECH[kind], k = j(r, 0.05), p = new Patch(s.tau * 5 + 0.14, r), one = { ...s, from: s.from * k, to: s.to * k };
  if (kind === 'fan') [1, 0.94, 0.88].forEach((m, i) => voiced(p, r, { ...one, from: one.from * m, to: one.to * m, gain: 0.8, at: 0.0001 + i * 0.026 })); else voiced(p, r, one);
  return p.drive(1.3).room('field', 0.2).eq(['hp', 90, 0.7], ['pk', kind === 'heavy' ? 420 : 780, 1.2, 4], ['lp', kind === 'fast' ? 3200 : 2300, 0.7]).out(0.06);
}
function bossShot(r) {
  const p = new Patch(0.75, r), k = j(r, 0.05); voiced(p, r, { from: 380 * k, to: 82 * k, tau: 0.15, gain: 1, growl: 0.3 }); p.tone(fall(170 * k, 52, 0.03), pop(0.09), { gain: 0.8, wave: 1.4 }); p.hiss(pop(0.05, 0.004), [['lp', 700, 0.6]], { gain: 0.9, colour: 'pink' });
  return p.drive(1.7).room('field', 0.22).eq(['hp', 46, 0.7], ['pk', 520, 1, 3], ['lp', 2400, 0.7]).out(0.16);
}
const rr = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  missile: rr(4, r => rocket(r, 1)), sidewinder: rr(4, dart), torpedo: rr(3, torpedo),
  'shot.small': rr(5, r => enemyShot(r, 'small')), 'shot.fan': rr(4, r => enemyShot(r, 'fan')), 'shot.fast': rr(4, r => enemyShot(r, 'fast')), 'shot.heavy': rr(4, r => enemyShot(r, 'heavy')), 'boss.shot': rr(6, bossShot),
};
export { voiced };
