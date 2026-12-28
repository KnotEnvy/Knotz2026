import { BREATH } from '../timeline.js';

const CARRIED = 60, CALM = 2.5, FRAME = 0.05, KINDLES = 0.56, HELD = 0.5, STEP = 0.24, PACES = [1.15, 1.7], HUNTING = new Set(['rise', 'circle']);

export class Power {
  constructor(sounds) {
    this.sounds = sounds;
    this.age = this.drawn = this.crawlAt = 0;
    this.lit = new WeakMap();
    this.paced = 0;
  }
  pack({ x, value }) {
    const { sounds } = this;
    if (value === 'call') sounds.play('hunter.call', { x: 270 });
    else if (value === 'down') sounds.play('squadron', { x: 270, delay: 0.9 });
    else [0, 1].forEach(take => sounds.play('hunter.pulse', { x, take, delay: STEP * take, gain: 4, rate: 0.84 }));
  }
  hunter({ x, value }) {
    const way = x < 270 ? -1 : 1;
    if (value === 'rise') this.sounds.play('flyby.heavy', { sweep: [0.7 * way, 0.3 * way], rate: 0.86, gain: 3 });
    else this.sounds.play('flyby.light', { x, rate: 0.8 });
  }
  seize({ x }, { enemies }) {
    const { sounds } = this, mate = enemies.find(e => e.type === 'hunter' && !e.dead);
    sounds.play('hunter.snap', { x });
    sounds.play('hunter.charge', { x, delay: 0.1, gain: 2, rate: 0.88 });
    sounds.later(HELD, 'power.strike', { x, gain: -4.5, rate: 1.2 });
    sounds.later(HELD + 0.12, 'hunter.pulse', { x, take: (mate ? -mate.side : this.last) > 0 ? 1 : 0, gain: 8, rate: 0.72 });
    if (mate) this.last = mate.side;
    else sounds.later(HELD + 0.5, 'hunter.fall', { x });
  }
  pace(hunters, s) {
    if (!hunters.length) this.paced = s.time + STEP;
    if (s.time < this.paced) return;
    this.paced = s.time + PACES[hunters.length - 1];
    for (const { x, side } of hunters) this.sounds.play('hunter.pulse', { x, take: side > 0 ? 1 : 0, delay: side > 0 ? STEP : 0 });
  }
  kindle(e) {
    if (e.type !== 'hunter' || e.state !== 'circle' || e.dead || this.lit.get(e) === e.fireAt || e.fireAt - e.age > KINDLES || e.fireAt <= e.age) return;
    this.lit.set(e, e.fireAt);
    this.sounds.play('hunter.charge', { x: e.x });
  }
  watch(game, dt, s, t) {
    const { dread } = game, { sounds } = this;
    if (!dread || s.stage !== this.stage || s.time < this.time) this.age = this.drawn = this.paced = 0;
    this.stage = s.stage;
    this.time = s.time;
    if (!dread) return;
    if (s.live && dt > 0) {
      for (const e of game.enemies) this.kindle(e);
      if (!sounds.falling) this.pace(game.enemies.filter(e => e.type === 'hunter' && !e.dead && HUNTING.has(e.state)), s);
    }
    if (dread.age >= CARRIED && !this.age) this.age = BREATH;
    this.age += Math.min(FRAME, dt);
    if (!s.live || !(dt > 0)) return;
    const breath = Math.floor(this.age / BREATH);
    if (breath > this.drawn) {
      this.drawn = breath;
      if (!sounds.falling) sounds.play('power.breath', { sweep: breath % 2 ? [0.2, -0.45] : [-0.2, 0.45] });
    }
    if (sounds.falling || this.age < CALM) this.crawlAt = t + 1;
    else if (t > this.crawlAt) {
      this.crawlAt = t + 2.2 + 3 * sounds.random();
      sounds.play('power.crawl', { x: game.player.x + 80 * sounds.random() - 40 });
    }
  }
}
