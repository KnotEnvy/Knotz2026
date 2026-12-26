import { art } from './core/atlas.js';
import { keycap, measure, wrap, write } from './core/text.js';
import { brass, ivory, oxblood, graticule, INK, panel, piece, place, table } from './kit.js';
import { backdrop } from './backdrop.js';
import { actAt, sectorAt, STAGES, two } from '../campaign.js';

const chart = (name, w, h, x, across) => ({ x, across, h, ...Object.fromEntries(['sheet', 'route', 'inked', 'lit'].map(layer => [layer, art(name + '#' + layer, w, h)])) });
const LOGO = art('ui/logo_compact'), PICTURE = art('title/interlude', 800, 450);
const WIDE = chart('ui/chart_route', 800, 450, 22, 126), TALL = chart('ui/chart_route_phone', 270, 284, 9, 42);
export const CARD_TIME = 2.4;
export const ACT_PAGE = 3;

const head = (text, room) => measure(text, 'titling') <= room ? 'titling' : 'display';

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
  const here = stage - 1, pitch = Math.min(across, Math.floor((w - 12 - across * 2) / 4)), at = k => k * pitch + (k > here ? across - pitch : 0), left = (w - at(5) - across) >> 1;
  const flown = still ? 1 : Math.floor(Math.min(1, Math.max(0, age - .3) / .9) * 18) / 18, rise = Math.round(h * flown);
  for (const k of STAGES.keys()) {
    const strip = (sprite, top = 0) => piece(layer, sprite, here, from + k * across, top, across + (k === 5 ? 6 : 0), h - top, left + at(k), y + top);
    strip(sheet);
    strip(route);
    if (k < here) strip(inked, k === here - 1 ? h - rise : 0);
  }
  piece(layer, lit, here, from + here * across, 0, across, h, left + at(here), y - (still || age > .12 ? 0 : 3));
  return left;
}

export function sectorCard(layer, w, h, stage, age, { still = false, touch = false } = {}) {
  const sector = sectorAt(stage), act = actAt(stage), wide = w >= 720, landed = still || age > .12;
  const slip = still || age > .17 ? 0 : 3, heading = act.name + '   ' + act.title;
  graticule(layer, (w >> 1) - 400, (h >> 1) - 225, w, h);
  if (wide) {
    const oy = Math.max(0, (h - 450) >> 1), left = voyage(layer, WIDE, stage, w, oy, age, still) + 2, right = w - left;
    place(layer, LOGO, LOGO.tag('dark')[0], left - 8, oy + 10);
    write(layer, heading, left, oy + 42, { tint: brass[4] });
    if (landed) headline(layer, sector.name, left, oy + 58 - slip, 500);
    write(layer, 'SECTOR ' + two(stage), right, oy + 42, { align: 1, size: 'display', depth: 2, tint: oxblood[4] });
    write(layer, sector.line, right, oy + 62, { align: 1, size: 'text', tint: ivory[4] });
    flagTag(layer, right - 148, oy + 76, sector.flagship);
    if (!touch) write(layer, keycap('ENTER') + ' fly on', right - 12, oy + 426, { align: 1, size: 'text', tint: ivory[3] });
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
}

export function actPage(layer, w, h, stage, age, { still = false } = {}) {
  const act = actAt(stage), wide = w >= 700, landed = still || age > .15, x = wide ? 40 : w >> 1, align = wide ? 0 : .5, y = wide ? h - 128 : 300, size = head(act.title, w - 16), low = size === 'titling' ? 0 : 1;
  if (PICTURE.standing) backdrop(layer, w, h, { time: age, still, strike: true, away: false });
  else { graticule(layer, 0, 0, w, h); layer.sprite(PICTURE, PICTURE.at(still ? 0 : age), w >> 1, h >> 1); }
  layer.rect(0, y - 14, w, 84, table[0]);
  layer.rect(0, y - 14, w, 1, brass[2]);
  layer.rect(0, y + 69, w, 1, brass[2]);
  write(layer, act.name, x, y - 2 + low * 3, { align, size: 'display', depth: 2, tint: oxblood[4] });
  if (landed) write(layer, act.title, x, y + 18 + low * 4 - (still || age > .2 ? 0 : 3), { align, size, depth: 2 });
  write(layer, act.line, x, y + 54 - low * 7, { align, size: 'text', tint: ivory[4] });
}
