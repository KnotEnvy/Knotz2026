import { panOf } from './voices.js';

const REACH = 104, FAST = 170, SPACE = 0.32, LONG = 3.5, SHORT = 0.4;
const VOICE = { scout: 1.08, wing: 1, interceptor: 1.22, ace: 0.9, skyAce: 1.05, bomber: 0.68, carrier: 0.6, boxBomber: 0.62, scavenger: 1.3, drone: 1.42, echo: 1.3, torch: 1.15, heron: 1.12 };
export const CRAFT = { kestrel: 1, manta: 0.86, wraith: 1.16 };

export class Passes {
  constructor(sounds) {
    this.sounds = sounds;
    this.last = new WeakMap();
    this.free = -9;
  }
  watch(game, dt, t) {
    const { player } = game;
    if (!player) return;
    for (const e of game.enemies) {
      const rate = VOICE[e.type];
      if (!rate || e.dead) continue;
      const dx = e.x - player.x, dy = e.y - player.y, was = this.last.get(e);
      if (Math.abs(dx) > REACH * 2 || Math.abs(dy) > REACH * 2) continue;
      if (!was) {
        this.last.set(e, { dx, dy, gap: Infinity, told: false });
        continue;
      }
      const gap = Math.hypot(dx, dy), speed = Math.hypot(dx - was.dx, dy - was.dy) / dt;
      if (!was.told && gap < REACH && gap >= was.gap && speed > FAST) {
        was.told = true;
        if (t > this.free) {
          this.free = t + SPACE;
          const at = panOf(e.x), way = Math.sign(dx - was.dx) || Math.sign(dx) || 1;
          this.sounds.play('pass.near', { sweep: [at - 0.35 * way, Math.max(-1, Math.min(1, at + 0.55 * way))], rate: rate * Math.min(1.2, 0.85 + speed / 1600), gain: -5 * (gap / REACH) - 5 * this.sounds.tire('pass', 0.3, 1.4) });
        }
      }
      was.dx = dx;
      was.dy = dy;
      was.gap = gap;
    }
  }
}
export function ringOut(sounds, ship, held, x) {
  const brief = held < SHORT, long = held > LONG;
  sounds.play(`gun.${ship}.tail`, { x, gain: brief ? -3.5 : long ? 1.5 : 0, rate: brief ? 1.14 : long ? 0.92 : 1 });
  if (long) sounds.play('gun.cool', { x, delay: 0.16, rate: CRAFT[ship], gain: Math.min(3, (held - LONG) * 0.4) });
}
