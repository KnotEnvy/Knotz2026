import { Patch, exp, fall, hump, pop } from './kit.mjs';

const j = (r, k) => 1 + r.bi() * k;
function kestrel(r, hi) {
  const p = new Patch(hi ? 0.17 : 0.14, r), k = j(r, 0.035);
  for (const [at, g] of [[0, 1], [0.0065 + r() * 0.0015, 0.72]]) {
    p.tone(fall(460 * k, 196 * k, 0.009), pop(hi ? 0.021 : 0.017), { gain: 0.5 * g, at });
    p.hiss(pop(0.011), [['bp', 700 * k, 0.8]], { gain: 2 * g, at, colour: 'pink', len: 0.09 });
    p.hiss(pop(0.0045), [['bp', 1900 * k, 0.7], ['lp', 5200, 0.7]], { gain: 1.5 * g, at, len: 0.03 });
  }
  p.ring([[1180 * k, 0.16, 0.009], [1730 * k, 0.1, 0.007]]);
  if (hi) p.tone(fall(230, 104, 0.014), pop(0.028), { gain: 0.3 });
  return p.drive(1.7).room('close', 0.16).eq(['pk', 3400, 0.9, -4], ['lp', 6800, 0.6], ['hp', 90, 0.7]).out(0.03);
}
function manta(r, hi) {
  const p = new Patch(hi ? 0.19 : 0.16, r), k = j(r, 0.03);
  p.tone(fall(310 * k, 134 * k, 0.013), pop(0.024), { gain: 0.55 }); p.tone(fall(520 * k, 270 * k, 0.01), pop(0.013), { gain: 0.45 });
  p.hiss(pop(0.018), [['bp', 520 * k, 0.7]], { gain: 2, colour: 'pink', len: 0.12 }); p.hiss(pop(0.0055), [['bp', 1500 * k, 0.7], ['lp', 4600, 0.7]], { gain: 1.4, len: 0.04 });
  p.hiss(pop(0.012), [['bp', 900 * k, 1.2]], { gain: 0.9, at: 0.019, len: 0.06 });
  if (hi) p.tone(fall(170, 82, 0.02), pop(0.036), { gain: 0.32 });
  return p.drive(1.9).room('close', 0.18).eq(['pk', 3000, 0.9, -4], ['lp', 5600, 0.6], ['hp', 70, 0.7]).out(0.03);
}
function wraith(r, hi) {
  const p = new Patch(hi ? 0.18 : 0.15, r), k = j(r, 0.022);
  p.fm(fall(1650 * k, 520 * k, 0.011), 1.41, t => 2.2 * exp(t, 0.012), pop(0.02), { gain: 0.5 }); p.tone(fall(380 * k, 208 * k, 0.012), pop(0.02), { gain: 0.5 });
  p.ring([[783 * k, 0.16, 0.026], [1175 * k, 0.1, 0.02], [1960 * k, 0.045, 0.011]]); p.hiss(pop(0.0028), [['bp', 2300, 0.7], ['lp', 6000, 0.7]], { gain: 1, len: 0.02 }); p.hiss(pop(0.014), [['bp', 620, 0.8]], { gain: 1.4, colour: 'pink', len: 0.08 });
  if (hi) p.tone(fall(230, 118, 0.018), pop(0.03), { gain: 0.3 });
  return p.drive(1.4).room('close', 0.2).eq(['pk', 3300, 0.9, -4], ['lp', 7200, 0.6], ['hp', 95, 0.7]).out(0.03);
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
  'gun.kestrel': rr(8, r => kestrel(r, false)), 'gun.kestrel.hi': rr(8, r => kestrel(r, true)), 'gun.manta': rr(8, r => manta(r, false)), 'gun.manta.hi': rr(8, r => manta(r, true)), 'gun.wraith': rr(8, r => wraith(r, false)), 'gun.wraith.hi': rr(8, r => wraith(r, true)),
  missile: rr(4, r => rocket(r, 1)), sidewinder: rr(4, r => rocket(r, 0.72, 0.5)), torpedo: rr(3, torpedo),
  reflect: rr(4, r => flick(r, 1174, 0.6)), intercept: rr(5, r => flick(r, 740, 0.3)),
  'shot.small': rr(5, r => enemyShot(r, 'small')), 'shot.fan': rr(4, r => enemyShot(r, 'fan')), 'shot.fast': rr(4, r => enemyShot(r, 'fast')), 'shot.heavy': rr(4, r => enemyShot(r, 'heavy')), 'boss.shot': rr(6, bossShot),
};
