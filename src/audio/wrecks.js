import { ashore } from './wings.js';

const VOID = 6, SKY = 5, ALOFT = 0.72, BROKEN = 0.1, WEARY = 0.7, FULL = 3, SHARE = 0.5;
const FALLS = { clip: 'clip', burn: 'burn', bail: 'bail', glide: 'glide', knock: 'knock', tumble: 'knock', founder: 'founder', break: 'founder' };
const LASTS = { clip: 1.16, burn: 1.34, bail: 1.5, glide: 2.1, knock: 0.88, tumble: 0.88, founder: 2.95, break: 2.95 };
const DEEP = { bomber: 1, carrier: 0.88, boxBomber: 0.94 }, HEAVY = new Set(Object.keys(DEEP));
const CLOSE = 0.5, CRACKS = [{}, { dark: 850, rate: 0.8, gain: 1, cut: 0.2 }, { rate: 1.34, gain: -3.5, cut: 0.13 }], CROWD = 1.6, BETWEEN = { gain: -7, cut: 0.34 };
const TORN = new Set(['shred', 'cut']), VENTS = [0.7, 0.9], JET = 0.42;
const splashes = (sounds, x, ...at) => at.forEach((after, i) => sounds.later(after, 'water.small', { x: x + (i % 2 ? 22 : -22), gain: -3, rate: 1.12 - 0.05 * i }));

