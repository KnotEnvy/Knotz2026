import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { actor } from '../registry.js';
import { fly, heading, hot } from './common.js';
import { gunboat } from './gunboat.js';

const squadron = suffix => Object.fromEntries(['scout', 'wing', 'ace', 'bomber', 'carrier', 'mini', 'mini_turret']
  .map(name => [name, art(`enemies/${name}${suffix}`)]));
const RED = squadron('');
const FLEETS = { 2: squadron('_harbour'), 3: squadron('_crown') };
const of = view => FLEETS[view.game.stage] || RED;

const turning = (type, lift) => (e, view) => {
  const sprite = of(view)[type];
  return fly(sprite, sprite.dir(heading(e, view.game)), e, view, { lift });
};
const state = (sprite, e) => sprite.at(e.age, e.hp < e.maxHp * .5 ? 'damaged' : 'level');
const heavy = type => (e, view) => {
  const sprite = of(view)[type];
  return fly(sprite, state(sprite, e), e, view, { lift: 18 });
};

actor('scout', turning('scout', 12));
actor('wing', turning('wing', 14));
actor('ace', turning('ace', 15));
actor('bomber', heavy('bomber'));
actor('carrier', heavy('carrier'));
actor('turret', gunboat);
actor('mini', (e, view) => {
  const { mini, mini_turret: gun } = of(view);
  const frame = state(mini, e), at = fly(mini, frame, e, view, { lift: 20 }), [mx, my] = mini.point('turret', frame);
  const p = view.game.player, aim = Math.atan2(p.x - e.x, e.y - p.y);
  view.air.sprite(gun, gun.dir(aim), at.x + mx, at.y + my, LIT, WHITE, hot(e));
});
