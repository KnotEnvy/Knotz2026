import { art } from '../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, rgba } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { CYAN } from '../fx/effects.js';

const kit = (name, wingman) => ({
  craft: art('aircraft/' + name),
  wingman: art('aircraft/' + wingman),
  flame: art('fx/' + name + '_flame'),
  muzzle: art('fx/' + name + '_muzzle'),
  shield: art('aircraft/' + name + '_shield'),
  mirror: art('aircraft/' + name + '_mirror'),
});
const SHIPS = { kestrel: kit('kestrel', 'escort'), manta: kit('manta', 'escort_manta'), wraith: kit('wraith', 'escort_wraith') };
const ORBITAL = art('aircraft/orbital');
const CORE = art('fx/hit_core');
const SHIELD = art('fx/shield_hit'), REFLECT = art('fx/reflector_hit'), GLINT = art('fx/ward_glint');
const EIGHTHS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const NOZZLES = ['nozzle_l', 'nozzle_r'], GUNS = ['gun_l', 'gun_r'], FAN = [...GUNS, 'wing_l', 'wing_r'];

function pose(sprite, p) {
  if (p.roll <= 0) return sprite.bank(p.bank || 0);
  const k = 1 - p.roll / (p.rollTime || 0.25), left = p.rollX < 0;
  const [from, to] = sprite.tags.roll, turn = Math.floor(k * (to - from + 1)) % (to - from + 1);
  return left ? (turn ? to + 1 - turn : from) : from + turn;
}

const ARC = rgba(238, 170, 255), CORE_ARC = rgba(255, 250, 230), BLINK = rgba(255, 255, 255, 150);
const SPARK = rgba(146, 198, 255), GHOSTS = 5, GHOST_GAP = 0.035, READY = 0.09;
const veil = (r, g, b, k) => rgba(r * k, g * k, b * k, 255 * k);
const roll = { ghosts: [], since: 0, live: false, glint: 0 };
const wards = { shield: 0, mirror: 0 }, STRUCK = 0.1, REST = 0, WORN = 1, FLASH = 2, SWEEP = 8, STATIONS = 6;

function afterimages(craft, frame, p, x, y, view) {
  const { dt, hero, fx } = view, rolling = p.roll > 0;
  if (rolling && (roll.since += dt) >= GHOST_GAP) {
    roll.since = 0;
    roll.ghosts.push({ frame, x, y, age: 0 });
    if (roll.ghosts.length > GHOSTS) roll.ghosts.shift();
  }
  if (!rolling) {
    if (roll.live) {
      fx.burst(x, y, p.wake > 0.2 ? 12 : 7, 70, 0.26, CYAN, { drag: 3 });
      roll.since = GHOST_GAP;
    }
  }
  roll.live = rolling;
  roll.ghosts = roll.ghosts.filter(g => {
    g.age += dt;
    const fade = 1 - g.age / 0.2;
    if (fade <= 0) return false;
    hero.frame(
      craft,
      craft.frames[g.frame],
      g.x,
      g.y,
      SILHOUETTE,
      veil(...(p.rollCharged ? [156, 246, 236] : [66, 134, 236]), (Math.ceil(fade * 3) / 3) * 0.6),
    );
    return true;
  });
  if (p.wake >= 0.5 && !rolling && fx.random() < dt * (14 + p.wake * 16))
    fx.particle(x + (fx.random() < 0.5 ? -1 : 1) * fx.random(9, 15), y + fx.random(2, 9), 0, 46, 0.3, CYAN);
}

function arcs(layer, x, y, time, i) {
  const beat = Math.floor(time * 14) + i * 5, flip = beat & 1 ? -1 : 1;
  if (beat % 4 === 3) return;
  let ax = x - 6 * flip, ay = y - 3 + (beat % 3);
  for (const [dx, dy] of beat % 3 ? [[3, -2], [3, 3], [3, -2], [2, 2]] : [[2, 3], [4, -4], [3, 3]]) {
    const w = Math.abs(dx);
    layer.rect(flip > 0 ? ax : ax - w, ay, w, 1, ARC);
    ax += dx * flip;
    layer.rect(ax, Math.min(ay, ay + dy), 1, Math.abs(dy) + 1, beat % 2 ? CORE_ARC : ARC);
    ay += dy;
  }
}

function glint(hero, sprite, index, step, tag, size, x, y) {
  const [dx, dy] = sprite.point('g' + step, index);
  hero.whole(GLINT, GLINT.tag(tag)[0] + size, x + dx, y + dy);
}

function shielded(p, sprite, bank, { hero, time, reduced }, x, y) {
  const last = p.shield === 1, beat = time % 1.6;
  const state = wards.shield > 0 || (last && !reduced && beat < 0.07) ? FLASH : last ? WORN : REST, index = bank * 3 + state;
  hero.whole(sprite, index, x, y);
  if (last || reduced || state === FLASH) return;
  const step = Math.floor(beat / 0.08);
  if (step < STATIONS) glint(hero, sprite, index, step, 'shield', 1, x, y);
  if (step > 0 && step <= STATIONS) glint(hero, sprite, index, step - 1, 'shield', 2, x, y);
}

