import { art, arts } from '../core/atlas.js';
import { actor } from '../registry.js';
import { muzzle } from '../fx/combat.js';

const KINDS = arts('fx/bullet_', ['red', 'amber', 'rose', 'magenta', 'cyan', 'void', 'mirror', 'shard']);
const fleet = (sector, kinds) => arts(`fx/bullet${sector}_`, kinds);
const FLEETS = {
  1: fleet(1, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  2: fleet(2, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  3: fleet(3, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  4: fleet(4, ['amber', 'red', 'magenta', 'rose', 'cyan', 'void']),
  5: fleet(5, ['amber', 'red', 'rose', 'cyan', 'void']),
  6: fleet(6, ['amber', 'red', 'rose', 'cyan', 'void', 'mirror', 'shard']),
};
const GLANCE = 24, BLINK = 1.7, SHUT = 0.14;
const stare = (b, game) => 1 + Math.sign(Math.round((game.player.x - b.x) / GLANCE)) + ((b.age + b.x * 0.013) % BLINK < SHUT ? 3 : 0);
const OWN = {
  1: { sprite: art('fx/bullet1_vesper'), kind: 'amber', wide: 40, top: 10, low: 60 },
  2: { sprite: art('fx/bullet2_aurelia'), kind: 'amber', wide: 40, top: 10, low: 60 },
  3: { sprite: art('fx/bullet3_crown'), kind: 'magenta', wide: 80, top: 0, low: 50, phase: stare },
  4: { sprite: art('fx/bullet4_leviathan'), kind: 'cyan', wide: 50, top: -70, low: 30 },
  5: { sprite: art('fx/bullet5_halcyon'), kind: 'amber', wide: 260, top: 0, low: 100 },
  6: { sprite: art('fx/bullet6_sovereign'), kind: 'shard', wide: 270, top: -60, low: 200 },
};
const PHASES = ['dir', 'dir1', 'dir2', 'dir3', 'dir4', 'dir5'];
const FRESH = 1 / 50, TOGETHER = 7, SALVO = 12;
const salvos = Array.from({ length: SALVO }, () => ({ x: 0, y: 0, vx: 0, vy: 0, kind: '' }));
const looks = new WeakMap();

function look(b, game) {
  let found = looks.get(b);
  if (found) return found;
  const own = OWN[game.stage], boss = game.boss;
  if (own && boss && !boss.dead && b.kind === own.kind) {
    const dx = b.x - b.vx * b.age - boss.x, dy = b.y - b.vy * b.age - boss.y;
    if (Math.abs(dx) < own.wide && dy > own.top && dy < own.low) found = own;
  }
  found ||= { sprite: FLEETS[game.stage]?.[b.kind] || KINDS[b.kind] || KINDS.red };
  looks.set(b, found);
  return found;
}

function cell(sprite, b, phase) {
  const angle = Math.atan2(b.vx, -b.vy);
  if (sprite.tags.pulse) return sprite.dir(angle, b.age % 0.2 < 0.1 ? 'dir' : 'pulse');
  if (!sprite.tags.dir) return sprite.at(b.age);
  let count = 1;
  while (sprite.tags[PHASES[count]]) count++;
  return sprite.dir(angle, PHASES[phase ?? Math.floor((b.age * 1000) / sprite.ms[0]) % count]);
}

actor('bullets', (list, view) => {
  const layer = view.bullets, game = view.game;
  let fired = 0;
  for (const b of list) {
    if (b.dead) continue;
    const { sprite, phase } = look(b, game), x = Math.round(b.x / 2), y = Math.round(b.y / 2);
    layer.whole(sprite, cell(sprite, b, phase?.(b, game)), x, y);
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
