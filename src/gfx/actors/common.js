import { rgba, LIT, WHITE } from '../core/batch.js';

export const hot = e => e.flash > .04 ? rgba(255, 250, 232, Math.min(1, e.flash) * 210) : 0;

export function heading(e, game) {
  let vx = e.vx || 0;
  const vy = e.vy || 0;
  if (game.stage < 4) vx += (e.age > e.turnAt ? e.turnVx : 0) + e.amp * e.freq * Math.cos(e.age * e.freq + e.phase);
  return Math.atan2(vx, -vy);
}

export function fly(sprite, frame, e, view, { lift = 14, flags = LIT } = {}) {
  const x = view.px(e.x), y = view.px(e.y);
  if (view.sector.sea) view.sea.shadow(sprite, frame, x, y, lift);
  view.sky?.pass(sprite, frame, e, x, y, lift, flags);
  view.air.sprite(sprite, frame, x, y, flags, WHITE, hot(e));
  if (sprite.glow) view.air.frame(sprite, sprite.glow[frame], x, y);
  view.mounts.set(e.id, { x, y });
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

