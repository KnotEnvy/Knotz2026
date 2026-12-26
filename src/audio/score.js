import { SECTORS as BOOK, STAGES } from '../campaign.js';
import { ACT_TWO_STAGE, CAMPAIGN_STAGES } from '../game.js';
import { BOSS_WARNING_LEAD } from '../timeline.js';
import { MANIFEST } from './manifest.js';
import { amp } from './mixer.js';

export const ENTRY = { 3: 0.8 };
const LOOKAHEAD = 0.7, OPENING = 6, BREATH = 2.9, CHORD = 2.2, ACT_CHORD = 3.9, STAMPED = { 4: 1.2 }, WAIT = 5, DAWN = 1.9, HELD = 1.33, STAMP = 1.4, DECODE_LEAD = 6, TAIL = 2;
export const SECTORS = Object.fromEntries(STAGES.map(stage => [stage, { field: 'sector' + stage, boss: BOOK[stage].badge }]));
const finale = s => s.practice || s.stage >= CAMPAIGN_STAGES;
const ACT_END = ACT_TWO_STAGE - 1, resting = piece => piece === 'interlude' || piece === 'actbreak',
  restOf = stage => (stage === ACT_END ? 'actbreak' : 'interlude'),
  fanfare = stage => (stage > 1 ? 'clear' + stage : 'clear');
const LEVEL = {
  title: -4.5,
  sector1: -4.6,
  vesper: -4.0,
  sector2: -4.6,
  aurelia: -4.0,
  sector3: -4.4,
  crown: -4.0,
  actbreak: -2.5,
  sector4: -4.5,
  leviathan: -4.0,
  sector5: -4.5,
  halcyon: -4.0,
  sector6: -4.4,
  sovereign: -3.9,
  ending: -2.2,
  interlude: -3,
  warning: -3,
  clear: -2.5,
  clear2: -2.5,
  clear3: -2.5,
  clear4: -2.5,
  clear5: -2.5,
  dawn: -2,
  victory: -2.5,
  gameover: -3,
  phase: 0.5,
};
const FIELD = { calm: { core: -1, fire: -14 }, engaged: { core: 0, fire: -2.5 }, full: { core: 0.5, fire: 1.5 } };
const MIX = {
  title: { title: { air: 0, pulse: -60 }, hangar: { air: -2.5, pulse: 0 } },
  ...Object.fromEntries(STAGES.map(stage => [SECTORS[stage].field, FIELD])),
};
const named = new Map();
export const keysOf = (piece, section, chunk = 0) => {
  const { file, sections } = MANIFEST.music[piece], c = sections[section].chunks[chunk];
  if (!named.has(c)) named.set(c, Object.values(c.bytes).map(([at, length]) => `${file}@${at}+${length}`));
  return named.get(c);
};
const opening = piece => keysOf(piece, MANIFEST.music[piece].order[0]);
export const filesFor = stage => {
  const s = SECTORS[stage];
  return [
    ...(stage >= CAMPAIGN_STAGES ? ['dawn', 'victory', 'ending'] : [restOf(stage), fanfare(stage)]),
    'warning',
    'phase',
    ...(s ? [s.field, s.boss] : []),
  ].map(p => MANIFEST.music[p].file);
};

