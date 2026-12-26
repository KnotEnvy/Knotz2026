import { layout } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { drawStage } from './stage.js';

const STAGE = layout('world/sector1');

const LANTERN = { x: 79, y: 2540 };

function lantern(view, x, y, power) {
  if (y < -160 || y > 610) return;
  const turn = view.time * 0.7, dx = Math.cos(turn), dy = Math.sin(turn);
  for (let k = 1; k < 7; k++) view.light.add(x + dx * k * 23, y + 12 + dy * k * 19, 20 + k * 9, '#ffe0b8', (0.24 - k * 0.02) * power);
  view.light.add(x, y, 30, '#ffd9a0', 0.8 * power);
}

const FIRST_LIGHT = [1, 0.87, 0.8], ambient = [...FIRST_LIGHT];

sector(1, {
  sea: states.lagoon,
  pace: 60,
  ambient,
  draw(view) {
    const day = Math.min(1, Math.max(0, view.scroll / 3900));
    FIRST_LIGHT.forEach((v, i) => {
      ambient[i] = v + (1 - v) * day;
    });
    view.sea.daybreak(day);
    drawStage(STAGE, view);
    lantern(view, LANTERN.x - view.across, 450 + view.scroll - LANTERN.y, 1 - day * 0.5);
  },
});
