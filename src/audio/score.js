import { MANIFEST } from './manifest.js';
import { amp } from './mixer.js';

const LOOKAHEAD = 0.7, WARNING_LEAD = 3.2;
export const SECTORS = { 1: { field: 'sector1', boss: 'vesper' } };
const LEVEL = { title: -4.5, sector1: -7.5, vesper: -6, warning: -4, clear: -3.5, victory: -3.5, gameover: -4, phase: -0.5 };
const MIX = {
  title: { title: { air: 0, pulse: -60 }, hangar: { air: -2.5, pulse: 0 } },
  sector1: { calm: { base: 0, drive: -15, lead: -7 }, engaged: { base: -1, drive: -3, lead: -1.5 }, full: { base: -0.5, drive: 1, lead: 1 } },
};
const filesOf = piece => Object.values(MANIFEST.music[piece].files);
export function scoreFiles(stage) { const s = SECTORS[stage]; return s ? [...filesOf(s.field), ...filesOf('warning'), ...filesOf(s.boss), ...filesOf('phase'), ...filesOf('clear')] : []; }
export const TITLE_FILES = filesOf('title'), ENDING_FILES = [...filesOf('victory'), ...filesOf('gameover')];

class Deck {
  constructor(score, piece, mix) {
    const { ctx } = score; this.score = score; this.ctx = ctx; this.piece = piece; this.data = MANIFEST.music[piece]; this.beat = 60 / this.data.bpm; this.parts = []; this.stems = {}; this.next = null; this.over = false;
    this.out = ctx.createGain(); this.out.gain.value = amp(LEVEL[piece] ?? 0); this.out.connect(score.mixer.bus('music'));
    for (const stem of Object.keys(this.data.files)) { const g = ctx.createGain(); g.gain.value = amp(mix?.[stem] ?? 0); g.connect(this.out); this.stems[stem] = g; }
    this.mix = mix;
  }
  play(section, at, offset = 0) {
    const s = this.data.sections[section], sources = [];
    for (const [stem, file] of Object.entries(this.data.files)) {
      const entry = this.score.bank.get(file); if (!entry) continue;
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain(); source.buffer = entry.buffer; source.connect(gain); gain.connect(this.stems[stem]);
      if (offset) { gain.gain.value = 0; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + 0.02); }
      source.start(at, entry.start + s.at + offset, s.full - offset); source.onended = () => { source.disconnect(); gain.disconnect(); }; sources.push({ source, gain });
    }
    const part = { section, start: at - offset, from: at, end: at - offset + s.seconds, sources }; this.parts.push(part);
    return part;
  }
  begin(section, at, offset = 0) { this.play(section, at, offset); this.next = this.after(section); return this; }
  after(section) { const { order, loop, phases } = this.data; if (phases && Object.values(phases).includes(section)) return section; const i = order.indexOf(section); return order[i + 1] ?? loop; }
  part(t) { let found = this.parts[0]; for (const p of this.parts) if (p.from <= t + 1e-6) found = p; return found; }
  boundary(t, beats) { const p = this.part(t), step = beats * this.beat; return p.start + Math.ceil((t + 0.012 - p.start) / step) * step; }
  jump(section, t, beats) {
    const at = this.boundary(t, beats);
    for (const p of this.parts) if (p.from >= at - 1e-6) this.cut(p, p.from, 0.001); else if (p.end + 0.01 > at) { this.cut(p, at, 0.05); p.end = Math.min(p.end, at); }
    this.parts = this.parts.filter(p => p.from < at - 1e-6); this.begin(section, at); return at;
  }
  cut(part, t, fade) { for (const { source, gain } of part.sources) { gain.gain.setTargetAtTime(0, t, fade); source.stop(t + fade * 7); } }
  blend(mix, t, tc) { if (!mix || mix === this.mix) return; this.mix = mix; for (const [stem, g] of Object.entries(this.stems)) g.gain.setTargetAtTime(amp(mix[stem] ?? 0), t, tc); }
  stop(t, fade) { if (this.over) return; this.over = true; this.ends = t + fade * 7; this.out.gain.setTargetAtTime(0, t, fade); for (const p of this.parts) for (const { source } of p.sources) source.stop(this.ends); }
  tick(t) {
    this.parts = this.parts.filter(p => p.end + 4 > t);
    if (this.over || !this.parts.length) return;
    let last = this.parts[this.parts.length - 1];
    while (this.next && last.end < t + LOOKAHEAD) {
      const s = this.data.sections[this.next], late = Math.max(0, t + 0.01 - last.end) % s.seconds, from = Math.max(last.end, t + (late ? 0.01 : 0));
      last = this.play(this.next, from, late); this.next = this.after(this.next);
    }
  }
}

