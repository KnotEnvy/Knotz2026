import { SR, TAU, clamp, eq, exp, fadeEdges, modal, noise, normalise, resonate, rng, saturate, secs, shape, sweepFilter } from '../lib/dsp.mjs';

function sweepSine(n, freq, amp, phase = 0) {
  const out = new Float32Array(n); let p = phase;
  for (let i = 0; i < n; i++) { const t = i / SR; p += freq(t) / SR; out[i] = Math.sin(TAU * p) * amp(t); }
  return out;
}
function add(dst, src, g = 1, at = 0) { for (let i = 0; i < src.length && i + at < dst.length; i++) dst[i + at] += src[i] * g; return dst; }

function kick(v, r) {
  const n = secs(0.42), f0 = 54 * (1 + r.bi() * 0.006);
  const out = sweepSine(n, t => f0 + 62 * exp(t, 0.026) + 190 * v * exp(t, 0.006), t => (1 - exp(t, 0.0011)) * (0.66 * exp(t, 0.075) + 0.34 * exp(t, 0.17)), 0.02);
  add(out, sweepSine(n, t => 108 + 60 * exp(t, 0.02), t => exp(t, 0.04), r()), 0.5);
  const shell = noise(secs(0.12), r, 'pink'); shape(shell, t => exp(t, 0.022)); eq(shell, ['bp', 240, 0.8]); add(out, shell, 2.6);
  const beater = noise(secs(0.03), r); shape(beater, t => exp(t, 0.0026)); eq(beater, ['hp', 900, 0.7], ['lp', 6000, 0.7], ['pk', 2700, 1, 5]);
  add(out, beater, 2.3 * v * v); const knock = noise(secs(0.05), r); shape(knock, t => (1 - exp(t, 0.0003)) * exp(t, 0.007)); eq(knock, ['bp', 620, 0.6]); add(out, knock, 0.9 * v);
  add(out, modal(secs(0.05), [[1850 + r.bi() * 60, 0.2 * v, 0.004], [3150, 0.12 * v, 0.003]]));
  saturate(out, 1.5);
  return fadeEdges(eq(out, ['hp', 32, 0.7], ['pk', 330, 1, -3.5]), 0, 0.05);
}
function snare(v, r, { tune = 1, wires = 1, tail = 1 } = {}) {
  const n = secs(0.5), out = new Float32Array(n), g = 0.4 + 0.6 * v;
  const bend = t => 1 + 0.09 * v * exp(t, 0.014);
  for (const [f, a, tau] of [[176, 0.86, 0.085], [308, 0.5, 0.055], [271, 0.2, 0.05], [441, 0.19, 0.03], [617, 0.15, 0.024], [842, 0.09, 0.017]]) {
    const q = f * tune * (1 + r.bi() * 0.012);
    add(out, sweepSine(n, t => q * bend(t), t => (1 - exp(t, 0.0005)) * a * exp(t, tau * tail), r() * 0.2), g);
  }
  const wire = noise(n, r), wire2 = noise(n, r);
  shape(wire, t => (1 - exp(t, 0.0012)) * (0.75 * exp(t, 0.02) + (0.16 + 0.3 * v) * exp(t, 0.085 * tail)));
  shape(wire2, t => (1 - exp(t, 0.004)) * exp(t, 0.13 * tail) * (0.6 + 0.4 * Math.sin(TAU * 188 * tune * t)));
  eq(wire, ['hp', 620, 0.6], ['pk', 1300, 0.8, 3], ['pk', 3900, 0.9, -4], ['lp', 4200 + 3600 * v, 0.6]);
  eq(wire2, ['hp', 1700, 0.7], ['lp', 6500, 0.7], ['pk', 4000, 1, -3]);
  add(out, wire, 1.45 * wires * (0.5 + 0.5 * v)); add(out, wire2, 0.42 * wires * g);
  const stick = noise(secs(0.012), r); shape(stick, t => exp(t, 0.0012)); eq(stick, ['hp', 1800, 0.7], ['lp', 9000, 0.7]);
  add(out, stick, 1.7 * v); const crack = noise(secs(0.08), r); shape(crack, t => (1 - exp(t, 0.0002)) * exp(t, 0.0095)); eq(crack, ['hp', 900, 0.6], ['pk', 2100, 0.8, 4], ['lp', 6800, 0.6]); add(out, crack, 0.95 * v * v);
  saturate(out, 1.6);
  return fadeEdges(eq(out, ['hp', 110, 0.7]), 0, 0.06);
}
function tom(v, r, f0) {
  const n = secs(0.9), out = new Float32Array(n);
  for (const [k, a, tau] of [[1, 1, 0.2], [1.59, 0.42, 0.11], [2.14, 0.26, 0.075], [2.3, 0.16, 0.07], [2.65, 0.13, 0.05], [2.92, 0.1, 0.045], [3.5, 0.06, 0.03]]) {
    const q = f0 * k * (1 + r.bi() * 0.006);
    add(out, sweepSine(n, t => q * (1 + 0.13 * v * exp(t, 0.035)), t => (1 - exp(t, 0.0008)) * a * exp(t, tau * (120 / f0) ** 0.25), r() * 0.1));
  }
  const skin = noise(secs(0.06), r); shape(skin, t => exp(t, 0.006)); eq(skin, ['bp', 1700, 0.5]); add(out, skin, 2.2 * v);
  const air = noise(secs(0.3), r, 'pink'); shape(air, t => exp(t, 0.05)); eq(air, ['bp', f0 * 3.2, 0.7]); add(out, air, 0.4);
  saturate(out, 1.5);
  return fadeEdges(eq(out, ['hp', 55, 0.7], ['pk', 420, 1, -3]), 0, 0.1);
}
const plates = new Map();
function platePartials(name, count, lo, hi, tilt) {
  const key = name + count;
  if (!plates.has(key)) {
    const r = rng('plate-' + name), list = [];
    for (let i = 0; i < count; i++) {
      const u = (i + r()) / count, f = lo * Math.pow(hi / lo, Math.pow(u, 0.62));
      list.push([f, (0.35 + 0.65 * r()) * Math.pow(f / 3000, tilt)]);
    }
    plates.set(key, list);
  }
  return plates.get(key);
}
function plate(name, r, seconds, { count, lo, hi, tilt = 0, tau, onset = () => 0, level = 1 }) {
  const modes = platePartials(name, count, lo, hi, tilt).map(([f, a]) => [f * (1 + r.bi() * 0.0008), a * (0.75 + 0.5 * r()) * level / Math.sqrt(count), tau(f), r() * TAU, onset(f)]);
  return modal(secs(seconds), modes);
}
function hat(v, r, open = 0) {
  const seconds = open > 0.6 ? 0.9 : open > 0.2 ? 0.34 : 0.13, base = open > 0.6 ? 0.24 : open > 0.2 ? 0.075 : 0.019 + 0.008 * v;
  const out = plate('hat', r, seconds, { count: 210, lo: 620, hi: 15500, tilt: 0.35, tau: f => base * (f > 9000 ? 0.75 : 1) * (0.7 + 0.6 * r()) });
  const air = noise(secs(seconds), r); shape(air, t => exp(t, base * 0.8)); eq(air, ['hp', 6800, 0.7], ['lp', 14500, 0.7]); add(out, air, 0.07);
  const tick = noise(secs(0.008), r); shape(tick, t => exp(t, 0.0009)); eq(tick, ['hp', 2500, 0.7]); add(out, tick, 0.28 * v);
  eq(out, ['hp', 2600, 0.7], ['pk', 4300, 0.8, -6], ['lp', 6200 + 4600 * v, 0.6]);
  return fadeEdges(out, 0, 0.02);
}
function crash(v, r, size = 1) {
  const seconds = 3.2, out = plate('crash' + size, r, seconds, {
    count: 460, lo: 240 / size, hi: 16000, tilt: -0.08,
    tau: f => (f < 800 ? 0.75 : f < 3000 ? 0.62 : f < 8000 ? 0.42 : 0.2) * (0.6 + 0.8 * r()) * size,
    onset: f => (f < 1200 ? 0.0006 : 0.003 + 0.004 * Math.min(1, f / 9000)),
  });
  const hiss = noise(secs(seconds), r); shape(hiss, t => (1 - exp(t, 0.003)) * (0.7 * exp(t, 0.12) + 0.3 * exp(t, 0.5))); eq(hiss, ['hp', 4200, 0.6], ['lp', 13500, 0.6]); add(out, hiss, 0.11);
  const hit = noise(secs(0.02), r); shape(hit, t => exp(t, 0.0025)); eq(hit, ['bp', 2200, 0.5]); add(out, hit, 0.4 * v);
  return fadeEdges(eq(out, ['hp', 260, 0.7], ['pk', 3900, 0.7, -5.5], ['lp', 8200, 0.6]), 0, 0.5);
}
function ride(v, r, bell = 0) {
  const seconds = 1.6, out = plate('ride', r, seconds, { count: 240, lo: 420, hi: 14000, tilt: 0.05, tau: f => (f < 2000 ? 0.42 : 0.28) * (0.6 + 0.8 * r()), onset: () => 0.0012, level: 0.55 });
  add(out, modal(secs(seconds), [[587, 0.12, 0.6], [831, 0.16, 0.7], [1187, 0.2, 0.55], [1690, 0.16, 0.4], [2410, 0.12, 0.3], [3330, 0.08, 0.2]].map(([f, a, t]) => [f, a * (0.25 + bell), t, r() * TAU])));
  const tick = noise(secs(0.01), r); shape(tick, t => exp(t, 0.0014)); eq(tick, ['bp', 5200, 0.6]); add(out, tick, 0.75 * v);
  return fadeEdges(eq(out, ['hp', 420, 0.7], ['pk', 3800, 0.8, -4.5], ['lp', 7600, 0.6]), 0, 0.3);
}
function slit(v, r, f) {
  const n = secs(0.24), m = [[1, 1, 0.03], [1.52, 0.55, 0.022], [2.58, 0.4, 0.014], [3.86, 0.22, 0.009], [5.4, 0.13, 0.006]];
  const out = modal(n, m.map(([k, a, t]) => [f * k * (1 + r.bi() * 0.01), a, t * (0.9 + 0.2 * r())]));
  const knock = noise(secs(0.02), r); shape(knock, t => exp(t, 0.0018)); eq(knock, ['bp', 1900, 0.7]); add(out, knock, 0.9 * v);
  add(out, resonate(noiseBurst(n, r, 0.004), [[f * 0.5, 9, 0.028]]), 0.6);
  return fadeEdges(eq(out, ['lp', 3200 + 5200 * v, 0.6]), 0, 0.03);
}
function noiseBurst(n, r, tau) { const b = noise(n, r); return shape(b, t => exp(t, tau)); }
function pahu(v, r, f = 68) {
  const n = secs(1.4), out = new Float32Array(n);
  for (const [k, a, tau] of [[1, 1, 0.34], [1.52, 0.5, 0.2], [2.01, 0.32, 0.13], [2.48, 0.2, 0.09], [3.1, 0.13, 0.06], [4.3, 0.08, 0.04]]) {
    const q = f * k * (1 + r.bi() * 0.007);
    add(out, sweepSine(n, t => q * (1 + 0.07 * v * exp(t, 0.05)), t => (1 - exp(t, 0.0015)) * a * exp(t, tau), 0));
  }
  const palm = noise(secs(0.09), r, 'pink'); shape(palm, t => exp(t, 0.011)); eq(palm, ['hp', 160], ['lp', 3400]); add(out, palm, 4 * v);
  saturate(out, 1.6);
  return fadeEdges(eq(out, ['hp', 38, 0.7]), 0, 0.25);
}
function timpani(v, r, f) {
  const n = secs(2.4), out = new Float32Array(n);
  for (const [k, a, tau] of [[1, 1, 0.75], [1.5, 0.62, 0.55], [1.98, 0.4, 0.4], [2.44, 0.24, 0.3], [2.91, 0.14, 0.22], [0.81, 0.35, 0.06]])
    add(out, sweepSine(n, t => f * k * (1 + 0.012 * v * exp(t, 0.08)), t => (1 - exp(t, 0.002)) * a * exp(t, tau), 0));
  const felt = noise(secs(0.08), r, 'pink'); shape(felt, t => exp(t, 0.013)); eq(felt, ['lp', 1400 + 1800 * v]); add(out, felt, 1.1 * v);
  return fadeEdges(saturate(out, 1.25), 0, 0.4);
}
function shaker(v, r) {
  const n = secs(0.12), b = noise(n, r), a = 0.018 + r() * 0.008;
  shape(b, t => Math.min(1, t / a) ** 2 * exp(Math.max(0, t - a), 0.017));
  let gate = 0; for (let i = 0; i < n; i++) { if (r() < 0.05) gate = 0.4 + r(); gate *= 0.985; b[i] *= gate; }
  return fadeEdges(eq(b, ['hp', 3400, 0.7], ['pk', 4400, 0.8, -4], ['lp', 8600, 0.7]), 0, 0.01);
}
function tamb(v, r) {
  const n = secs(0.3), out = new Float32Array(n);
  for (let k = 0; k < 9; k++) {
    const at = secs(k ? r() * 0.02 : 0), modes = [];
    for (let j = 0; j < 9; j++) modes.push([4200 * Math.pow(3.2, r()), 0.12, 0.02 + r() * 0.05, r() * TAU]);
    add(out, modal(n - at, modes), 1, at);
  }
  return fadeEdges(eq(out, ['hp', 3600, 0.7], ['lp', 8800, 0.7]), 0, 0.04);
}
function stick(v, r) {
  const n = secs(0.09), out = modal(n, [[1240, 0.5, 0.008], [1890, 0.4, 0.007], [2760, 0.25, 0.005], [410, 0.5, 0.012]]);
  add(out, noiseBurst(n, r, 0.0012), 0.35);
  return eq(out, ['hp', 300, 0.7], ['lp', 8000, 0.7]);
}
function clap(v, r) {
  const n = secs(0.35), out = new Float32Array(n);
  for (const [at, g] of [[0, 0.6], [0.0085, 0.7], [0.0185, 1], [0.024, 0.8]]) { const b = noise(secs(0.25), r); shape(b, t => 0.8 * exp(t, 0.004) + 0.2 * exp(t, 0.06)); add(out, b, g, secs(at)); }
  return fadeEdges(eq(out, ['hp', 700, 0.7], ['pk', 1300, 1.3, 7], ['lp', 8200, 0.6]), 0, 0.05);
}
function plateHit(r, seconds, { count, lo, hi, tau, tilt = 0.1 }) { return modal(secs(seconds), Array.from({ length: count }, (_, i) => { const f = lo * Math.pow(hi / lo, (i + r()) / count); return [f, (0.3 + 0.7 * r()) * Math.pow(f / 1800, tilt) / Math.sqrt(count) * 2, tau * (0.4 + r()) * Math.pow(lo / f, 0.3), r() * TAU]; })); }
function pipe(v, r) {
  const out = plateHit(r, 0.7, { count: 46, lo: 520, hi: 5200, tau: 0.075 }), f = 392 * (1 + r.bi() * 0.02);
  add(out, modal(secs(0.7), [[f, 0.2, 0.09, r() * TAU], [f * 2.71, 0.34, 0.14, r() * TAU], [f * 5.18, 0.24, 0.09, r() * TAU], [f * 8.4, 0.12, 0.05, r() * TAU]])); add(out, noiseBurst(secs(0.05), r, 0.0018), 0.7 * v);
  return fadeEdges(eq(out, ['hp', 300, 0.7], ['lp', 2600 + 4200 * v, 0.6]), 0, 0.15);
}
function anvil(v, r) { const out = plateHit(r, 1.1, { count: 40, lo: 1100, hi: 7400, tau: 0.16, tilt: 0 }); add(out, modal(secs(1.1), [[1873, 0.3, 0.3, 1], [2931, 0.26, 0.24, 3], [4417, 0.16, 0.14, 5]].map(([f, a, t, p]) => [f * (1 + r.bi() * 0.004), a, t, p]))); add(out, noiseBurst(secs(0.05), r, 0.0012), 0.8 * v); return fadeEdges(eq(out, ['hp', 500, 0.7], ['pk', 3800, 0.8, -3], ['lp', 3200 + 4200 * v, 0.6]), 0, 0.3); }
function chain(v, r) { const out = new Float32Array(secs(0.42)); let at = 0; for (let i = 0; i < 13; i++) { add(out, plateHit(r, 0.08, { count: 14, lo: 1500, hi: 7000, tau: 0.008 }), (0.35 + 0.65 * r()) * Math.min(1, (13 - i) / 7), secs(at)); at += 0.008 + 0.026 * r(); } return fadeEdges(eq(out, ['hp', 900, 0.7], ['lp', 6200, 0.6]), 0, 0.05); }
function pile(v, r) {
  const n = secs(0.8), out = sweepSine(n, t => 44 + 70 * exp(t, 0.018), t => (1 - exp(t, 0.001)) * (0.7 * exp(t, 0.09) + 0.3 * exp(t, 0.24)), 0.02), thud = noise(secs(0.2), r, 'pink'); shape(thud, t => exp(t, 0.018)); eq(thud, ['hp', 120, 0.6], ['lp', 1300, 0.6]); add(out, thud, 3 * v);
  add(out, plateHit(r, 0.8, { count: 60, lo: 260, hi: 3600, tau: 0.09, tilt: -0.3 }), 0.55); add(out, noiseBurst(secs(0.06), r, 0.003), 0.7 * v); const steam = noise(n, r); shape(steam, t => Math.min(1, t / 0.05) * exp(t, 0.14)); eq(steam, ['hp', 1200, 0.6], ['lp', 5200, 0.6]); add(out, steam, 0.09);
  saturate(out, 1.7); return fadeEdges(eq(out, ['hp', 34, 0.7]), 0, 0.2);
}
export function swellCymbal(seconds, r) {
  const out = plate('crash1', r, seconds + 1.2, { count: 420, lo: 300, hi: 15000, tilt: 0, tau: () => 30, onset: () => 0 });
  shape(out, t => { const k = clamp(t / seconds, 0, 1); return t < seconds ? k ** 2.6 : exp(t - seconds, 0.35); });
  sweepFilter(out, 'lp', t => 900 + 12000 * clamp(t / seconds, 0, 1) ** 1.8, 0.05);
  return fadeEdges(eq(out, ['hp', 380, 0.7], ['pk', 3400, 0.8, -3]), 0.01, 0.4);
}

