import { art } from '../core/atlas.js';
import { color, WHITE } from '../core/batch.js';
import { actor } from '../registry.js';
import { SMOKE } from '../fx/effects.js';

const SHOT = art('fx/kestrel_shot', 'dev/shot');
const CORE = color('#ffffff'), AMBER = color('#ffc45a'), CYAN = color('#7af0ff'), BLUE = color('#2a8fd0'), GREEN = color('#8affb0'), VIOLET = color('#d6a0ff'), ORANGE = color('#ff8a3c'), STEEL = color('#c9d2c4');

function streak(layer, x, y, vx, vy, length, core, edge) {
  const v = Math.hypot(vx, vy) || 1, tx = x - vx / v * length, ty = y - vy / v * length;
  if (Math.abs(vx) * 4 < Math.abs(vy)) { layer.rect(x - 1, Math.min(y, Math.round(ty)), 3, length, edge); layer.rect(x, Math.min(y, Math.round(ty)), 1, length - 1, core); return; }
  layer.line(x, y, tx, ty, edge, 2);
  layer.line(x, y, x - vx / v * length * .5, y - vy / v * length * .5, core, 1);
}

const DRAW = {
  shot(s, x, y, view) { if (Math.abs(s.vx) < 90) view.shots.whole(SHOT, SHOT.at(view.time), x, y); else streak(view.shots, x, y, s.vx, s.vy, 10, CORE, AMBER); },
  pierce(s, x, y, view) { const w = 1 + Math.min(3, Math.round(s.r / 5)); view.shots.rect(x - w, y - 10, w * 2 + 1, 22, BLUE); view.shots.rect(x - w + 1, y - 11, Math.max(1, w * 2 - 1), 22, CYAN); view.shots.rect(x, y - 11, 1, 20, CORE); },
  rocket(s, x, y, view) {
    streak(view.shots, x, y, s.vx, s.vy, 7, STEEL, ORANGE);
    if (view.fx.random() < view.dt * 34) view.fx.particle(x - s.vx * .012, y - s.vy * .012, view.fx.random(-6, 6), 12, .45, SMOKE, { size: 2 });
    view.light.add(x, y, 18, '#ff9a4a', .5);
  },
  spark(s, x, y, view) { streak(view.shots, x, y, s.vx, s.vy, 6, CORE, s.kind === 'reflect' ? VIOLET : s.kind === 'flak' ? AMBER : GREEN); },
};
DRAW.lance = DRAW.shot;
DRAW.missile = DRAW.sidewinder = DRAW.torpedo = DRAW.rocket;

actor('shots', (list, view) => {
  for (const s of list) if (!s.dead) (DRAW[s.style === 'rocket' ? 'rocket' : s.kind] || DRAW.spark)(s, view.px(s.x), view.px(s.y), view, WHITE);
});
