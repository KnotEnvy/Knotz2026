import { SR, Biquad } from './dsp.mjs';

const kWeight = b => { const x = Float32Array.from(b); new Biquad('hs', 1500, 0.7071, 4).run(x); new Biquad('hp', 38, 0.5).run(x); return x; };
export function blocks(chans, win = 0.4, hop = 0.1) {
  const list = chans.map(kWeight), W = Math.round(win * SR), H = Math.round(hop * SR), n = chans[0].length, out = [];
  for (let at = 0; at === 0 || at + W <= n; at += H) {
    let s = 0;
    for (const b of list) for (let i = at; i < Math.min(n, at + W); i++) s += b[i] * b[i];
    out.push(s / W);
  }
  return out;
}
export const lufs = p => -0.691 + 10 * Math.log10(Math.max(1e-12, p));
export function integrated(chans) {
  const b = blocks(chans).filter(p => lufs(p) > -70); if (!b.length) return -99;
  const mean = l => l.reduce((a, c) => a + c, 0) / l.length, gate = lufs(mean(b)) - 10;
  return lufs(mean(b.filter(p => lufs(p) > gate)));
}
export const punch = chans => lufs(Math.max(...blocks(chans, 0.1, 0.01)));
