import { SR, TAU, Biquad, Drift, Osc, Svf, clamp, eq, exp, hz, secs } from '../lib/dsp.mjs';

export const BRASS = {
  trumpets: { players: 3, open: 9.5, floor: 1.6, body: [['hp', 170, 0.7], ['pk', 1250, 1.1, 4], ['pk', 2400, 1.2, 2], ['pk', 3600, 1.1, -3], ['lp', 8200, 0.6]], spread: 0.5 },
  horns: { players: 4, open: 5.2, floor: 1.35, body: [['hp', 90, 0.7], ['pk', 420, 1, 4], ['pk', 850, 1.2, 1.5], ['pk', 2200, 1, -4], ['lp', 3900, 0.6]], spread: 0.7 },
  trombones: { players: 3, open: 15, floor: 2.2, body: [['hp', 60, 0.7], ['pk', 220, 1, 1.5], ['pk', 560, 1.1, 3.5], ['pk', 1500, 1, 2], ['pk', 3200, 1, -3], ['lp', 6200, 0.6]], spread: 0.6 },
};
export function brass({ kind = 'horns', p, dur, v = 0.8, r, attack = 0.045, release = 0.09, stab = 0, fall = 0, swell = 0 }) {
  const spec = BRASS[kind], n = secs(dur + release * 6), out = [new Float32Array(n), new Float32Array(n)], f0 = hz(p);
  for (let k = 0; k < spec.players; k++) {
    const osc = new Osc(r()), osc2 = new Osc(r()), svf = new Svf(), det = Math.pow(2, r.gauss() * 6 / 1200), drift = new Drift(r, 4, 0.0014), late = r() * 0.011, vp = r(), vr = 5 + r() * 0.8;
    const pan = spec.players > 1 ? (k / (spec.players - 1) - 0.5) * spec.spread * 2 : 0, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), scoop = 0.02 + r() * 0.018, atk = attack * (0.8 + r() * 0.5);
    const breath = new Svf();
    for (let i = 0; i < n; i++) {
      const t = i / SR - late; if (t < 0) continue;
      let e = 1 - exp(t, atk * 0.55);
      e *= 1 + 0.35 * exp(t, 0.07);
      if (stab) e *= 1 - stab + stab * exp(Math.max(0, t - attack), 0.1);
      if (swell) e *= 0.35 + 0.65 * clamp(t / Math.max(0.05, dur * swell), 0, 1) ** 1.6;
      if (t > dur) e *= exp(t - dur, release);
      if (t > dur && e < 0.0005) break;
      const f = f0 * det * (1 + drift.step() - scoop * exp(t, 0.022) + 0.0042 * clamp((t - 0.25) / 0.4, 0, 1) * Math.sin(TAU * (vr * t + vp)) - fall * clamp((t - dur * 0.7) / (dur * 0.5), 0, 1) * 0.16);
      const dyn = e * (0.45 + 0.55 * v), cut = f0 * (spec.floor + spec.open * dyn ** 1.7) + 260;
      const x = osc.saw(f) * 0.8 + osc2.pulse(f, 0.34) * 0.22 + r.bi() * 0.035 * exp(t, 0.05);
      const y = Math.tanh(svf.lp(x, cut, 0.16) * 1.35) * e;
      const b = breath.lp(r.bi(), 1700, 0.1) * 0.009 * e;
      out[0][i] += (y + b) * gl; out[1][i] += (y + b) * gr;
    }
  }
  const g = 0.5 * v / Math.sqrt(spec.players);
  for (const c of out) { eq(c, ...spec.body); for (let i = 0; i < n; i++) c[i] *= g; }
  return out;
}

const VOWEL = { ah: [[720, 1, 90], [1180, 0.55, 110], [2750, 0.22, 160], [3500, 0.12, 220]], oh: [[460, 1, 80], [880, 0.5, 100], [2600, 0.12, 170], [3300, 0.06, 220]], oo: [[330, 1, 70], [760, 0.28, 90], [2400, 0.05, 160]] };
export function choir({ p, dur, v = 0.8, r, vowel = 'ah', attack = 0.16, release = 0.25, voices = 10 }) {
  const n = secs(dur + release * 6), out = [new Float32Array(n), new Float32Array(n)], raw = [new Float32Array(n), new Float32Array(n)], f0 = hz(p);
  for (let k = 0; k < voices; k++) {
    const osc = new Osc(r()), det = Math.pow(2, r.gauss() * 11 / 1200), drift = new Drift(r, 3, 0.0022), vr = 4.8 + r() * 1.2, vp = r(), late = r() * 0.035, pan = r.bi() * 0.85, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR - late; if (t < 0) continue;
      let e = t < attack ? 0.5 - 0.5 * Math.cos(Math.PI * t / attack) : 1; if (t > dur) e *= exp(t - dur, release);
      if (t > dur && e < 0.0004) break;
      const f = f0 * det * (1 + drift.step() + 0.0065 * clamp((t - 0.2) / 0.4, 0, 1) * Math.sin(TAU * (vr * t + vp)) - 0.012 * exp(t, 0.05));
      y += 0.16 * (osc.saw(f) - y);
      const s = (y + r.bi() * 0.012) * e;
      raw[0][i] += s * gl; raw[1][i] += s * gr;
    }
  }
  const shift = p > 67 ? 1.16 : p < 55 ? 0.9 : 1;
  for (let c = 0; c < 2; c++) for (const [f, g, bw] of VOWEL[vowel]) {
    const b = Float32Array.from(raw[c]); new Biquad('bp', f * shift, f * shift / (bw * 1.5)).run(b);
    for (let i = 0; i < n; i++) out[c][i] += b[i] * g;
  }
  const g = v * 1.5 / Math.sqrt(voices);
  for (const c of out) for (let i = 0; i < n; i++) c[i] *= g;
  return out;
}

export function whistleFlute({ p, dur, v = 0.8, r, attack = 0.05, release = 0.09 }) {
  const n = secs(dur + release * 6), out = new Float32Array(n), f0 = hz(p), air = new Svf(), drift = new Drift(r, 4, 0.0012), vp = r();
  let ph = r();
  for (let i = 0; i < n; i++) {
    const t = i / SR; let e = 1 - exp(t, attack * 0.5); if (t > dur) e *= exp(t - dur, release);
    const vib = clamp((t - 0.22) / 0.35, 0, 1) * Math.sin(TAU * (5.1 * t + vp));
    const f = f0 * (1 + drift.step() + 0.0045 * vib - 0.018 * exp(t, 0.018)); ph += f / SR;
    const a = e * (1 + 0.14 * vib), w = TAU * ph;
    air.lp(r.bi(), Math.min(9000, f * 2), 0.7);
    out[i] = a * v * (0.62 * Math.sin(w) + 0.2 * a * Math.sin(2 * w + 0.4) + 0.09 * a * Math.sin(3 * w) + 0.03 * Math.sin(4 * w) + air.band * (0.045 + 0.16 * exp(t, 0.03)));
  }
  return out;
}
