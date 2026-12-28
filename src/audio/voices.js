import { MANIFEST } from './manifest.js';
import { CUES, GROUPS, groupOf } from './cues.js';
import { amp } from './mixer.js';

export const MAX_VOICES = 48;
const FRONT = 0.11;
export const panOf = x => Math.max(-1, Math.min(1, ((Number.isFinite(x) ? x : 270) - 270) / 270)) * 0.62;

export class Voices {
  constructor(ctx, mixer, bank) {
    this.ctx = ctx;
    this.mixer = mixer;
    this.bank = bank;
    this.live = [];
    this.last = new Map();
    this.takes = new Map();
    this.seed = 2026;
    this.heat = 0;
  }
  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  take(name, count) {
    if (count < 2) return 0;
    const previous = this.takes.get(name) ?? -1;
    let next = Math.floor(this.random() * (count - (previous < 0 ? 0 : 1)));
    if (previous >= 0 && next >= previous) next++;
    this.takes.set(name, next);
    return next;
  }
  play(name, now, { x, delay = 0, gain = 0, rate = 1, offset = 0, sweep = null, hold = 0, take = null, edge = 0.02, cut = 0, front = 0, vary, dark = CUES[name]?.dark } = {}) {
    const cue = CUES[name], data = MANIFEST.cues[name], entry = data && this.bank.get(data.file);
    if (!cue || !entry) return null;
    const t = now + delay;
    if (t - (this.last.get(name) ?? -Infinity) < (cue.gap ?? 0)) return null;
    this.last.set(name, t);
    const kind = groupOf(name), rule = GROUPS[kind], live = this.live;
    if (rule) {
      let firstKind = null, kindCount = 0;
      for (let i = 0; i < live.length; i++) {
        const v = live[i];
        if (v.kind === kind && !v.stopped) {
          if (!firstKind) firstKind = v;
          kindCount++;
        }
      }
      if (rule.most && kindCount >= rule.most) this.stop(firstKind, t, 0.03);
      if (rule.hush) gain -= rule.hush * this.heat;
      if (rule.shorten) {
        const lim = cue.level + 4;
        for (let i = 0; i < live.length; i++) {
          const v = live[i];
          if (v.kind === kind && !v.stopped && t - v.start > rule.shorten && CUES[v.name].level <= lim) this.stop(v, t, 0.14);
        }
      }
    }
    let firstSame = null, sameCount = 0;
    for (let i = 0; i < live.length; i++) {
      const v = live[i];
      if (v.name === name && !v.stopped) {
        if (!firstSame) firstSame = v;
        sameCount++;
      }
    }
    if (sameCount >= cue.max) this.stop(firstSame, t, 0.012);
    if (live.length >= MAX_VOICES) {
      let spare = null;
      for (let i = 0; i < live.length; i++) {
        const v = live[i];
        if (!v.stopped && !v.held && v.bus !== 'alert' && v.bus !== 'player' && v.bus !== 'bells' && v.bus !== 'ui') {
          spare = v;
          break;
        }
      }
      if (!spare) return null;
      this.stop(spare, now, 0.012);
    }
    const [at, seconds, trim] = data.takes[take ?? this.take(name, data.takes.length)],
      speed = rate * (1 + (this.random() * 2 - 1) * (cue.jitter ?? 0));
    if (cue.vary) gain -= (vary ?? cue.vary) * this.random();
    if (offset >= seconds) return null;
    const source = this.ctx.createBufferSource(), level = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    source.buffer = entry.buffer;
    source.playbackRate.value = speed;
    level.gain.value = amp(cue.level + trim + gain);
    if (offset) {
      level.gain.value = 0;
      level.gain.setValueAtTime(0, t);
      level.gain.linearRampToValueAtTime(amp(cue.level + trim + gain), t + edge);
    }
    if (sweep) {
      pan.pan.setValueAtTime(sweep[0], t);
      pan.pan.linearRampToValueAtTime(sweep[1], t + seconds / speed);
    } else pan.pan.value = panOf(x);
    if (front) {
      level.gain.setValueAtTime(amp(cue.level + trim + gain + front), t);
      level.gain.setTargetAtTime(amp(cue.level + trim + gain), t + FRONT, 0.02);
    }
    const tone = dark ? this.ctx.createBiquadFilter() : level;
    if (dark) {
      tone.type = 'lowpass';
      tone.frequency.value = dark;
      tone.connect(level);
    }
    source.connect(tone);
    level.connect(pan);
    pan.connect(this.mixer.bus(cue.bus));
    const from = entry.start + at;
    if (data.loop) {
      source.loop = true;
      source.loopStart = from;
      source.loopEnd = from + seconds;
      level.gain.value = 0;
      level.gain.setTargetAtTime(amp(cue.level + trim + gain), t, hold || 0.02);
      source.start(t, from + this.random() * seconds);
    } else source.start(t, from + offset, seconds - offset);
    const voice = {
      name,
      kind,
      bus: cue.bus,
      source,
      level,
      pan,
      base: cue.level + trim,
      held: Boolean(data.loop),
      start: t,
      end: data.loop ? Infinity : t + (seconds - offset) / speed,
      stopped: false,
    };
    source.onended = () => {
      source.disconnect();
      tone.disconnect();
      level.disconnect();
      pan.disconnect();
    };
    this.live.push(voice);
    if (cut) this.stop(voice, t + cut, 0.03);
    if (cue.duck) this.mixer.duck(cue.duck, now);
    return voice;
  }
  stop(voice, t, fade = 0.05) {
    if (!voice || voice.stopped) return;
    voice.stopped = true;
    voice.end = Math.min(voice.end, t + fade * 4);
    voice.level.gain.setTargetAtTime(0, t, fade);
    voice.source.stop(t + fade * 5);
  }
  steerAt(voice, t, x, gain, rate) {
    const side = panOf(x), loud = amp(voice.base + gain);
    if (side !== voice.side) voice.pan.pan.setTargetAtTime((voice.side = side), t, 0.08);
    if (loud !== voice.loud) voice.level.gain.setTargetAtTime((voice.loud = loud), t, 0.08);
    if (rate && rate !== voice.rate) voice.source.playbackRate.setTargetAtTime((voice.rate = rate), t, 0.1);
  }
  steer(voice, t, { x, gain, rate }) {
    this.steerAt(voice, t, x, gain, rate);
  }
  silence(t) {
    for (let i = 0; i < this.live.length; i++) {
      const v = this.live[i];
      if (v.bus !== 'ui') this.stop(v, t, 0.03);
    }
  }
  tick(t) {
    const live = this.live;
    let w = 0;
    for (let i = 0; i < live.length; i++) if (live[i].end > t) live[w++] = live[i];
    live.length = w;
  }
}
