import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { fly, heading, hot, mounted, sail } from './common.js';

const INTERCEPTOR = art('enemies/interceptor', 'dev/scout');
const GUNBOAT = { ahead: art('enemies/gunboat', 'dev/gunboat'), astern: art('enemies/gunboat_north', 'dev/gunboat') };
const DECK_GUN = art('enemies/deck_turret', 'dev/turret');
const DESTROYER = art('enemies/destroyer', 'dev/destroyer');
const CRUISER = art('enemies/cruiser', 60, 174);
const SCAVENGER = art('enemies/scavenger', 24, 22);
const MINE = art('enemies/mine', 14, 14);
const TORPEDO = art('enemies/torpedo', 8, 20);
const TURRETS = Object.fromEntries(['triple', 'fan', 'flak', 'void', 'broadside'].map(gun => [gun, art('enemies/turret_' + gun, 'enemies/deck_turret', 'dev/turret')]));

let course = 'astern';

actor('interceptor', (e, view) => fly(INTERCEPTOR, INTERCEPTOR.dir(heading(e, view.game)), e, view));
actor('gunboat', (e, view) => {
  course = (e.vy || 0) / 2 > view.sector.pace ? 'ahead' : 'astern';
  const sprite = GUNBOAT[course], at = sail(sprite, 0, e, view), p = view.game.player, seat = sprite.point('turret') || [0, 10];
  view.sea.surface.sprite(DECK_GUN, DECK_GUN.dir(Math.atan2(p.x - e.x, e.y - p.y)), at.x + seat[0], at.y + seat[1], 0, WHITE, hot(e));
  if (e.hp < e.maxHp * .5 && view.fx.random() < view.dt * 9) smoke(view, at.x, at.y);
});
actor('hull', (e, view) => {
  const at = sail(e.hullClass === 'cruiser' ? CRUISER : DESTROYER, 0, e, view);
  if (e.hp < e.maxHp * .5 && view.fx.random() < view.dt * 14) smoke(view, at.x + view.fx.random(-8, 8), at.y + view.fx.random(-30, 30));
});
actor('hullTurret', (e, view) => {
  const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.triple, frame = gun.dir(e.aim + Math.PI / 2);
  const deck = view.sector.sea ? view.sea.surface : view.air;
  deck.sprite(gun, frame, at.x, at.y, view.sector.sea ? 0 : LIT, WHITE, hot(e));
  if (gun.glow) (view.sector.sea ? view.sea.glow : view.air).frame(gun, gun.glow[frame], at.x, at.y);
});
actor('scavenger', (e, view) => fly(SCAVENGER, 0, e, view));
actor('mine', (e, view) => { sail(MINE, 0, e, view, { wake: 0 }); if (e.fuse < 1.2 && e.fuse % .2 < .1) view.light.add(view.px(e.x), view.px(e.y), 40, '#ff4ad0', 1); });
actor('torpedoEnemy', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), tail = e.heading + Math.PI;
  if (view.sector.sea) {
    view.sea.under.sprite(TORPEDO, TORPEDO.length >= 16 ? TORPEDO.dir(e.heading + Math.PI / 2) : 0, x, y);
    view.sea.splat(x + Math.cos(tail) * 9, y + Math.sin(tail) * 9, 2.4, 2.4, { foam: .55, air: .3, up: .03 });
  } else view.air.sprite(TORPEDO, 0, x, y);
});

export function smoke(view, x, y) { view.fx.play(PUFF, x, y - 4, { sea: true, vx: 10, vy: -16, speed: .7 }); }
const PUFF = art('fx/smoke', 'dev/smoke');

function sink(sprite, seconds) {
  return (e, view, x, y) => {
    view.fx.wreck({ x, y, sea: true, draw(w, v) {
      const k = w.age / seconds, length = sprite.h, at = Math.round(w.y);
      if (k >= 1.25) return false;
      if (k < 1) v.sea.vessel(sprite, 0, Math.round(w.x), at, { sunk: Math.max(.02, k) });
      const cut = at - length / 2 + length * Math.max(0, 1 - k * 1.45), r = v.fx.random;
      if (v.fx.random() < v.dt * 30) v.sea.splat(w.x + v.fx.random(-sprite.w * .4, sprite.w * .4), cut + v.fx.random(-4, 6), 3, 2.5, { foam: .7, air: .5, up: .1 });
      if (v.fx.random() < v.dt * 16) v.sea.splat(w.x + v.fx.random(-sprite.w * .3, sprite.w * .3), at + v.fx.random(-length * .3, length * .4), 2.5, 2, { foam: .8, air: .8, up: .14 });
      if (v.fx.random() < v.dt * 9) v.sea.splat(w.x + v.fx.random(-6, 6), at + v.fx.random(-length * .25, length * .3), sprite.w * .3, sprite.w * .34, { oil: .16 });
      if (k < .7 && v.fx.random() < v.dt * 10) { smoke(v, w.x + v.fx.random(-5, 5), cut - v.fx.random(4, 18)); v.light.flash(w.x, cut - 8, 40, '#ff8a3c', .2, .7, true); }
      return r !== null;
    } });
  };
}
const gunboatSinks = { ahead: sink(GUNBOAT.ahead, 5), astern: sink(GUNBOAT.astern, 5) }, destroyerSinks = sink(DESTROYER, 9), cruiserSinks = sink(CRUISER, 11);
effect('explode', (e, view, x, y) => { if (e.value === 'gunboat' && view.sector.sea) gunboatSinks[course](e, view, x, y); });
effect('hullDown', (e, view, x, y) => { if (view.sector.sea) (e.value === 'cruiser' ? cruiserSinks : destroyerSinks)(e, view, x, y); });
