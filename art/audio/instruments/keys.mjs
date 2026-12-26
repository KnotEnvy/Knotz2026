import { SR, TAU, Drift, Ladder, OnePole, Osc, Svf, clamp, eq, exp, fadeEdges, hz, modal, noise, saturate, secs, shape } from '../lib/dsp.mjs';

export function leadLine(notes, seconds, { r, detune = 6, cutoff = 1500, open = 3600, res = 0.22, glide = 0.028, sub = 0.35, pulse = 0.4, vibrato = 0.006, drive = 1.3 } = {}) {
  const n = secs(seconds), out = [new Float32Array(n), new Float32Array(n)];
  for (let c = 0; c < 2; c++) {
    const a = new Osc(r()), b = new Osc(r()), s = new Osc(r()), lad = new Ladder(), drift = new Drift(r, 1.5, 0.0009), k = Math.pow(2, (c ? 1 : -1) * detune / 1200), gk = 1 - Math.exp(-1 / (glide * SR));
    let at = 0, f = 0, target = 0, start = 0, end = 0, vel = 1, amp = 0, env = 0, vp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      while (at < notes.length && t >= notes[at].t) {
        const q = notes[at++]; target = hz(q.p); if (!f || q.t > end + 0.06) f = target * (q.scoop ? Math.pow(2, -q.scoop / 12) : 1);
        if (q.t > end - 0.004 || q.pick) env = Math.min(1, env * 0.4 + 0.75); start = q.t; end = q.t + q.d; vel = q.v ?? 0.9;
      }
      f += gk * (target - f);
      const on = t < end; amp += ((on ? vel : 0) - amp) * (on ? 0.0035 : 0.0007); env *= on ? 0.99997 : 0.9998;
      vp += 5.6 / SR; const vib = clamp((t - start - 0.18) / 0.3, 0, 1) * Math.sin(TAU * vp) * vibrato;
      const q = f * (1 + vib + drift.step());
      if (!f || (amp < 0.0002 && !on)) continue;
      const x = a.saw(q * k) * 0.55 + b.saw(q / k * 1.0007) * 0.4 + s.pulse(q * 0.5, pulse) * sub * 0.5;
      out[c][i] = lad.step(x * drive, cutoff * (0.5 + 0.5 * vel) + open * env + q * 0.8, res) * amp;
    }
    eq(out[c], ['hp', 140, 0.7]);
  }
  return out;
}
export function pad({ p, dur, v = 0.7, r, attack = 0.5, release = 0.7, cutoff = 1500, motion = 500, voices = 6, spread = 11 }) {
  const n = secs(dur + release * 5), out = [new Float32Array(n), new Float32Array(n)], f0 = hz(p);
  for (let k = 0; k < voices; k++) {
    const c = k % 2, o = new Osc(r()), det = Math.pow(2, ((k / (voices - 1)) * 2 - 1) * spread / 1200), drift = new Drift(r, 0.8, 0.0009), svf = new Svf(), lfo = 0.09 + r() * 0.12, lp = r();
    for (let i = 0; i < n; i++) {
      const t = i / SR; let e = t < attack ? Math.sin(t / attack * Math.PI / 2) ** 2 : 1; if (t > dur) e *= exp(t - dur, release); if (t > dur && e < 0.0004) break;
      const y = svf.lp(k % 3 === 2 ? o.pulse(f0 * det * (1 + drift.step()), 0.42 + 0.1 * Math.sin(TAU * lfo * t)) * 0.7 : o.saw(f0 * det * (1 + drift.step())), cutoff + motion * Math.sin(TAU * (lfo * t + lp)) + f0 * 0.5, 0.12) * e;
      out[c][i] += y * 0.82; out[1 - c][i] += y * 0.3;
    }
  }
  const g = v * 0.32 / Math.sqrt(voices); for (const c of out) { for (let i = 0; i < n; i++) c[i] *= g; eq(c, ['hp', 150, 0.7]); }
  return out;
}
export function pluckSynth({ p, dur = 0.15, v = 0.8, r, cutoff = 700, open = 4200, tau = 0.075, res = 0.3 }) {
  const n = secs(dur + 0.35), out = new Float32Array(n), f = hz(p), a = new Osc(r()), b = new Osc(r()), l = new Ladder();
  for (let i = 0; i < n; i++) {
    const t = i / SR, e = (1 - exp(t, 0.0012)) * (t < dur ? 0.35 + 0.65 * exp(t, 0.12) : (0.35 + 0.65 * exp(dur, 0.12)) * exp(t - dur, 0.05));
    out[i] = l.step((a.saw(f * 1.0025) + b.pulse(f * 0.9978, 0.38) * 0.7) * 0.6, cutoff + open * v * exp(t, tau) + f * 0.6, res) * e * v;
  }
  return fadeEdges(eq(out, ['hp', 180, 0.7]), 0, 0.02);
}
export function bassSynth({ p, dur, v = 0.8, r, cutoff = 240, open = 1500, tau = 0.09, res = 0.25 }) {
  const n = secs(dur + 0.12), out = new Float32Array(n), f = hz(p), a = new Osc(0.25), b = new Osc(r()), l = new Ladder(); let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, e = (1 - exp(t, 0.002)) * (t < dur ? 0.7 + 0.3 * exp(t, 0.1) : 0.72 * exp(t - dur, 0.018)); ph += f / SR;
    out[i] = (l.step(a.saw(f) * 0.6 + b.pulse(f * 1.003, 0.45) * 0.5, cutoff + open * v * exp(t, tau), res) * 0.8 + Math.sin(TAU * ph) * 0.42) * e * v;
  }
  return fadeEdges(out, 0, 0.01);
}
export function marimba({ p, v = 0.8, r }) {
  const f = hz(p), t = 0.42 * Math.pow(220 / f, 0.45), n = secs(Math.min(1.8, t * 6)), out = modal(n, [[f, 1, t], [f * 3.93, 0.26 * v, t * 0.28], [f * 9.24, 0.09 * v * v, t * 0.09], [f * 16.7, 0.03 * v, 0.008], [f * 1.002, 0.25, t * 0.8, 1.2]]);
  const k = noise(secs(0.02), r); shape(k, x => exp(x, 0.0025)); eq(k, ['bp', Math.min(3500, f * 3), 0.7]); for (let i = 0; i < k.length; i++) out[i] += k[i] * 0.35 * v;
  return scaleTo(out, v);
}
export function bell({ p, v = 0.8, r, tau = 1.2, soft = 0 }) {
  const f = hz(p), n = secs(tau * 4), g = 1 - soft;
  return scaleTo(modal(n, [[f, 1, tau], [f * 1.0016, 0.5, tau * 0.8, 2], [f * 2.76, 0.42 * g, tau * 0.4], [f * 5.4, 0.2 * g, tau * 0.16], [f * 8.93, 0.09 * g, tau * 0.07], [f * 0.5, 0.12, tau * 0.7]]), v * 0.6);
}
export function epiano({ p, dur, v = 0.7, r }) {
  const f = hz(p), n = secs(dur + 0.5), out = new Float32Array(n), body = 1.1 * Math.pow(261 / f, 0.35); let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; a += f / SR; b += f * 1.0008 / SR;
    const e = (1 - exp(t, 0.0015)) * exp(t, body) * (t > dur ? exp(t - dur, 0.09) : 1), idx = v * (0.35 + 1.1 * exp(t, 0.35)), tine = 0.32 * v * exp(t, 0.045);
    out[i] = e * v * (Math.sin(TAU * a + idx * Math.sin(TAU * b)) * 0.8 + 0.14 * Math.sin(TAU * a * 2 + 0.3) * exp(t, 0.2) + tine * Math.sin(TAU * a * 14.02 + 0.6 * Math.sin(TAU * a)));
  }
  return fadeEdges(out, 0, 0.04);
}
export function piano({ p, dur, v = 0.7, r }) {
  const f = hz(p), n = secs(Math.min(7, dur + 0.9)), B = 0.00032 * Math.pow(2, (p - 60) / 14), out = new Float32Array(n), modes = [], T = 2.6 * Math.pow(261 / f, 0.55), count = Math.min(26, Math.floor(9000 / f));
  for (let k = 1; k <= count; k++) {
    const fk = f * k * Math.sqrt(1 + B * k * k), a = Math.pow(k, -0.8) * Math.exp(-k * (0.6 - 0.36 * v) * Math.pow(f / 261, 0.42)) * (0.35 + 0.65 * Math.abs(Math.sin(Math.PI * k / 8.3))), tk = T / (1 + 0.16 * k + k * k * 0.006);
    for (const [d, g, m] of [[-0.22, 0.5, 0.42], [0.27, 0.42, 0.5], [0.03, 0.36, 1.3]]) modes.push([fk * Math.pow(2, d * (1 + r.bi() * 0.3) / 1200), a * g, tk * m, r.bi() * 0.5]);
  }
  const s = modal(n, modes), thud = noise(secs(0.12), r, 'pink'); shape(thud, t => exp(t, 0.014)); eq(thud, ['bp', 380 + f * 0.4, 0.6]);
  for (let i = 0; i < n; i++) { const t = i / SR; out[i] = s[i] * (1 - exp(t, 0.0034 - 0.002 * v)) * (t > dur ? exp(t - dur, 0.12) : 1) + (i < thud.length ? thud[i] * 0.22 * v : 0); }
  return scaleTo(fadeEdges(out, 0, 0.05), v);
}
function scaleTo(b, v) { let p = 0; for (const x of b) p = Math.max(p, Math.abs(x)); const g = p ? v / p : 0; for (let i = 0; i < b.length; i++) b[i] *= g; return b; }
export { scaleTo };