class Deck {
  constructor(score, piece, mix) {
    const { ctx } = score;
    this.score = score;
    this.ctx = ctx;
    this.piece = piece;
    this.data = MANIFEST.music[piece];
    this.beat = 60 / this.data.bpm;
    this.parts = [];
    this.stems = {};
    this.next = null;
    this.over = false;
    this.out = ctx.createGain();
    this.out.gain.value = amp(LEVEL[piece] ?? 0);
    this.out.connect(score.mixer.bus('music'));
    for (const stem of this.data.stems) {
      const g = ctx.createGain();
      g.gain.value = amp(mix?.[stem] ?? 0);
      g.connect(this.out);
      this.stems[stem] = g;
    }
    this.mix = mix;
  }
  chunk({ list, i, c }) {
    return this.data.sections[list[i]].chunks[c];
  }
  keys(cursor) {
    return keysOf(this.piece, cursor.list[cursor.i], cursor.c);
  }
  after(q) {
    if (q.c + 1 < this.data.sections[q.list[q.i]].chunks.length) return { ...q, c: q.c + 1 };
    if (q.i + 1 < q.list.length) return { ...q, i: q.i + 1, c: 0 };
    return q.loop === null ? null : { ...q, i: q.loop, c: 0 };
  }
  play(q, at, offset = 0) {
    const s = this.chunk(q), keys = this.keys(q), sources = [];
    Object.keys(s.bytes).forEach((stem, k) => {
      const entry = this.score.bank.get(keys[k]);
      if (!entry) return;
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = entry.buffer;
      source.connect(gain);
      gain.connect(this.stems[stem]);
      if (offset) {
        gain.gain.value = 0;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(1, at + 0.02);
      }
      source.start(at, entry.start + MANIFEST.sync.start + offset, s.full - offset);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      sources.push({ source, gain });
    });
    const part = { section: q.list[q.i], start: at - offset - s.at, from: at, end: at - offset + s.seconds, keys, sources };
    this.parts.push(part);
    this.next = this.after(q);
    return part;
  }
  begin(list, loop, at, offset = 0) {
    this.play({ list, loop, i: 0, c: 0 }, at, offset);
    return this;
  }
  part(t) {
    let found = this.parts[0];
    for (const p of this.parts) if (p.from <= t + 1e-6) found = p;
    return found;
  }
  boundary(t, beats) {
    const p = this.part(t);
    if (!p) return t + 0.012;
    const step = beats * this.beat;
    return p.start + Math.ceil((t + 0.012 - p.start) / step) * step;
  }
  jump(list, t, beats) {
    const at = this.boundary(t, beats);
    for (const p of this.parts)
      if (p.from >= at - 1e-6) this.cut(p, p.from, 0.001);
      else if (p.end + 0.01 > at) {
        this.cut(p, at, 0.05);
        p.end = Math.min(p.end, at);
      }
    this.parts = this.parts.filter(p => p.from < at - 1e-6);
    this.begin(list, 0, at);
    return at;
  }
  cut(part, t, fade) {
    for (const { source, gain } of part.sources) {
      gain.gain.setTargetAtTime(0, t, fade);
      source.stop(t + fade * 7);
    }
  }
  blend(mix, t, tc) {
    if (!mix || mix === this.mix) return;
    this.mix = mix;
    for (const [stem, g] of Object.entries(this.stems)) g.gain.setTargetAtTime(amp(mix[stem] ?? 0), t, tc);
  }
  stop(t, fade) {
    if (this.over) return;
    this.over = true;
    this.next = null;
    this.ends = t + fade * 7;
    this.out.gain.setTargetAtTime(0, t, fade);
    for (const p of this.parts) for (const { source } of p.sources) source.stop(this.ends);
  }
  tick(t) {
    this.parts = this.parts.filter((p, i, all) => p.end + TAIL > t || (this.next && i === all.length - 1));
    if (this.over || !this.parts.length) return;
    let last = this.parts[this.parts.length - 1];
    while (this.next && last.end < t + LOOKAHEAD && this.score.bank.has(this.keys(this.next))) {
      const { seconds } = this.chunk(this.next), late = Math.max(0, t + 0.01 - last.end);
      last = this.play(this.next, last.end + late, Math.min(late, seconds - 0.1));
    }
  }
}

