import { LIT, WHITE, struck, strikes } from '../core/batch.js';

const pulses = new WeakMap();
const FLASH = { small: { every: .16, lasts: .06, light: .7, heavy: 1 }, big: { every: .34, lasts: .03, light: .8, heavy: 1 } };
export const large = e => !!e.w || e.r >= 25;

export function hot(e) {
  const kind = large(e) ? FLASH.big : FLASH.small, age = e.age || 0;
  let pulse = pulses.get(e);
  if (!pulse) pulses.set(e, pulse = { at: -9, turned: 0 });
  if (e.phaseStart > 0 && age - e.phaseStart < .14) {
    if (pulse.turned !== e.phaseStart) { pulse.turned = e.phaseStart; strikes.add(e.x / 2, e.y / 2, 64, .14); }
    return struck(1);
  }
  if (!(e.flash > .04)) return 0;
  if (age < pulse.at || age - pulse.at >= kind.every) { pulse.at = age; pulse.power = e.flash > .85 ? kind.heavy : kind.light; }
  return age - pulse.at < kind.lasts ? struck(pulse.power) : 0;
}

const looks = new Map();
export function lastLook(x, y, time) {
  let found = null, near = 14;
  for (const [id, look] of looks) {
    if (time - look.time > .25 || time < look.time) { looks.delete(id); continue; }
    const d = Math.hypot(look.x - x, look.y - y);
    if (d < near) { near = d; found = id; }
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

export function fly(sprite, frame, e, view, { lift = 14, flags = LIT } = {}) {
  const x = view.px(e.x), heat = hot(e), y = view.px(e.y) - (heat && !large(e) ? 1 : 0);
  if (view.sector.sea) view.sea.shadow(sprite, frame, x, y, lift);
  view.sky?.pass(sprite, frame, e, x, y, lift, flags);
  view.air.sprite(sprite, frame, x, y, flags, WHITE, heat);
  if (sprite.glow) view.air.frame(sprite, sprite.glow[frame], x, y);
  view.mounts.set(e.id, { x, y });
  looks.set(e.id, { sprite, frame, x, y, time: view.time });
  return { x, y };
}

export function sail(sprite, frame, e, view, options = {}) {
  const x = view.px(e.x), y = view.px(e.y);
  const bob = view.sea.vessel(sprite, frame, x, y, { vx: (e.vx || 0) / 2 + view.flow.across, vy: (e.vy || 0) / 2 - view.flow.ahead, flash: hot(e), ...options });
  const at = { x: x + bob.x, y: y + bob.y };
  view.mounts.set(e.id, at);
  return at;
}

export function mounted(e, view) {
  const parent = view.mounts.get(e.parentId);
  return parent ? { x: parent.x + Math.round(e.ox / 2), y: parent.y + Math.round(e.oy / 2) } : { x: view.px(e.x), y: view.px(e.y) };
}

