import { art, arts } from '../core/atlas.js';
import { actor } from '../registry.js';
import { muzzle } from '../fx/combat.js';

const magenta = art('fx/bullet_magenta'), JUNK = art('enemies/balloonist_junk');
const fleet = (sector, kinds) => arts(`fx/bullet${sector}_`, kinds);
const FLEETS = {
  1: fleet(1, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  2: fleet(2, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  3: fleet(3, ['amber', 'red', 'magenta', 'rose', 'cyan']),
  4: fleet(4, ['amber', 'red', 'magenta', 'rose', 'cyan', 'void']),
  5: { ...fleet(5, ['amber', 'red', 'rose', 'cyan', 'void']), magenta },
  6: { ...fleet(6, ['amber', 'red', 'rose', 'cyan', 'void', 'mirror', 'shard']), magenta },
};
const own = (sector, name, kinds) => arts(`fx/bullet${sector}_${name}_`, kinds);
const OWN = {
  1: own(1, 'vesper', ['amber', 'magenta']),
  2: own(2, 'aurelia', ['amber']),
  3: own(3, 'crown', ['magenta', 'cyan']),
  4: own(4, 'leviathan', ['cyan', 'magenta']),
  5: own(5, 'halcyon', ['amber']),
  6: own(6, 'sovereign', ['shard']),
};
const GLANCE = 24, BLINK = 1.7, SHUT = 0.14, EYES = 3;
const stare = (b, game) => 1 + Math.sign(Math.round((game.player.x - b.x) / GLANCE)) + ((b.age + b.x * 0.013) % BLINK < SHUT ? 3 : 0);
const PHASES = ['dir', 'dir1', 'dir2', 'dir3', 'dir4', 'dir5'];
const FRESH = 1 / 50, TOGETHER = 7, SALVO = 12;
const salvos = Array.from({ length: SALVO }, () => ({ x: 0, y: 0, vx: 0, vy: 0, kind: '' }));

const look = (b, stage) => (b.own && OWN[stage][b.kind]) || FLEETS[stage][b.kind];

function cell(sprite, b, phase) {
  const angle = Math.atan2(b.vx, -b.vy);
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
    if (b.item) {
      layer.whole(JUNK, JUNK.at(b.age, b.item), Math.round(b.x / 2), Math.round(b.y / 2));
      continue;
    }
    const sprite = look(b, game.stage), x = Math.round(b.x / 2), y = Math.round(b.y / 2);
    layer.whole(sprite, cell(sprite, b, b.own && game.stage === EYES ? stare(b, game) : undefined), x, y);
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
