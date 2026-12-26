import { art } from '../core/atlas.js';
import { actor } from '../registry.js';

const KINDS = Object.fromEntries(['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb', 'life'].map(kind => [kind, art('fx/pickup_' + kind)]));

actor('pickups', (list, view) => {
  for (const item of list) {
    if (item.dead) continue;
    if (item.salvage && item.life < 2.5 && item.life % .3 < .12) continue;
    const sprite = KINDS[item.type] || KINDS.power, x = view.px(item.x), y = view.px(item.y);
    view.pickups.whole(sprite, sprite.at(item.age + item.id * .29), x, y);
    if (view.sector.sea) view.sea.shadow(sprite, 0, x, y, 8);
  }
});
