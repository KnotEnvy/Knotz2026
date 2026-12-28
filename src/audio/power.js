import { BREATH } from '../timeline.js';

const CARRIED = 60, CALM = 2.5, FRAME = 0.05;

export class Power {
  constructor(sounds) {
    this.sounds = sounds;
    this.age = this.drawn = this.crawlAt = 0;
  }
  watch(game, dt, s, t) {
    const { dread } = game, { sounds } = this;
    if (!dread || s.stage !== this.stage || s.time < this.time) this.age = this.drawn = 0;
    this.stage = s.stage;
    this.time = s.time;
    if (!dread) return;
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
