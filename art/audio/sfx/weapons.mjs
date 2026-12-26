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
function enemyShot(r, kind) {
  const spec = { small: [430, 250, 0.028, 0.5], fan: [310, 170, 0.045, 0.85], fast: [760, 330, 0.026, 0.4], heavy: [205, 92, 0.075, 1.1] }[kind], [a, b, tau, w] = spec, k = j(r, 0.05), p = new Patch(tau * 5 + 0.1, r);
  p.fm(fall(a * k * 1.6, b * k, tau * 0.6), 0.5, t => 1.6 * exp(t, tau), pop(tau, 0.0015), { gain: 0.8 }); p.hiss(pop(tau * 0.7), [['bp', b * 4.2, 0.9]], { gain: 2.4 * w, colour: 'pink' });
  if (kind !== 'small') p.tone(fall(a * 0.7, b * 0.55, tau * 0.7), pop(tau * 1.2), { gain: 0.45 * w }); if (kind === 'fan') for (const at of [0.012, 0.025]) p.hiss(pop(0.006), [['bp', 1100, 0.8]], { gain: 1, at, len: 0.05 });
  return p.drive(1.5).room('field', 0.1).eq(['lp', kind === 'fast' ? 5200 : 3400, 0.6], ['hp', 80, 0.7]).out(0.05);
}
function bossShot(r) {
  const p = new Patch(0.5, r), k = j(r, 0.05); p.tone(fall(230 * k, 64, 0.022), pop(0.06), { gain: 0.75, wave: 1.4 }); p.hiss(pop(0.006), [['bp', 1800, 0.6]], { gain: 1.5, len: 0.05 }); p.hiss(pop(0.045), null, { gain: 2.4, colour: 'pink', sweep: ['lp', t => 260 + 2600 * exp(t, 0.03), 0.15] }); p.metal(5, 340, 1500, 0.05, { gain: 0.2 });
  return p.drive(1.9).room('field', 0.16).eq(['lp', 4600, 0.6], ['hp', 46, 0.7]).out(0.1);
}
const rr = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  missile: rr(4, r => rocket(r, 1)), sidewinder: rr(4, dart), torpedo: rr(3, torpedo),
  'shot.small': rr(5, r => enemyShot(r, 'small')), 'shot.fan': rr(4, r => enemyShot(r, 'fan')), 'shot.fast': rr(4, r => enemyShot(r, 'fast')), 'shot.heavy': rr(4, r => enemyShot(r, 'heavy')), 'boss.shot': rr(6, bossShot),
};
