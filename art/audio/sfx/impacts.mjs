import { Patch, exp, fall, hump, pop } from './kit.mjs';

const j = (r, k) => 1 + r.bi() * k;
function chip(r) { const p = new Patch(0.11, r), k = j(r, 0.12); p.tone(fall(520 * k, 260 * k, 0.006), pop(0.012), { gain: 0.8 }); p.metal(5, 900, 3600, 0.012, { gain: 0.6 }); p.hiss(pop(0.004), [['bp', 1900 * k, 0.8]], { gain: 0.6, len: 0.03 }); return p.drive(1.4).eq(['lp', 6500, 0.6], ['hp', 180, 0.7]).out(0.02); }
function rail(r) { const p = new Patch(0.2, r), k = j(r, 0.1); p.tone(fall(640 * k, 210 * k, 0.008), pop(0.02), { gain: 0.8 }); p.metal(7, 1100, 4200, 0.03, { gain: 0.5 }); p.fm(fall(2100 * k, 900 * k, 0.02), 1.5, t => 1.5 * exp(t, 0.02), pop(0.025), { gain: 0.25 }); p.hiss(pop(0.004), [['bp', 2300, 0.7]], { gain: 0.5, len: 0.03 }); return p.drive(1.4).eq(['pk', 3500, 1, -3], ['lp', 7500, 0.6], ['hp', 150, 0.7]).out(0.04); }
function armour(r) {
  const p = new Patch(0.42, r), k = j(r, 0.12), top = 3300 * k, bend = t => 0.8 + 0.2 * exp(t, 0.07);
  p.hiss(pop(0.004), [['hp', 900, 0.6], ['lp', 6500, 0.6]], { gain: 0.9, len: 0.03 }); p.hiss(pop(0.016), [['hp', 170, 0.6], ['lp', 820, 0.6]], { gain: 1.1, colour: 'pink', len: 0.1 });
  for (const [m, g, tau] of [[1, 0.1, 0.075], [1.347, 0.08, 0.06], [1.791, 0.05, 0.045], [2.41, 0.03, 0.03]]) p.tone(t => top * m * bend(t), pop(tau, 0.0008), { gain: g });
  p.metal(8, 1500 * k, 5200, 0.04, { gain: 0.22 }); return p.drive(1.2).room('field', 0.07).eq(['hp', 120, 0.7], ['lp', 9000, 0.6]).out(0.1);
}
function core(r) { const p = new Patch(0.26, r), k = j(r, 0.08); p.tone(fall(300 * k, 92, 0.014), pop(0.034), { gain: 0.6, wave: 1.5 }); p.hiss(pop(0.02), [['bp', 880 * k, 0.6]], { gain: 2.2, colour: 'pink' }); p.metal(6, 620, 2600, 0.028, { gain: 0.8 }); p.hiss(pop(0.0035), [['bp', 2200, 0.7]], { gain: 0.6, len: 0.02 }); return p.drive(2).room('close', 0.12).eq(['lp', 6000, 0.6], ['hp', 60, 0.7]).out(0.05); }

function blast(r, o) {
  const { len, low, tau, bright, debris = 0, stereo = false, lumps = 3, water = 0, wet = 0.15, drive = 2.1, crack = 1, sub = 1, earthy = false } = o, p = new Patch(len, r, stereo ? 2 : 1), k = j(r, 0.07);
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
  'hit.chip': c(8, chip), 'hit.rail': c(6, rail), 'hit.armour': c(6, armour), 'hit.core': c(6, core),
  'hit.missile': c(4, r => blast(r, { len: 0.45, low: 88, tau: 0.075, bright: 2600, lumps: 2, wet: 0.08 })),
  'boom.small': c(7, r => blast(r, { len: 0.55, low: 118, tau: 0.085, bright: 2700, debris: 0.6, lumps: 3, wet: 0.08, sub: 0.55, floor: 105, earthy: true })), 'boom.medium': c(5, r => blast(r, { len: 0.95, low: 74, tau: 0.17, bright: 2500, debris: 1, lumps: 4, wet: 0.12, sub: 0.8, floor: 62, earthy: true })),
  'boom.large': c(4, r => blast(r, { len: 1.8, low: 54, tau: 0.32, bright: 2500, debris: 1.6, stereo: true, lumps: 6, wet: 0.13, earthy: true }), 'wide'), 'boom.huge': c(2, r => blast(r, { len: 2.8, low: 45, tau: 0.52, bright: 2300, debris: 2.2, stereo: true, lumps: 8, wet: 0.16, earthy: true }), 'wide'), 'boom.boss': c(1, finale, 'wide'),
  'water.small': c(5, r => water(r, 0.7, false)), 'water.large': c(3, r => water(r, 1.7, true), 'wide'),
};
export { blast, splash };
