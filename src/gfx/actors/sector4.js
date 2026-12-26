import { art } from '../core/atlas.js';
import { rgba, LIT, WHITE } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { fly, heading, hot, mounted, sail } from './common.js';

const INTERCEPTOR = art('enemies/interceptor');
const LAUNCH = art('enemies/launch');
const LAUNCH_GUN = art('enemies/turret_launch');
const DESTROYER = art('enemies/destroyer');
const CRUISER = art('enemies/cruiser');
const SCAVENGER = art('enemies/scavenger');
const MINE = art('enemies/mine');
const TORPEDO = art('enemies/torpedo');
const STUMP = art('enemies/turret_stump');
const TURRETS = Object.fromEntries(['triple', 'fan', 'flak', 'void', 'broadside'].map(gun => [gun, art('enemies/turret_' + gun)]));
const LOOT = Object.fromEntries(['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb'].map(kind => [kind, art('fx/pickup_' + kind, 'dev/pickup_' + kind)]));

const HULLS = { destroyer: { sprite: DESTROYER, reach: .4 }, cruiser: { sprite: CRUISER, reach: .3 } };
const LAMPS = [[-20, -2], [20, -2]];
const seats = new WeakMap();

actor('interceptor', (e, view) => fly(INTERCEPTOR, INTERCEPTOR.dir(heading(e, view.game)), e, view));
actor('gunboat', (e, view) => {
  const hurt = e.hp < e.maxHp * .5, frame = LAUNCH.at(e.age + e.seed, hurt ? 'damaged' : 'level');
  const at = sail(LAUNCH, frame, e, view), p = view.game.player, [sx, sy] = LAUNCH.point('turret', frame);
  view.sea.surface.sprite(LAUNCH_GUN, LAUNCH_GUN.dir(Math.atan2(p.x - e.x, e.y - p.y)), at.x + sx, at.y + sy, 0, WHITE, hot(e));
  if (hurt && view.fx.random() < view.dt * 9) smoke(view, at.x, at.y);
});
actor('hull', (e, view) => {
  const { sprite, reach } = HULLS[e.hullClass] || HULLS.destroyer, hurt = e.hp < e.maxHp * .5;
  const flash = e.flash > .04 ? rgba(255, 250, 232, Math.min(1, e.flash) * 70) : 0;
  const at = sail(sprite, sprite.at(e.age, hurt ? 'damaged' : 'level'), e, view, { reach, flash });
  stumps(e, at, view);
  if (sprite === CRUISER) searchlights(e, at, view);
  if (hurt && view.fx.random() < view.dt * 14) smoke(view, at.x + view.fx.random(-8, 8), at.y + view.fx.random(-30, 30));
});

function stumps(hull, at, view) {
  let known = seats.get(hull);
  if (!known) seats.set(hull, known = new Map());
  const live = new Set();
  for (const e of view.game.enemies) if (e.parentId === hull.id && !e.dead) { known.set(e.id, e); live.add(e.id); }
  const size = STUMP.tag(hull.hullClass)[0];
  for (const [id, turret] of known) {
    if (live.has(id)) continue;
    const x = at.x + Math.round(turret.ox / 2), y = at.y + Math.round(turret.oy / 2);
    view.sea.surface.sprite(STUMP, size, x, y);
    view.sea.glow.frame(STUMP, STUMP.glow[size], x, y);
    if (view.fx.random() < view.dt * 3) smoke(view, x, y);
  }
}

function searchlights(hull, at, view) {
  LAMPS.forEach(([dx, dy], i) => {
    const side = Math.sign(dx), angle = Math.PI / 2 - side * (1.05 + .45 * Math.sin(hull.age * .8 + i * 2.6));
    const reach = n => [at.x + dx + Math.cos(angle) * n, at.y + dy + Math.sin(angle) * n];
    for (let n = 1; n <= 6; n++) view.light.add(...reach(n * 13), 9 + n * 4, '#cfe8da', .72);
    view.light.add(...reach(104), 42, '#cfe8da', 1);
    view.light.add(at.x + dx, at.y + dy, 14, '#f2f6dc', 1);
  });
}

