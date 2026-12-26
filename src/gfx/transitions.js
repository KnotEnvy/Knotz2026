import { art } from './core/atlas.js';
import { keycap, wrap, write } from './core/text.js';
import { brass, ivory, oxblood, slate, graticule, INK, panel, piece, place, table } from './kit.js';
import { deepen, look, mount, show } from './picture.js';
import { actAt, sectorAt, STAGES, two } from '../campaign.js';

const chart = (name, w, h, x, across) => ({ x, across, h, ...Object.fromEntries(['sheet', 'route', 'inked', 'lit'].map(layer => [layer, art(name + '#' + layer, w, h)])) });
const LOGO = art('ui/logo_compact'), GATE = Object.fromEntries(['sky', 'fleet', 'sea', 'wreck', 'flight', 'gate', 'glow'].map(name => [name, art('title/interlude#' + name)]));
const BOLTS = [.9, 2.05], WORDS = .5, FOLD = 30;
const WIDE = chart('ui/chart_route', 800, 450, 22, 126), TALL = chart('ui/chart_route_phone', 270, 284, 9, 42);
export const CARD_TIME = 3.4;
export const ACT_PAGE = 3;

function headline(layer, text, x, y, room, options) {
  const lines = wrap(text, room, 'titling');
  lines.forEach((line, k) => write(layer, line, x, y + k * 32, { size: 'titling', depth: 2, ...options }));
  return y + lines.length * 32;
}

function flagTag(layer, x, y, name) {
  panel(layer, 'tag', x, y, 150, 19);
  write(layer, 'Flagship: ' + name, x + 18, y + 6, { size: 'text', shade: null, tint: INK });
}

function voyage(layer, { sheet, route, inked, lit, x: from, across, h }, stage, w, y, age, still) {
  const here = stage - 1, fit = Math.min(6, Math.floor((w - 12) / across)), first = here < 3 ? 0 : 6 - fit, folded = fit < 6 ? FOLD : 0, left = (w - fit * across - folded) >> 1;
  const at = k => left + (first ? folded : 0) + (k - first) * across, level = k => y - k % 2 * 2, flown = still ? 1 : Math.floor(Math.min(1, Math.max(0, age - .3) / .9) * 18) / 18, rise = Math.round(h * flown);
  for (const k of STAGES.keys()) if (k >= first && k < first + fit) {
    const strip = (sprite, top = 0) => piece(layer, sprite, here, from + k * across, top, across + (k === 5 ? 6 : 0), h - top, at(k), level(k) + top);
    strip(sheet);
    strip(route);
    if (k < here) strip(inked, k === here - 1 ? h - rise : 0);
  }
  const top = level(here) - (still || age > .12 ? 0 : 3), card = (sx, sy, w, h, dx = sx) => piece(layer, lit, here, from + here * across + sx, sy, w, h, at(here) + dx, top + sy);
  card(0, 0, across, h);
  if (sheet === WIDE.sheet) { card(109, 106, 13, 19, 111); card(109, 106, 1, 19, 110); }
  if (folded) fold(layer, first ? 1 : 6, first ? left : at(first + fit), y + 104);
  return left;
}

function fold(layer, stage, x, y) {
  layer.rect(x + 3, y + 2, FOLD, 302, slate[0]);
  layer.rect(x, y, FOLD, 302, ivory[2]);
  layer.rect(x, y, 1, 302, ivory[3]);
  layer.rect(x + 5, y + 25, FOLD - 10, 1, slate[2]);
  write(layer, two(stage), x + (FOLD >> 1), y + 6, { align: .5, size: 'numeral', shade: null, tint: slate[2] });
}