const MAKERS = {
  k: kick, s: snare, S: (v, r) => snare(v, r, { tune: 0.86, tail: 1.45 }), g: (v, r) => snare(0.2 + 0.3 * v, r, { wires: 0.6 }), x: stick,
  1: (v, r) => tom(v, r, 176), 2: (v, r) => tom(v, r, 132), 3: (v, r) => tom(v, r, 96), 4: (v, r) => tom(v, r, 74),
  h: hat, o: (v, r) => hat(v, r, 1), m: (v, r) => hat(v, r, 0.4), c: crash, C: (v, r) => crash(v, r, 1.25), r: ride, b: (v, r) => ride(v, r, 1),
  p: pahu, P: (v, r) => pahu(v, r, 52), u: (v, r) => slit(v, r, 742), i: (v, r) => slit(v, r, 1010), w: (v, r) => slit(v, r, 488),
  a: shaker, t: tamb, l: clap, I: pipe, A: anvil, q: chain, D: pile,
};
const LEVEL = { k: 0.86, s: 0.9, S: 0.95, g: 0.36, x: 0.3, 1: 0.72, 2: 0.76, 3: 0.82, 4: 0.86, h: 0.27, o: 0.32, m: 0.3, c: 0.46, C: 0.54, r: 0.3, b: 0.36, p: 0.9, P: 1, u: 0.3, i: 0.26, w: 0.34, a: 0.13, t: 0.15, l: 0.38, I: 0.42, A: 0.36, q: 0.3, D: 1 };
export const DRUM_PAN = { h: 0.3, o: 0.3, m: 0.3, r: -0.38, b: -0.38, c: -0.45, C: 0.5, 1: 0.32, 2: 0.08, 3: -0.22, 4: -0.4, u: 0.42, i: 0.55, w: -0.5, a: -0.6, t: 0.62, x: 0.15, p: -0.12, P: 0.1, l: 0.1, I: -0.5, A: 0.45, q: 0.6, D: 0 };
const pool = new Map();
const ROUNDS = { k: 5, s: 7, g: 6, h: 9, c: 3, C: 3, a: 8, u: 7, i: 7, w: 7, I: 6, A: 5, q: 5, D: 4 };
export function drum(kind, v, serial) {
  const band = v > 0.86 ? 3 : v > 0.66 ? 2 : v > 0.42 ? 1 : 0, take = serial % (ROUNDS[kind] || 4), key = kind + band + '.' + take;
  if (!pool.has(key)) pool.set(key, scaled(normalise(MAKERS[kind]([0.32, 0.55, 0.78, 1][band], rng('drum' + key))), LEVEL[kind]));
  return pool.get(key);
}
function scaled(b, g) { for (let i = 0; i < b.length; i++) b[i] *= g; return b; }
const timps = new Map();
export function timp(f, v, serial) {
  const key = [Math.round(f * 10), v > 0.7 ? 1 : 0, serial % 3].join();
  if (!timps.has(key)) timps.set(key, normalise(timpani(v > 0.7 ? 1 : 0.55, rng('timp' + key), f)));
  return timps.get(key);
}
export { kick, snare, tom, crash, pahu, slit, plate, noiseBurst, sweepSine };
