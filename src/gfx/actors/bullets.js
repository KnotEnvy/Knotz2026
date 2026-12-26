import { arts } from '../core/atlas.js';
import { actor } from '../registry.js';
import { muzzle } from '../fx/combat.js';

const KINDS = arts('fx/bullet_', ['red', 'amber', 'rose', 'magenta', 'cyan', 'void', 'mirror', 'shard']);
const FRESH = 1 / 50, TOGETHER = 7, SALVO = 12;
const salvos = Array.from({ length: SALVO }, () => ({ x: 0, y: 0, vx: 0, vy: 0, kind: '' }));

actor('bullets', (list, view) => {
  const layer = view.bullets;
  let fired = 0;
  for (const b of list) {
    if (b.dead) continue;
    const sprite = KINDS[b.kind] || KINDS.red, x = Math.round(b.x / 2), y = Math.round(b.y / 2);
    layer.whole(sprite, sprite.tags.dir ? sprite.dir(Math.atan2(b.vx, -b.vy), b.age % 0.2 < 0.1 ? 'dir' : 'pulse') : sprite.at(b.age), x, y);
    if (b.age > FRESH || y < 0 || view.dt === 0) continue;
    let s = null;
    for (let i = 0; i < fired; i++) if (Math.abs(salvos[i].x - x) < TOGETHER && Math.abs(salvos[i].y - y) < TOGETHER) s = salvos[i];
    if (!s) {
      if (fired === SALVO) continue;
      s = salvos[fired++];
      s.x = x;
      s.y = y;
      s.vx = s.vy = 0;
      s.kind = b.kind;
    }
    s.vx += b.vx;
    s.vy += b.vy;
  }
  for (let i = 0; i < fired; i++) muzzle(view, salvos[i].x, salvos[i].y, salvos[i].vx, salvos[i].vy, salvos[i].kind);
});
