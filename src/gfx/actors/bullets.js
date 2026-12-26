import { art } from '../core/atlas.js';
import { actor } from '../registry.js';

const DRAWN = { red: 'fx/shot_round', shard: 'fx/shot_needle' };
const KINDS = Object.fromEntries(['red', 'amber', 'rose', 'magenta', 'cyan', 'void', 'mirror', 'shard'].map(kind => [kind, art('fx/bullet_' + kind, ...(DRAWN[kind] ? [DRAWN[kind]] : []), 'dev/bullet_' + kind)]));

actor('bullets', (list, view) => {
  const layer = view.bullets;
  for (const b of list) {
    if (b.dead) continue;
    const sprite = KINDS[b.kind] || KINDS.red, n = sprite.length;
    layer.whole(sprite, n >= 16 ? sprite.dir(Math.atan2(b.vx, -b.vy)) : n > 1 ? sprite.at(b.age) : 0, Math.round(b.x / 2), Math.round(b.y / 2));
  }
});
