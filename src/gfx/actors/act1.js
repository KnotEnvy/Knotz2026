import { art } from '../core/atlas.js';
import { LIT } from '../core/batch.js';
import { actor } from '../registry.js';
import { coverWithLand } from '../sectors/stage.js';
import { spray } from './boats.js';
import { fly, heading } from './common.js';
import { gunners, tender } from './fittings.js';
import { gunboat } from './gunboat.js';
import { charge, exhaust, flight, leaning, wash, wound } from './life.js';
import { hurried, manner, triumph } from './manners.js';

const squadron = (suffix, ...more) => Object.fromEntries(['scout', 'wing', 'ace', 'carrier', ...more].map(name => [name, art(`enemies/${name}${suffix}`)]));
const RED = squadron('', 'bomber');
const FLEETS = { 2: squadron('_harbour', 'bomber'), 3: squadron('_crown') };
const of = view => FLEETS[view.game.stage] || RED;
const WEAPONS = { scout: 'red', wing: 'amber', ace: 'cyan', bomber: 'rose', carrier: 'amber' };
const SOUTH = 8, WASH = { bomber: [10, 5], carrier: [15, 9] }, CREW = { bomber: gunners, carrier: tender };

function moored(sprite, frame, e, view) {
  const at = { x: view.px(e.x), y: view.px(e.y) };
  view.sea.surface.sprite(sprite, frame, at.x, at.y, LIT);
  coverWithLand(view, at.x - sprite.px, at.y - sprite.py, sprite.w, sprite.h);
  view.mounts.set(e.id, at);
  return at;
}

const turning = (type, height, reach) => (e, view) => {
  const sprite = of(view)[type], angle = heading(e, view.game), state = flight(e, view, angle);
  const rolled = triumph(sprite, e, view, angle), frame = rolled < 0 ? leaning(sprite, angle, state, manner(e, view, angle, state)) : rolled, way = sprite.dir(angle), { wade } = e;
  if (wade && e.age < wade.hidden) return moored(sprite, frame, e, view);
  const rise = wade ? Math.min(1, (e.age - wade.hidden) / (wade.wet - wade.hidden)) : 1, lift = Math.round(height * rise * rise);
  if (rise < 1) spray(view, view.px(e.x), view.px(e.y), angle, 1 - rise);
  const at = fly(sprite, frame, e, view, { lift, under: (x, y) => exhaust(view, sprite, frame, x, y, way, hurried(e, view) ? 2 : state.power, e.id) });
  wound(view, e, at.x, at.y, angle, reach, state);
  charge(view, sprite, frame, e, at.x, at.y, WEAPONS[type]);
  return at;
};
const state = (sprite, e) => sprite.at(e.age, e.hp < e.maxHp * 0.5 ? 'damaged' : 'level');
const heavy = type => (e, view) => {
  const sprite = of(view)[type], frame = state(sprite, e), power = flight(e, view, Math.PI).power;
  const at = fly(sprite, frame, e, view, { lift: 18, under: (x, y) => exhaust(view, sprite, frame, x, y, SOUTH, power, e.id) });
  CREW[type](view, sprite, frame, e, at.x, at.y);
  charge(view, sprite, frame, e, at.x, at.y, WEAPONS[type]);
  wash(view, at.x, at.y, 18, ...WASH[type]);
  return at;
};

actor('scout', turning('scout', 12, 4));
actor('wing', turning('wing', 14, 5));
actor('ace', turning('ace', 15, 5));
actor('bomber', heavy('bomber'));
actor('carrier', heavy('carrier'));
actor('turret', gunboat);
