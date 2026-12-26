import { art } from '../core/atlas.js';
import { color } from '../core/batch.js';
import { actor } from '../registry.js';
import { SMOKE } from '../fx/effects.js';

const MAIN = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('fx/' + ship + '_shot', 'fx/kestrel_shot')]));
const CORE = color('#ffffff'), AZURE = color('#4cb0f0'), PALE = color('#a8e8ff'), DEEP = color('#1c64b0'), VIOLET = color('#c08aff'), EMBER = color('#ff8a3c'), STEEL = color('#c9d2c4');

function streak(layer, x, y, vx, vy, length, core, edge) {
  const v = Math.hypot(vx, vy) || 1, tx = x - vx / v * length, ty = y - vy / v * length;
  if (Math.abs(vx) * 8 < Math.abs(vy)) {
    const top = Math.min(y, Math.round(ty));
    layer.rect(x - 1, top + 1, 3, length - 2, edge);
    layer.rect(x, top, 1, length - 1, core);
    return;
  }
  layer.line(x, y, tx, ty, edge, 2);
  layer.line(x, y, x - vx / v * length * .55, y - vy / v * length * .55, core, 1);
}

function rocket(s, x, y, view) {
  streak(view.shots, x, y, s.vx, s.vy, 7, STEEL, EMBER);
  if (view.fx.random() < view.dt * 34) view.fx.particle(x - s.vx * .012, y - s.vy * .012, view.fx.random(-6, 6), 12, .45, SMOKE, { size: 2 });
  view.light.add(x, y, 14, '#ff9a4a', .28);
}

function main(s, x, y, view) {
  const sprite = MAIN[view.game.player.shipId];
  if (Math.abs(s.vx) < 90) view.shots.whole(sprite, sprite.at(s.age), x, y);
  else streak(view.shots, x, y, s.vx, s.vy, 10, CORE, AZURE);
}

function rail(s, x, y, view) {
  const sprite = MAIN.wraith, wide = Math.min(3, Math.round(s.r / 5));
  if (!sprite.standing) for (let i = -(wide >> 1); i <= wide >> 1; i++) view.shots.whole(sprite, sprite.at(s.age), x + i * 2, y);
  else {
    view.shots.rect(x - wide, y - 10, wide * 2 + 1, 22, DEEP);
    view.shots.rect(x - wide + 1, y - 11, Math.max(1, wide * 2 - 1), 22, PALE);
    view.shots.rect(x, y - 11, 1, 20, CORE);
  }
}

const small = (core, edge) => (s, x, y, view) => streak(view.shots, x, y, s.vx, s.vy, 6, core, edge);
const DRAW = { shot: main, lance: main, pierce: rail, missile: rocket, sidewinder: rocket, torpedo: rocket, reflect: small(CORE, VIOLET) }, SUPPORT = small(PALE, AZURE);

actor('shots', (list, view) => {
  for (const s of list) if (!s.dead) (s.style === 'rocket' ? rocket : DRAW[s.kind] || SUPPORT)(s, view.px(s.x), view.px(s.y), view);
});
