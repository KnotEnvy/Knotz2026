import { secs } from '../lib/dsp.mjs';
import { kWeight } from '../lib/meter.mjs';
import { pop } from './kit.mjs';

export const bubbles = (p, r, count, { at, spread, lo = 170, hi = 620, gain = 0.18, shape = 1 }) => {
  for (let i = 0; i < count; i++) {
    const f = lo * (hi / lo) ** r();
    p.tone(t => f * (1 + 7 * t), pop(0.03, 0.004), { gain: gain * (0.5 + r()), at: at + spread * r() ** shape, len: 0.14 });
  }
};
export const lift = (chans, curve, win = 0.25) => {
  const w = secs(win), n = chans[0].length, heard = chans.map(kWeight), count = Math.ceil(n / w), gain = [];
  for (let k = 0; k < count; k++) {
    let s = 0;
    for (const x of heard) for (let i = Math.max(0, (k - 1) * w); i < Math.min(n, (k + 2) * w); i++) s += x[i] * x[i];
    gain.push(Math.min(14, curve((k + 0.5) * win) - 10 * Math.log10(s / (3 * w) + 1e-7)));
  }
  for (const x of chans) for (let i = 0; i < n; i++) {
    const q = Math.max(0, Math.min(count - 1, i / w - 0.5)), k = Math.floor(q), u = q - k;
    x[i] *= 10 ** ((gain[k] * (1 - u) + gain[Math.min(count - 1, k + 1)] * u) / 20);
  }
};
