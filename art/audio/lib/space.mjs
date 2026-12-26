import { SR, TAU, Biquad, mono, rng, secs, clamp } from './dsp.mjs';

export function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, a = (inverse ? TAU : -TAU) / len;
    const cos = new Float64Array(half), sin = new Float64Array(half);
    for (let k = 0; k < half; k++) { cos[k] = Math.cos(a * k); sin[k] = Math.sin(a * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const p = i + k, q = p + half, xr = re[q] * cos[k] - im[q] * sin[k], xi = re[q] * sin[k] + im[q] * cos[k];
      re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export function convolve(x, h) {
  let size = 1024;
  while (size < h.length * 2) size <<= 1;
  const block = size - h.length + 1, out = new Float32Array(x.length);
  const hr = new Float64Array(size), hi = new Float64Array(size);
  hr.set(h); fft(hr, hi);
  for (let at = 0; at < x.length; at += block) {
    const re = new Float64Array(size), im = new Float64Array(size);
    re.set(x.subarray(at, Math.min(x.length, at + block)));
    fft(re, im);
    for (let i = 0; i < size; i++) { const r = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = r; }
    fft(re, im, true);
    const n = Math.min(size, x.length - at);
    for (let i = 0; i < n; i++) out[at + i] += re[i];
  }
  return out;
}

const BANDS = [[90, 1.25], [250, 1.1], [700, 1], [1800, 0.86], [4200, 0.6], [9000, 0.34]];
export function room({ seed = 1, size = [12, 9, 5], rt = 1.2, damp = 1, pre = 0, early = 1, late = 1, width = 1, bright = 0 }) {
  const r = rng('room' + seed), n = secs(rt * 1.35 + pre + 0.02), out = [new Float32Array(n), new Float32Array(n)], p0 = secs(pre + 0.0002);
  const src = [size[0] * 0.38, size[1] * 0.28, size[2] * 0.4], ears = [[size[0] * 0.62 - 0.3 * width, size[1] * 0.7, size[2] * 0.45], [size[0] * 0.62 + 0.3 * width, size[1] * 0.72, size[2] * 0.45]];
  for (let c = 0; c < 2; c++) {
    const tap = new Float32Array(n);
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -2; z <= 2; z++) {
      const order = Math.abs(x) + Math.abs(y) + Math.abs(z);
      if (!order || order > 5) continue;
      const q = [x, y, z].map((k, i) => 2 * Math.ceil(k / 2) * size[i] + (k & 1 ? -1 : 1) * src[i]);
      const d = Math.hypot(q[0] - ears[c][0], q[1] - ears[c][1], q[2] - ears[c][2]);
      const direct = Math.hypot(src[0] - ears[c][0], src[1] - ears[c][1], src[2] - ears[c][2]);
      const at = p0 + Math.round((d - direct) / 343 * SR);
      if (at < n && at >= 0) tap[at] += (r() < 0.5 ? -1 : 1) * Math.pow(0.78, order) * direct / d;
    }
    new Biquad('lp', 9000 / (0.6 + damp * 0.4)).run(tap);
    const start = p0 + Math.round(Math.min(...size) / 343 * SR * 1.2), build = secs(0.018 + Math.min(...size) / 343);
    for (const [f, k] of BANDS) {
      const noise = new Float32Array(n), tau = rt * (k + (1 - k) * (1 - damp)) / 6.91;
      const lift = Math.pow(10, bright * Math.log2(f / 900) / 20);
      for (let i = start; i < n; i++) { const t = (i - start) / SR; noise[i] = r.bi() * Math.min(1, (i - start) / build) * Math.exp(-t / tau) * lift; }
      new Biquad('bp', f, 0.75).run(noise);
      for (let i = 0; i < n; i++) out[c][i] += noise[i] * late * 0.9;
    }
    for (let i = 0; i < n; i++) out[c][i] += tap[i] * early;
  }
  let e = 0;
  for (const b of out) for (const v of b) e += v * v;
  const g = 1 / Math.sqrt(e / 2);
  for (const b of out) for (let i = 0; i < n; i++) b[i] *= g * (i > n - 480 ? (n - i) / 480 : 1);
  return out;
}
export const ROOMS = {
  kit: { seed: 3, size: [6.4, 5.2, 3.1], rt: 0.42, damp: 0.9, early: 1.3, late: 0.8 },
  studio: { seed: 7, size: [9, 7, 3.6], rt: 0.7, damp: 1, pre: 0.006, early: 0.8 },
  plate: { seed: 11, size: [3, 2.6, 2], rt: 1.5, damp: 0.7, pre: 0.022, early: 0.15, bright: 0.8 },
  hall: { seed: 17, size: [31, 22, 12], rt: 2.0, damp: 1, pre: 0.024, early: 0.6 },
  sky: { seed: 23, size: [60, 45, 30], rt: 3.0, damp: 1.1, pre: 0.04, early: 0.25 },
  field: { seed: 29, size: [90, 70, 40], rt: 1.4, damp: 1.3, pre: 0.03, early: 1.1, late: 0.45 },
  close: { seed: 31, size: [2.4, 1.9, 1.5], rt: 0.14, damp: 0.8, early: 1.2, late: 0.5 },
};
const cache = new Map();
export function space(name) { if (!cache.has(name)) cache.set(name, room(ROOMS[name])); return cache.get(name); }
export function reverb(bus, name, wet = 1) {
  const ir = space(name), [l, r] = Array.isArray(bus) ? bus : [bus, bus];
  const L = convolve(l, ir[0]), R = convolve(r, ir[1]);
  if (wet !== 1) for (let i = 0; i < L.length; i++) { L[i] *= wet; R[i] *= wet; }
  return [L, R];
}

function readTap(buf, w, d) {
  const n = buf.length; let p = w - d; while (p < 0) p += n;
  const i = Math.floor(p), f = p - i;
  return buf[i % n] * (1 - f) + buf[(i + 1) % n] * f;
}
export function chorus(input, { depth = 0.0024, rate = 0.55, base = 0.009, mix = 0.5, voices = 2 } = {}) {
  const src = Array.isArray(input) ? input : [input, input], n = src[0].length, out = [new Float32Array(n), new Float32Array(n)];
  for (let c = 0; c < 2; c++) {
    const line = new Float32Array(secs(0.05));
    for (let i = 0; i < n; i++) {
      const w = i % line.length; line[w] = src[c][i];
      let y = 0;
      for (let v = 0; v < voices; v++) y += readTap(line, w, (base + v * 0.0031 + depth * Math.sin(TAU * (rate * (1 + v * 0.17) * i / SR + c * 0.25 + v * 0.31))) * SR);
      out[c][i] = src[c][i] * (1 - mix * 0.5) + y / voices * mix;
    }
  }
  return out;
}
export function echo(input, { time = 0.3, feedback = 0.35, low = 3800, high = 220, ping = 1, mix = 1, wobble = 0.0004 } = {}) {
  const src = Array.isArray(input) ? input : [input, input], n = src[0].length, d = time * SR, size = Math.ceil(d + 400);
  const a = new Float32Array(size), b = new Float32Array(size), out = [new Float32Array(n), new Float32Array(n)];
  const fl = [new Biquad('lp', low), new Biquad('lp', low)], fh = [new Biquad('hp', high), new Biquad('hp', high)];
  for (let i = 0; i < n; i++) {
    const w = i % size, m = d + wobble * SR * Math.sin(TAU * 0.4 * i / SR);
    const l = readTap(a, w, m), r = readTap(b, w, m);
    a[w] = fh[0].step(fl[0].step((ping ? (src[0][i] + src[1][i]) * 0.5 : src[0][i]) + (ping ? r : l) * feedback));
    b[w] = fh[1].step(fl[1].step((ping ? 0 : src[1][i]) + (ping ? l : r) * feedback));
    if (ping) b[w] += 0;
    out[0][i] = l * mix; out[1][i] = r * mix;
  }
  return out;
}
export function widen(chans, amount = 1.2) {
  const [l, r] = chans;
  for (let i = 0; i < l.length; i++) { const m = (l[i] + r[i]) / 2, s = (l[i] - r[i]) / 2 * amount; l[i] = m + s; r[i] = m - s; }
  return chans;
}
export function monoBelow(chans, f = 130) {
  const side = mono(chans[0].length / SR), [l, r] = chans;
  for (let i = 0; i < l.length; i++) side[i] = (l[i] - r[i]) / 2;
  new Biquad('hp', f).run(side);
  for (let i = 0; i < l.length; i++) { const m = (l[i] + r[i]) / 2; l[i] = m + side[i]; r[i] = m - side[i]; }
  return chans;
}
export const airLoss = f => clamp(f, 200, 18000);
