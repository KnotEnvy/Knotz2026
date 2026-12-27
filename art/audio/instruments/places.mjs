import { SR, TAU, eq, exp, fadeEdges, hz, modal, noise, normalise, secs, sweepFilter } from '../lib/dsp.mjs';

export function foghorn({ p, dur, v = 0.9, r }) {
  const n = secs(dur + 0.5), out = new Float32Array(n), breath = noise(n, r, 'pink');
  for (const [m, g] of [[1, 1], [1.4983, 0.62]]) {
    let phase = r();
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = Math.min(1, t / 0.09) ** 1.5 * (t > dur ? exp(t - dur, 0.07) : 1), sag = t > dur ? 1 - 0.5 * (t - dur) : 1 - 0.03 * exp(t, 0.06);
      phase += hz(p) * m * sag / SR;
      const s = Math.sin(TAU * phase);
      out[i] += Math.tanh((3.4 * s + 1.2 * Math.sin(TAU * 2 * phase + 0.6)) * env) * env * g * 0.5;
    }
  }
  eq(breath, ['bp', 700, 0.6]);
  for (let i = 0; i < n; i++) out[i] += breath[i] * Math.abs(out[i]) * 0.3;
  eq(out, ['hp', 70, 0.7], ['pk', 420, 0.8, 4], ['lp', 2600, 0.6]);
  return normalise(fadeEdges(out, 0.002, 0.05), v);
}
const QUAY = [[0.5, 0.26, 1.1], [1, 0.6, 0.9], [1.19, 0.34, 0.6], [1.51, 0.2, 0.4], [2, 0.34, 0.42], [2.74, 0.2, 0.22], [4.1, 0.1, 0.1]];
export function quayBell({ p, v = 0.8, r }) {
  const out = modal(secs(3), QUAY.map(([m, g, tau]) => [hz(p) * m, g * (m > 2 ? v : 1), tau, r() * TAU]));
  return normalise(fadeEdges(out, 0.0005, 0.3), v);
}
export function ping({ p, v = 0.8, r }) {
  const n = secs(3.4), out = new Float32Array(n);
  let phase = 0, low = r();
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = hz(p) * (1 - 0.012 * (1 - exp(t, 0.5)));
    phase += f / SR;
    low += f / 2 / SR;
    out[i] = (1 - exp(t, 0.006)) * (Math.sin(TAU * phase + 0.9 * exp(t, 0.12) * Math.sin(TAU * phase * 2.003)) * exp(t, 0.75) + 0.35 * Math.sin(TAU * low) * exp(t, 1.1));
  }
  return normalise(fadeEdges(out, 0, 0.4), v);
}
export function hammer({ p, v = 0.9, r }) {
  const n = secs(1.6), hit = noise(n, r), f = hz(p);
  for (let i = 0; i < n; i++) hit[i] *= exp(i / SR, 0.0018);
  eq(hit, ['hp', 1100, 0.6], ['lp', 8000, 0.6]);
  const ring = modal(n, [[1, 0.6, 0.34], [1.71, 0.4, 0.26], [2.43, 0.34, 0.18], [3.9, 0.24, 0.1], [5.6, 0.14, 0.05]].map(([m, g, tau]) => [f * m, g, tau, r() * TAU]));
  for (let i = 0; i < n; i++) ring[i] += hit[i] * 0.9 * v + Math.sin(TAU * 96 * i / SR) * 0.7 * exp(i / SR, 0.05);
  return normalise(fadeEdges(ring, 0, 0.3), v);
}
export function bellows({ dur, v = 0.8, r }) {
  const n = secs(dur + 0.1), out = noise(n, r, 'pink');
  sweepFilter(out, 'bp', t => 280 + 1500 * Math.sin(Math.PI * Math.min(1, t / dur) ** 1.4), 0.35);
  for (let i = 0; i < n; i++) out[i] *= Math.sin(Math.PI * Math.min(1, i / SR / dur)) ** 1.3;
  return normalise(fadeEdges(out, 0.002, 0.03), v);
}
