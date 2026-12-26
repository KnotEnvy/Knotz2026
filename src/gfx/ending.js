import { art, arts } from './core/atlas.js';
import { GRID } from './core/batch.js';
import { deepen, drift, hover, look, mount, SHALLOW, show } from './picture.js';

const LAYERS = ['sky', 'cirrus', 'storm', 'cloud', 'coast', 'sea', 'shore', 'glow'];
const SCENE = arts('title/ending#', LAYERS);
const FLIGHT = ['hull', 'glow'].map(name => art('title/ending_flight#' + name));
const WIDE = [
    [0, -140, 468],
    [3.2, 292, 338],
    [6.5, 336, 330],
    [11, 588, 356],
  ],
  SHALLOWS = [[0, -140, 330], [3.2, 300, 226], [6.5, 336, 210], [11, 430, 158]],
  TALL = [[0, -110, 520], [3.2, 92, 376], [6.5, 106, 370], [11, 128, 362]];
const SOFT = 176, BAND = 8, SIGNAL = 44, RECORD = 430, CARD = 540, WIND = 1.5;
export const shore = w => look(SCENE.sky, w).x;
export const NIGHTFALL = 3.2;
export const LIGHT = NIGHTFALL + 1.4;

function along(path, t) {
  const next = path.findIndex(p => p[0] > t);
  if (next < 0) return path.at(-1).slice(1);
  const [a, b] = [path[next - 1], path[next]], k = (t - a[0]) / (b[0] - a[0]),
    ease = next === 1 ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k);
  return [1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * ease));
}

const frameIn = (sprite, name, clock, step) => {
  const [from, to] = sprite.tag(name);
  return from + (Math.floor(clock / step) % (to - from + 1));
};

const paint = (layer, name, index, view, blown, options) =>
  name === 'cloud' ? drift(layer, SCENE.cloud, index, view, blown, options) : show(layer, SCENE[name], index, view, options);

function day(layer, w, h, view, clock, still, blown) {
  const wave = frameIn(SCENE.sea, 'landfall', still ? 0 : clock, 0.22);
  for (const name of LAYERS) paint(layer, name, wave, view, blown);
  deepen(layer, SCENE.sea, wave, view, h);
  const [x, y] = along(h < SHALLOW ? SHALLOWS : w >= 700 ? WIDE : TALL, still ? 6.5 : clock), { lift, burn } = hover(clock, still),
    aside = h < SHALLOW || w >= 700 ? 0 : Math.max(0, (w - 293) >> 1);
  for (const sprite of FLIGHT) layer.sprite(sprite, burn, view.x + x + aside, y + lift);
}

function night(layer, view, h, age, still, blown, options) {
  const lit = age >= LIGHT, clock = still ? 0 : lit ? age - LIGHT : age, wave = frameIn(SCENE.sea, 'signal', clock, 0.6),
    { glow, sea } = SCENE, at = glow.points.signal[0][0];
  for (const name of LAYERS) if (name !== 'glow') paint(layer, name, wave, view, blown, options);
  if (h) deepen(layer, sea, wave, view, h);
  if (lit) {
    show(layer, glow, wave, view, options);
    return;
  }
  const dark = glow.tag('signal')[1];
  show(layer, glow, dark, view, { ...options, to: at - SIGNAL });
  show(layer, glow, dark, view, { ...options, from: at + SIGNAL });
}

export function ending(layer, w, h, clock, dusk, { still = false } = {}) {
  const view = look(SCENE.sky, w, h), clear = SCENE.glow.points.signal[0][0] - RECORD;
  if (w >= 700 || h < SHALLOW) view.ox = Math.max(0, Math.min(view.ox, clear));
  else if (h < CARD) view.lift = h - CARD;
  const fall = still ? (dusk >= 0 ? 1 : 0) : dusk / NIGHTFALL, blown = still ? 0 : -Math.floor(clock * WIND);
  if (fall < 1) day(layer, w, h, view, clock, still, blown);
  if (fall >= 1) night(layer, view, h, dusk, still, blown);
  else if (fall > 0) {
    const front = fall * (Math.max(h, 600) + SOFT),
      shade = y => Math.min(255, Math.floor(Math.min(1, (front - y) / SOFT) * 16) * 16);
    for (let y = 0; y < 600; y += BAND)
      if (shade(y) > 0) night(layer, view, 0, dusk, still, blown, { top: y, bottom: y + BAND, alpha: shade(y), flags: GRID });
    deepen(layer, SCENE.sea, SCENE.sea.tag('signal')[0], view, h, { alpha: shade, flags: GRID });
  }
  mount(layer, view, w, h);
}
