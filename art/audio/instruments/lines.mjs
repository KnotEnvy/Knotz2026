import { SR, Biquad, Drift, Ladder, OnePole, Osc, Svf, eq, exp, hz, noise, saturate, secs } from '../lib/dsp.mjs';
import { gesture } from '../lib/perform.mjs';
import { BRASS } from './winds.mjs';
import { SECTION } from './strings.mjs';

export function leadVoice(notes, seconds, { r, cutoff = 520, open = 3400, sub = 0.35, pulse = 0.38, res = 0.24, edge = 1 } = {}) {
  const n = secs(seconds), out = [new Float32Array(n), new Float32Array(n)], g = gesture(notes, seconds, r, { attack: 0.007, release: 0.06 });
  for (let c = 0; c < 2; c++) {
    const a = new Osc(r()), b = new Osc(r()), d = new Osc(r()), s = new Osc(r()), lad = new Ladder(), drift = new Drift(r, 1.3, 0.05), breath = new Svf(), side = c ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const amp = g.level[i]; if (amp < 0.0003) continue;
      const age = g.onset[i], f = hz(g.pitch[i] + drift.step()), wide = 1 + side * 0.0026 * Math.min(1, age / 0.3), x = a.saw(f * wide) * 0.5 + b.saw(f / wide * 1.0006) * 0.36 + d.pulse(f, 0.22 + 0.16 * Math.min(1, age)) * 0.2 * edge + s.pulse(f * 0.5, pulse) * sub * 0.45;
      const air = breath.lp(r.bi(), 2600, 0.2) * (0.05 * exp(age, 0.03) + 0.008);
      out[c][i] = lad.step(x * (1 + 0.7 * amp) + air, cutoff + f * 0.9 + open * Math.pow(amp, 1.9) * (0.62 + 0.55 * exp(age, 0.11)), res) * amp;
    }
    saturate(out[c], 1.9, 0.12); eq(out[c], ['hp', 150, 0.7], ['pk', 720, 0.9, 2.5], ['pk', 1450, 1.1, 2], ['pk', 3000, 0.8, -3], ['lp', 5600, 0.6]);
  }
  return out;
}
export function brassLine(notes, seconds, { kind = 'horns', r, attack = 0.04, release = 0.09, v = 1 }) {
  const spec = BRASS[kind], n = secs(seconds), out = [new Float32Array(n), new Float32Array(n)];
  for (let k = 0; k < spec.players; k++) {
    const g = gesture(notes, seconds, r, { attack: attack * (0.6 + 0.5 * r()), release: release * 0.8, dip: 0.3, late: 0.002 + r() * 0.016, loose: 0.005, vib: kind === 'trumpets' ? 0.95 : 0.6, rate: 4.8 + r() * 0.8, bend: 0.32 + 0.2 * r() }), osc = new Osc(r()), osc2 = new Osc(r()), svf = new Svf(), breath = new Svf(), cents = r.gauss() * 0.055, drift = new Drift(r, 3, 0.03), pan = spec.players > 1 ? (k / (spec.players - 1) - 0.5) * spec.spread * 2 : 0, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), gusto = 0.88 + 0.24 * r();
    for (let i = 0; i < n; i++) {
      const e = g.level[i]; if (e < 0.0004) continue;
      const age = g.onset[i], f = hz(g.pitch[i] + cents + drift.step()), dyn = Math.min(1.25, e * gusto) * (0.5 + 0.5 * v), cut = f * (spec.floor + spec.open * dyn ** 2.1) + 220;
      const x = osc.saw(f) * 0.8 + osc2.pulse(f, 0.34) * 0.22 + r.bi() * 0.05 * exp(age, 0.03), y = Math.tanh(svf.lp(x, cut, 0.18) * (1.1 + 0.6 * dyn)) * e, b = breath.lp(r.bi(), 1700, 0.1) * 0.011 * e;
      out[0][i] += (y + b) * gl; out[1][i] += (y + b) * gr;
    }
  }
  const g = 0.5 * v / Math.sqrt(spec.players); for (const c of out) { eq(c, ...spec.body); for (let i = 0; i < n; i++) c[i] *= g; }
  return out;
}
export function stringLine(notes, seconds, { kind = 'violins', r, attack = 0.08, release = 0.16, v = 1 }) {
  const spec = SECTION[kind], n = secs(seconds), out = [new Float32Array(n), new Float32Array(n)], players = Math.min(9, spec.voices), bowing = new Float32Array(n);
  for (let k = 0; k < players; k++) {
    const g = gesture(notes, seconds, r, { attack: attack * (0.55 + 0.4 * r()), release: release * 0.8, dip: 0.55, late: r() * 0.02, loose: 0.006, vib: 0.75 + 0.5 * r(), rate: 5 + r() * 1.2, bend: 0.25 }), osc = new Osc(r()), lp = new OnePole(1), cents = r.gauss() * 0.075, drift = new Drift(r, 2.2, 0.03), pan = (k / (players - 1) - 0.5) * 1.1, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) {
      const e = g.level[i]; if (e < 0.0004) continue; const f = hz(g.pitch[i] + cents + drift.step());
      lp.g = 1 - Math.exp(-6.2832 * Math.min(11000, 700 + 4600 * v * e ** 1.5 + f * 1.5) / SR); const y = lp.step(osc.saw(f)) * e; out[0][i] += y * gl; out[1][i] += y * gr; if (!k) bowing[i] = e * (0.8 + 1.5 * exp(g.onset[i], 0.035));
    }
  }
  const g = v * 0.42 / Math.sqrt(players);
  for (const c of out) { const bow = noise(n, r); new Biquad('bp', 2400, 0.5).run(bow); for (let i = 0; i < n; i++) c[i] = c[i] * g + bow[i] * bowing[i] * spec.bow * v * 0.42; eq(c, ...spec.body); }
  return out;
}
