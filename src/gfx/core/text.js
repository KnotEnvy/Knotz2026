import { art } from './atlas.js';
import { SILHOUETTE, color } from './batch.js';
import { FACES } from './faces.js';

export const IVORY = color('#fffae6');
const SHADE = color('#0f132a');
const SPRITES = Object.fromEntries(Object.keys(FACES).map(name => [name, art('ui/font_' + name)]));
const SIZES = { small: 'label', large: 'numeral' };
const PAD = { a: 0xe100, b: 0xe101, x: 0xe102, y: 0xe103, dpad: 0xe104, stick: 0xe105, menu: 0xe107 };

export const words = [];
export const keycap = label => '\ue000' + [...label].map(ch => String.fromCharCode(0xe000 + ch.charCodeAt(0))).join('') + '\ue001';
export const padkey = name => String.fromCharCode(PAD[name]);

function glyph(name, ch) {
  const font = SPRITES[name], tag = font.tags['u' + ch.charCodeAt(0).toString(16).padStart(4, '0')];
  return tag ? font.frames[tag[0]] : null;
}

function* placed(text, name, track) {
  const { advance, kern, space } = FACES[name];
  let x = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (i) x += kern[text[i - 1] + ch] || 0;
    if (advance[ch]) yield [ch, x];
    x += (advance[ch] || space) + track;
  }
  return x;
}

const settle = (text, name) => name === 'text' ? String(text) : String(text).toUpperCase();

export function measure(text, size = 'label', track = 0) {
  const name = SIZES[size] || size;
  text = settle(text, name);
  let right = 0;
  for (const [ch, x] of placed(text, name, track)) right = Math.max(right, x + (glyph(name, ch) ? glyph(name, ch).ox + glyph(name, ch).w : FACES[name].advance[ch] - 1));
  return right;
}

export function write(layer, text, x, y, { tint = IVORY, align = 0, shade = SHADE, alpha = 255, size = 'label', track = 0, depth = 1 } = {}) {
  const name = SIZES[size] || size, w = measure(text, name, track), top = Math.round(y) - FACES[name].top, solid = alpha >= 255 ? SILHOUETTE : 0;
  text = settle(text, name);
  const left = Math.round(x) - Math.floor(w * align);
  words.push({ text, x: left, y: Math.round(y), w, alpha });
  const strike = (ink, dx, dy) => {
    for (const [ch, at] of placed(text, name, track)) {
      const g = glyph(name, ch);
      if (g) layer.put(left + at + g.ox + dx, top + g.oy + dy, g.w, g.h, g.page, g.u, g.v, solid, alpha, ink, 0);
    }
  };
  if (shade) for (let k = 1; k <= depth; k++) { strike(shade, k, k); strike(shade, k, k - 1); strike(shade, k - 1, k); }
  strike(tint, 0, 0);
  return left + w;
}

export function wrap(text, width, size = 'text') {
  const lines = [''];
  for (const word of text.split(' ')) {
    const trial = (lines[lines.length - 1] + ' ' + word).trim();
    if (lines[lines.length - 1] && measure(trial, size) > width) lines.push(word);
    else lines[lines.length - 1] = trial;
  }
  return lines;
}

export function paragraph(layer, text, x, y, width, options = {}) {
  const lines = wrap(text, width, options.size || 'text'), step = FACES[SIZES[options.size] || options.size || 'text'].line;
  lines.forEach((line, i) => write(layer, line, x, y + i * step, { size: 'text', ...options }));
  return y + lines.length * step;
}
