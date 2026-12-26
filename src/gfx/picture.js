import { WHITE } from './core/batch.js';
import { clamp } from './core/math.js';
import { brass, graticule, NIGHT, table } from './kit.js';

const REPEAT = 40;
export const SHALLOW = 400;
const BOB = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1];

export function look(sprite, w, h = 600) {
  const width = Math.min(w, sprite.w), lean = clamp((w - 270) / 530, 0, 1),
    [phone, wide] = ['phone_view', 'wide_view'].map(name => sprite.points[name][0][0]);
  return {
    x: (w - width) >> 1,
    ox: clamp(Math.round(phone + (wide - phone) * lean - width / 2), 0, sprite.w - width),
    width,
    lift: h < SHALLOW ? Math.round(h * 0.58) - sprite.points.horizon[0][1] : 0,
  };
}

export function hover(clock, still, place = 0) {
  if (still) return { lift: 0, burn: 0 };
  return { lift: BOB[Math.floor(clock / 0.3 + place * 3) % BOB.length], burn: Math.floor(clock / 0.07 + place) % 3 };
}

export function show(
  layer,
  sprite,
  index,
  view,
  { dx = 0, dy = 0, from = 0, to = sprite.w, top = 0, bottom = sprite.h, alpha = 255, flags = 0 } = {},
) {
  const f = sprite.frames[index];
  if (!f || f.page < 0 || alpha <= 0) return;
  const x0 = Math.max(from, view.ox - dx, f.ox), x1 = Math.min(to, view.ox - dx + view.width, f.ox + f.w),
    y0 = Math.max(top, f.oy), y1 = Math.min(bottom, f.oy + f.h);
  if (x1 > x0 && y1 > y0)
    layer.put(view.x + x0 - view.ox + dx, y0 + dy + view.lift, x1 - x0, y1 - y0, f.page, f.u + x0 - f.ox, f.v + y0 - f.oy, flags, alpha, WHITE, 0);
}

export function drift(layer, sprite, index, view, by, options = {}) {
  const dx = ((by % sprite.w) + sprite.w) % sprite.w;
  show(layer, sprite, index, view, { ...options, dx });
  show(layer, sprite, index, view, { ...options, dx: dx - sprite.w });
}

export function deepen(layer, sprite, index, view, h, { dy = 0, alpha = 255, ...rest } = {}) {
  for (let y = sprite.h; y + dy + view.lift < h; y += REPEAT)
    show(layer, sprite, index, view, {
      ...rest,
      top: sprite.h - REPEAT,
      bottom: sprite.h,
      dy: dy + y - sprite.h + REPEAT,
      alpha: typeof alpha === 'function' ? alpha(y) : alpha,
    });
}

export function mount(layer, view, w, h) {
  if (!view.x) return;
  const right = view.x + view.width;
  for (const [x, edge, side] of [[0, view.x - 1, -1], [right, right, 1]]) {
    graticule(layer, 24, (h >> 1) - 18, view.x, h, x);
    layer.rect(side < 0 ? edge - 2 : edge, 0, 3, h, NIGHT);
    layer.rect(edge + side, 0, 1, h, brass[2]);
    layer.rect(edge + side * 4, 0, 1, h, table[3]);
  }
}
