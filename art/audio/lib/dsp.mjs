export const SR = 48000;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const db = v => Math.pow(10, v / 20);
export const toDb = v => 20 * Math.log10(Math.max(1e-9, v));
export const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
export const secs = s => Math.max(1, Math.round(s * SR));
export const mono = s => new Float32Array(secs(s));
export const stereo = s => [mono(s), mono(s)];

export function rng(seed) {
  let a = (typeof seed === 'string' ? [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) : seed) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.bi = () => next() * 2 - 1;
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.gauss = () => (next() + next() + next() + next() - 2) * 0.87;
  next.pick = list => list[Math.floor(next() * list.length)];
  return next;
}

export function mixInto(dst, src, at = 0, gain = 1) {
  const n = Math.min(src.length, dst.length - at);
  for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * gain;
  return dst;
}
export function panGains(pan) {
  const a = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
  return [Math.cos(a) * Math.SQRT2, Math.sin(a) * Math.SQRT2];
}
export function mixPan(dst, src, at = 0, gain = 1, pan = 0) {
  const [l, r] = panGains(pan);
  mixInto(dst[0], src, at, gain * l * 0.8409);
  mixInto(dst[1], src, at, gain * r * 0.8409);
  return dst;
}
export function mixStereo(dst, src, at = 0, gain = 1) {
  mixInto(dst[0], src[0], at, gain);
  mixInto(dst[1], src[1], at, gain);
  return dst;
}
export function scale(buf, g) { for (let i = 0; i < buf.length; i++) buf[i] *= g; return buf; }
export function peak(buf) { let p = 0; for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > p) p = v; } return p; }
export function rms(buf) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); }
export function normalise(buf, level = 1) {
  const list = Array.isArray(buf) ? buf : [buf];
  const p = Math.max(...list.map(peak));
  if (p > 0) for (const b of list) scale(b, level / p);
  return buf;
}
export function fadeEdges(buf, inS = 0.0005, outS = 0.01) {
  const a = Math.min(buf.length, secs(inS)), b = Math.min(buf.length, secs(outS)), n = buf.length;
  for (let i = 0; i < a; i++) buf[i] *= i / a;
  for (let i = 0; i < b; i++) buf[n - 1 - i] *= i / b;
  return buf;
}
export const exp = (t, tau) => Math.exp(-t / tau);

