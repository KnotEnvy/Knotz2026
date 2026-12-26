import { SR, TAU, Drift, OnePole, Osc, clamp, eq, exp, fadeEdges, hz, noise, oversampled, secs } from '../lib/dsp.mjs';

export function pluck({ f, dur, v = 0.8, r, bright = 0.6, decay = 3, pick = 0.13, mute = 0, body = null, release = 0.06, bend = null }) {
  const n = secs(dur + release * 5 + 0.05), out = new Float32Array(n), size = Math.ceil(SR / f * 1.3) + 8, line = new Float32Array(size);
  const period = SR / f, burst = Math.ceil(period), ex = noise(burst + 4, r), lp = new OnePole(Math.min(9000, f * (2 + 16 * bright * (0.35 + 0.65 * v))));
  for (let i = 0; i < ex.length; i++) ex[i] = lp.step(ex[i]) * 1.8;
  const lag = Math.max(1, Math.round(period * pick));
  const damp = clamp(0.5 * (1 - bright) + 0.1 + mute * 0.32, 0.02, 0.92);
  const loop = Math.pow(0.001, 1 / (f * decay * (1 - mute * 0.965))), off = Math.pow(0.001, 1 / (f * release * 2.2));
  let w = 0, last = 0, dc = 0;
  const cut = secs(dur);
  for (let i = 0; i < n; i++) {
    const d = period / (bend ? bend(i / SR) : 1) - damp;
    let p = w - d; while (p < 0) p += size;
    const k = Math.floor(p), a = p - k, y0 = line[(k + size - 1) % size], y1 = line[k], y2 = line[(k + 1) % size], y3 = line[(k + 2) % size];
    const y = y1 + a * (0.5 * (y2 - y0) + a * (y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3 + a * (1.5 * (y1 - y2) + 0.5 * (y3 - y0))));
    const s = (1 - damp) * y + damp * last; last = y;
    let x = 0;
    if (i < burst) x = ex[i]; if (i >= lag && i < burst + lag) x -= ex[i - lag] * 0.9;
    const g = i > cut ? off : loop, q = s * g + x * v;
    line[w] = q; w = (w + 1) % size;
    dc += 0.0008 * (q - dc);
    out[i] = q - dc;
  }
  if (body) eq(out, ...body);
  return fadeEdges(out, 0, 0.01);
}

export function legatoString(notes, seconds, { r, vibrato = 0.0055, rate = 5.4, sustain = 9 } = {}) {
  const n = secs(seconds), out = new Float32Array(n), size = 2048, line = new Float32Array(size), lp = new OnePole(4200);
  const drift = new Drift(r, 3, 0.0012);
  let w = 0, last = 0, f = notes.length ? hz(notes[0].p) : 220, at = 0, held = 0, burst = 0, gate = 0, dc = 0, target = f, vibPhase = 0, start = 0, vel = 1, exSeed = 1;
  let glide = 0.0009, bend = 0, bendTime = 0.1, depth = vibrato, delay = 0.17, drop = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (at < notes.length && t >= notes[at].t) {
      const note = notes[at], legato = at > 0 && !note.tongue && note.t - (notes[at - 1].t + notes[at - 1].d) < 0.03 && !note.pick;
      target = hz(note.p); vel = note.v ?? 0.9; start = note.t; held = note.t + note.d;
      bend = note.bend || 0; bendTime = note.bendTime || 0.1; depth = note.vib ? note.vib / 12 * 0.6931 : vibrato; delay = note.vibDelay ?? 0.17; drop = note.fall || 0;
      glide = note.glide > 0.018 && legato ? 1 - Math.exp(-1 / (note.glide * SR)) : note.slide ? 1 - Math.exp(-1 / (note.slide * SR)) : legato ? 1 - Math.exp(-1 / (0.007 * SR)) : 1;
      if (note.scoop && !note.bend) { f = target * Math.pow(2, -note.scoop / 12); glide = 1 - Math.exp(-1 / (0.045 * SR)); }
      burst = legato ? Math.round(SR / target * 0.6) : Math.round(SR / target * 1.6); exSeed = legato ? 0.35 : 1; at++;
    }
    f += glide * (target - f);
    const age = t - start, vib = clamp((age - delay) / 0.3, 0, 1), u = clamp(age / (bendTime * 1.6), 0, 1), left = held - t, tilt = bend * (1 - u * u * (3 - 2 * u)) - (drop && left < 0.12 ? drop * clamp((0.12 - left) / 0.2, 0, 1) : 0);
    vibPhase += rate * (1 + 0.05 * Math.sin(t * 1.7)) / SR;
    const pitch = f * Math.pow(2, tilt / 12) * (1 + depth * vib * Math.sin(TAU * vibPhase) + drift.step());
    const damp = 0.24, d = SR / pitch - damp;
    let p = w - d; while (p < 0) p += size;
    const k = Math.floor(p), a = p - k, y0 = line[(k + size - 1) % size], y1 = line[k], y2 = line[(k + 1) % size], y3 = line[(k + 2) % size];
    const y = y1 + a * (0.5 * (y2 - y0) + a * (y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3 + a * (1.5 * (y1 - y2) + 0.5 * (y3 - y0))));
    const s = (1 - damp) * y + damp * last; last = y;
    gate += ((t < held ? 1 : 0) - gate) * (t < held ? 1 : 0.0011);
    let x = 0; if (burst-- > 0) x = lp.step(r.bi()) * vel * exSeed * 1.6;
    const loop = Math.pow(0.001, 1 / (pitch * (t < held ? sustain : 0.08)));
    const feed = t < held ? 0.012 * Math.tanh(y * 3) * vib : 0;
    const q = Math.tanh((s * loop + x + feed) * 0.7) / 0.7;
    line[w] = q; w = (w + 1) % size; dc += 0.0008 * (q - dc); out[i] = q - dc;
  }
  return out;
}

