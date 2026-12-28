import { effect } from './registry.js';

const BEAT = 0.034, SWING = [1, -0.65, 0.45, -0.25, 0.12], LIMIT = 7;
const HEAVY = { bomber: 1, carrier: 2, boxBomber: 2, turret: 1, fireboat: 1, periscope: 1, satellite: 2, mini: 3, hull: 4, foundry: 4, station: 5 };

export class Camera {
  constructor() {
    this.reset();
  }

  reset() {
    this.kicks = [];
    this.x = this.y = 0;
  }

  kick(dx, dy, power) {
    const far = Math.hypot(dx, dy) || 1;
    if (this.kicks.length > 3) this.kicks.shift();
    this.kicks.push({ x: (dx / far) * power, y: (dy / far) * power, age: 0 });
  }

  update(dt, still) {
    this.x = this.y = 0;
    if (still) {
      this.kicks.length = 0;
      return;
    }
    const kicks = this.kicks;
    let kept = 0;
    for (let i = 0; i < kicks.length; i++) {
      const kick = kicks[i], swing = SWING[Math.floor(kick.age / BEAT)];
      kick.age += dt;
      if (swing === undefined) continue;
      this.x += kick.x * swing;
      this.y += kick.y * swing;
      kicks[kept++] = kick;
    }
    kicks.length = kept;
    this.x = Math.max(-LIMIT, Math.min(LIMIT, Math.round(this.x)));
    this.y = Math.max(-LIMIT, Math.min(LIMIT, Math.round(this.y)));
  }
}

const away = (e, view) => {
  const p = view.game.player;
  return [p.x - e.x || 0, p.y - e.y || 1];
};
effect('explode', (e, view) => {
  if (HEAVY[e.value]) view.camera.kick(0, -1, HEAVY[e.value]);
});
effect('shieldHit', (e, view) => view.camera.kick(...away(e, view), 2));
effect('playerHit', (e, view) => view.camera.kick(...away(e, view), 5));
effect('lifeLost', (e, view) => view.camera.kick(0, 1, 7));
effect('bomb', (e, view) => view.camera.kick(0, 1, 5));
effect('bossPhase', (e, view) => view.camera.kick(0, -1, 4));
effect(['reactorBreak', 'coreExposed'], (e, view) => view.camera.kick(0, -1, 3));
effect('bossDown', (e, view) => {
  for (const at of [0, 0.5, 1, 1.5]) view.fx.after(at, v => v.camera.kick(at % 1 ? -1 : 1, -2, at ? 4 : 6));
});
effect('broadside', (e, view) => view.camera.kick(-(e.value || 1), 0, 2));
effect('wakeRoll', (e, view) => {
  const p = view.game.player;
  view.camera.kick(-p.rollX || 0, -p.rollY || 0, 1);
});
