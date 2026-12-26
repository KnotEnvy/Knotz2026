import { rgba, LIT, WHITE } from '../core/batch.js';

const pulses = new WeakMap();
const FLASH = { small: { every: 0.16, lasts: 0.06, light: 150, heavy: 200 }, big: { every: 0.34, lasts: 0.025, light: 32, heavy: 120 } };
export const large = e => !!e.w || e.r >= 25;

export function hot(e) {
  if (e.phaseStart > 0 && e.age - e.phaseStart < 0.14) return rgba(255, 250, 232, 220);
  if (!(e.flash > 0.04)) return 0;
  const kind = large(e) ? FLASH.big : FLASH.small, age = e.age || 0;
  let pulse = pulses.get(e);
  if (!pulse) pulses.set(e, (pulse = { at: -9 }));
  if (age < pulse.at || age - pulse.at >= kind.every) {
    pulse.at = age;
    pulse.power = e.flash > 0.85 ? kind.heavy : kind.light;
  }
  return age - pulse.at < kind.lasts ? rgba(255, 250, 232, pulse.power) : 0;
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

export function fly(sprite, frame, e, view, { lift = 14, flags = LIT } = {}) {
  const x = view.px(e.x), heat = hot(e), y = view.px(e.y) - (heat && !large(e) ? 1 : 0);
  if (view.sector.sea) view.sea.shadow(sprite, frame, x, y, lift);
  view.sky?.pass(sprite, frame, e, x, y, lift, flags);
  put(view.air, sprite, frame, x, y, heat, flags);
  view.mounts.set(e.id, { x, y });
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
export function lost(parent, at, game) {
  let known = crews.get(parent);
  if (!known) crews.set(parent, (known = new Map()));
  const alive = new Set();
  for (const e of game.enemies)
    if (e.parentId === parent.id && !e.dead) {
      known.set(e.id, e);
      alive.add(e.id);
    }
  return [...known.values()]
    .filter(e => !alive.has(e.id))
    .map(e => ({ type: e.type, x: at.x + Math.round(e.ox / 2), y: at.y + Math.round(e.oy / 2) }));
}
