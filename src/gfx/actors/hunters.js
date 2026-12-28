import { art } from '../core/atlas.js';
import { LIT, rgba } from '../core/batch.js';
import { blast, crash, scrap } from '../fx/combat.js';
import { actor, death } from '../registry.js';
import { hot } from './common.js';
import { charge, exhaust, flight, leaning, wound } from './life.js';

const HUNTER = art('enemies/sky_ace'), SOOT = rgba(74, 70, 112), LIFT = 16, REACH = 5;

actor('hunter', (e, view) => {
  if (e.state === 'stalk') return;
  const angle = e.aim + Math.PI / 2, state = flight(e, view, angle), way = HUNTER.dir(angle), frame = leaning(HUNTER, angle, state), x = view.px(e.x), y = view.px(e.y);
  if (view.sector.sea) view.sea.shadow(HUNTER, frame, x, y, LIFT);
  exhaust(view, HUNTER, frame, x, y, way, state.power, e.id);
  view.air.sprite(HUNTER, frame, x, y, LIT, SOOT, hot(e));
  view.light.add(x, y, 30, '#8fd0ff', 0.5);
  view.mounts.set(e.id, { x, y });
  wound(view, e, x, y, angle, REACH, state);
  charge(view, HUNTER, frame, e, x, y, 'cyan');
});

death('hunter', (e, view, x, y) => {
  blast(view, x, y, 1, false, scrap(view));
  if (!view.sector.airless) crash(view, HUNTER, x, y, view.fx.random(-30, 30), 24);
});
