import { SR, clamp, compress, db, eq, hz, mixPan, mixStereo, rng, saturate, secs } from './dsp.mjs';
import { chorus, echo, monoBelow, reverb, widen } from './space.mjs';
import { integrated } from './meter.mjs';
import { DRUM_PAN, drum, timp } from '../instruments/drums.mjs';
import { bellows, foghorn, hammer, ping, quayBell } from '../instruments/places.mjs';
import { amp, ensemble, legatoString, pluck } from '../instruments/strings.mjs';
import { brass, choir, whistleFlute } from '../instruments/winds.mjs';
import { brassLine, leadVoice, stringLine } from '../instruments/lines.mjs';
import { perform, solo } from './perform.mjs';
import { bassSynth, bell, epiano, marimba, pad, piano, pluckSynth } from '../instruments/keys.mjs';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function note(name) {
  const m = /^([A-G])([#b]*)(-?\d)$/.exec(name); if (!m) throw new Error('Bad note ' + name);
  return 12 * (Number(m[3]) + 1) + STEP[m[1]] + [...m[2]].reduce((s, c) => s + (c === '#' ? 1 : -1), 0);
}
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], add9: [0, 4, 7, 14], m9: [0, 3, 7, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], 5: [0, 7], '7sus4': [0, 5, 7, 10], m7b5: [0, 3, 6, 10], 6: [0, 4, 7, 9] };
function chord(name) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name), root = note(m[1] + '0') % 12;
  return { root, tones: QUALITY[m[2]].map(t => (root + t) % 12), bass: m[3] ? note(m[3] + '0') % 12 : root };
}
export function voice(name, low, count = 4) {
  const { tones } = chord(name), out = [];
  for (let p = low; out.length < count && p < 110; p++) if (tones.includes(p % 12)) out.push(p);
  return out;
}
export const rootNear = (name, low, bass = true) => { const c = chord(name), t = bass ? c.bass : c.root; let p = low; while (p % 12 !== t) p++; return p; };

