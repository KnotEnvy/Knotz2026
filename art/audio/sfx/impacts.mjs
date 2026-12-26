import { Patch, exp, fall, hump, pop } from './kit.mjs';

const j = (r, k) => 1 + r.bi() * k;
const smack = (p, r, tau, lo, hi, gain, at = 0) => p.hiss(t => (1 - exp(t, 0.00015)) * (0.8 * exp(t, tau) + 0.2 * exp(t, tau * 4)), [['hp', lo, 0.5], ['lp', hi, 0.6]], { gain, at, len: tau * 22 });
function sheet(p, r, { count = 60, lo, hi, tau, gain, at = 0, tilt = 0.3 }) {
  const modes = Array.from({ length: count }, (_, i) => { const f = lo * Math.pow(hi / lo, (i + r()) / count); return [f, (0.3 + 0.7 * r()) * Math.pow(f / 2500, tilt) / Math.sqrt(count) * 2.4, tau * (0.4 + 0.9 * r()) * Math.pow(lo / f, 0.35), r() * 6.283]; });
  return p.ring(modes, { gain, at });
}
const whine = (p, r, from, to, len, gain, at = 0) => p.hiss(t => Math.min(1, t / 0.004) * exp(t, len * 0.3), null, { gain, at, len, sweep: ['bp', t => (to + (from - to) * exp(t, len * 0.35)) * (1 + 0.02 * Math.sin(180 * t)), 0.93] });
function chip(r) {
  const p = new Patch(0.24, r), k = j(r, 0.2); smack(p, r, 0.0016, 900, 7000, 1); smack(p, r, 0.007, 160, 900 * k, 0.9);
  sheet(p, r, { lo: 850 * k, hi: 7200, tau: 0.017, gain: 0.5 }); if (r() < 0.6) sheet(p, r, { count: 36, lo: 1500 * k, hi: 6500, tau: 0.009, gain: 0.22, at: 0.013 + r() * 0.02 });
  return p.drive(1.5).room('field', 0.16).eq(['hp', 140, 0.7], ['lp', 7200, 0.6]).out(0.08);
}
function rail(r) {
  const p = new Patch(0.36, r), k = j(r, 0.16); smack(p, r, 0.0012, 1400, 9500, 1.1); smack(p, r, 0.011, 130, 700 * k, 0.9);
  sheet(p, r, { count: 80, lo: 1300 * k, hi: 9000, tau: 0.034, gain: 0.5 }); whine(p, r, 6200 * k, 2700, 0.2, 0.3 + 0.3 * r(), 0.004);
  return p.drive(1.5).room('field', 0.18).eq(['hp', 120, 0.7], ['lp', 9000, 0.6]).out(0.1);
}
function ricochet(r) {
  const p = new Patch(0.5, r), k = j(r, 0.18); smack(p, r, 0.0013, 1200, 9000, 1); smack(p, r, 0.008, 200, 1000, 0.6); sheet(p, r, { count: 70, lo: 1700 * k, hi: 8500, tau: 0.03, gain: 0.4 });
  whine(p, r, 5200 * k, 1500 * k, 0.42, 0.75, 0.005); whine(p, r, 3400 * k, 1050 * k, 0.36, 0.3, 0.009); return p.drive(1.3).room('field', 0.22).eq(['hp', 180, 0.7], ['lp', 8500, 0.6]).out(0.16);
}
function airburst(r) {
  const p = new Patch(0.42, r), k = j(r, 0.2); smack(p, r, 0.0022, 700, 6500, 1); p.hiss(t => (1 - exp(t, 0.0012)) * (0.7 * exp(t, 0.022) + 0.3 * exp(t, 0.075)), null, { gain: 1.1, colour: 'pink', sweep: ['lp', t => 420 + 3200 * k * exp(t, 0.025), 0.1] });
  smack(p, r, 0.016, 90, 420, 0.8); for (let i = 0; i < 3; i++) sheet(p, r, { count: 24, lo: 2200, hi: 7500, tau: 0.008, gain: 0.12, at: 0.02 + r() * 0.09 }); return p.drive(1.5).room('field', 0.24).eq(['hp', 80, 0.7], ['lp', 6500, 0.6]).out(0.14);
}
function armour(r) {
  const p = new Patch(0.42, r), k = j(r, 0.12), top = 3300 * k, bend = t => 0.8 + 0.2 * exp(t, 0.07);
  p.hiss(pop(0.004), [['hp', 900, 0.6], ['lp', 6500, 0.6]], { gain: 0.9, len: 0.03 }); p.hiss(pop(0.016), [['hp', 170, 0.6], ['lp', 820, 0.6]], { gain: 1.1, colour: 'pink', len: 0.1 });
  for (const [m, g, tau] of [[1, 0.1, 0.075], [1.347, 0.08, 0.06], [1.791, 0.05, 0.045], [2.41, 0.03, 0.03]]) p.tone(t => top * m * bend(t), pop(tau, 0.0008), { gain: g });
  p.metal(8, 1500 * k, 5200, 0.04, { gain: 0.22 }); return p.drive(1.2).room('field', 0.07).eq(['hp', 120, 0.7], ['lp', 9000, 0.6]).out(0.1);
}
function core(r) {
  const p = new Patch(0.34, r), k = j(r, 0.14), grain = Array.from({ length: 40 }, () => r() ** 2);
  smack(p, r, 0.0013, 1700, 10500, 1.1); p.hiss(t => (1 - exp(t, 0.0006)) * exp(t, 0.045) * (0.25 + 0.75 * grain[Math.floor(t * 210) % 40]), [['hp', 1500 * k, 0.6], ['pk', 3900 * k, 0.8, 4], ['lp', 9500, 0.6]], { gain: 1.2 });
  sheet(p, r, { count: 50, lo: 2600 * k, hi: 8800, tau: 0.045, gain: 0.3 }); smack(p, r, 0.012, 90, 260, 0.7); return p.drive(1.4).room('field', 0.16).eq(['hp', 90, 0.7], ['pk', 700, 0.8, -5]).out(0.1);
}
function blast(r, o) {
  const { len, low, tau, bright, debris = 0, stereo = false, lumps = 3, water = 0, wet = 0.15, drive = 2.1, crack = 1, sub = 1, earthy = false, front = 0 } = o, p = new Patch(len, r, stereo ? 2 : 1), k = j(r, 0.07);
  if (front) { smack(p, r, 0.0026, 900, 8500, front); p.hiss(t => (1 - exp(t, 0.0004)) * exp(t, 0.016), [['hp', 420, 0.5], ['lp', 5200, 0.6]], { gain: front * 0.8, len: 0.12, wide: true }); }
  p.hiss(t => (t < 0.0006 ? t / 0.0006 : (1 - t / 0.007) * exp(t, 0.005)), [['lp', 5200, 0.6]], { gain: 1.1 * crack, len: 0.04 }); p.tone(fall(low * 5 * k, low * 1.6, 0.006), pop(0.012), { gain: 0.9 * crack, len: 0.1 });
  p.tone(fall(low * 2.6 * k, low * k, tau * 0.22), t => (1 - exp(t, 0.001)) * (0.75 * exp(t, tau * 0.55) + 0.25 * exp(t, tau * 1.3)), { gain: 0.68 * sub, wave: 1.3 });
  for (let i = 0; i < lumps; i++) {
    const at = i ? r() * tau * 0.9 : 0, g = i ? 0.25 + 0.3 * r() : 1, w = tau * (0.5 + 0.6 * r()), rate = 14 + r() * 22, ph = r() * 6, centre = bright * (0.7 + 0.6 * r());
    p.hiss(t => pop(w, i ? 0.008 : 0.0015)(t) * (0.72 + 0.28 * Math.sin(rate * t * 6.28 + ph)), [['pk', low * 6, 0.8, 4], ['pk', 3300, 0.8, -4]], { gain: 2.4 * g, at, colour: 'pink', wide: true, sweep: ['lp', t => low * 3 + centre * 1.5 * exp(t, w * 0.6), 0.12] });
  }
  if (debris && earthy) {
    for (let i = 0; i < 9 * debris; i++) { const f = 190 + r() * 620; p.hiss(pop(0.022 + 0.03 * r(), 0.003), [['hp', f * 0.6, 0.6], ['lp', f * 1.7, 0.7]], { gain: 0.42 * exp(i, 6 * debris), at: 0.05 + r() * tau * 2.4, len: 0.2, pan: r.bi() * 0.7, colour: 'pink' }); }
    p.hiss(t => Math.min(1, t / 0.05) * exp(t, tau * 1.2) * (0.55 + 0.45 * Math.sin(31 * t + 7 * Math.sin(5 * t))), [['hp', 90, 0.6], ['lp', 520, 0.6]], { gain: 0.8, colour: 'brown', wide: true });
  } else if (debris) { p.clicks(38 * debris, t => Math.min(1, t / 0.05) * exp(t, tau * 1.1), { gain: 0.34, at: 0.03, lo: 700, hi: 4200, tau: 0.004 }); for (let i = 0; i < 4 * debris; i++) p.metal(5, 380 + r() * 500, 2600, 0.05 + 0.05 * r(), { gain: 0.24, at: 0.05 + r() * tau * 2, pan: r.bi() * 0.7 }); }
  if (water) splash(p, r, water, 0.05);
  return p.drive(drive).room('field', wet).eq(['hp', o.floor ?? (stereo ? 30 : 48), 0.7], ['pk', 3200, 0.8, earthy ? 1.5 : -2.5], ['hs', 7000, 0.7, earthy ? -3 : -2]).out(len * 0.35);
}
function splash(p, r, size, at = 0, dry = true) {
  p.hiss(hump(0.035 * size, 0.16 * size), [['hp', 240, 0.7], ['lp', dry ? 7000 : 4200, 0.6]], { gain: 0.95, at, colour: 'pink', wide: true, sweep: dry ? ['bp', t => 700 + 1500 * Math.min(1, t / (0.12 * size)) * exp(t, 0.35 * size), 0.15] : ['lp', t => 380 + 3000 * Math.min(1, t / (0.05 * size)) * exp(t, 0.15 * size), 0.1] });
  p.hiss(hump(0.02, 0.07 * size), [['bp', 260 / size, 0.8]], { gain: 1.1, at, colour: 'brown', wide: true });
  p.clicks(120, t => Math.min(1, t / (0.18 * size)) ** 2 * exp(Math.max(0, t - 0.18 * size), 0.2 * size), { gain: dry ? 0.1 : 0.07, at: at + 0.1 * size, lo: dry ? 1300 : 900, hi: dry ? 6500 : 3600, tau: 0.0016 });
  for (let i = 0; i < 7 * size; i++) { const f = (300 + r() * 700) / Math.sqrt(size); p.tone(t => f * (1 + 1.6 * t / 0.05), pop(0.014, 0.003), { gain: 0.12, at: at + 0.05 + r() * 0.35 * size, len: 0.07, pan: r.bi() * 0.6 }); }
}
function water(r, size, stereo) { const p = new Patch(0.45 + 0.65 * size, r, stereo ? 2 : 1); splash(p, r, size, 0, false); p.tone(fall(190 / size, 70, 0.03), pop(0.05 * size), { gain: 0.6 }); return p.drive(1.3).eq(['hp', 60, 0.7], ['pk', 3600, 0.9, -3]).out(0.25 * size); }
function finale(r) {
  const p = new Patch(5.2, r, 2), hits = [[0, 1.5, 0.9], [0.24, 0.8, 0.5], [0.46, 0.9, 0.55], [0.74, 1, 0.6], [1.08, 2.4, 1.15]];
  for (const [at, size, g] of hits) { const b = blast(r, { len: 1.3 + size * 0.9, low: 62 - size * 9, tau: 0.22 * size + 0.12, bright: 2600, debris: 1.5, stereo: true, lumps: 5, wet: 0.2 }); p.add(b, g, at + 0.0001); }
  p.hiss(t => Math.min(1, t / 0.4) * exp(t, 1.1), [['lp', 420, 0.6]], { gain: 0.9, at: 1.2, colour: 'brown', wide: true }); splash(p, r, 2.6, 1.7); p.clicks(26, t => exp(t, 0.9), { gain: 0.1, at: 1.3, lo: 500, hi: 3200, tau: 0.007 });
  return p.drive(1.6).room('sky', 0.12).eq(['hp', 28, 0.7], ['pk', 3200, 0.8, -2]).out(1.2);
}
const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  'hit.chip': c(10, chip), 'hit.rail': c(8, rail), reflect: c(5, ricochet), intercept: c(7, airburst), 'hit.armour': c(9, armour), 'hit.core': c(9, core),
  'hit.missile': c(4, r => blast(r, { len: 0.45, low: 88, tau: 0.075, bright: 2600, lumps: 2, wet: 0.08 })),
  'boom.small': c(7, r => blast(r, { len: 0.95, low: 74, tau: 0.13, bright: 3300, debris: 0.3, lumps: 5, wet: 0.2, sub: 0.85, floor: 52, earthy: true, front: 0.95, drive: 2.3 })),
  'boom.medium': c(5, r => blast(r, { len: 1.35, low: 60, tau: 0.22, bright: 3000, debris: 0.7, lumps: 6, wet: 0.18, sub: 0.95, floor: 40, earthy: true, front: 0.8, drive: 2.2 })),
  'boom.large': c(4, r => blast(r, { len: 1.8, low: 54, tau: 0.32, bright: 2500, debris: 1.6, stereo: true, lumps: 6, wet: 0.13, earthy: true }), 'wide'), 'boom.huge': c(2, r => blast(r, { len: 2.8, low: 45, tau: 0.52, bright: 2300, debris: 2.2, stereo: true, lumps: 8, wet: 0.16, earthy: true }), 'wide'), 'boom.boss': c(1, finale, 'boss'),
  'water.small': c(5, r => water(r, 0.7, false)), 'water.large': c(3, r => water(r, 1.7, true), 'wide'),
};
export { blast, smack, splash };
