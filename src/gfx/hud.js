import { art } from './core/atlas.js';
import { color, WHITE } from './core/batch.js';
import { write, measure } from './core/text.js';

const INK = color('#0a1420');
const GOLD = color('#ffd23c');
const PALE = color('#d6e2dc');
const RED = color('#ff5548');
const TEAL = color('#5ad6c8');
const DARK = color('#28404e');
const LIFE = art('ui/life', 'dev/life');
const STAR = art('ui/bomb', 'dev/bomb');
const KIT = [['escorts', 'E', color('#5cff8a')], ['sidewinder', 'M', color('#ff8a3c')], ['signature', 'S', color('#fff08a')], ['shield', 'A', color('#4cd8ff')]];

function meter(layer, x, y, w, k, tint) {
  layer.rect(x - 1, y - 1, w + 2, 5, INK);
  layer.rect(x, y, w, 3, DARK);
  layer.rect(x, y, Math.round(w * Math.max(0, Math.min(1, k))), 3, tint);
}

export function drawHud(view) {
  const { game, hud, model, time } = view, p = game.player;
  write(hud, String(Math.floor(game.score)).padStart(8, '0'), 6, 6, { size: 'large' });
  if (game.combo > 1.05) write(hud, 'X' + game.combo.toFixed(1), 6, 18, { tint: GOLD });
  for (let i = 0; i < p.lives - 1; i++) hud.sprite(LIFE, 0, 258 - i * 13, 10);
  for (let i = 0; i < p.bombs; i++) hud.sprite(STAR, 0, 259 - i * 10, 22);
  if (game.boss) {
    const b = game.boss;
    write(hud, b.name, 135, 6, { align: .5 });
    meter(hud, 85, 16, 100, b.hp / b.maxHp, b.guard ? PALE : RED);
    hud.rect(85 + 33, 16, 1, 3, INK);
    hud.rect(85 + 66, 16, 1, 3, INK);
  }
  const low = p.hp <= 1 && time % .5 < .25;
  for (let i = 0; i < p.maxHp; i++) {
    hud.rect(5 + i * 11, 438, 11, 6, INK);
    hud.rect(6 + i * 11, 439, 9, 4, i < p.hp ? low ? RED : TEAL : DARK);
  }
  write(hud, 'P' + p.level, 54, 437, { tint: GOLD });
  let x = 84;
  for (const [key, letter, tint] of KIT) if (p[key]) x = write(hud, letter + p[key], x, 437, { tint }) + 5;
  meter(hud, 206, 439, 58, p.wake, p.wake >= .5 ? GOLD : TEAL);
  hud.rect(235, 439, 1, 3, INK);
  const line = model.bannerTime > 0 ? model.banner : model.encounterTime > 0 ? model.encounterName : model.scatterTime > 0 ? 'ARSENAL LOST' : '';
  if (line && game.mode === 'playing') {
    const w = measure(line) + 14;
    hud.rect(135 - (w >> 1), 118, w, 13, INK);
    write(hud, line, 135, 121, { align: .5, tint: WHITE });
  }
}
