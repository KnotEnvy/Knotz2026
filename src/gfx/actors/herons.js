import { art } from '../core/atlas.js';
import { blast, crash, scrap } from '../fx/combat.js';
import { GOLD } from '../fx/effects.js';
import { actor, death, effect } from '../registry.js';
import { fly, heading } from './common.js';
import { charge, exhaust, flight, leaning, wound } from './life.js';

const HERONS = [null, art('enemies/heron'), art('enemies/heron_harbour'), art('enemies/heron_crown'), art('enemies/heron_monsoon'), art('enemies/heron_forge'), art('enemies/heron_mirror')];
const LIFT = 15, REACH = 5;

actor('heron', (e, view) => {
  const sprite = HERONS[view.game.stage], angle = heading(e, view.game), state = flight(e, view, angle), frame = leaning(sprite, angle, state), way = sprite.dir(angle);
  const at = fly(sprite, frame, e, view, { lift: LIFT, under: (x, y) => exhaust(view, sprite, frame, x, y, way, state.power, e.id) });
  wound(view, e, at.x, at.y, angle, REACH, state);
  charge(view, sprite, frame, e, at.x, at.y, 'amber');
  return at;
});

death('heron', (e, view, x, y) => {
  blast(view, x, y, view.sector.airless ? 1 : 0, false, scrap(view));
  if (!view.sector.airless) crash(view, HERONS[view.game.stage], x, y, view.fx.random(-30, 30), 24);
});

effect('flightWiped', (e, view, x, y) => {
  view.fx.burst(x, y, 14, 120, 0.7, GOLD, { drag: 2 });
  view.light.flash(x, y, 90, '#ffe08a', 0.4, 1);
});
