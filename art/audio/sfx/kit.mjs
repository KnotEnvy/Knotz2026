import { SR, TAU, clamp, eq, exp, fadeEdges, modal, noise, normalise, panGains, resonate, rng, saturate, secs, shape, sweepFilter } from '../lib/dsp.mjs';
import { convolve, reverb, space } from '../lib/space.mjs';

export class Patch {
  constructor(seconds, r, channels = 1) { this.n = secs(seconds); this.r = r; this.c = Array.from({ length: channels }, () => new Float32Array(this.n)); }
  add(buf, gain = 1, at = 0, pan = 0) {
    const s = secs(at) - (at ? 0 : 1);
    if (this.c.length === 1) { for (let i = 0; i < buf.length && s + i < this.n; i++) this.c[0][s + i] += buf[i] * gain; return this; }
    const g = Array.isArray(buf) ? [1, 1] : panGains(pan).map(v => v * 0.8409);
    this.c.forEach((c, k) => { const src = Array.isArray(buf) ? buf[k] : buf; for (let i = 0; i < src.length && s + i < this.n; i++) c[s + i] += src[i] * gain * g[k]; });
    return this;
  }
  tone(f, env, { gain = 1, at = 0, pan = 0, wave = 0, len = 0 } = {}) {
    const n = len ? secs(len) : this.n - secs(at) + 1, b = new Float32Array(n), freq = typeof f === 'function' ? f : () => f; let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; p += freq(t) / SR; const s = Math.sin(TAU * p); b[i] = (wave ? Math.tanh(s * wave) / Math.tanh(wave) : s) * env(t); }
    return this.add(b, gain, at, pan);
  }
  fm(f, ratio, index, env, { gain = 1, at = 0, pan = 0, len = 0 } = {}) {
    const n = len ? secs(len) : this.n - secs(at) + 1, b = new Float32Array(n), freq = typeof f === 'function' ? f : () => f, idx = typeof index === 'function' ? index : () => index; let p = 0, q = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, w = freq(t); p += w / SR; q += w * ratio / SR; b[i] = Math.sin(TAU * p + idx(t) * Math.sin(TAU * q)) * env(t); }
    return this.add(b, gain, at, pan);
  }
  hiss(env, bands, { gain = 1, at = 0, pan = 0, colour = 'white', len = 0, sweep = null, wide = false } = {}) {
    const one = () => { const b = noise(len ? secs(len) : this.n - secs(at) + 1, this.r, colour); shape(b, env); if (sweep) sweepFilter(b, sweep[0], sweep[1], sweep[2] ?? 0.1); if (bands?.length) eq(b, ...bands); return normalise(b, 0.6); };
    return this.add(wide && this.c.length > 1 ? [one(), one()] : one(), gain, at, pan);
  }
  ring(modes, { gain = 1, at = 0, pan = 0, len = 0 } = {}) { return this.add(modal(len ? secs(len) : this.n - secs(at) + 1, modes), gain, at, pan); }
  metal(count, lo, hi, tau, o = {}) { const r = this.r; return this.ring(Array.from({ length: count }, () => { const f = lo * Math.pow(hi / lo, r()); return [f, (0.4 + 0.6 * r()) / Math.sqrt(count), tau * (0.5 + r()) * Math.pow(lo / f, 0.25), r() * TAU]; }), o); }
  clicks(rate, env, { gain = 1, at = 0, len = 0, lo = 900, hi = 5000, tau = 0.0025, spread = 0.7 } = {}) {
    const total = len || (this.n / SR - at), r = this.r;
    for (let t = 0; t < total; t += -Math.log(1 - r()) / rate) { const e = env(t); if (e < 0.01) continue; const f = lo * Math.pow(hi / lo, r()); this.ring([[f, 1, tau * (0.5 + r()), r() * TAU], [f * 1.61, 0.5, tau * 0.6, r() * TAU]], { at: at + t, len: tau * 8, gain: gain * e * (0.3 + 0.7 * r()), pan: r.bi() * spread }); }
    return this;
  }
  each(fn) { this.c.forEach(fn); return this; }
  eq(...bands) { return this.each(c => eq(c, ...bands)); }
  drive(k, bias = 0) { return this.each(c => { normalise(c, 1); saturate(c, k, bias); }); }
  room(name, wet) {
    if (this.c.length > 1) { const w = reverb(this.c, name); this.c.forEach((c, k) => { for (let i = 0; i < c.length; i++) c[i] += w[k][i] * wet; }); }
    else { const w = convolve(this.c[0], space(name)[0]); for (let i = 0; i < w.length; i++) this.c[0][i] += w[i] * wet; }
    return this;
  }
  out(tail = 0.04) { this.each(c => fadeEdges(c, 0.0003, tail)); normalise(this.c, 0.92); return this.c; }
}
export const pop = (tau, a = 0.0006) => t => (1 - exp(t, a)) * exp(t, tau);
export const hump = (a, tau) => t => (t < a ? (t / a) ** 2 : exp(t - a, tau));
export const fall = (from, to, tau) => t => to + (from - to) * exp(t, tau);
export { clamp, exp, rng, resonate, SR, TAU };
