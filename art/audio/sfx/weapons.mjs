import { Patch, exp, fall, hump, pop } from './kit.mjs';

const j = (r, k) => 1 + r.bi() * k;
const snap = (tau, rise = 0.00025) => t => (1 - exp(t, rise)) * (0.8 * exp(t, tau) + 0.2 * exp(t, tau * 3.2));
const bolt = (p, at, g, lo = 2200, hi = 7600) => p.hiss(snap(0.0009, 0.0001), [['hp', lo, 0.7], ['lp', hi, 0.7]], { gain: g, at, len: 0.014 });
const push = (p, cut, tau, g) => p.hiss(pop(tau, 0.0025), [['lp', cut, 0.7], ['lp', cut * 1.3, 0.7]], { gain: g, colour: 'pink', len: tau * 7 });
const air = (p, cut, tau, g) => p.hiss(pop(tau, 0.006), [['hp', 260, 0.6], ['lp', cut, 0.6]], { gain: g, colour: 'pink' });
function kestrel(r, hi) {
  const p = new Patch(0.21, r), k = j(r, 0.16), barrels = hi ? 3 : 2;
  for (let i = 0; i < barrels; i++) {
    const at = i * (0.0105 + r() * 0.004), g = i ? 0.5 + 0.25 * r() : 1;
    p.hiss(snap(0.0026 + r() * 0.0012), [['hp', 1000, 0.6], ['pk', 2300 * k, 0.5, 3], ['lp', 6200 + r() * 1400, 0.6]], { gain: 1.25 * g, at, len: 0.05 });
    p.hiss(snap(0.009), [['hp', 280, 0.5], ['lp', 1500 * k, 0.5]], { gain: 0.95 * g, at, colour: 'pink', len: 0.07 });
  }
  bolt(p, 0.037 + r() * 0.007, 0.2 + 0.1 * r()); bolt(p, 0.055 + r() * 0.008, 0.1 + 0.08 * r(), 1500, 5200);
  push(p, hi ? 135 : 160, hi ? 0.032 : 0.025, hi ? 1.5 : 1.2); air(p, 1600, 0.034, 0.2);
  return p.drive(1.25).eq(['hp', 60, 0.7]).out(0.05);
}
function manta(r, hi) {
  const p = new Patch(0.24, r), k = j(r, 0.14);
  p.hiss(snap(0.0045 + r() * 0.0015), [['hp', 420, 0.6], ['lp', 3300 * k, 0.6]], { gain: 1.1, len: 0.07 });
  p.hiss(snap(0.019, 0.0008), [['hp', 150, 0.5], ['lp', 780 * k, 0.6]], { gain: 1.4, colour: 'pink', len: 0.13 });
  if (hi) p.hiss(snap(0.012, 0.0008), [['hp', 200, 0.5], ['lp', 1100, 0.6]], { gain: 0.7, at: 0.019 + r() * 0.005, colour: 'pink', len: 0.1 });
  bolt(p, 0.05 + r() * 0.009, 0.2 + 0.1 * r(), 900, 3400); push(p, 110, hi ? 0.05 : 0.04, 1.9); air(p, 950, 0.045, 0.24);
  return p.drive(1.4).eq(['hp', 44, 0.7]).out(0.06);
}
function wraith(r, hi) {
  const p = new Patch(0.22, r), k = j(r, 0.12), fallTo = 1300 * k;
  p.hiss(snap(0.0062), [['hp', 700, 0.6]], { gain: 1.15, len: 0.06, sweep: ['bp', t => fallTo + 6200 * exp(t, 0.0034), 0.12] });
  p.hiss(t => snap(0.012)(t) * (r() < 0.07 ? 1 : 0.06), [['hp', 2600, 0.6], ['lp', 9000, 0.6]], { gain: hi ? 0.62 : 0.45, at: 0.004, len: 0.07 });
  p.hiss(snap(0.008), [['hp', 240, 0.5], ['lp', 1000, 0.6]], { gain: 0.8, colour: 'pink', len: 0.06 });
  if (hi) p.hiss(snap(0.005), [['hp', 700, 0.6]], { gain: 0.6, at: 0.017 + r() * 0.004, len: 0.05, sweep: ['bp', t => 1000 + 4200 * exp(t, 0.004), 0.12] });
  push(p, 170, hi ? 0.028 : 0.021, 1.15); air(p, 2400, 0.03, 0.14);
  return p.drive(1.2).eq(['hp', 70, 0.7], ['lp', 9000, 0.6]).out(0.05);
}
function rocket(r, size, body = 1) {
  const p = new Patch(0.62 * size, r), k = j(r, 0.06);
  p.tone(fall(210 * k / size, 74 / size, 0.03), pop(0.05 * size), { gain: 0.9 * body }); p.hiss(pop(0.006), [['bp', 1400, 0.6]], { gain: 0.7, len: 0.05 });
  p.hiss(hump(0.05 * size, 0.13 * size), [['hp', 220, 0.7]], { gain: 1.7, colour: 'pink', sweep: ['bp', t => 520 * k + 1900 * Math.min(1, t / (0.35 * size)), 0.45] });
  p.hiss(hump(0.03, 0.1 * size), [['bp', 260 / size, 0.9]], { gain: 1.2, colour: 'pink' });
  return p.drive(1.6).room('field', 0.12).eq(['lp', 6500, 0.6], ['hp', 60, 0.7]).out(0.12);
}
function torpedo(r) {
  const p = new Patch(0.85, r); p.tone(fall(130, 52, 0.05), pop(0.11), { gain: 1 }); p.ring([[205, 0.5, 0.05], [318, 0.3, 0.04]]);
  p.hiss(hump(0.07, 0.17), null, { gain: 1.7, colour: 'pink', sweep: ['bp', t => 340 + 900 * exp(t, 0.2), 0.3] });
  for (let i = 0; i < 7; i++) { const f = 260 + r() * 520; p.tone(t => f * (1 + 2.2 * t / 0.06), pop(0.018, 0.004), { gain: 0.16, at: 0.12 + r() * 0.45, len: 0.08 }); }
  return p.drive(1.6).eq(['lp', 4200, 0.6], ['hp', 42, 0.7]).out(0.15);
}
function flick(r, f, up) {
  const p = new Patch(0.24, r), k = f * j(r, 0.05); p.ring([[k, 0.6, 0.045], [k * 1.504, 0.35, 0.032], [k * 2.31, 0.18, 0.016]]); p.fm(t => k * (0.7 + up * Math.min(1, t / 0.05)), 2.01, t => 1.8 * exp(t, 0.02), pop(0.03, 0.002), { gain: 0.4 });
  p.hiss(pop(0.003), [['bp', 2400, 0.7]], { gain: 0.4, len: 0.02 }); p.tone(fall(420, 240, 0.02), pop(0.018), { gain: 0.35 });
  return p.room('close', 0.25).eq(['lp', 7600, 0.6]).out(0.05);
}
function swat(r) {
  const p = new Patch(0.2, r), k = j(r, 0.12); p.hiss(pop(0.007, 0.0012), [['hp', 500, 0.6], ['lp', 3600 * k, 0.6]], { gain: 0.8, len: 0.06 }); p.hiss(pop(0.018, 0.002), [['hp', 160, 0.6], ['lp', 700, 0.6]], { gain: 0.9, colour: 'pink', len: 0.12 });
  p.metal(6, 900 * k, 2600, 0.02, { gain: 0.14, at: 0.003 }); return soften(p, ['lp', 5200, 0.6]).out(0.06);
}
const soften = (p, ...bands) => p.eq(['hp', 90, 0.7], ...bands);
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
  'gun.kestrel': rr(10, r => kestrel(r, false)), 'gun.kestrel.hi': rr(10, r => kestrel(r, true)), 'gun.manta': rr(10, r => manta(r, false)), 'gun.manta.hi': rr(10, r => manta(r, true)), 'gun.wraith': rr(10, r => wraith(r, false)), 'gun.wraith.hi': rr(10, r => wraith(r, true)),
  missile: rr(4, r => rocket(r, 1)), sidewinder: rr(4, r => rocket(r, 0.72, 0.5)), torpedo: rr(3, torpedo),
  reflect: rr(4, r => flick(r, 1174, 0.6)), intercept: rr(6, swat),
  'shot.small': rr(5, r => enemyShot(r, 'small')), 'shot.fan': rr(4, r => enemyShot(r, 'fan')), 'shot.fast': rr(4, r => enemyShot(r, 'fast')), 'shot.heavy': rr(4, r => enemyShot(r, 'heavy')), 'boss.shot': rr(6, bossShot),
};
