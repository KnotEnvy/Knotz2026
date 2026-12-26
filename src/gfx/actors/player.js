import { art } from '../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, rgba } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { CYAN } from '../fx/effects.js';

const kit = (name, ...spare) => ({
  craft: art('aircraft/' + name, ...spare),
  flame: art('fx/' + name + '_flame', 'fx/kestrel_flame'),
  muzzle: art('fx/' + name + '_muzzle', 'fx/kestrel_muzzle'),
});
const SHIPS = { kestrel: kit('kestrel'), manta: kit('manta', 55, 49), wraith: kit('wraith', 49, 63) };
const WINGMEN = { kestrel: art('aircraft/escort', 17, 19), manta: art('aircraft/escort_manta', 'aircraft/escort', 19, 17), wraith: art('aircraft/escort_wraith', 'aircraft/escort', 17, 21) };
const ORBITAL = art('aircraft/orbital', 7, 7);
const CORE = art('fx/hit_core', 9, 9);
const SHIELD = { idle: art('fx/shield_idle'), hit: art('fx/shield_hit') }, REFLECT = { idle: art('fx/reflector_idle'), hit: art('fx/reflector_hit') };
const EIGHTHS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const NOZZLES = [['nozzle_l', [-3, 20]], ['nozzle_r', [2, 20]]], GUNS = [['gun_l', [-4, -18]], ['gun_r', [4, -18]]];
const FAN = [...GUNS, ['wing_l', [-15, -17]], ['wing_r', [15, -17]]];

function pose(sprite, p) {
  if (sprite.missing) return 0;
  if (p.roll <= 0) return sprite.bank(p.bank || 0);
  const k = 1 - p.roll / (p.rollTime || .25), left = p.rollX < 0;
  if (!sprite.tags.roll) return sprite.bank(Math.sin(k * Math.PI * 2) * (left ? -1 : 1));
  const [from, to] = sprite.tags.roll, turn = Math.floor(k * (to - from + 1)) % (to - from + 1);
  return left ? (turn ? to + 1 - turn : from) : from + turn;
}

const SPARK = rgba(146, 198, 255), GHOSTS = 5, GHOST_GAP = .035, READY = .09;
const veil = (r, g, b, k) => rgba(r * k, g * k, b * k, 255 * k);
const roll = { ghosts: [], since: 0, live: false, glint: 0 };

function afterimages(craft, frame, p, x, y, view) {
  const { dt, hero, fx } = view, rolling = p.roll > 0;
  if (rolling && (roll.since += dt) >= GHOST_GAP) { roll.since = 0; roll.ghosts.push({ frame, x, y, age: 0 }); if (roll.ghosts.length > GHOSTS) roll.ghosts.shift(); }
  if (!rolling) {
    if (roll.live) { fx.burst(x, y, p.wake > .2 ? 12 : 7, 70, .26, CYAN, { drag: 3 }); roll.since = GHOST_GAP; }
  }
  roll.live = rolling;
  roll.ghosts = roll.ghosts.filter(g => {
    g.age += dt;
    const fade = 1 - g.age / .2;
    if (fade <= 0) return false;
    hero.frame(craft, craft.frames[g.frame], g.x, g.y, SILHOUETTE, veil(...(p.rollCharged ? [156, 246, 236] : [66, 134, 236]), Math.ceil(fade * 3) / 3 * .6));
    return true;
  });
  if (p.wake >= .5 && !rolling && fx.random() < dt * (14 + p.wake * 16)) fx.particle(x + (fx.random() < .5 ? -1 : 1) * fx.random(9, 15), y + fx.random(2, 9), 0, 46, .3, CYAN);
}