export class Biquad {
  constructor(type, f, q = 0.7071, gain = 0) { this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(type, f, q, gain); }
  set(type, f, q = 0.7071, gain = 0) {
    const w = TAU * clamp(f, 5, SR * 0.49) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, gain / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'notch') { b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
    else {
      const k = 2 * Math.sqrt(A) * al, m = type === 'ls' ? 1 : -1;
      b0 = A * (A + 1 - m * (A - 1) * c + k); b1 = m * 2 * A * (A - 1 - m * (A + 1) * c); b2 = A * (A + 1 - m * (A - 1) * c - k);
      a0 = A + 1 + m * (A - 1) * c + k; a1 = -m * 2 * (A - 1 + m * (A + 1) * c); a2 = A + 1 + m * (A - 1) * c - k;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  step(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
  run(buf) { for (let i = 0; i < buf.length; i++) buf[i] = this.step(buf[i]); return buf; }
}
export function eq(buf, ...bands) {
  if (Array.isArray(buf)) { for (const b of buf) eq(b, ...bands); return buf; }
  for (const [type, f, q, gain] of bands) new Biquad(type, f, q, gain).run(buf);
  return buf;
}

export class Svf {
  constructor() { this.a = 0; this.b = 0; }
  lp(x, f, res) {
    const g = Math.tan(Math.PI * clamp(f, 10, SR * 0.45) / SR), k = 2 - 2 * res;
    const h = 1 / (1 + g * (g + k)), v3 = x - this.b;
    const v1 = h * this.a + g * h * v3, v2 = this.b + g * v1;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    this.band = v1; this.high = x - k * v1 - v2;
    return v2;
  }
}
export class Ladder {
  constructor() { this.s = [0, 0, 0, 0]; }
  step(x, f, res) {
    const s = this.s, g = 1 - Math.exp(-TAU * clamp(f, 10, SR * 0.4) / SR);
    let u = Math.tanh(x - res * 4 * (s[3] - x * 0.35));
    for (let i = 0; i < 4; i++) { s[i] += g * (u - s[i]); u = s[i]; }
    return u;
  }
}
export class OnePole {
  constructor(f) { this.y = 0; this.g = 1 - Math.exp(-TAU * f / SR); }
  step(x) { this.y += this.g * (x - this.y); return this.y; }
  hp(x) { return x - this.step(x); }
}

export function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
export class Osc {
  constructor(phase = 0) { this.p = phase - Math.floor(phase); this.tri = 0; }
  saw(f) { const dt = f / SR; this.p += dt; if (this.p >= 1) this.p -= 1; return 2 * this.p - 1 - blep(this.p, dt); }
  pulse(f, w = 0.5) {
    const dt = f / SR; this.p += dt; if (this.p >= 1) this.p -= 1;
    let q = this.p + 1 - w; if (q >= 1) q -= 1;
    return (this.p < w ? 1 : -1) + blep(this.p, dt) - blep(q, dt) - (2 * w - 1);
  }
  sin(f) { this.p += f / SR; if (this.p >= 1) this.p -= 1; return Math.sin(TAU * this.p); }
}
export class Drift {
  constructor(r, rate, depth) { this.r = r; this.k = 1 - Math.exp(-TAU * rate / SR); this.depth = depth; this.y = r.bi() * depth; this.to = this.y; this.n = 0; this.every = Math.round(SR / rate / 2); }
  step() { if (this.n-- <= 0) { this.to = this.r.bi() * this.depth; this.n = this.every; } this.y += this.k * (this.to - this.y); return this.y; }
}

export function adsr(t, dur, a, d, s, r) {
  let v;
  if (t < a) v = t / a; else v = s + (1 - s) * Math.exp(-(t - a) / d);
  if (t > dur) v *= Math.exp(-(t - dur) / r);
  return v;
}

const HALF = (() => {
  const taps = 47, h = new Float64Array(taps), m = (taps - 1) / 2;
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const x = i - m, w = 0.42 - 0.5 * Math.cos(TAU * i / (taps - 1)) + 0.08 * Math.cos(2 * TAU * i / (taps - 1));
    h[i] = (x === 0 ? 0.5 : Math.sin(Math.PI * x / 2) / (Math.PI * x)) * w;
    sum += h[i];
  }
  return h.map(v => v / sum);
})();
function up2(x) {
  const n = x.length, out = new Float32Array(n * 2), m = 23;
  for (let i = 0; i < n * 2; i++) {
    let s = 0;
    for (let k = (i + m) & 1; k < 47; k += 2) { const j = (i + m - k) >> 1; if (j >= 0 && j < n) s += HALF[k] * x[j]; }
    out[i] = s * 2;
  }
  return out;
}
function down2(x) {
  const n = x.length >> 1, out = new Float32Array(n), m = 23;
  for (let i = 0; i < n; i++) {
    let s = HALF[m] * x[2 * i];
    for (let k = 0; k < m; k += 2) { const a = 2 * i - m + k, b = 2 * i + m - k; s += HALF[k] * ((a >= 0 ? x[a] : 0) + (b < x.length ? x[b] : 0)); }
    out[i] = s;
  }
  return out;
}
export function oversampled(buf, fn, times = 2) {
  let x = buf;
  for (let i = 0; i < times; i++) x = up2(x);
  for (let i = 0; i < x.length; i++) x[i] = fn(x[i]);
  for (let i = 0; i < times; i++) x = down2(x);
  buf.set(x.subarray(0, buf.length));
  return buf;
}
export function saturate(buf, drive = 1.5, bias = 0) {
  if (Array.isArray(buf)) { for (const b of buf) saturate(b, drive, bias); return buf; }
  const o = Math.tanh(bias), n = 1 / drive;
  return oversampled(buf, x => (Math.tanh(x * drive + bias) - o) * n, 1);
}

export function compress(chans, o = {}) {
  const list = Array.isArray(chans) ? chans : [chans];
  const { threshold = -18, ratio = 3, attack = 0.01, release = 0.15, knee = 6, makeup = 0, key = null, mix = 1, sidehp = 0 } = o;
  const src = key ? (Array.isArray(key) ? key : [key]) : list;
  const at = 1 - Math.exp(-1 / (attack * SR)), rt = 1 - Math.exp(-1 / (release * SR)), gm = db(makeup);
  const hp = src.map(() => (sidehp ? new Biquad('hp', sidehp) : null));
  let env = 0;
  const n = list[0].length;
  for (let i = 0; i < n; i++) {
    let p = 0;
    for (let c = 0; c < src.length; c++) { let v = src[c][i] || 0; if (hp[c]) v = hp[c].step(v); p = Math.max(p, Math.abs(v)); }
    const over = 20 * Math.log10(p + 1e-9) - threshold;
    let gr = 0;
    if (over > knee / 2) gr = over * (1 - 1 / ratio);
    else if (over > -knee / 2) gr = (1 - 1 / ratio) * (over + knee / 2) ** 2 / (2 * knee);
    env += (gr > env ? at : rt) * (gr - env);
    const g = Math.pow(10, -env / 20) * gm;
    for (const b of list) b[i] = b[i] * (1 - mix) + b[i] * g * mix;
  }
  return chans;
}

export function limiterGain(chans, ceiling = db(-1), look = 0.004, release = 0.09) {
  const n = chans[0].length, need = new Float32Array(n).fill(1), L = secs(look);
  for (const b of chans) {
    const u = up2(b);
    for (let i = 0; i < n; i++) {
      const v = Math.max(Math.abs(b[i]), Math.abs(u[2 * i]), Math.abs(u[2 * i + 1] || 0));
      if (v > ceiling) need[i] = Math.min(need[i], ceiling / v);
    }
  }
  const gain = new Float32Array(n), rt = 1 - Math.exp(-1 / (release * SR));
  const held = new Float32Array(n);
  const q = new Int32Array(n);
  let head = 0, tail = 0;
  for (let i = 0; i < n + L; i++) {
    if (i < n) { while (tail > head && need[q[tail - 1]] >= need[i]) tail--; q[tail++] = i; }
    const c = i - L;
    if (c >= 0) { while (q[head] < c) head++; held[c] = need[q[head]]; }
  }
  let g = 1, sum = 0;
  const w = [];
  const rel = new Float32Array(n);
  for (let i = 0; i < n; i++) { g = held[i] < g ? held[i] : g + rt * (held[i] - g); rel[i] = g; }
  for (let i = 0; i < n; i++) {
    sum += rel[i]; w.push(rel[i]);
    if (i >= L) sum -= rel[i - L];
    gain[i] = Math.min(rel[i], sum / Math.min(L, i + 1));
  }
  return gain;
}
export function applyGain(chans, gain) { for (const b of chans) for (let i = 0; i < b.length; i++) b[i] *= gain[i]; return chans; }
export function limit(chans, ceiling = db(-1), look = 0.004, release = 0.09) { return applyGain(chans, limiterGain(chans, ceiling, look, release)); }

export function noise(n, r, colour = 'white') {
  const b = new Float32Array(n);
  if (colour === 'white') { for (let i = 0; i < n; i++) b[i] = r.bi(); return b; }
  if (colour === 'brown') { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.03 * r.bi()) / 1.015; b[i] = l * 5; } return b; }
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = r.bi();
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    b[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.16; b6 = w * 0.115926;
  }
  return b;
}

