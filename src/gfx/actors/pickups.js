import { art } from '../core/atlas.js';
import { color } from '../core/batch.js';
import { actor } from '../registry.js';
import { write } from '../core/text.js';

const KINDS = Object.fromEntries(['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb'].map(kind => [kind, art('fx/pickup_' + kind, 'dev/pickup_' + kind)]));
const LETTER = { power: ['P', '#ffd23c'], escort: ['E', '#5cff8a'], sidewinder: ['M', '#ff8a3c'], signature: ['S', '#fff08a'], shield: ['A', '#4cd8ff'], reflector: ['R', '#c08aff'], bomb: ['B', '#ff5a5a'] };
const TINT = Object.fromEntries(Object.entries(LETTER).map(([kind, [, c]]) => [kind, color(c)]));

actor('pickups', (list, view) => {
  for (const item of list) {
    if (item.dead) continue;
    if (item.salvage && item.life < 2.5 && item.life % .3 < .12) continue;
    const sprite = KINDS[item.type] || KINDS.power, x = view.px(item.x), y = view.px(item.y);
    view.pickups.whole(sprite, sprite.at(item.age), x, y);
    if (sprite.standing) write(view.pickups, LETTER[item.type]?.[0] || '?', x, y - 3, { align: .5, tint: TINT[item.type] });
    if (view.sector.sea) view.sea.shadow(sprite, 0, x, y, 8);
  }
});