function mirrored(p, sprite, bank, { hero, time, reduced }, x, y) {
  const first = bank * (SWEEP + 1), ending = p.reflector < 1.5, beat = time % (ending ? 0.3 : 0.84);
  if (wards.mirror > 0 || (ending && !reduced && beat < 0.06)) return hero.whole(sprite, first + SWEEP, x, y);
  if (reduced) return hero.whole(sprite, first + 3, x, y);
  const step = Math.floor(beat / (ending ? 0.03 : 0.06));
  if (step < SWEEP) return hero.whole(sprite, first + step, x, y);
  for (const side of [0, 3]) glint(hero, sprite, first, side + Math.min(2, step - SWEEP), 'mirror', step - SWEEP < 3 ? 1 : 2, x, y);
}

actor('player', (p, view) => {
  const { hero, sea, over, time, sector } = view, x = view.px(p.x), y = view.px(p.y),
    { craft, wingman, flame, muzzle } = SHIPS[p.shipId];
  const blink = p.invuln > 0 && p.roll <= 0 && Math.floor(time * 15) % 2 === 0, frame = pose(craft, p);
  if (sector.sea) sea.shadow(craft, frame, x, y, 20);
  view.sky?.pass(craft, frame, p, x, y, 20);
  afterimages(craft, frame, p, x, y, view);
  roll.glint = Math.max(0, roll.glint - view.dt);
  const throttle = p.vy < -40 ? 1 : p.vy > 40 ? -3 : 0;
  for (const name of NOZZLES) {
    const [dx, dy] = craft.point(name, frame);
    hero.whole(flame, flame.at(time + dx), x + dx, y + dy + throttle);
  }
  for (const [i, slot] of p.escortSlots.entries()) {
    const ex = x + Math.round((slot.x - p.x) / 2), ey = y + Math.round((slot.y - p.y) / 2), lean = wingman.bank(p.bank || 0);
    if (sector.sea) sea.shadow(wingman, lean, ex, ey, 18);
    view.sky?.shadow(wingman, lean, ex, ey, 18);
    hero.sprite(wingman, lean, ex, ey, LIT, WHITE, blink ? BLINK : 0);
    if (p.empTime > 0) arcs(hero, ex, ey, time, i);
    const [dx, dy] = wingman.point('nozzle', lean);
    if (!(p.empTime > 0)) hero.whole(SHIPS.kestrel.flame, SHIPS.kestrel.flame.at(time + i * 0.07), ex + dx, ey + dy);
  }
  const heft = view.game._heft(), kick = p.firePulse > 0.7 && !view.reduced && p.roll <= 0 ? Math.min(2, heft) : 0;
  hero.sprite(
    craft,
    frame,
    x,
    y + kick,
    LIT,
    WHITE,
    p.roll > 0 ? rgba(156, 246, 236, 110) : roll.glint > 0 && !view.reduced ? rgba(230, 246, 255, 190) : blink ? BLINK : 0,
  );
  hero.frame(craft, craft.glow[frame], x, y + kick);
  if (p.firePulse > 0.4 && p.roll <= 0)
    for (const name of p.shipId === 'kestrel' && p.level > 4 ? FAN : GUNS) {
      const [dx, dy] = craft.point(name, frame);
      hero.whole(muzzle, p.firePulse > 0.7 ? 0 : 1, x + dx, y + dy);
      if (heft > 1 && p.firePulse > 0.7) for (const side of [-1, 1]) hero.rect(x + dx + side * 4 - (side < 0 ? heft - 1 : 0), y + dy, heft, 1, SPARK);
    }
  for (const o of p.orbitals) hero.sprite(ORBITAL, 0, view.px(o.x), view.px(o.y), 0, o.cool > 0 ? 0xff707070 : WHITE);
  for (const kind in wards) wards[kind] = Math.max(0, wards[kind] - view.dt);
  if (p.roll <= 0) {
    if (p.shield > 0) shielded(p, SHIPS[p.shipId].shield, frame, view, x, y + kick);
    if (p.reflector > 0) mirrored(p, SHIPS[p.shipId].mirror, frame, view, x, y + kick);
  }
  if (p.focus || view.showHitbox) over.whole(CORE, CORE.at(time), x, y);
});

effect(['shieldUp', 'shieldRestore', 'shieldHit'], () => {
  wards.shield = STRUCK;
});
effect(['reflectorUp', 'reflect'], () => {
  wards.mirror = STRUCK;
});
effect('rollReady', () => {
  roll.glint = READY;
});
const eighth = (dx, dy) => EIGHTHS[(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8];
effect(['shieldHit', 'shieldBreak'], (e, view, x, y) => {
  const p = view.game.player, side = eighth(e.x - p.x || 0, e.y - p.y || -1);
  if (e.type === 'shieldBreak')
    for (const [i, tag] of ['n', 'se', 'sw'].entries()) view.fx.play(SHIELD, 0, 0, { tag, layer: 'hero', follow: p, delay: i * 0.05 });
  else view.fx.play(SHIELD, 0, 0, { tag: side, layer: 'hero', follow: p });
});
effect('reflect', (e, view) => {
  const n = Math.min(3, e.value || 1), first = Math.floor(view.fx.random(8));
  for (let i = 0; i < n; i++) view.fx.play(REFLECT, 0, 0, { tag: EIGHTHS[(first + i * 3) % 8], layer: 'hero', follow: view.game.player });
});