export class Score {
  constructor(ctx, mixer, bank) {
    this.ctx = ctx;
    this.mixer = mixer;
    this.bank = bank;
    this.deck = null;
    this.leaving = [];
    this.level = 'engaged';
    this.levelSince = 0;
    this.quiet = 0;
    this.stinger = null;
    this.cued = false;
    this.risen = false;
    this.phase = 0;
    this.ended = null;
    this.wasBoss = false;
    this.carded = null;
    this.rest = 0;
    this.now = 0;
  }
  needs(s) {
    const keys = new Set(),
      want = list => {
        for (const k of list) keys.add(k);
      },
      sector = SECTORS[s.stage],
      playing = this.deck?.piece;
    for (const d of [this.deck, this.stinger, ...this.leaving])
      if (d) {
        for (const p of d.parts) want(p.keys);
        if (d.next && (d.parts.at(-1)?.end ?? 0) - this.now < DECODE_LEAD) want(d.keys(d.next));
      }
    if (s.outcome) {
      if (this.ended !== s.outcome) want(opening(s.outcome));
      if (playing !== this.after(s)) want(opening(this.after(s)));
      return keys;
    }
    if (s.screen === 'title' || s.screen === 'hangar') {
      if (playing !== 'title') want(opening('title'));
      want(opening(SECTORS[1].field));
      return keys;
    }
    if (s.boss || s.warning >= 0) {
      if (sector) {
        const { phases, order } = MANIFEST.music[sector.boss], next = phases[Math.min(3, (s.bossPhase || 0) + 1)];
        if (s.boss) want(keysOf(sector.boss, next[0]));
        if (playing !== sector.boss) want(keysOf(sector.boss, order[0]));
        if (s.boss && this.phase !== s.bossPhase) want(keysOf(sector.boss, phases[s.bossPhase][0]));
      }
      want(opening('phase'));
      want(opening(s.stage >= CAMPAIGN_STAGES ? 'dawn' : finale(s) ? 'victory' : fanfare(s.stage)));
      if (!s.boss) want(opening('warning'));
      return keys;
    }
    if (s.interlude >= 0 && this.wasBoss && finale(s)) {
      want(opening('victory'));
      if (s.stage >= CAMPAIGN_STAGES && !this.risen) want(opening('dawn'));
      return keys;
    }
    if (s.interlude >= 0) {
      want(opening(restOf(s.stage)));
      if (this.wasBoss) want(opening(fanfare(s.stage)));
    }
    if (s.card && !resting(playing)) want(opening('interlude'));
    if (sector) {
      if (playing !== sector.field) want(opening(sector.field));
      if (s.near) {
        want(opening('warning'));
        want(opening(sector.boss));
      }
    } else if (playing !== 'interlude') want(opening('interlude'));
    return keys;
  }
  loaded(piece, section = MANIFEST.music[piece].order[0]) {
    return this.bank.has(keysOf(piece, section));
  }
  to(piece, t, { list, fade = 0.12, offset = 0, mix } = {}) {
    if (this.deck) {
      this.deck.stop(t, fade);
      this.leaving.push(this.deck);
    }
    this.deck = piece
      ? new Deck(this, piece, mix).begin(list ?? MANIFEST.music[piece].order, list ? 0 : MANIFEST.music[piece].loop, t, offset)
      : null;
    return this.deck;
  }
  sting(piece, t) {
    if (!this.loaded(piece)) return null;
    this.stinger?.stop(t, 0.05);
    if (this.stinger) this.leaving.push(this.stinger);
    this.stinger = new Deck(this, piece).begin(MANIFEST.music[piece].order, null, t);
    return this.stinger;
  }
  intensity(s) {
    const heat = s.enemies * 0.075 + s.bullets * 0.012 + s.heavies * 0.3 + (s.hurt ? 0.25 : 0);
    return heat > 0.85 ? 'full' : heat > 0.12 ? 'engaged' : 'calm';
  }
  steer(s, t) {
    const order = ['calm', 'engaged', 'full'], want = this.intensity(s), up = order.indexOf(want) > order.indexOf(this.level);
    if (want === this.level) this.quiet = t;
    else if (up ? t - this.levelSince > 1.6 : t - this.quiet > 2.4) {
      this.level = want;
      this.levelSince = this.quiet = t;
    }
    this.deck.blend(MIX[this.deck.piece]?.[this.level], this.deck.boundary(t, up ? 1 : 4), up ? 0.05 : 0.35);
  }
  after(s) {
    return s.outcome === 'victory' && !s.practice && s.stage >= CAMPAIGN_STAGES ? 'ending' : 'interlude';
  }
  drift(at, t, piece = 'interlude') {
    if (this.deck?.piece !== piece && t >= this.rest && this.loaded(piece)) this.to(piece, at, { fade: 0.4 });
  }
  update(s, t) {
    const at = t + 0.012, playing = this.deck?.piece;
    this.now = t;
    if (s.outcome) {
      if (this.ended !== s.outcome) {
        if (this.loaded(s.outcome)) {
          this.to(null, t, { fade: 0.25 });
          this.stinger?.stop(t, 0.2);
          this.sting(s.outcome, at);
          this.ended = s.outcome;
          this.rest = t + MANIFEST.music[s.outcome].sections.all.seconds + 0.4;
        }
      } else this.drift(at, t, this.after(s));
    } else if (s.screen === 'title' || s.screen === 'hangar') {
      const mix = MIX.title[s.screen];
      this.ended = null;
      this.phase = 0;
      this.rest = 0;
      if (playing !== 'title') {
        if (this.loaded('title')) {
          this.stinger?.stop(t, 0.3);
          this.to('title', at, { mix, fade: 0.4 });
        } else if (this.deck) this.to(null, t, { fade: 0.4 });
      } else this.deck.blend(mix, this.deck.boundary(t, 1), 0.4);
    } else if (!s.paused && s.mode === 'playing') this.field(s, t, at, playing);
    for (const d of [this.deck, this.stinger, ...this.leaving]) d?.tick(t);
    this.leaving = this.leaving.filter(d => {
      if (d.ends > t) return true;
      d.out.disconnect();
      return false;
    });
    if (this.stinger && !this.stinger.parts.length) {
      this.stinger.out.disconnect();
      this.stinger = null;
    }
    if (s.paused && playing === 'warning') this.to(null, t, { fade: 0.03 });
  }
  field(s, t, at, playing) {
    const sector = SECTORS[s.stage];
    this.ended = null;
    if (s.boss) {
      const boss = sector?.boss;
      this.wasBoss = true;
      if (!boss) {
        if (this.deck) this.to(null, t, { fade: 0.3 });
        return;
      }
      const { phases, order } = MANIFEST.music[boss], phase = phases[s.bossPhase],
        entering = s.bossAge <= OPENING && s.bossPhase <= 1;
      if (playing !== boss) {
        if (playing === 'warning' && s.bossAge < (ENTRY[s.stage] ?? 0)) return;
        if (this.loaded(boss, entering ? order[0] : phase[0])) {
          this.to(boss, at, { list: entering ? undefined : phase, fade: playing === 'warning' ? 0.03 : 0.1 });
          this.phase = s.bossPhase;
        } else if (this.deck) this.to(null, t, { fade: 0.3 });
      } else if (this.phase !== s.bossPhase && this.loaded(boss, phase[0])) {
        this.phase = s.bossPhase;
        const go = this.deck.jump(phase, t, 2);
        this.sting('phase', at);
        this.stinger?.out.gain.setTargetAtTime(0, go + 0.1, 0.12);
      }
      return;
    }
    if (this.wasBoss && s.interlude >= 0) {
      const act = s.stage === ACT_END, breath = Math.max(BREATH, s.interludeLength - (act ? ACT_CHORD : (STAMPED[s.stage] ?? CHORD))),
        now = s.interlude * s.interludeLength;
      if (this.deck && !resting(playing) && !this.cleared) {
        this.to(null, t, { fade: s.stage === 2 ? 1.8 : 0.16 });
        this.sinking = s.stage === 2;
        this.cued = this.cleared = true;
        this.risen = false;
      }
      if (this.sinking && now >= HELD) {
        for (const d of this.leaving) d.out.gain.setTargetAtTime(0, t, 0.03);
        this.sinking = false;
      }
      if (s.stage >= CAMPAIGN_STAGES && !this.risen && now >= DAWN) {
        this.sting('dawn', at);
        this.risen = true;
      }
      if (finale(s)) return;
      if (this.cued && now >= breath) {
        if (this.sting(fanfare(s.stage), at) && !act) this.giveWay(at + s.interludeLength - STAMP - now);
        this.rest = at + (act ? 2.4 : MANIFEST.music[fanfare(s.stage)].sections.all.seconds + 0.2);
        this.cued = false;
      }
      if (this.cleared && !this.cued) this.drift(at, t, restOf(s.stage));
      return;
    }
    this.wasBoss = this.cleared = this.cued = false;
    this.phase = 0;
    if (s.warning >= 0) {
      const offset = s.warning * BOSS_WARNING_LEAD;
      if (!sector || !this.loaded('warning')) return;
      if (playing !== 'warning') {
        if (offset < BOSS_WARNING_LEAD - 0.15) {
          this.to('warning', at, { fade: 0.14, offset: offset > 0.05 ? offset : 0 });
          this.deck.next = null;
        }
      } else if (Math.abs(t - this.deck.parts[0]?.start - offset) > 0.12) {
        this.to('warning', at, { fade: 0.02, offset });
        this.deck.next = null;
      }
      return;
    }
    if (!sector) {
      if (playing && !resting(playing)) this.to(null, t, { fade: 0.4 });
      this.drift(at, t);
      return;
    }
    if (s.card) {
      this.carded ??= t;
      if (t - this.carded > WAIT) this.drift(at, t);
      else if (this.deck) this.to(null, t, { fade: 0.15 });
      return;
    }
    this.carded = null;
    if (playing !== sector.field) {
      if (t < this.rest) return;
      if (this.loaded(sector.field)) this.begin(sector.field, at, t);
      else if (this.deck) this.to(null, t, { fade: 0.4 });
    } else this.steer(s, t);
  }
  giveWay(t) {
    if (t < this.now + 0.2) return;
    const { gain } = this.stinger.out, full = gain.value;
    gain.setTargetAtTime(full * 0.06, t - 0.12, 0.02);
    gain.setTargetAtTime(full, t + 0.085, 0.012);
  }
  begin(piece, at, t, fade = 0.25) {
    this.stinger?.stop(t, 0.25);
    this.level = 'engaged';
    this.levelSince = this.quiet = at;
    this.to(piece, at, { fade, mix: MIX[piece].engaged });
  }
  restart(t) {
    if (this.deck && this.deck.piece !== 'title') this.to(null, t, { fade: 0.08 });
    this.stinger?.stop(t, 0.08);
    this.wasBoss = this.cleared = false;
    this.cued = false;
    this.carded = null;
    this.ended = null;
    this.rest = 0;
  }
  clock(t) {
    const deck = this.deck && !this.deck.over && this.deck.parts.length ? this.deck : null;
    if (!deck) return null;
    const p = deck.part(t), bar = deck.beat * deck.data.beatsPerBar, phase = (t - p.start) / bar;
    return { bpm: deck.data.bpm, barLength: bar, barPhase: ((phase % 1) + 1) % 1, piece: deck.piece, section: p.section };
  }
}