export function sectorCard(layer, w, h, stage, age, { still = false, touch = false, waiting = false } = {}) {
  const sector = sectorAt(stage), act = actAt(stage), wide = w >= 720, landed = still || age > .12;
  const slip = still || age > .17 ? 0 : 3, heading = act.name + '   ' + act.title;
  graticule(layer, (w >> 1) - 400, (h >> 1) - 225, w, h);
  if (wide) {
    const oy = Math.max(0, (h - 450) >> 1), left = voyage(layer, WIDE, stage, w, oy, age, still) + 2, right = w - left;
    place(layer, LOGO, LOGO.tag('dark')[0], left - 2, oy + 10);
    write(layer, heading, left, oy + 42, { tint: brass[4] });
    if (landed) headline(layer, sector.name, left, oy + 58 - slip, 500);
    write(layer, 'SECTOR ' + two(stage), right, oy + 42, { align: 1, size: 'display', depth: 2, tint: oxblood[4] });
    write(layer, sector.line, right, oy + 62, { align: 1, size: 'text', tint: ivory[4] });
    flagTag(layer, right - 148, oy + 76, sector.flagship);
    if (waiting || !touch) write(layer, waiting ? 'Loading the sector' : keycap('ENTER') + ' fly on', right - 12, oy + 426, { align: 1, size: 'text', tint: ivory[3] });
    return;
  }
  const cx = w >> 1, lines = wrap(sector.name, 262, 'titling').length, top = Math.max(8, (h - 366 - lines * 32) >> 1);
  write(layer, heading, cx, top, { align: .5, tint: brass[4] });
  write(layer, 'SECTOR ' + two(stage), cx, top + 13, { align: .5, size: 'display', depth: 2, tint: oxblood[4] });
  if (landed) headline(layer, sector.name, cx, top + 34 - slip, 262, { align: .5 });
  const y = top + 36 + lines * 32;
  voyage(layer, TALL, stage, w, y, age, still);
  write(layer, sector.line, cx, y + 288, { align: .5, size: 'text', tint: ivory[4] });
  flagTag(layer, cx - 75, y + 300, sector.flagship);
  if (waiting) write(layer, 'Loading the sector', cx, y + 326, { align: .5, size: 'text', tint: ivory[3] });
}

export function waitPage(layer, w, h) {
  graticule(layer, (w >> 1) - 400, (h >> 1) - 225, w, h);
  write(layer, 'Loading the chart', w >> 1, h >> 1, { align: .5, size: 'text', tint: ivory[3] });
}

function through(layer, w, h, age, still) {
  const { sky, fleet, sea, wreck, flight, gate, glow } = GATE, view = look(sky, w), k = still ? .35 : Math.min(1, age / ACT_PAGE), push = k * k * .7 + k * .3;
  const [first] = glow.tag('sea'), [flash, after] = glow.tag('strike'), since = still ? 9 : Math.min(...BOLTS.map(at => age >= at ? age - at : 9));
  const wave = still ? first : sea.at(age, 'sea'), lit = since < .06 ? flash : since < .17 ? after : since > .24 && since < .3 ? flash : wave;
  const climb = Math.round((1 - k) * 22) - 6, near = { dx: -Math.round(push * 80), dy: Math.round(push * 20) }, far = { dx: Math.round(push * 44), dy: Math.round(push * 9) }, away = { dx: Math.round(k * 5), dy: climb };
  const middle = Math.round(sky.w * .53), level = glow.points.horizon[0][1] + 10, craft = flight.frames[0], plume = { from: craft.ox - 16, to: craft.ox + craft.w + 5, top: craft.oy - 8, bottom: craft.oy + craft.h + 14 };
  show(layer, sky, 0, view);
  show(layer, glow, lit, view, { bottom: plume.top });
  show(layer, glow, lit, view, { top: plume.top, bottom: level, from: plume.to });
  show(layer, fleet, 0, view, { dx: Math.round(k * 3) });
  show(layer, sea, wave, view);
  deepen(layer, sea, wave, view, h);
  show(layer, flight, 0, view, away);
  show(layer, glow, lit, view, { ...plume, ...away });
  show(layer, gate, 0, view, { from: middle, ...far });
  show(layer, gate, 0, view, { to: middle, ...near });
  show(layer, wreck, wave, view, near);
  show(layer, glow, lit, view, { top: level, to: middle, ...near });
  mount(layer, view, w, h);
}

export function actPage(layer, w, h, stage, age, { still = false, top = 0 } = {}) {
  const act = actAt(stage), cx = w >> 1, y = top + (w >= 700 ? 26 : 20), style = { align: .5, depth: 2 };
  through(layer, w, h, age, still);
  if (!still && age <= WORDS) return;
  write(layer, act.name, cx, y, { ...style, tint: brass[4] });
  if (!still && age <= WORDS + .15) return;
  const under = headline(layer, act.title, cx, y + 15 - (still || age > WORDS + .2 ? 0 : 3), w - 16, style);
  write(layer, act.line, cx, under, { align: .5, size: 'text', tint: ivory[4] });
}
