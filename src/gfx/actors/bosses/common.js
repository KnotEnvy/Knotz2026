import { LIT, WHITE, rgba, struck } from '../../core/batch.js';
import { TAU, clamp, wrap } from '../../core/math.js';
import { put } from '../common.js';

export const flare = b => (b.flash > 0.04 ? struck(b.flash * 2) : 0);
export const bearing = turn => ((turn % 16) / 16) * TAU;
export const swing = (from, to, most) => from + clamp(wrap(to - from + Math.PI, TAU) - Math.PI, -most, most);

const crews = new WeakMap();
export function muster(b, rest) {
  if (!crews.has(b)) crews.set(b, { phase: 1, salvo: b.salvo || 0, shot: -9, fired: '', told: '', x: 0, y: 0, ...rest(b) });
  return crews.get(b);
}

export function spot(sprite, x, y, name, frame) {
  const [px, py] = sprite.point(name, frame);
  return [x + px, y + py];
}

export function salvo(s, b) {
  const fired = (b.salvo || 0) !== s.salvo;
  if (fired) Object.assign(s, { salvo: b.salvo || 0, shot: b.age, fired: s.told });
  s.told = b.tell || '';
  return fired;
}

export function cracked({ air }, sprite, b, frame, x, y) {
  const cracks = b.plate?.cracks || 0;
  if (cracks) air.whole(sprite, frame * 3 + (cracks > 1 ? 2 : (1 + b.phase) % 2), x, y, LIT);
}

export function plunge({ sea, fx }, sprite, frame, x, y, k, murk) {
  const cut = sprite.frames[frame], hot = sprite.glow?.[frame], line = cut.oy + Math.round(cut.h * (1 - k)),
    down = Math.round(k * 5);
  sea.under.frame(sprite, cut, x + 1 + Math.round(k * 3), y + down + 3, 0, rgba(...murk, 255 * (1 - k * k)));
  if (line - cut.oy > 1) {
    sea.surface.frame(sprite, { ...cut, h: line - cut.oy }, x, y + down);
    sea.splat(x - sprite.px + cut.ox + fx.random(cut.w), y - sprite.py + line + down, 4, 2.5, { foam: 0.5, air: 0.4, up: 0.06 });
  }
  if (hot && line - hot.oy > 1) sea.glow.frame(sprite, { ...hot, h: Math.min(hot.h, line - hot.oy) }, x, y + down, 0, WHITE, 0, 255 * (1 - k * 0.7));
}

export function dropping({ air, low }, sprite, x, y, lift) {
  const layer = lift > 9 ? air : low;
  put(layer, sprite, 0, x, y);
  return layer;
}

export function falling(p, v, tumble) {
  if (p.gone) return false;
  if (p.sea) {
    p.x += v.drift;
    p.y += v.slide;
  }
  p.gone = !tumble(p, v);
  return !p.gone;
}
