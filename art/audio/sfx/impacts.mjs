import { Patch, exp, fall, hump, pop } from './kit.mjs';

const j = (r, k) => 1 + r.bi() * k;
const smack = (p, r, tau, lo, hi, gain, at = 0) => p.hiss(t => (1 - exp(t, 0.00015)) * (0.8 * exp(t, tau) + 0.2 * exp(t, tau * 4)), [['hp', lo, 0.5], ['lp', hi, 0.6]], { gain, at, len: tau * 22 });
function sheet(p, r, { count = 60, lo, hi, tau, gain, at = 0, tilt = 0.3 }) {
  const modes = Array.from({ length: count }, (_, i) => { const f = lo * Math.pow(hi / lo, (i + r()) / count); return [f, (0.3 + 0.7 * r()) * Math.pow(f / 2500, tilt) / Math.sqrt(count) * 2.4, tau * (0.4 + 0.9 * r()) * Math.pow(lo / f, 0.35), r() * 6.283]; });
  return p.ring(modes, { gain, at });
}
const whine = (p, r, from, to, len, gain, at = 0) => p.hiss(t => Math.min(1, t / 0.004) * exp(t, len * 0.3), null, { gain, at, len, sweep: ['bp', t => (to + (from - to) * exp(t, len * 0.35)) * (1 + 0.02 * Math.sin(180 * t)), 0.93] });
function chip(r) {
  const p = new Patch(0.6, r), k = j(r, 0.3), f = 330 * k; p.hiss(t => (1 - exp(t, 0.0012)) * exp(t, 0.008 + 0.008 * r()), [['hp', 260, 0.5], ['lp', 1500 * k, 0.6]], { gain: 1.1, colour: 'pink', len: 0.12 });
  p.tone(fall(f * 1.5, f * 0.8, 0.012), pop(0.022 + 0.012 * r(), 0.0015), { gain: 0.7 }); if (r() < 0.5) p.ring([[f * 2.7, 0.2, 0.05, r() * 6], [f * 4.3, 0.12, 0.035, r() * 6]], { gain: 0.7 });
  return p.drive(1.2).room('hall', 0.22).eq(['hp', 130, 0.7], ['lp', 3200, 0.7]).out(0.25);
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
  const p = new Patch(0.6, r), k = j(r, 0.25); p.hiss(t => (1 - exp(t, 0.003)) * (0.7 * exp(t, 0.03) + 0.3 * exp(t, 0.09)), null, { gain: 1.2, colour: 'pink', sweep: ['lp', t => 300 + 1700 * k * exp(t, 0.03), 0.1] }); smack(p, r, 0.018, 90, 420, 0.8);
  return p.drive(1.3).room('hall', 0.24).eq(['hp', 80, 0.7], ['lp', 3000, 0.6]).out(0.25);
}
function armour(r) {
  const p = new Patch(0.9, r), k = j(r, 0.22), f = 262 * k; p.hiss(t => (1 - exp(t, 0.001)) * exp(t, 0.009), [['hp', 200, 0.5], ['lp', 2100, 0.6]], { gain: 0.8, colour: 'pink', len: 0.09 });
  p.ring([[f, 0.4, 0.16], [f * 1.58, 0.36, 0.2], [f * 2.24, 0.26, 0.15], [f * 3.42, 0.2, 0.1], [f * 5.1, 0.12, 0.055]].map(([q, g, tau]) => [q * j(r, 0.03), g * (0.5 + 0.8 * r()), tau * (0.7 + 0.6 * r()), r() * 6.283])); p.tone(fall(150 * k, 88, 0.02), pop(0.04, 0.002), { gain: 0.5 });
  return p.drive(1.1).room('hall', 0.32).eq(['hp', 110, 0.7], ['lp', 3600, 0.7]).out(0.35);
}
function core(r) {
  const p = new Patch(0.8, r), k = j(r, 0.16), grain = Array.from({ length: 48 }, () => 0.15 + 0.85 * r() ** 2);
  p.hiss(t => (1 - exp(t, 0.004)) * exp(t, 0.13) * grain[Math.floor(t * 70) % 48], null, { gain: 1.3, sweep: ['bp', t => k * (900 + 2600 * (1 - exp(t, 0.07))), 0.4] }); p.tone(t => k * (190 + 260 * (1 - exp(t, 0.09))), pop(0.09, 0.004), { gain: 0.5, wave: 2 });
  p.tone(fall(130, 62, 0.02), pop(0.07), { gain: 0.8 }); return p.drive(1.4).room('hall', 0.26).eq(['hp', 70, 0.7], ['lp', 5200, 0.6]).out(0.3);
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
function water(r, size, stereo) { const p = new Patch(stereo ? 1.3 : 0.62, r, stereo ? 2 : 1); splash(p, r, size, 0, false); p.tone(fall(190 / size, 70, 0.03), pop(0.05 * size), { gain: 0.6 }); return p.drive(1.3).eq(['hp', 60, 0.7], ['pk', 3600, 0.9, -3]).out(0.25 * size); }
function deep(p, r, { at, from, to, tau, gain, wave = 2.2 }) { p.tone(fall(from, to, tau * 0.18), t => (1 - exp(t, 0.004)) * (0.6 * exp(t, tau * 0.5) + 0.4 * exp(t, tau)), { gain, at, wave }); }
function struck(r) {
  const p = new Patch(2, r, 2); p.add(blast(r, { len: 1.8, low: 52, tau: 0.3, bright: 3000, debris: 1.2, stereo: true, lumps: 5, wet: 0.18, front: 0.9, earthy: true }), 1, 0.0001); deep(p, r, { at: 0.0001, from: 170, to: 46, tau: 0.45, gain: 0.8 });
  for (const pan of [-0.6, 0.6]) { p.hiss(t => (1 - exp(t, 0.0001)) * (0.75 * exp(t, 0.0014) + 0.25 * exp(t, 0.011)), [['hp', 1300, 0.5], ['lp', 11500, 0.6]], { gain: 2.6, len: 0.16, pan }); p.metal(18, 700, 7000, 0.07, { gain: 0.6, at: 0.002, len: 0.6, pan }); }
  p.metal(26, 150, 1700, 0.22, { gain: 0.5, at: 0.01 }); return p.drive(1.7).room('sky', 0.1).eq(['hp', 34, 0.7], ['pk', 70, 0.8, 3], ['pk', 360, 0.7, -3], ['pk', 2400, 0.6, 5], ['lp', 11000, 0.6]).out(0.6);
}
function burstOpen(r) {
  const p = new Patch(1.5, r, 2), k = j(r, 0.16); p.add(blast(r, { len: 1.35, low: 58 * k, tau: 0.24, bright: 2300 * k, debris: 0.9, stereo: true, lumps: 5, wet: 0.2, front: 0.4, earthy: true }), 1, 0.0001); deep(p, r, { at: 0.0001, from: 130 * k, to: 50 * k, tau: 0.3, gain: 0.6 });
  return p.drive(1.5).room('sky', 0.12).eq(['hp', 40, 0.7], ['pk', 360, 0.7, -2], ['pk', 2300, 0.6, 5], ['lp', 9000, 0.6]).out(0.5);
}
function goesDown(r) {
  const p = new Patch(3.1, r, 2), at = 0.16; p.hiss(t => (t / at) ** 2 * (t < at ? 1 : 0), null, { gain: 0.5, len: at, wide: true, colour: 'pink', sweep: ['bp', t => 240 + 1500 * (t / at) ** 2, 0.35] });
  p.add(blast(r, { len: 3.6, low: 40, tau: 0.75, bright: 3000, debris: 2.4, stereo: true, lumps: 9, wet: 0.2, front: 1, earthy: true }), 1.2, at); p.add(blast(r, { len: 2.6, low: 34, tau: 0.6, bright: 1700, debris: 1.4, stereo: true, lumps: 6, wet: 0.2, earthy: true }), 1, at + 0.21);
  deep(p, r, { at, from: 150, to: 33, tau: 1.3, gain: 1.1, wave: 3 }); deep(p, r, { at: at + 0.21, from: 96, to: 41, tau: 0.9, gain: 0.7 });
  p.hiss(t => Math.min(1, t / 0.25) * exp(t, 0.95) * (0.7 + 0.3 * Math.sin(43 * t + 5 * Math.sin(7 * t))), [['hp', 38, 0.6], ['lp', 260, 0.6]], { gain: 1.5, at: at + 0.1, colour: 'brown', wide: true });
  return p.drive(1.7).room('sky', 0.16).eq(['hp', 28, 0.7], ['pk', 300, 0.6, 6], ['pk', 1700, 0.6, 5], ['lp', 7000, 0.6]).out(1.4);
}
const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  'hit.chip': c(5, chip), 'hit.rail': c(5, rail), reflect: c(4, ricochet), intercept: c(4, airburst), 'hit.armour': c(4, armour), 'hit.core': c(4, core),
  'hit.missile': c(3, r => blast(r, { len: 0.45, low: 88, tau: 0.075, bright: 2600, lumps: 2, wet: 0.08 })),
  'boom.small': c(5, r => blast(r, { len: 0.68, low: 74, tau: 0.09, bright: 4000, debris: 0.3, lumps: 4, wet: 0.2, sub: 0.85, floor: 52, earthy: true, front: 0.95, drive: 2.3 })),
  'boom.medium': c(3, r => blast(r, { len: 1.35, low: 60, tau: 0.22, bright: 3000, debris: 0.7, lumps: 6, wet: 0.18, sub: 0.95, floor: 40, earthy: true, front: 0.8, drive: 2.2 })),
  'boom.large': c(3, r => blast(r, { len: 1.8, low: 54, tau: 0.32, bright: 2500, debris: 1.6, stereo: true, lumps: 6, wet: 0.13, earthy: true }), 'wide'), 'boom.huge': c(2, r => blast(r, { len: 2.8, low: 45, tau: 0.52, bright: 2300, debris: 2.2, stereo: true, lumps: 8, wet: 0.16, earthy: true }), 'wide'), 'boom.boss': c(1, struck, 'boss'), 'boss.burst': c(3, burstOpen, 'leviathan-wide'), 'boss.end': c(1, goesDown, 'leviathan-wide'),
  'water.small': c(4, r => water(r, 0.7, false)), 'water.large': c(2, r => water(r, 1.7, true), 'wide'),
};
export { blast, smack, splash };
