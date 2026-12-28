import { layout } from '../gfx/core/atlas.js';
import { landAt } from '../gfx/sectors/stage.js';
import { SCROLL_RATE } from '../sim/constants.js';
import { ESCORT_FALL } from '../sim/escorts.js';
import { panOf } from './voices.js';

const PACE = 60, SEAS = 4, VOID = 6, ROLLS = 0.55, RANK = 0.13;
const { peels: PEELS, sinks: FALLS, drifts: ADRIFT } = ESCORT_FALL, SINKS = 100, SLIDES = 130, UNDER = 940, BAILS = 0.4, LANDS = 2.3;
const KNOCKS = [[0, 0.84], [0.1, 0.8], [0.2, 0.62]];
export const SALUTE = 1.1;
const KEYS = [0, 0, 0, -1, 2, -3, 0];
export const inKey = stage => 2 ** ((KEYS[stage] ?? 0) / 12);
export const ashore = ({ stage, scroll = 0 }, x, y) => stage <= SEAS && landAt(layout('world/sector' + stage), (scroll * PACE) / SCROLL_RATE(stage), x / 2, y / 2);

export class Wings {
  constructor(sounds) {
    this.sounds = sounds;
    this.seen = new WeakMap();
    this.ends = [];
    this.smoke = null;
    this.lost = 0;
    this.side = 1;
    this.salutes = -1;
    this.stage = 0;
  }
  hush(t) {
    this.sounds.voices.stop(this.smoke, t, 0.06);
    this.smoke = null;
  }
  hit({ x, value }) {
    const last = value < 2;
    this.sounds.play('escort.hit', { x, gain: last ? 2 : 0, rate: last ? 0.84 : 1.06 });
  }
  down({ x, y, value, side, slot }, { stage, time }) {
    const { sounds } = this, way = side || (slot % 2 ? 1 : -1), from = panOf(x), sweep = [from, panOf(x + way * SLIDES)], alone = !value;
    KNOCKS.forEach(([delay, rate], take) => sounds.play('escort.hit', { x, delay, gain: 1, rate, take }));
    sounds.play('escort.down', { x, delay: PEELS, gain: alone ? 1.5 : 0, rate: alone ? 0.92 : 1 });
    sounds.play(stage === VOID ? 'escort.tumble' : 'escort.fall', { sweep, delay: PEELS + 0.1 });
    this.ends.push({ at: time + (stage === VOID ? ADRIFT : FALLS), x: x + way * SLIDES, y: y + (stage === VOID ? 0 : SINKS) });
    if (this.lost++ % 3 || stage > SEAS) return;
    sounds.play('escort.chute', { x, delay: BAILS });
    this.ends.push({ at: time + LANDS, x, y, raft: true });
  }
  end({ x, y, raft }, game) {
    if (y > UNDER) return;
    if (game.stage > SEAS) this.sounds.play('boom.small', { x, gain: -8, rate: 0.72 });
    else if (!ashore(game, x, y)) this.sounds.play('water.small', { x, gain: raft ? -4 : 4, rate: raft ? 1.1 : 0.78 });
    else if (!raft) this.sounds.play('escort.land', { x });
  }
  wave(x, delay = 0) {
    this.side = -this.side;
    const at = panOf(x);
    this.sounds.play('escort.wave', { sweep: [at - 0.3 * this.side, at + 0.3 * this.side], delay });
  }
  watch(game, s, t) {
    const { sounds } = this, crew = game.player.escortSlots,
      paid = sounds.told === t && (sounds.has('escortJoin') || sounds.has('pickup') || sounds.has('salvageRecover')),
      fresh = s.stage === this.stage && !paid;
    if (s.time < this.time || (this.stage && s.stage !== this.stage)) this.ends.length = 0;
    this.time = s.time;
    this.stage = s.stage;
    let mended = null, burnX = 0, burnN = 0;
    if (crew) {
      for (let i = 0; i < crew.length; i++) {
        const slot = crew[i], was = this.seen.get(slot);
        if (was) {
          if (slot.hp > was.hp && fresh && s.interlude < 0) mended = slot;
          if (was.age < ROLLS && slot.age >= ROLLS) this.wave(slot.x);
          was.hp = slot.hp;
          was.age = slot.age;
        } else this.seen.set(slot, { hp: slot.hp, age: slot.age });
        if (slot.hp === 1) {
          burnX += slot.x;
          burnN++;
        }
      }
    }
    if (mended) sounds.play('escort.mend', { x: mended.x, rate: mended.hp > 2 ? 1.06 : 1 });
    if (this.salutes >= 0 && s.time >= this.salutes) {
      this.salutes = -1;
      if (crew) for (const rank of new Set(crew.filter(slot => slot.hp > 1).map(slot => slot.rank))) this.wave(270, rank * RANK);
    }
    const ends = this.ends;
    if (ends.length) {
      let w = 0;
      for (let i = 0; i < ends.length; i++) {
        const end = ends[i];
        if (s.time >= end.at) this.end(end, game);
        else ends[w++] = end;
      }
      ends.length = w;
    }
    if (!burnN) return this.hush(t);
    const x = burnX / burnN, gain = Math.min(3, 1.5 * (burnN - 1));
    if (!this.smoke || this.smoke.stopped) this.smoke = sounds.play('escort.smoke', { x, gain, hold: 0.25 });
    else sounds.voices.steerAt(this.smoke, t, x, gain);
  }
}
