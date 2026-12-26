import { color } from './core/batch.js';
import { write } from './core/text.js';
import { SECTOR_NAMES } from '../timeline.js';

const GROUND = color('#0c1a26');
const BAND = color('#122736');
const EDGE = color('#d8b46a');
const DIM = color('#5f8090');

export function drawSides(layer, view, around, width, height) {
  const { x, y, w, h } = around;
  layer.rect(0, 0, w, h, GROUND);
  for (let i = -h; i < w + h; i += 46) for (let k = 0; k < 9; k++) layer.line(i + k, 0, i + k - h, h, BAND);
  layer.rect(x - 2, y - 2, width + 4, height + 4, EDGE);
  layer.rect(x - 1, y - 1, width + 2, height + 2, GROUND);
  if (x < 90) return;
  write(layer, 'SECTOR ' + (view.game?.stage || 1), x - 12, y + 12, { align: 1 });
  write(layer, SECTOR_NAMES[view.game?.stage || 1], x - 12, y + 23, { align: 1, tint: DIM });
}
