import { art } from './core/atlas.js';
import { WHITE, color } from './core/batch.js';

const ramp = (...steps) => steps.map(hex => color(hex));
const INKS = {
  ivory: ramp('#211e3a', '#4e4a6a', '#8c8396', '#c9bcae', '#eee2c4', '#fffae6'),
  slate: ramp('#0f132a', '#1d284e', '#30487a', '#547aa8', '#98bed0'),
  amber: ramp('#54202a', '#9e4220', '#e07c24', '#ffb842', '#ffe696'),
  oxblood: ramp('#1e0c20', '#42122c', '#741c32', '#aa2e36', '#d85440', '#f59668'),
  steel: ramp('#14121e', '#282636', '#424152', '#666470', '#948f8e', '#c8bea8'),
  glass: ramp('#0c1628', '#183a52', '#3c8696', '#beeee0'),
  brass: ramp('#2e2228', '#624630', '#9e7638', '#cea852', '#f0d682', '#fff4be'),
  chart: ramp('#749cac', '#a2c4ca', '#c6deda', '#e0eada'),
  table: ramp('#0a0c1a', '#11162c', '#1a223e', '#263254'),
};
export const { ivory, slate, amber, oxblood, steel, glass, brass, chart, table } = INKS;
export const INK = slate[1],
  INK_SOFT = slate[2],
  INK_FAINT = chart[0],
  PAPER = ivory[4],
  RED = oxblood[4],
  RED_DEEP = oxblood[3],
  NIGHT = table[0];

const PANELS = {
  paper: [art('ui/panel_paper'), 4, 4, 7, 7],
  chart: [art('ui/panel_chart'), 12, 12, 15, 15],
  board: [art('ui/panel_board'), 8, 8, 11, 11],
  placard: [art('ui/panel_placard'), 3, 3, 3, 3],
  tag: [art('ui/panel_tag'), 12, 6, 8, 9],
};
const DIVIDER = art('ui/divider');

export function piece(layer, sprite, index, sx, sy, sw, sh, x, y, flags = 0) {
  const f = sprite.frames[index];
  if (!f || f.page < 0) return;
  const x0 = Math.max(sx, f.ox), y0 = Math.max(sy, f.oy), x1 = Math.min(sx + sw, f.ox + f.w), y1 = Math.min(sy + sh, f.oy + f.h);
  if (x1 > x0 && y1 > y0) layer.put(x + x0 - sx, y + y0 - sy, x1 - x0, y1 - y0, f.page, f.u + x0 - f.ox, f.v + y0 - f.oy, flags, 255, WHITE, 0);
}

export const place = (layer, sprite, index, x, y) => piece(layer, sprite, index, 0, 0, sprite.w, sprite.h, x, y);

export const tagged = (sprite, name) => sprite.tag(name)[0];

export function panel(layer, name, x, y, w, h) {
  const [sprite, left, top, right, bottom] = PANELS[name], cw = sprite.w - left - right, ch = sprite.h - top - bottom;
  const columns = [[0, 0, left, left], [left, left, w - left - right, cw], [w - right, left + cw, right, right]];
  const rows = [[0, 0, top, top], [top, top, h - top - bottom, ch], [h - bottom, top + ch, bottom, bottom]];
  for (const [dy, sy, tall, stepY] of rows)
    for (const [dx, sx, wide, stepX] of columns)
      for (let v = 0; v < tall; v += stepY)
        for (let u = 0; u < wide; u += stepX)
          piece(layer, sprite, 0, sx, sy, Math.min(stepX, wide - u), Math.min(stepY, tall - v), x + dx + u, y + dy + v);
}

export function rule(layer, kind, x, y, width) {
  const [index] = DIVIDER.tag(kind);
  for (let k = 0; k < width; k += 16) piece(layer, DIVIDER, index, 0, 0, Math.min(16, width - k), 5, x + k, y);
}

export function graticule(layer, x, y, w, h, from = 0) {
  layer.rect(from, 0, w, h, table[1]);
  const left = (((x + 24) % 48) + 48) % 48, top = (((y + 18) % 48) + 48) % 48;
  for (let i = left; i < w; i += 48) layer.rect(from + i, 0, 1, h, table[2]);
  for (let i = top; i < h; i += 48) layer.rect(from, i, w, 1, table[2]);
  for (let i = left; i < w; i += 48)
    for (let j = top; j < h; j += 48) {
      layer.rect(from + i - 2, j, 5, 1, table[3]);
      layer.rect(from + i, j - 2, 1, 5, table[3]);
    }
}

export const trim = { even: false };
const EDGE = 9, DEGREE = 24;

export function neatline(layer, w, h) {
  if (!trim.even || w < 300 || h < 480) return;
  const x0 = Math.min(12, (h - 456) >> 2), y0 = x0, x1 = w - x0, y1 = h - y0;
  layer.outline(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6, brass[1]);
  layer.outline(x0, y0, x1 - x0, y1 - y0, brass[2]);
  layer.outline(x0 + EDGE - 1, y0 + EDGE - 1, x1 - x0 - EDGE * 2 + 2, y1 - y0 - EDGE * 2 + 2, brass[2]);
  const half = EDGE >> 1, along = (from, to, middle, put) => {
    for (let k = 0, at = middle; at < to; k++, at += DEGREE)
      for (const start of k ? [at, 2 * middle - at] : [at]) {
        const a = Math.max(from, start), b = Math.min(to, start + DEGREE), odd = k & 1;
        if (b > a) put(a, b - a, odd);
      }
  };
  along(x0 + EDGE, x1 - EDGE, w >> 1, (x, n, odd) => {
    for (const y of [y0 + 1, y1 - EDGE + 1]) layer.rect(x, y + (odd ? half - 1 : 0), n, half - 1, brass[3]);
  });
  along(y0 + EDGE, y1 - EDGE, h >> 1, (y, n, odd) => {
    for (const x of [x0 + 1, x1 - EDGE + 1]) layer.rect(x + (odd ? half - 1 : 0), y, half - 1, n, brass[3]);
  });
  for (const x of [x0, x1 - EDGE])
    for (const y of [y0, y1 - EDGE]) {
      layer.rect(x, y, EDGE, EDGE, brass[2]);
      layer.rect(x + 1, y + 1, EDGE - 2, EDGE - 2, NIGHT);
      layer.rect(x + 3, y + 3, EDGE - 6, EDGE - 6, brass[4]);
    }
}

export function chartTable(layer, w, h) {
  graticule(layer, (w >> 1) - 400, (h >> 1) - 225, w, h);
  neatline(layer, w, h);
}
