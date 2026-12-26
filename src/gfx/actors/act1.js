import { art } from '../core/atlas.js';
import { actor } from '../registry.js';
import { fly, heading } from './common.js';
import { gunboat } from './gunboat.js';

const squadron = suffix => Object.fromEntries(['scout', 'wing', 'ace', 'bomber', 'carrier']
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
