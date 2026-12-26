import { art } from './atlas.js';
import { WHITE, color } from './batch.js';

const SHADE = color('#0b1426');
const FONTS = { small: art('ui/font_small', 'dev/font'), large: art('ui/font_large', 'dev/font') };
const GAP = 1;
const SPACE = 3;

function glyph(font, code) {
  const tag = font.tags['u' + code.toString(16).padStart(4, '0')];
  return tag ? font.frames[tag[0]] : font.tags.u0030 ? null : font.frames[code - 32] || null;
}

function advance(font, code) {
  if (code >= 48 && code <= 57) return font.digit ||= Math.max(...[...'0123456789'].map(c => glyph(font, c.charCodeAt(0))?.w || 0)) + GAP;
  const g = glyph(font, code);
  return g ? g.w + GAP : SPACE;
}

export const words = [];

export function measure(text, size = 'small') {
  let w = 0;
  for (let i = 0; i < text.length; i++) w += advance(FONTS[size], text.charCodeAt(i));
  return Math.max(0, w - GAP);
}

export function write(layer, text, x, y, { tint = WHITE, align = 0, shade = SHADE, alpha = 255, size = 'small' } = {}) {
  const font = FONTS[size];
  text = String(text).toUpperCase();
  x = Math.round(x - measure(text, size) * align);
  y = Math.round(y);
  words.push({ text, x, y, w: measure(text, size), alpha });
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i), g = glyph(font, code), step = advance(font, code);
    if (g) {
      const left = x + (code >= 48 && code <= 57 ? (step - GAP - g.w) >> 1 : 0), top = y + g.oy;
      if (shade) for (const [dx, dy] of [[1, 1], [0, 1], [1, 0]]) layer.put(left + dx, top + dy, g.w, g.h, g.page, g.u, g.v, 0, alpha, shade, 0);
      layer.put(left, top, g.w, g.h, g.page, g.u, g.v, 0, alpha, tint, 0);
    }
    x += step;
  }
  return x;
}