actor('player', (p, view) => {
  const { hero, sea, over, time, sector } = view, x = view.px(p.x), y = view.px(p.y), { craft, flame, muzzle } = SHIPS[p.shipId], wingman = WINGMEN[p.shipId];
  const blink = p.invuln > 0 && p.roll <= 0 && Math.floor(time * 15) % 2 === 0, frame = pose(craft, p);
  if (sector.sea) sea.shadow(craft, frame, x, y, 20);
  view.sky?.pass(craft, frame, p, x, y, 20);
  afterimages(craft, frame, p, x, y, view);
  roll.glint = Math.max(0, roll.glint - view.dt);
  const throttle = p.vy < -40 ? 1 : p.vy > 40 ? -3 : 0;
  for (const [name, spare] of NOZZLES) {
    const [dx, dy] = craft.point(name, frame) || spare;
    hero.whole(flame, flame.at(time + dx), x + dx, y + dy + throttle);
  }
  for (const [i, slot] of p.escortSlots.entries()) {
    const ex = x + Math.round((slot.x - p.x) / 2), ey = y + Math.round((slot.y - p.y) / 2), lean = wingman.missing ? 0 : wingman.bank(p.bank || 0);
    if (sector.sea) sea.shadow(wingman, lean, ex, ey, 18);
    view.sky?.shadow(wingman, lean, ex, ey, 18);
    hero.sprite(wingman, lean, ex, ey, LIT, p.empTime > 0 ? 0xff808080 : WHITE);
    const [dx, dy] = wingman.point('nozzle', lean) || [0, 8];
    if (!(p.empTime > 0)) hero.whole(SHIPS.kestrel.flame, SHIPS.kestrel.flame.at(time + i * .07), ex + dx, ey + dy);
  }
  const heft = view.game._heft(), kick = p.firePulse > .7 && !view.reduced && p.roll <= 0 ? Math.min(2, heft) : 0;
  hero.sprite(craft, frame, x, y + kick, LIT, WHITE, p.roll > 0 ? rgba(156, 246, 236, 110) : roll.glint > 0 && !view.reduced ? rgba(230, 246, 255, 190) : blink ? rgba(255, 255, 255, 150) : 0);
  if (craft.glow) hero.frame(craft, craft.glow[frame], x, y + kick);
  if (p.firePulse > .4 && p.roll <= 0) for (const [name, spare] of p.shipId === 'kestrel' && p.level > 4 ? FAN : GUNS) {
    const [dx, dy] = craft.point(name, frame) || spare;
    hero.whole(muzzle, p.firePulse > .7 ? 0 : 1, x + dx, y + dy);
    if (heft > 1 && p.firePulse > .7) for (const side of [-1, 1]) hero.rect(x + dx + side * 4 - (side < 0 ? heft - 1 : 0), y + dy, heft, 1, SPARK);
  }
  for (const o of p.orbitals) hero.sprite(ORBITAL, 0, view.px(o.x), view.px(o.y), 0, o.cool > 0 ? 0xff707070 : WHITE);
  if (p.shield > 0) hero.whole(SHIELD.idle, SHIELD.idle.at(time), x, y);
  if (p.reflector > 0 && (p.reflector > 1.5 || time % .2 < .1)) hero.whole(REFLECT.idle, REFLECT.idle.at(time + .2), x, y);
  if (!p.focus && !view.showHitbox) return;
  if (!CORE.missing) { over.whole(CORE, CORE.at(time), x, y); return; }
  over.rect(x - 2, y - 2, 4, 4, WHITE);
  over.rect(x - 1, y - 1, 2, 2, rgba(255, 59, 78));
});

effect('rollReady', () => { roll.glint = READY; });
const eighth = (dx, dy) => EIGHTHS[(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8];
effect(['shieldHit', 'shieldBreak'], (e, view, x, y) => {
  const p = view.game.player, side = eighth(e.x - p.x || 0, e.y - p.y || -1);
  if (e.type === 'shieldBreak') for (const tag of EIGHTHS) view.fx.play(SHIELD.hit, 0, 0, { tag, layer: 'hero', follow: p, delay: view.fx.random(.08) });
  else view.fx.play(SHIELD.hit, 0, 0, { tag: side, layer: 'hero', follow: p });
});
effect('reflect', (e, view) => {
  const n = Math.min(3, e.value || 1), first = Math.floor(view.fx.random(8));
  for (let i = 0; i < n; i++) view.fx.play(REFLECT.hit, 0, 0, { tag: EIGHTHS[(first + i * 3) % 8], layer: 'hero', follow: view.game.player });
});
