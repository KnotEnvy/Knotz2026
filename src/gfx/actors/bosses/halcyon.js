import { art } from '../../core/atlas.js';
import { LIT, WHITE } from '../../core/batch.js';
import { actor, actorFor } from '../../registry.js';
import { fly, hot } from '../common.js';

const HULL = art('bosses/halcyon', 244, 140);
const BAYS = art('bosses/halcyon_bays', 244, 140);
const FLOW = art('bosses/halcyon_flow', 244, 140);
const STATES = ['intact', 'hurt', 'ruin'];
const SLOTS = ['west', 'mid', 'east'];
const LIFT = 26;

const slot = e => e.ox < 0 ? 0 : e.ox > 0 ? 2 : 1;

function bays(b, view, at) {
  const { air, light, time } = view, live = [];
  for (const e of view.game.enemies) if (e.parentId === b.id && e.type === 'foundryBay' && !e.dead) live[slot(e)] = e;
  SLOTS.forEach((name, n) => {
    const e = live[n], first = BAYS.tag(name)[0], open = e?.open || 0;
    const frame = first + (!e ? 6 : open >= 1 ? 5 : open > .02 ? 2 + Math.min(2, Math.floor(open * 3)) : b.age > 3.6 && e.launch < 1.1 && time * 7 % 2 < 1.2 ? 1 : 0);
    air.sprite(BAYS, frame, at.x, at.y, LIT, WHITE, e ? hot(e) : 0);
    air.frame(BAYS, BAYS.glow[frame], at.x, at.y);
    if (e && open > .1) light.add(view.px(e.x), view.px(e.y), 30, '#ff8a3a', open * .5);
  });
}

actor('boss:HALCYON', (b, view) => {
  const state = STATES[b.phase - 1], at = fly(HULL, HULL.tag(state)[0], b, view, { lift: LIFT });
  view.mounts.get(b.id).halcyon = true;
  if (b.phase > 1) view.air.frame(FLOW, FLOW.glow[FLOW.tag(state)[0] + Math.floor(view.time * 9) % 4], at.x, at.y);
  bays(b, view, at);
});

const hatch = actorFor('foundryBay');
actor('foundryBay', (e, view) => { if (!view.mounts.get(e.parentId)?.halcyon) hatch(e, view); });
