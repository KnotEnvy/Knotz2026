import { art, arts } from '../core/atlas.js';
import { FLIP, WHITE } from '../core/batch.js';
import { TUBES } from '../../sim/sector4.js';
import { actor, death, effect } from '../registry.js';
import { blast, lid } from '../fx/combat.js';
import { overboard } from '../fx/survivors.js';
import { fly, heading, hot, lost, mounted, put, sail, watch } from './common.js';
import { company, greed } from './fittings.js';
import { charge, exhaust, firing, flight, leaning, wash, wound } from './life.js';
import { manner } from './manners.js';
import { pickup } from './pickups.js';

const INTERCEPTOR = art('enemies/interceptor');
const INTERCEPTORS = { 5: art('enemies/foundry_interceptor'), 6: art('enemies/mirror_scout') };
const DESTROYER = art('enemies/destroyer');
const CRUISER = art('enemies/cruiser');
const SCAVENGER = art('enemies/scavenger');
const MINE = art('enemies/mine');
const TORPEDO = art('enemies/torpedo'), FLARE = art('fx/gun_glint');
const PUFF = art('fx/smoke');
const STUMP = art('enemies/turret_stump');
const ARC = art('fx/watch_arc');
const TURRETS = arts('enemies/turret_', ['triple', 'fan', 'flak', 'void', 'broadside']);

const HULLS = { destroyer: { sprite: DESTROYER, reach: 0.4 }, cruiser: { sprite: CRUISER, reach: 0.3 } };
const LAMPS = [[-20, -2], [20, -2]];
const GRIPS = [['left', 'dir', 'right'], ['closed_left', 'closed', 'closed_right']];

actor('interceptor', (e, view) => {
  const sprite = INTERCEPTORS[view.game.stage] || INTERCEPTOR, angle = heading(e, view.game), state = flight(e, view, angle);
  const frame = leaning(sprite, angle, state, manner(e, view, angle, state)), way = sprite.dir(angle);
  const at = fly(sprite, frame, e, view, { under: (x, y) => exhaust(view, sprite, frame, x, y, way, state.power, e.id) });
  wound(view, e, at.x, at.y, angle, 4, state);
  charge(view, sprite, frame, e, at.x, at.y, 'red');
  if (e.burstLeft > 0) firing(view, sprite, frame, at.x, at.y, 'red');
});
actor('hull', (e, view) => {
  const { sprite, reach } = HULLS[e.hullClass] || HULLS.destroyer, hurt = e.hp < e.maxHp * 0.5;
  const at = sail(sprite, sprite.at(e.age, hurt ? 'damaged' : 'level'), e, view, { reach });
  company(view, sprite, sprite === CRUISER ? 'cruiser' : 'destroyer', e, at.x, at.y);
  stumps(e, at, view);
  if (sprite === CRUISER) searchlights(e, at, view);
  tubes(e, at, view);
  if (hurt && view.fx.random() < view.dt * 14) smoke(view, at.x + view.fx.random(-8, 8), at.y + view.fx.random(-30, 30));
});

function stumps(hull, at, view) {
  const size = STUMP.tag(hull.hullClass)[0];
  for (const { x, y } of lost(hull, at, view.game)) {
    view.sea.surface.sprite(STUMP, size, x, y);
    if (view.fx.random() < view.dt * 3) smoke(view, x, y);
  }
}

function tubes(hull, at, view) {
  const left = hull.torpedoAt - hull.age;
  if (left <= 0 || left >= TUBES.opens) return;
  const step = Math.min(2, Math.floor((1 - left / TUBES.opens) * 4)), y = at.y + Math.round((hull.h * TUBES.down) / 2);
  for (const side of [-1, 1]) {
    view.over.sprite(FLARE, step, at.x + (side * TUBES.across) / 2, y, side > 0 ? FLIP : 0);
    view.light.add(at.x + (side * TUBES.across) / 2, y, 16 + step * 6, '#ff8a3c', 0.8);
  }
}

function searchlights(hull, at, view) {
  LAMPS.forEach(([dx, dy], i) => {
    const side = Math.sign(dx), angle = Math.PI / 2 - side * (1.05 + 0.45 * Math.sin(hull.age * 0.8 + i * 2.6));
    const reach = n => [at.x + dx + Math.cos(angle) * n, at.y + dy + Math.sin(angle) * n];
    for (let n = 1; n <= 6; n++) view.light.add(...reach(n * 13), 9 + n * 4, '#cfe8da', 0.72);
    view.light.add(...reach(104), 42, '#cfe8da', 1);
    view.light.add(at.x + dx, at.y + dy, 14, '#f2f6dc', 1);
  });
}