export class Score {
  constructor(ctx, mixer, bank) { this.ctx = ctx; this.mixer = mixer; this.bank = bank; this.deck = null; this.leaving = []; this.level = 'engaged'; this.levelSince = 0; this.quiet = 0; this.stinger = null; this.cued = null; this.phase = 0; this.ended = null; this.wasBoss = false; }
  loaded(piece) { return this.bank.has(filesOf(piece)); }
  to(piece, t, { section, fade = 0.12, offset = 0, mix } = {}) {
    if (this.deck) { this.deck.stop(t, fade); this.leaving.push(this.deck); }
    this.deck = piece ? new Deck(this, piece, mix).begin(section ?? MANIFEST.music[piece].order[0], t, offset) : null;
    return this.deck;
  }
  sting(piece, t) { if (!this.loaded(piece)) return null; this.stinger?.stop(t, 0.05); if (this.stinger) this.leaving.push(this.stinger); this.stinger = new Deck(this, piece).begin(MANIFEST.music[piece].order[0], t); this.stinger.next = null; return this.stinger; }
  intensity(s) {
    const heat = s.enemies * 0.075 + s.bullets * 0.012 + s.heavies * 0.3 + (s.hurt ? 0.25 : 0);
    return heat > 0.85 ? 'full' : heat > 0.12 ? 'engaged' : 'calm';
  }
  steer(s, t) {
    const order = ['calm', 'engaged', 'full'], want = this.intensity(s), up = order.indexOf(want) > order.indexOf(this.level);
    if (want === this.level) this.quiet = t; else if (up ? t - this.levelSince > 1.6 : t - this.quiet > 2.4) { this.level = want; this.levelSince = this.quiet = t; }
    this.deck.blend(MIX[this.deck.piece]?.[this.level], this.deck.boundary(t, up ? 1 : 4), up ? 0.05 : 0.35);
  }
  update(s, t) {
    const at = t + 0.012, playing = this.deck?.piece;
    if (s.outcome) {
      if (this.ended !== s.outcome) { const piece = s.outcome === 'victory' ? 'victory' : 'gameover'; if (this.loaded(piece)) { this.to(null, t, { fade: 0.25 }); this.stinger?.stop(t, 0.2); this.sting(piece, at); this.ended = s.outcome; this.rest = t + MANIFEST.music[piece].sections.all.seconds + 1; } }
      else if (s.screen === 'end' && !this.deck && t > this.rest && this.loaded('title')) this.to('title', at, { mix: MIX.title.title });
    } else if (s.screen === 'title' || s.screen === 'hangar') {
      const mix = MIX.title[s.screen]; this.ended = null; this.phase = 0;
      if (playing !== 'title') { if (this.loaded('title')) { this.stinger?.stop(t, 0.3); this.to('title', at, { mix, fade: 0.4 }); } else if (this.deck) this.to(null, t, { fade: 0.4 }); }
      else this.deck.blend(mix, this.deck.boundary(t, 1), 0.4);
    } else if (!s.paused && s.mode === 'playing') this.field(s, t, at, playing);
    for (const d of [this.deck, this.stinger, ...this.leaving]) d?.tick(t);
    this.leaving = this.leaving.filter(d => { if (d.ends > t) return true; d.out.disconnect(); return false; });
    if (s.paused && playing === 'warning') this.to(null, t, { fade: 0.03 });
  }
  field(s, t, at, playing) {
    const sector = SECTORS[s.stage]; this.ended = null;
    if (s.boss) {
      const boss = sector?.boss; this.wasBoss = true;
      if (!boss) { if (this.deck) this.to(null, t, { fade: 0.3 }); return; }
      if (playing !== boss) { if (this.loaded(boss)) { this.to(boss, at, { section: s.bossAge > 3 || s.bossPhase > 1 ? MANIFEST.music[boss].phases[s.bossPhase] : undefined, fade: playing === 'warning' ? 0.03 : 0.1 }); this.phase = s.bossPhase; } else if (this.deck) this.to(null, t, { fade: 0.3 }); }
      else if (this.phase !== s.bossPhase) { this.phase = s.bossPhase; const go = this.deck.jump(MANIFEST.music[boss].phases[s.bossPhase], t, 2); this.sting('phase', at); this.stinger?.out.gain.setTargetAtTime(0, go + 0.1, 0.12); }
      return;
    }
    if (this.wasBoss && s.interlude >= 0) { if (this.deck) { this.to(null, t, { fade: 0.16 }); this.cued = t + 0.95 - Math.min(0.9, s.interlude * s.interludeLength); } if (this.cued && t >= this.cued - 0.02) { this.sting('clear', Math.max(at, this.cued)); this.cued = null; } return; }
    this.wasBoss = false; this.phase = 0;
    if (s.warning >= 0) {
      const offset = s.warning * WARNING_LEAD;
      if (!sector || !this.loaded('warning')) return;
      if (playing !== 'warning') { if (offset < WARNING_LEAD - 0.15) { this.to('warning', at, { fade: 0.14, offset: offset > 0.05 ? offset : 0 }); this.deck.next = null; } }
      else if (Math.abs(t - this.deck.parts[0]?.start - offset) > 0.12) this.to('warning', at, { fade: 0.02, offset });
      return;
    }
    if (!sector) { if (this.deck) this.to(null, t, { fade: 0.4 }); return; }
    if (playing !== sector.field) { if (this.loaded(sector.field)) { this.stinger?.stop(t, 0.25); this.level = 'engaged'; this.levelSince = this.quiet = t; this.to(sector.field, at, { fade: 0.25, mix: MIX[sector.field].engaged }); } else if (this.deck) this.to(null, t, { fade: 0.4 }); }
    else this.steer(s, t);
  }
  restart(t) { if (this.deck && this.deck.piece !== 'title') this.to(null, t, { fade: 0.08 }); this.stinger?.stop(t, 0.08); this.wasBoss = false; this.cued = null; this.ended = null; }
  clock(t) {
    const deck = this.deck && !this.deck.over && this.deck.parts.length ? this.deck : null; if (!deck) return null;
    const p = deck.part(t), bar = deck.beat * deck.data.beatsPerBar, phase = (t - p.start) / bar;
    return { bpm: deck.data.bpm, barLength: bar, barPhase: ((phase % 1) + 1) % 1, piece: deck.piece, section: p.section };
  }
}