export class Wrecks {
  constructor(sounds) {
    this.sounds = sounds;
    this.falling = new Map();
    this._live = new Map();
    this.cracks = 0;
    this.cracked = this.felled = -9;
  }
  crack(x, gain, rate) {
    const { sounds } = this;
    this.cracks = sounds.now - this.cracked < CLOSE ? this.cracks + 1 : 0;
    this.cracked = sounds.now;
    const { gain: less = 0, rate: turn = 1, ...how } = CRACKS[this.cracks && 1 + (this.cracks - 1) % 2];
    sounds.play('boom.small', { x, gain: gain + less, rate: rate * turn, ...how });
  }
  hush(t) {
    for (const { voice } of this.falling.values()) this.sounds.voices.stop(voice, t, 0.05);
  }
  takes({ value, fate, wreck }) {
    return TORN.has(fate) || (Boolean(wreck) && fate in FALLS && value !== 'mini' && value !== 'turret');
  }
  doom(e, { stage, enemies }) {
    const { sounds } = this, { x, fate } = e, away = stage === VOID ? -4 : 0;
    let between = false;
    if (HEAVY.has(e.value) && e.wreck) {
      between = sounds.now - this.felled < CROWD && enemies.some(o => o.type === e.value && !o.dead && o.y > 0 && o.y < 900);
      this.felled = sounds.now;
      if (stage === VOID) {
        sounds.play('boom.small', { x, gain: 1, rate: 0.84 });
        sounds.play('fate.cap', { x, delay: 0.04, rate: 0.8 });
      } else if (between) sounds.play('boom.medium', { x, ...BETWEEN, gain: 0, rate: 0.8 });
      else sounds.play(fate === 'break' ? 'boom.large' : 'boom.medium', { x, gain: fate === 'break' ? -1 : 2.5 });
      if (stage < VOID && !between) sounds.play('escort.chute', { x, delay: 0.55, gain: -5, rate: 0.94 });
    } else this.crack(x, fate === 'shred' ? 0 : -2.5, fate === 'shred' ? 0.92 : 1.05);
    if (TORN.has(fate)) sounds.play('fate.' + fate, { x, delay: 0.03, gain: away - 4 * sounds.tire('torn', 0.25, 3) });
    if (e.wreck) this.falling.set(e.wreck, { voice: null, told: false, tired: sounds.tire('wreck', 0.16, 4), heavy: HEAVY.has(e.value), between });
  }
  sail(w, f, stage, t) {
    const { sounds } = this, { x, fate, life, age } = w;
    f.told = true;
    if (stage === VOID) {
      f.next = sounds.now + 0.25 + 0.4 * sounds.random();
      if (!f.heavy) {
        let active = 0;
        for (const o of this.falling.values()) if (o.voice && !o.voice.stopped && ++active >= 2) return;
      }
      f.gain = -4 - 4 * f.tired;
      f.voice = sounds.play('escort.tumble', { x, gain: f.gain, rate: f.heavy ? 0.8 : 1.2 + 0.2 * sounds.random() });
      return;
    }
    let others = 0;
    for (const o of this.falling.values()) if (o.voice) others++;
    if (!f.heavy && (others >= FULL || (f.tired > WEARY && sounds.random() < SHARE))) return;
    const rate = Math.max(0.6, Math.min(1.7, LASTS[fate] / Math.max(0.1, life - age)));
    f.gain = -5 * f.tired;
    if (f.between) f.gain = BETWEEN.gain;
    f.voice = sounds.play('fate.' + FALLS[fate], { x, rate, gain: f.gain, cut: f.between ? 1.1 : f.tired > WEARY / 2 ? 0.55 : 0 });
    if (fate === 'bail') sounds.play('escort.chute', { x, delay: 0.3, gain: -4 });
  }
  boat({ x, fate }) {
    const { sounds } = this, broke = fate === 'broke';
    if (broke) sounds.play('fate.cap', { x, delay: 0.05 });
    splashes(sounds, x, ...(broke ? [0.9, 1.3] : [1.2, 1.6, 2.1]));
    sounds.later(broke ? 0.8 : 1.9, 'fate.sink', { x, rate: broke ? 1.05 : 0.8 });
  }
  lid(e, game) {
    const { sounds } = this, { x, y } = e;
    sounds.play('fate.cap', { x, delay: 0.03, gain: -4 * sounds.tire('lid', 0.3, 3) });
    if (game.stage < SKY && !ashore(game, x, y)) sounds.later(0.75, 'water.small', { x, gain: 1 });
  }
  guest({ x }, stage) {
    const { sounds } = this;
    if (stage > 1) {
      sounds.later(1, 'fate.oil', { x, gain: 1 });
      return;
    }
    sounds.later(0.5, 'fate.break', { x: x - 60, gain: -1, rate: 1.18 });
    sounds.later(0.95, 'fate.break', { x: x + 60, gain: -1, rate: 1.02 });
    splashes(sounds, x, 1.05, 1.35, 1.7, 2.05);
    sounds.later(1.6, 'fate.shred', { x, gain: 4, rate: 0.7 });
    sounds.later(2.35, 'boom.large', { x, rate: 0.88 });
    sounds.later(2.5, 'fate.sink', { x, rate: 0.8 });
  }
  hull({ x, value }) {
    splashes(this.sounds, x, 0.9, 1.5, 2.2, 2.9);
    this.sounds.later(1.2, 'fate.sink', { x, gain: 3, rate: value === 'cruiser' ? 0.62 : 0.7 });
  }
  satellite({ x }) {
    this.sounds.play('fate.fold', { x });
    this.sounds.later(0.39, 'boom.large', { x });
    [2.45, 2.8, 3.15].forEach((after, i) => this.sounds.later(after, 'boom.small', { x: x + 24 * (i - 1), gain: -5, rate: 0.84 }));
  }
  station({ x }) {
    for (const [after, side, rate] of [[0.5, -90, 1], [1.8, 110, 0.84]]) {
      this.sounds.later(after, 'fate.break', { x: x + side, rate });
      for (const puff of [0.08, 0.38, 0.68]) this.sounds.later(after + puff, 'fate.vent', { x: x + side, rate: 0.9 - puff / 5 });
    }
    [6.95, 7.3, 7.65].forEach((after, i) => this.sounds.later(after, 'boom.small', { x: x + 60 * (i - 1), gain: -4, rate: 0.8 }));
  }
  hit({ x, fells, landing }) {
    this.sounds.play('wreck.hit', { x, gain: fells ? 0 : -3, rate: landing ? 0.85 : 1 });
  }
  down(e, game, t) {
    const { sounds } = this, { x, y, fate, early, value } = e, { stage } = game, f = this.falling.get(e.wreck);
    if (!f) return;
    const { heavy } = f;
    this.falling.delete(e.wreck);
    if (stage !== VOID || heavy || early) sounds.voices.stop(f.voice, t, early ? 0.12 : 0.03);
    if (early || y > 940) return;
    if (stage === VOID) {
      if (heavy) sounds.play('boom.large', { x, gain: -1, rate: 0.9 });
      return;
    }
    if (stage === SKY) {
      sounds.play('fate.below', { x, gain: f.between ? 0 : heavy ? 5 : -2, rate: heavy ? 0.62 : 0.85 + 0.15 * sounds.random() });
      if (heavy && !f.between) sounds.play('fate.below', { x: x - 28, delay: 0.22, gain: 2, rate: 0.7 });
      return;
    }
    const land = ashore(game, x, y);
    if (heavy) {
      if (land) sounds.play('boom.large', { x, gain: -3, rate: 0.9 });
      else {
        sounds.play('water.large', { x: x - 14, rate: DEEP[value], gain: 1.5 });
        sounds.later(0.16, 'water.large', { x: x + 14, rate: DEEP[value] * 0.88 });
        sounds.later(0.9, 'fate.sink', { x, gain: -1, rate: DEEP[value] });
      }
      sounds.later(0.5, 'fate.oil', { x });
    } else if (land) {
      sounds.play('escort.land', { x, gain: -4 });
      if (sounds.random() < SHARE) sounds.later(0.15, 'fate.oil', { x, gain: -6, rate: 1.25 });
    } else if (fate === 'glide') sounds.play('fate.skip', { x });
    else sounds.play('water.small', { x, gain: 3.5 - 4 * f.tired, rate: 0.92 });
  }
  watch(game, s, t) {
    const { sounds } = this;
    if (s.time < this.time || s.stage !== this.stage) {
      this.hush(t);
      this.falling.clear();
    }
    this.time = s.time;
    this.stage = s.stage;
    if (!this.falling.size) return;
    const live = this._live, wrecks = game.wrecks;
    live.clear();
    if (wrecks) for (let i = 0; i < wrecks.length; i++) live.set(wrecks[i].id, wrecks[i]);
    for (const [id, f] of this.falling) {
      const w = live.get(id);
      if (!w) {
        sounds.voices.stop(f.voice, t, 0.05);
        this.falling.delete(id);
        continue;
      }
      if (!f.told) this.sail(w, f, s.stage, t);
      const { x } = w;
      if (f.voice && !f.voice.stopped && t > f.voice.start + 0.05) sounds.voices.steerAt(f.voice, t, x, f.gain);
      if (s.stage === VOID && t > f.next) {
        f.next = t + (f.heavy ? JET : VENTS[0]) + VENTS[1] * sounds.random() * (f.heavy ? 0.3 : 1);
        sounds.play('fate.vent', { x, gain: -5 * sounds.tire('vent', 0.3, 3), rate: f.heavy ? 0.7 : 1 });
      }
      if (f.heavy && s.stage !== VOID && !f.broke && w.age >= w.life * (w.fate === 'break' ? BROKEN : ALOFT)) {
        f.broke = true;
        if (w.fate !== 'break' && !f.between) sounds.play('boom.large', { x, gain: -2.5 });
        sounds.play('fate.break', { x, rate: DEEP[w.type], ...(f.between && BETWEEN) });
      }
    }
  }
}