export function modal(n, modes, excite = null) {
  const out = new Float32Array(n);
  for (const [f, amp, tau, phase = 0, onset = 0] of modes) {
    if (f >= SR * 0.46 || f <= 0) continue;
    const w = TAU * f / SR, len = Math.min(n, Math.round(tau * SR * 7)), r = Math.exp(-1 / (tau * SR));
    const c = 2 * r * Math.cos(w), r2 = r * r;
    let y1 = amp * Math.sin(phase - w) / r, y2 = amp * Math.sin(phase - 2 * w) / r2;
    if (onset > 0) {
      const k = 1 - Math.exp(-1 / (onset * SR)); let e = 0;
      for (let i = 0; i < len; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; e += k * (1 - e); out[i] += y * e; }
    } else for (let i = 0; i < len; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; out[i] += y; }
  }
  if (excite) for (let i = 0; i < n; i++) out[i] *= excite(i / SR);
  return out;
}

export function resonate(buf, modes) {
  const out = new Float32Array(buf.length);
  for (const [f, amp, tau] of modes) {
    const w = TAU * f / SR, r = Math.exp(-1 / (tau * SR)), c = 2 * r * Math.cos(w), r2 = r * r, g = amp * (1 - r2) * Math.sin(w) * 0.5;
    let y1 = 0, y2 = 0;
    for (let i = 0; i < buf.length; i++) { const y = g * buf[i] + c * y1 - r2 * y2; y2 = y1; y1 = y; out[i] += y; }
  }
  return out;
}
export function curve(points) {
  return t => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) if (t < points[i][0]) {
      const [t0, v0] = points[i - 1], [t1, v1, shape = 1] = points[i], k = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (shape === 1 ? k : Math.pow(k, shape));
    }
    return points[points.length - 1][1];
  };
}
export function shape(buf, fn) { for (let i = 0; i < buf.length; i++) buf[i] *= fn(i / SR); return buf; }
export function sweepFilter(buf, kind, fn, res = 0.2) {
  const f = new Svf();
  for (let i = 0; i < buf.length; i++) { const l = f.lp(buf[i], fn(i / SR), res); buf[i] = kind === 'lp' ? l : kind === 'bp' ? f.band * (2 - 2 * res) : f.high; }
  return buf;
}
