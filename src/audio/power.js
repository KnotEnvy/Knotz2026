import { BREATH } from '../timeline.js';

const CARRIED = 60, CALM = 2.5, FRAME = 0.05, KINDLES = 0.56, HELD = 0.5;

export class Power {
  constructor(sounds) {
    this.sounds = sounds;
    this.age = this.drawn = this.crawlAt = 0;
    this.lit = new WeakMap();
  }
  pack({ x, value }) {
    const { sounds } = this;
    if (value === 'call') sounds.play('hunter.call', { x: 270 });
    else if (value === 'down') sounds.play('squadron', { x: 270, delay: 0.9 });
    else sounds.play('hunter.home', { x, gain: -5, rate: 0.84 });
  }
  hunter({ x, value }) {
    const way = x < 270 ? -1 : 1;
    if (value === 'rise') this.sounds.play('flyby.heavy', { sweep: [0.7 * way, 0.3 * way], rate: 0.86, gain: 3 });
    else this.sounds.play('flyby.light', { x, rate: 0.8 });
  }
  seize({ x }) {
    const { sounds } = this;
    sounds.play('hunter.charge', { x, gain: 3, rate: 0.88 });
    sounds.later(HELD, 'power.strike', { x, gain: -4.5, rate: 1.2 });
    sounds.later(HELD + 0.12, 'hunter.fall', { x });
  }
  kindle(e) {
    if (e.type !== 'hunter' || e.state !== 'circle' || e.dead || this.lit.get(e) === e.fireAt || e.fireAt - e.age > KINDLES || e.fireAt <= e.age) return;
    this.lit.set(e, e.fireAt);
    this.sounds.play('hunter.charge', { x: e.x });
  }
  watch(game, dt, s, t) {
    const { dread } = game, { sounds } = this;
    if (!dread || s.stage !== this.stage || s.time < this.time) this.age = this.drawn = 0;
    this.stage = s.stage;
    this.time = s.time;
    if (!dread) return;
    if (s.live && dt > 0) for (const e of game.enemies) this.kindle(e);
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
