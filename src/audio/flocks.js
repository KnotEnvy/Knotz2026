import { layout } from '../gfx/core/atlas.js';
import { along } from '../gfx/sectors/stage.js';
import { SCROLL_RATE } from '../sim/constants.js';

const PACE = 60, VIEW = 450, TOP = 40, CRY = 190;

export function criesAt(stage, scroll) {
  const { life, loop } = layout('world/sector' + stage), cries = [];
  for (const { item, y, lap } of along(life, loop, (scroll * PACE) / SCROLL_RATE(stage), () => 0))
    if (item.sprite.name === 'world/gull' && y > TOP && y < VIEW - TOP)
      cries.push({ id: [stage, life.indexOf(item), lap, Math.floor((y - TOP) / CRY)].join(), x: item.x * 2 });
  return cries;
}
