import { arts } from './atlas.js';
import { SILHOUETTE, color } from './batch.js';
import { FACES } from './faces.js';

const IVORY = color('#fffae6');
const SHADE = color('#0f132a');
const SPRITES = arts('ui/font_', Object.keys(FACES));
export const PAD = { a: '\ue100', b: '\ue101', x: '\ue102', y: '\ue103', dpad: '\ue104', stick: '\ue105', lb: '\ue106', menu: '\ue107' };

export const words = [];
export const keycap = label => '\ue000' + [...label].map(ch => String.fromCharCode(0xe000 + ch.charCodeAt(0))).join('') + '\ue001';

const KEPT = 500;
const shelves = Object.fromEntries(Object.keys(FACES).map(name => [name, new Map()]));

function glyph(font, ch) {
  const tag = font.tags['u' + ch.charCodeAt(0).toString(16).padStart(4, '0')];
  return tag ? font.frames[tag[0]] : null;
}

function lay(raw, name, track) {
  const { advance, kern, space } = FACES[name], font = SPRITES[name], text = name === 'text' ? raw : raw.toUpperCase(), glyphs = [];
  let x = 0, w = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (i) x += kern[text[i - 1] + ch] || 0;
    if (advance[ch]) {
      const frame = glyph(font, ch);
      if (frame) glyphs.push({ frame, x: x + frame.ox });
      w = Math.max(w, x + (frame ? frame.ox + frame.w : advance[ch] - 1));
    }
    x += (advance[ch] || space) + track;
  }
  return { text, track, w, glyphs, frames: font.frames };
}

function laid(raw, name, track) {
  const shelf = shelves[name], text = String(raw), known = shelf.get(text);
  if (known && known.track === track && known.frames === SPRITES[name].frames) return known;
  if (shelf.size >= KEPT) shelf.clear();
  const line = lay(text, name, track);
  shelf.set(text, line);
  return line;
}

export const measure = (text, size = 'label', track = 0) => laid(text, size, track).w;

function strike(layer, glyphs, x, y, ink, solid, alpha) {
  for (const { frame, x: at } of glyphs)
    layer.put(x + at, y + frame.oy, frame.w, frame.h, frame.page, frame.u, frame.v, solid, alpha, ink, 0);
}

export function write(layer, raw, x, y, { tint = IVORY, align = 0, shade = SHADE, alpha = 255, size = 'label', track = 0, depth = 1 } = {}) {
  const { text, w, glyphs } = laid(raw, size, track), top = Math.round(y) - FACES[size].top, solid = alpha >= 255 ? SILHOUETTE : 0,
    left = Math.round(x) - Math.floor(w * align);
  words.push({ text, x: left, y: Math.round(y), w, alpha });
  if (shade)
    for (let k = 1; k <= depth; k++) {
      strike(layer, glyphs, left + k, top + k, shade, solid, alpha);
      strike(layer, glyphs, left + k, top + k - 1, shade, solid, alpha);
      strike(layer, glyphs, left + k - 1, top + k, shade, solid, alpha);
    }
  strike(layer, glyphs, left, top, tint, solid, alpha);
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
  const lines = wrap(text, width, options.size || 'text'), step = FACES[options.size || 'text'].line;
  lines.forEach((line, i) => write(layer, line, x, y + i * step, { size: 'text', ...options }));
  return y + lines.length * step;
}
