import { SR, TAU, clamp, exp, rng, secs } from './dsp.mjs';

export const solo = notes => notes.length > 1 && notes.every((n, i) => !i || n.b >= notes[i - 1].b + (notes[i - 1].full ?? notes[i - 1].d) - 0.02);

export function phrases(notes) {
  const out = [[]];
  notes.forEach((n, i) => { out.at(-1).push(n); const next = notes[i + 1], size = n.full ?? n.d; if (next && (next.b - n.b - size > 0.2 || (size >= 2.5 && out.at(-1).length > 1))) out.push([]); });
  return out;
}

export function perform(notes, beat, { bend = 1, lean = 1, depth = 1, falls = 1, glide = 1 } = {}) {
  const r = rng('take' + notes.map(n => n.b.toFixed(2) + n.p % 12).join()), ms = v => v / 1000 / beat, out = [];
  for (const phrase of phrases(notes)) {
    const top = phrase.reduce((k, n, i) => (n.p >= phrase[k].p ? i : k), 0), from = phrase[0].b, crest = Math.max(0.01, phrase[top].b - from), last = phrase.at(-1), span = Math.max(0.01, last.b - from - crest);
    phrase.forEach((n, i) => {
      const size = n.full ?? n.d, before = phrase[i - 1], after = phrase[i + 1], at = n.b - from, climb = at <= crest ? at / crest : 1 - (at - crest) / span, leap = before ? n.p - before.p : 0, long = size * beat > 0.42, short = size <= 0.5, clipped = n.d < size * 0.7;
      const arc = 0.7 + 0.3 * Math.sin(Math.PI / 2 * clamp(climb, 0, 1)), stress = n.b % 4 < 0.01 ? 0.05 : n.b % 1 > 0.01 ? -0.06 : 0, weight = short ? -0.07 : long ? 0.03 : 0;
      const v = clamp((n.v / 0.86) * (1 - depth + depth * (arc + stress + weight + r.gauss() * 0.035)), 0.2, 1.15);
      const late = (i ? 0 : 7) + (i === top && long ? 11 : 0) + (short ? (n.b % 1 > 0.3 ? 5 : -3) : 0) + r.gauss() * 4;
      const again = after && after.p === n.p, joined = after && after.b - n.b - size < 0.05 && !clipped, tongue = !before || before.p === n.p || n.v >= 1 || before.b + (before.full ?? before.d) < n.b - 0.05 || !long && r() < 0.35;
      const g = { ...n, b: Math.max(0, n.b + ms(late) * lean), v, tongue, glide: 0.009, bend: 0, bendTime: 0.1, vib: 0, vibDelay: 0.2, swell: 0, fall: 0 };
      g.d = clipped ? n.d : joined ? size * (again ? 0.84 : 1.01) : size * (size > 1.5 ? 0.9 : 0.93);
      if (leap >= 4 && !g.tongue) g.glide = 0.022 + 0.012 * r(); else if (Math.abs(leap) <= 2 && before) g.glide = 0.012;
      if (i === top && size * beat > 0.5) { g.bend = -2 * bend; g.bendTime = 0.11 + 0.07 * r(); } else if (long && (!i || leap >= 5)) { g.bend = -(0.7 + 0.6 * r()) * bend; g.bendTime = 0.055 + 0.03 * r(); } else if (!short && r() < 0.3) { g.bend = -0.4 * bend; g.bendTime = 0.04; }
      if (n.scoop) { g.bend = -n.scoop * bend; g.bendTime = 0.12; }
      if (size * beat > 0.3) { g.vib = (0.25 + 0.17 * clamp(size * beat - 0.3, 0, 1)) * (i === top ? 1.35 : 1) * (0.85 + 0.3 * r()); g.vibDelay = clamp(size * beat * 0.32, 0.1, 0.34); g.swell = clamp(size * beat - 0.45, 0, 1); }
      g.glide *= glide; g.bendTime *= 0.5 + 0.5 * glide;
      if (!after && size * beat > 0.4 && r() < 0.45) g.fall = (1.5 + 2 * r()) * falls;
      out.push(g);
    });
  }
  return out;
}

export function gesture(notes, seconds, r, { attack = 0.012, release = 0.07, dip = 0.5, late = 0, vib = 1, rate = 5.3, bend = 1, loose = 0 } = {}) {
  const n = secs(seconds), pitch = new Float32Array(n), level = new Float32Array(n), onset = new Float32Array(n).fill(9), swing = r(), quick = rate * (0.95 + 0.1 * r());
  let k = -1, at = 0, p = notes.length ? notes[0].p : 60, amp = 0, phase = swing, note = null, start = 0, end = -1, slow = 1, up = 1, wait = notes.length ? Math.max(0, notes[0].t + late) : 1e9;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (t >= wait) {
      note = notes[++k]; start = wait; end = note.t + note.d + late * 0.6; const jump = amp < 0.02;
      if (jump) p = note.p; slow = 1 - Math.exp(-1 / (note.glide * SR)); up = 1 - Math.exp(-1 / ((note.tongue ? attack : attack * 1.6) * SR)); if (note.tongue && !jump) amp *= dip; at = note.tongue ? 0 : 0.03;
      wait = k + 1 < notes.length ? notes[k + 1].t + late + r.gauss() * loose : 1e9;
    }
    if (!note) continue;
    const age = t - start, on = t < end, left = end - t; p += slow * (note.p - p);
    let want = 0;
    if (on) { const u = clamp(age / Math.max(0.05, end - start), 0, 1); want = note.v * (1 - 0.2 * note.swell * Math.sin(Math.PI * clamp(u / 0.4, 0, 1)) + 0.16 * note.swell * Math.sin(Math.PI * clamp((u - 0.3) / 0.7, 0, 1))) * (1 + 0.3 * exp(age + at, 0.045)); }
    amp += (on ? up : 1 - Math.exp(-1 / (release * SR))) * (want - amp);
    phase += quick * (1 + 0.1 * clamp(age - 0.4, 0, 1)) / SR;
    const ramp = clamp((age - note.vibDelay) / 0.28, 0, 1), scoop = note.bend && age < note.bendTime * 3 ? note.bend * (1 - (u => u * u * (3 - 2 * u))(clamp(age / (note.bendTime * 1.6), 0, 1))) : 0, drop = note.fall && left < 0.11 ? -note.fall * clamp((0.11 - left) / 0.17, 0, 1.2) ** 1.4 : 0;
    pitch[i] = p + bend * scoop + drop + vib * note.vib * ramp * ramp * Math.sin(TAU * phase); level[i] = amp; onset[i] = age + at;
  }
  return { pitch, level, onset };
}