actor('hullTurret', (e, view) => {
  const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.triple, frame = gun.dir(e.aim + Math.PI / 2);
  if (!view.sector.sea) {
    put(view.air, gun, frame, at.x, at.y, hot(e));
    watch(view, at.x, at.y, { seed: e.id, large: true, lead: e.fireAt - e.age });
    return;
  }
  view.sea.surface.sprite(gun, frame, at.x, at.y, 0, WHITE, hot(e));
  view.sea.glow.frame(gun, gun.glow[frame], at.x, at.y);
  if (e.parentId === view.game.boss?.id && ARC.length) view.sea.glow.sprite(ARC, ARC.at(view.time + e.id * 0.21, 'turn'), at.x, at.y);
  watch(view, at.x, at.y, { seed: e.id, large: true, lead: e.fireAt - e.age, layer: view.sea.glow });
});
actor('scavenger', (e, view) => {
  const angle = heading(e, view.game);
  if (e.carrying) {
    const loot = pickup(e.carrying.type);
    view.air.whole(loot, loot.at(e.age), view.px(e.x) + Math.round(Math.sin(angle) * 7), view.px(e.y) - Math.round(Math.cos(angle) * 7));
  }
  const state = flight(e, view, angle), way = SCAVENGER.dir(angle), open = SCAVENGER.tag(GRIPS[0][state.lean + 1])[0] + way;
  const snaps = greed(view, SCAVENGER, open, e, view.px(e.x), view.px(e.y)), frame = e.carrying || snaps ? SCAVENGER.tag(GRIPS[1][state.lean + 1])[0] + way : open;
  const at = fly(SCAVENGER, frame, e, view, { under: (x, y) => exhaust(view, SCAVENGER, frame, x, y, way, state.power, e.id) });
  charge(view, SCAVENGER, frame, e, at.x, at.y, 'rose');
  wash(view, at.x, at.y, 14, 3, 12);
});
actor('mine', (e, view) => {
  const armed = e.fuse < 1.2;
  sail(MINE, MINE.at(e.age * (armed ? 3 : 1) + e.seed, armed ? 'armed' : 'level'), e, view, { wake: 0 });
  if (armed && e.fuse % 0.2 < 0.1) view.light.add(view.px(e.x), view.px(e.y), 40, '#ff4ad0', 1);
});
actor('torpedoEnemy', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), tail = e.heading + Math.PI, frame = TORPEDO.dir(e.heading + Math.PI / 2);
  if (view.sector.sea) {
    const up = !e.phasing, size = up ? 4.6 : 2.4;
    (up ? view.bullets : view.sea.under).sprite(TORPEDO, frame, x, y);
    view.sea.splat(x + Math.cos(tail) * 12, y + Math.sin(tail) * 12, size, size, { foam: up ? 0.9 : 0.55, air: 0.3, up: up ? 0.1 : 0.03 });
    if (up) view.light.add(x - Math.cos(tail) * 9, y - Math.sin(tail) * 9, 15, '#ff5a48', 0.55 + 0.45 * Math.sin(e.age * 22));
    if (up && e.deep && e.age - e.deep < view.dt) view.fx.ring(x, y, { from: 4, to: 18, life: 0.5, foam: 0.7, up: 0.12 });
  } else view.air.sprite(TORPEDO, frame, x, y);
});

const smoke = (view, x, y) => view.fx.play(PUFF, x, y - 4, { sea: true, vx: 10, vy: -16, speed: 0.7 });

function sink(sprite, seconds, parts) {
  return (view, x, y) => {
    view.fx.wreck({
      x,
      y,
      sea: true,
      draw(w, v) {
        const k = w.age / seconds, at = Math.round(w.y), length = sprite.h, [first] = sprite.tag('wreck');
        if (k >= 1.25) return false;
        const spread = Math.min(1, k * 2.5);
        parts.forEach(([dx, dy, late], i) => {
          const sunk = (k - late) / (1 - late);
          if (sunk < 1)
            v.sea.vessel(sprite, first + i, Math.round(w.x + dx * spread), Math.round(w.y + dy * spread), { sunk: Math.max(0.02, sunk), wake: 0 });
        });
        const cut = at - length / 2 + length * Math.max(0, 1 - k * 1.45);
        if (v.fx.random() < v.dt * 30)
          v.sea.splat(w.x + v.fx.random(-sprite.w * 0.4, sprite.w * 0.4), cut + v.fx.random(-4, 6), 3, 2.5, { foam: 0.7, air: 0.5, up: 0.1 });
        if (v.fx.random() < v.dt * 16)
          v.sea.splat(w.x + v.fx.random(-sprite.w * 0.3, sprite.w * 0.3), at + v.fx.random(-length * 0.3, length * 0.4), 2.5, 2, {
            foam: 0.8,
            air: 0.8,
            up: 0.14,
          });
        if (v.fx.random() < v.dt * 9)
          v.sea.splat(w.x + v.fx.random(-6, 6), at + v.fx.random(-length * 0.25, length * 0.3), sprite.w * 0.3, sprite.w * 0.34, { oil: 0.16 });
        if (k < 0.7 && v.fx.random() < v.dt * 10) {
          smoke(v, w.x + v.fx.random(-5, 5), cut - v.fx.random(4, 18));
          v.light.flash(w.x, cut - 8, 40, '#ff8a3c', 0.2, 0.7, true);
        }
        return true;
      },
    });
  };
}
const destroyerSinks = sink(DESTROYER, 9, [[-4, -9, 0.05], [2, 0, 0], [5, 9, 0.3]]);
const cruiserSinks = sink(CRUISER, 11, [[-5, -10, 0.05], [2, 0, 0], [6, 10, 0.3]]);
const ABANDON = { destroyer: [[-1, -30, 3, 0.5], [1, 6, 3, 1.3], [-1, 34, 2, 2.2]], cruiser: [[-1, -44, 3, 0.5], [1, -8, 3, 1.2], [-1, 20, 3, 2], [1, 50, 2, 2.9]] };
effect('hullDown', (e, view, x, y) => {
  if (!view.sector.sea) return;
  (e.value === 'cruiser' ? cruiserSinks : destroyerSinks)(view, x, y);
  for (const [side, dy, hands, wait] of ABANDON[e.value] || ABANDON.destroyer) overboard(view, x + side * (e.value === 'cruiser' ? 12 : 8), y + dy, hands, 8, wait);
});

death('hullTurret', (e, view, x, y) => {
  const gun = TURRETS[e.gun] || TURRETS.triple, afloat = !!view.sector.sea;
  blast(view, x, y, 0, afloat, 'steel');
  if (afloat && gun.frames[0]?.page >= 0) lid(view, gun, x, y, e.side || 1);
});