export function line(text, unit = 0.5) {
  const out = []; let b = 0;
  for (const token of text.replaceAll('|', ' ').trim().split(/\s+/)) {
    const m = /^([A-Gr][#b]*-?\d?):([\d.]+)([>^'~]*)$/.exec(token); if (!m) throw new Error('Bad token ' + token);
    const d = Number(m[2]) * unit;
    if (m[1] !== 'r') out.push({ b, d: m[3].includes("'") ? d * 0.5 : d * 0.97, full: d, p: note(m[1]), v: m[3].includes('^') ? 1 : 0.86, slide: m[3].includes('>') ? 0.03 : 0, scoop: m[3].includes('~') ? 2 : 0 });
    b += d;
  }
  out.beats = b;
  return out;
}
export const shift = (notes, beats = 0, semis = 0, v = 1) => notes.map(n => ({ ...n, b: n.b + beats, p: n.p + semis, v: n.v * v }));
export function breathe(notes, r, { v = 0.6, depth = 0.24, lag = 0.03 } = {}) {
  const high = Math.max(...notes.map(n => n.p)), low = Math.min(...notes.map(n => n.p)), end = Math.max(...notes.map(n => n.b + n.d));
  return notes.map((n, i) => { const height = (n.p - low) / Math.max(1, high - low), at = n.b / end, long = Math.min(1, n.full / 3); return { ...n, b: Math.max(0, n.b + lag * (0.8 * Math.sin(at * Math.PI * 2) + r.gauss() * 0.5) + (i && long === 1 ? lag * 0.6 : 0)), v: Math.max(0.16, v * (1 - depth / 2 + depth * (0.55 * height + 0.45 * long) + r.gauss() * 0.06 - (at > 0.85 ? depth * 0.35 : 0))) }; });
}
const ACCENT = { h: [1, 0.6, 0.84, 0.54], a: [1, 0.56, 0.8, 0.5], r: [1, 0.66, 0.88, 0.6], t: [1, 0.7, 0.9, 0.6] };
const LILT = [1, 0.62, 0.8], HIT = { X: 1, x: 0.76, o: 0.55, '-': 0.32 };

const GROUP = Object.fromEntries(Object.entries({ drums: 'kit perc metal timp hkit hperc', bass: 'bass sub hbass', chords: 'rhyL rhyR pad arp ost celli choir harp ep', lead: 'ldsyn ldgtr mutes left right horns trpts bones vlns keys' }).flatMap(([g, names]) => names.split(' ').map(n => [n, g])));

export class Band {
  constructor({ bpm, bars, meter = 4, tail = 1.6, seed = 'band' }) {
    this.beat = 60 / bpm; this.bars = bars; this.meter = meter; this.len = bars * meter * this.beat; this.tail = tail;
    this.n = secs(this.len + tail); this.seed = seed; this.tracks = new Map(); this.r = rng(seed); this.serial = 0; this.kicks = []; this.levels = {};
  }
  bar(i) { return i * this.meter; }
  t(b) { return b * this.beat; }
  buf() { return [new Float32Array(this.n), new Float32Array(this.n)]; }
  track(name, options = {}) {
    if (!this.tracks.has(name)) this.tracks.set(name, { name, stem: 'base', gain: 0, bus: this.buf(), fx: null, eq: [], comp: null, send: {}, ...options });
    return this.tracks.get(name);
  }
  put(name, sound, t, g = 1, pan = 0) {
    const bus = this.track(name).bus, at = Math.round(t * SR);
    if (Array.isArray(sound)) mixStereo(bus, sound, at, g); else mixPan(bus, sound, at, g, pan);
  }
  human(ms = 5) { return this.r.gauss() * ms / 1000; }
  drums(name, startBar, rows, { swing = 0, gain = 1, loose = 3 } = {}) {
    const beat = this.beat;
    for (const [kind, text] of Object.entries(rows)) {
      const hits = text.replace(/[\s|]/g, ''), triple = hits.length === 12, step = beat / (triple ? 3 : 4);
      for (let i = 0; i < hits.length; i++) {
        const v = HIT[hits[i]]; if (!v) continue;
        const vel = clamp(v * (triple ? LILT[i % 3] : ACCENT[kind]?.[i % 4] ?? 1) * (0.97 + 0.06 * Math.sin(startBar * 1.7 + i * 0.4)) * (1 + this.r.gauss() * 0.085), 0.12, 1), t = this.t(this.bar(startBar)) + i * step + (i % 2 ? swing * step : 0) + (i ? this.human(loose) : 0);
        this.put(name, drum(kind, vel, this.serial++), Math.max(0, t), (0.2 + 0.8 * vel) * gain, DRUM_PAN[kind] || 0);
        if (name === this.kickTrack && (kind === 'k')) this.kicks.push(Math.max(0, t));
      }
    }
  }
  roll(name, kind, b0, b1, v0, v1, div = 4) {
    const count = Math.round((b1 - b0) * div);
    for (let i = 0; i < count; i++) { const k = i / count, v = v0 + (v1 - v0) * k; this.put(name, drum(kind, v, this.serial++), Math.max(0, this.t(b0 + i / div) + this.human(3)), 0.3 + 0.7 * v, DRUM_PAN[kind] || 0); }
  }
  each(notes, startBar, fn) { for (const n of notes) fn(n, this.t(this.bar(startBar) + n.b), n.d * this.beat); }
  bass(name, startBar, notes, o = {}) {
    this.each(notes, startBar, (n, t, d) => this.put(name, pluck({ f: hz(n.p), dur: d * (o.hold ?? 0.92), v: n.v, r: this.r, bright: o.bright ?? 0.6, decay: 3.2, pick: 0.21, mute: o.mute || 0, release: 0.035 }), Math.max(0, t + this.human(3)), n.v));
  }
  sub(name, startBar, notes, o = {}) { this.each(notes, startBar, (n, t, d) => this.put(name, bassSynth({ p: n.p, dur: d * (o.hold ?? 0.9), v: n.v, r: this.r, ...o }), t)); }
  power(name, startBar, hits, { mute = 0.8, bright = 0.62, sides = 2 } = {}) {
    for (let side = 0; side < sides; side++) {
      const track = name + (side ? 'R' : 'L');
      for (const h of hits) {
        const t = this.t(this.bar(startBar) + h.b) + Math.max(-0.004, this.human(4)) + (side ? 0.006 : 0), dur = h.d * this.beat, tones = h.tones || [0, 7, 12];
        tones.forEach((k, i) => this.put(track, pluck({ f: hz(h.p + k) * (1 + this.r.gauss() * 0.0011), dur, v: h.v, r: this.r, bright: h.m ? 0.42 : bright, decay: 5, pick: 0.09 + 0.05 * side, mute: h.m ? mute : 0, release: h.m ? 0.012 : 0.03 }), Math.max(0, t + i * (h.m ? 0.001 : 0.0045)), 0.4 * h.v, side ? 0.9 : -0.9));
      }
    }
  }
  guitarLead(name, startBar, notes, o = {}) {
    const seq = this.cast(notes, startBar, o.feel).map(n => ({ ...n, t: n.t + 0.004, pick: o.pick }));
    const s = legatoString(seq, this.n / SR, { r: this.r, ...o }); amp(s, { gain: o.gain ?? 20, tone: 0.45, low: 170, level: 0.5, tight: 0.8 });
    this.put(name, s, 0, 1, o.pan || 0);
  }
  cast(notes, startBar, feel = {}) { return perform(notes, this.beat, feel).map(n => ({ ...n, t: this.t(this.bar(startBar) + n.b), d: n.d * this.beat })); }
  lead(name, startBar, notes, o = {}) { this.put(name, leadVoice(this.cast(notes, startBar, o.feel), this.n / SR, { r: this.r, ...o }), 0); }
  play(kind, name, startBar, notes, o = {}) {
    if ((kind === 'brass' || kind === 'strings') && !o.stab && !o.trem && !o.marcato && !o.swell && !o.block && solo(notes)) {
      const from = this.t(this.bar(startBar)), sung = this.cast(notes, 0, { bend: 1, falls: kind === 'brass' ? 0.8 : 0, ...o.feel }), length = Math.max(...sung.map(n => n.t + n.d)) + (o.release ?? 0.12) * 7 + 0.1;
      this.put(name, (kind === 'brass' ? brassLine : stringLine)(sung, length, { r: this.r, ...o, v: o.vel ?? 0.95 }), from, 1); return;
    }
    const make = {
      strings: (p, dur, v) => ensemble({ p, dur, v, r: this.r, ...o }), brass: (p, dur, v) => brass({ p, dur, v, r: this.r, ...o }), choir: (p, dur, v) => choir({ p, dur, v, r: this.r, ...o }),
      pad: (p, dur, v) => pad({ p, dur, v, r: this.r, ...o }), pluck: (p, dur, v) => pluckSynth({ p, dur, v, r: this.r, ...o }), marimba: (p, dur, v) => marimba({ p, v, r: this.r }), bell: (p, dur, v) => bell({ p, v, r: this.r, ...o }),
      epiano: (p, dur, v) => epiano({ p, dur, v, r: this.r }), piano: (p, dur, v) => piano({ p, dur, v, r: this.r }), flute: (p, dur, v) => whistleFlute({ p, dur, v, r: this.r, ...o }), timp: (p, dur, v) => timp(hz(p), v, this.serial++),
      foghorn: (p, dur, v) => foghorn({ p, dur, v, r: this.r }), quay: (p, dur, v) => quayBell({ p, v, r: this.r }), ping: (p, dur, v) => ping({ p, v, r: this.r }), hammer: (p, dur, v) => hammer({ p, v, r: this.r }), bellows: (p, dur, v) => bellows({ dur, v, r: this.r }),
    }[kind];
    this.each(notes, startBar, (n, t, d) => {
      const pan = o.pan ?? (o.scatter ? this.r.bi() * o.scatter : 0);
      this.put(name, make(n.p, Math.max(0.04, d * (o.hold ?? 1)), n.v * (o.vel ?? 1)), Math.max(0, t + this.human(o.loose ?? 5)), kind === 'timp' ? n.v : 1, pan);
    });
  }
  chords(kind, name, startBar, list, o = {}) {
    let b = 0;
    for (const [c, beats] of list) { const notes = (Array.isArray(c) ? c.map(note) : voice(c, o.low ?? 57, o.count ?? 4)).map(p => ({ b, d: beats * (o.len ?? 1), p, v: o.v ?? 0.7 })); this.play(kind, name, startBar, notes, { ...o, low: undefined }); b += beats; }
  }
  finish(stems, chain = {}, parts = null) {
    const out = Object.fromEntries(stems.map(s => [s, this.buf()])), sends = {}, key = this.tracks.get(this.kickTrack)?.bus;
    const lay = (stem, group, bus, g = 1) => { mixStereo(out[stem], bus, 0, g); if (parts) mixStereo(parts[stem + '.' + group] ||= this.buf(), bus, 0, g); };
    for (const tr of this.tracks.values()) {
      let bus = tr.bus; const group = parts ? tr.group ?? GROUP[tr.name] ?? 'extras' : '';
      if (tr.fx) bus = tr.fx(bus) || bus;
      if (tr.warm) saturate(bus, tr.warm, 0.2);
      if (tr.eq.length) eq(bus, ...tr.eq);
      if (tr.comp) compress(bus, tr.comp);
      if (tr.duck && key) compress(bus, { threshold: -7, ratio: 2.2, knee: 1, attack: 0.003, release: 0.09, key: this.kickKey(), ...tr.duck });
      const g = db(tr.gain); for (const c of bus) for (let i = 0; i < c.length; i++) c[i] *= g;
      lay(tr.stem, group, bus); this.levels[tr.name] = Number(integrated(bus).toFixed(1));
      for (const [name, amount] of Object.entries(tr.send)) { const k = [tr.stem, group, name].join(':'); if (!sends[k]) sends[k] = this.buf(); mixStereo(sends[k], bus, 0, db(amount)); }
      tr.bus = null;
    }
    for (const [k, bus] of Object.entries(sends)) {
      const [stem, group, name] = k.split(':');
      if (name === 'echo') { const e = echo(bus, { time: this.beat * 0.75, feedback: 0.38, low: 3200, high: 300 }); lay(stem, group, e); lay(stem, group, reverb(e, 'plate', 0.25)); }
      else { eq(bus, ['hp', name === 'kit' ? 90 : 210, 0.7]); lay(stem, group, reverb(bus, name)); }
    }
    for (const s of stems) { const c = chain[s]; if (c?.eq) eq(out[s], ...c.eq); if (c?.comp) compress(out[s], c.comp); if (c?.drive) saturate(out[s], c.drive); if (c?.width) widen(out[s], c.width); monoBelow(out[s], 130); }
    return out;
  }
  kickKey() {
    if (this._key) return this._key;
    this._key = new Float32Array(this.n);
    for (const t of this.kicks) { const at = Math.round(t * SR); for (let i = 0; i < 4800 && at + i < this.n; i++) this._key[at + i] = Math.max(this._key[at + i], Math.exp(-i / 2600)); }
    return this._key;
  }
}
Band.prototype.kickTrack = 'kit';
export { chorus };