actor('hullTurret', (e, view) => {
  const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.triple, frame = gun.dir(e.aim + Math.PI / 2);
  const deck = view.sector.sea ? view.sea.surface : view.air;
  deck.sprite(gun, frame, at.x, at.y, view.sector.sea ? 0 : LIT, WHITE, hot(e));
  if (gun.glow) (view.sector.sea ? view.sea.glow : view.air).frame(gun, gun.glow[frame], at.x, at.y);
});
actor('scavenger', (e, view) => {
  const angle = heading(e, view.game);
  if (e.carrying) {
    const loot = LOOT[e.carrying.type] || LOOT.power;
    view.air.whole(loot, loot.at(e.age), view.px(e.x) + Math.round(Math.sin(angle) * 7), view.px(e.y) - Math.round(Math.cos(angle) * 7));
  }
  fly(SCAVENGER, SCAVENGER.dir(angle, e.carrying ? 'closed' : 'dir'), e, view);
});
actor('mine', (e, view) => {
  const armed = e.fuse < 1.2;
  sail(MINE, MINE.at(e.age * (armed ? 3 : 1) + e.seed, armed ? 'armed' : 'level'), e, view, { wake: 0 });
  if (armed && e.fuse % .2 < .1) view.light.add(view.px(e.x), view.px(e.y), 40, '#ff4ad0', 1);
});
actor('torpedoEnemy', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), tail = e.heading + Math.PI, frame = TORPEDO.dir(e.heading + Math.PI / 2);
  if (view.sector.sea) {
    view.sea.under.sprite(TORPEDO, frame, x, y);
    view.sea.splat(x + Math.cos(tail) * 12, y + Math.sin(tail) * 12, 2.4, 2.4, { foam: .55, air: .3, up: .03 });
  } else view.air.sprite(TORPEDO, frame, x, y);
});

export function smoke(view, x, y) { view.fx.play(PUFF, x, y - 4, { sea: true, vx: 10, vy: -16, speed: .7 }); }
const PUFF = art('fx/smoke', 'dev/smoke');

function sink(sprite, seconds, parts) {
  return (e, view, x, y) => {
    view.fx.wreck({ x, y, sea: true, draw(w, v) {
      const k = w.age / seconds, at = Math.round(w.y), length = sprite.h, [first] = sprite.tag('wreck');
      if (k >= 1.25) return false;
      const spread = Math.min(1, k * 2.5);
      parts.forEach(([dx, dy, late], i) => {
        const sunk = (k - late) / (1 - late);
        if (sunk < 1) v.sea.vessel(sprite, first + i, Math.round(w.x + dx * spread), Math.round(w.y + dy * spread), { sunk: Math.max(.02, sunk), wake: 0 });
      });
      const cut = at - length / 2 + length * Math.max(0, 1 - k * 1.45), r = v.fx.random;
      if (v.fx.random() < v.dt * 30) v.sea.splat(w.x + v.fx.random(-sprite.w * .4, sprite.w * .4), cut + v.fx.random(-4, 6), 3, 2.5, { foam: .7, air: .5, up: .1 });
      if (v.fx.random() < v.dt * 16) v.sea.splat(w.x + v.fx.random(-sprite.w * .3, sprite.w * .3), at + v.fx.random(-length * .3, length * .4), 2.5, 2, { foam: .8, air: .8, up: .14 });
      if (v.fx.random() < v.dt * 9) v.sea.splat(w.x + v.fx.random(-6, 6), at + v.fx.random(-length * .25, length * .3), sprite.w * .3, sprite.w * .34, { oil: .16 });
      if (k < .7 && v.fx.random() < v.dt * 10) { smoke(v, w.x + v.fx.random(-5, 5), cut - v.fx.random(4, 18)); v.light.flash(w.x, cut - 8, 40, '#ff8a3c', .2, .7, true); }
      return r !== null;
    } });
  };
}
const launchSinks = sink(LAUNCH, 5, [[0, 0, 0]]);
const destroyerSinks = sink(DESTROYER, 9, [[-4, -9, .16], [2, 0, 0], [5, 9, .08]]);
const cruiserSinks = sink(CRUISER, 11, [[-5, -10, .16], [2, 0, 0], [6, 10, .08]]);
effect('explode', (e, view, x, y) => { if (e.value === 'gunboat' && view.sector.sea) launchSinks(e, view, x, y); });
effect('hullDown', (e, view, x, y) => { if (view.sector.sea) (e.value === 'cruiser' ? cruiserSinks : destroyerSinks)(e, view, x, y); });
