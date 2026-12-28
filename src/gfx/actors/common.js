import { art } from '../core/atlas.js';
import { LIT, WHITE, struck, strikes } from '../core/batch.js';
import { octant } from '../core/math.js';

const WATCH = art('fx/watch'), BREATH = [0, 0, 0, 0, 1, 2, 2, 1], SOON = 0.22;

const pulses = new WeakMap();
const FLASH = { small: { every: 0.16, lasts: 0.06, light: 0.7 }, big: { every: 0.34, lasts: 0.03, light: 0.8 } };
const large = e => !!e.w || e.r >= 25;

export function hot(e) {
  const kind = large(e) ? FLASH.big : FLASH.small, age = e.age || 0;
  let pulse = pulses.get(e);
  if (!pulse) pulses.set(e, (pulse = { at: -9, turned: 0 }));
  if (e.phaseStart > 0 && age - e.phaseStart < 0.14) {
    if (pulse.turned !== e.phaseStart) {
      pulse.turned = e.phaseStart;
      strikes.add(e.x / 2, e.y / 2, 64, 0.14);
    }
    return struck(1);
  }
  if (!(e.flash > 0.04)) return 0;
  if (age < pulse.at || age - pulse.at >= kind.every) {
    pulse.at = age;
    pulse.power = e.flash > 0.85 ? 1 : kind.light;
  }
  return age - pulse.at < kind.lasts ? struck(pulse.power) : 0;
}

const looks = new Map();
export function lastLook(x, y, time) {
  let found = null, near = 14;
  for (const [id, look] of looks) {
    if (time - look.time > 0.25 || time < look.time) {
      looks.delete(id);
      continue;
    }
    const d = Math.hypot(look.x - x, look.y - y);
    if (d < near) {
      near = d;
      found = id;
    }
  }
  const look = looks.get(found);
  looks.delete(found);
  return look;
}

export function heading(e, game) {
  let vx = e.vx || 0;
  const vy = e.vy || 0;
  if (game.stage < 4) vx += (e.age > e.turnAt ? e.turnVx : 0) + e.amp * e.freq * Math.cos(e.age * e.freq + e.phase);
  return Math.atan2(vx, -vy);
}

export function put(layer, sprite, frame, x, y, flash = 0, flags = LIT) {
  layer.sprite(sprite, frame, x, y, flags, WHITE, flash);
  if (sprite.glow) layer.frame(sprite, sprite.glow[frame], x, y);
}

export function fly(sprite, frame, e, view, { lift = 14, under = null } = {}) {
  const x = view.px(e.x), heat = hot(e), y = view.px(e.y) - (heat && !large(e) ? 1 : 0);
  if (view.sector.sea) view.sea.shadow(sprite, frame, x, y, lift);
  view.sky?.pass(sprite, frame, e, x, y, lift, LIT);
  under?.(x, y);
  put(view.air, sprite, frame, x, y, heat);
  view.mounts.set(e.id, { x, y });
  looks.set(e.id, { sprite, frame, x, y, time: view.time, id: e.id });
  return { x, y };
}

export function sail(sprite, frame, e, view, options = {}) {
  const x = view.px(e.x), y = view.px(e.y);
  const bob = view.sea.vessel(sprite, frame, x, y, {
    vx: (e.vx || 0) / 2 + view.flow.across,
    vy: (e.vy || 0) / 2 - view.flow.ahead,
    flash: hot(e),
    ...options,
  });
  const at = { x: x + bob.x, y: y + bob.y };
  view.mounts.set(e.id, at);
  return at;
}

export function mounted(e, view) {
  const parent = view.mounts.get(e.parentId);
  return parent ? { x: parent.x + Math.round(e.ox / 2), y: parent.y + Math.round(e.oy / 2) } : { x: view.px(e.x), y: view.px(e.y) };
}

const crews = new WeakMap();
let lostStamp = 0;
const lostOut = [];
export function lost(parent, at, game) {
  let known = crews.get(parent);
  if (!known) crews.set(parent, (known = new Map()));
  const stamp = ++lostStamp, enemies = game.enemies;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.parentId === parent.id && !e.dead) {
      let entry = known.get(e.id);
      if (!entry) known.set(e.id, (entry = { e, seen: stamp }));
      else {
        entry.e = e;
        entry.seen = stamp;
      }
    }
  }
  lostOut.length = 0;
  for (const entry of known.values()) {
    if (entry.seen !== stamp) {
      const e = entry.e;
      lostOut.push({ type: e.type, x: at.x + Math.round(e.ox / 2), y: at.y + Math.round(e.oy / 2) });
    }
  }
  return lostOut;
}

export function watch(view, x, y, { seed = 0, large = false, lead = 9, layer = view.air } = {}) {
  const name = large ? 'large' : 'small';
  if (lead >= 0 && lead < SOON) {
    layer.sprite(WATCH, WATCH.tag(name + '_flare')[0] + (Math.floor(view.time * 20) & 1), x, y);
    view.light.add(x, y, large ? 20 : 13, '#ff8a3c', 0.6);
    return;
  }
  const p = view.game.player, dx = view.px(p.x) - x, dy = view.px(p.y) - y;
  const gaze = Math.hypot(dx, dy) < 10 ? 0 : 1 + octant(dx, dy);
  const breath = BREATH[Math.floor(((view.time * 0.8 + seed * 0.37) % 1) * 8)];
  layer.sprite(WATCH, WATCH.tag(name)[0] + gaze * 3 + breath, x, y);
  view.light.add(x, y, large ? 14 : 9, '#ff6a2c', 0.22 + breath * 0.14);
}