export function amp(buf, { gain = 28, tone = 0.5, low = 110, level = 0.55, tight = 0.7, cab = 'closed' } = {}) {
  eq(buf, ['hp', low, 0.7], ['pk', 760, 0.7, 5 * tight], ['hs', 3800, 0.7, -4]);
  oversampled(buf, x => { const y = x * gain; return y >= 0 ? Math.tanh(y) : Math.tanh(y * 0.72 - 0.0) * 0.92; }, 2);
  eq(buf, ['hp', 70, 0.7], ['lp', 7200, 0.6]);
  oversampled(buf, x => { const y = x * 2.1 + 0.18; return Math.tanh(y) - 0.178; }, 2);
  eq(buf, ['hp', 82, 0.8], ['pk', 125, 1.1, cab === 'closed' ? 3.5 : 0.5], ['pk', 430, 0.9, -4.5], ['pk', 1250, 1, 1 + tone * 2], ['pk', 2500, 1.1, 1.5 + tone * 3], ['pk', 3700, 2.4, -5], ['lp', 4700 + tone * 900, 0.9], ['lp', 5600 + tone * 900, 0.6]);
  const n = buf.length, src = Float32Array.from(buf);
  for (const [d, g] of [[17, 0.2], [41, -0.16], [73, 0.11], [131, -0.07]]) for (let i = d; i < n; i++) buf[i] += src[i - d] * g;
  for (let i = 0; i < n; i++) buf[i] *= level;
  return buf;
}

export const SECTION = {
  violins: { voices: 12, body: [['hp', 190, 0.7], ['pk', 290, 1.6, 2.5], ['pk', 460, 1.8, 2], ['pk', 950, 1.4, -2.5], ['pk', 2300, 0.9, 1.5], ['pk', 3400, 1, -2.5], ['lp', 7200, 0.6]], bow: 0.03 },
  violas: { voices: 9, body: [['hp', 120, 0.7], ['pk', 230, 1.5, 2.5], ['pk', 370, 1.6, 2], ['pk', 1100, 1, 1], ['pk', 2900, 0.9, -3], ['lp', 5600, 0.6]], bow: 0.025 },
  celli: { voices: 8, body: [['hp', 60, 0.7], ['pk', 130, 1.4, 2], ['pk', 240, 1.6, 2.5], ['pk', 620, 1.3, -2], ['pk', 1500, 1, 1.5], ['lp', 4600, 0.6]], bow: 0.03 },
  basses: { voices: 6, body: [['hp', 36, 0.7], ['pk', 78, 1.2, 2.5], ['pk', 190, 1.4, 1.5], ['lp', 2800, 0.6]], bow: 0.025 },
};
export function ensemble({ kind = 'violins', p, dur, v = 0.8, r, attack = 0.09, release = 0.16, vib = 1, marcato = 0, trem = 0 }) {
  const spec = SECTION[kind], tail = release * 6, n = secs(dur + tail), out = [new Float32Array(n), new Float32Array(n)], f0 = hz(p);
  for (let k = 0; k < spec.voices; k++) {
    const osc = new Osc(r()), det = Math.pow(2, (r.gauss() * 7) / 1200), drift = new Drift(r, 2.2, 0.0016), vr = 4.9 + r() * 1.5, vd = (0.004 + r() * 0.004) * vib, vp = r(), late = r() * 0.018 * (attack / 0.09);
    const pan = (k / (spec.voices - 1) - 0.5) * 1.1, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), lp = new OnePole(1), scoop = -(0.006 + r() * 0.008) * (attack > 0.05 ? 1 : 0.4), tr = 11.5 + r() * 2.5;
    for (let i = 0; i < n; i++) {
      const t = i / SR - late; if (t < 0) continue;
      let e = t < attack ? Math.sin(t / attack * Math.PI / 2) : 1;
      if (marcato) e *= 1 - marcato + marcato * exp(Math.max(0, t - attack), 0.09);
      if (t > dur) e *= exp(t - dur, release);
      if (e < 0.0004 && t > dur) break;
      if (trem) e *= 1 - trem * (0.5 + 0.5 * Math.sin(TAU * (tr * t + vp)));
      const f = f0 * det * (1 + drift.step() + vd * clamp((t - 0.12) / 0.35, 0, 1) * Math.sin(TAU * (vr * t + vp)) + scoop * exp(t, 0.03));
      lp.g = 1 - Math.exp(-TAU * Math.min(12000, (900 + 4200 * v * e + f * 1.6)) / SR);
      const y = lp.step(osc.saw(f)) * e;
      out[0][i] += y * gl; out[1][i] += y * gr;
    }
  }
  const g = v * 0.42 / Math.sqrt(spec.voices);
  for (let c = 0; c < 2; c++) {
    const bow = noise(n, r); let e = 0;
    eq(bow, ['bp', clamp(f0 * 5, 900, 5200), 0.6]);
    for (let i = 0; i < n; i++) { const t = i / SR; e = t < dur ? 1 - exp(t, attack * 0.6) + 1.4 * exp(t, 0.03) : e * 0.9996; out[c][i] = out[c][i] * g + bow[i] * e * spec.bow * v * 0.5; }
    eq(out[c], ...spec.body);
  }
  return out;
}
