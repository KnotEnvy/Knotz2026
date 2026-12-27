import { art, arts } from './core/atlas.js';
import { keycap, measure, PAD, paragraph, wrap, write } from './core/text.js';
import { brass, ivory, oxblood, chartTable, table, INK, INK_FAINT, INK_SOFT, panel, piece, place, RED_DEEP, rule, tagged } from './kit.js';
import { deepen, look, mount, SHALLOW, show } from './picture.js';
import { actAt, comma, sectorAt, SECTORS, STAGES, two } from '../campaign.js';
import { SHIPS } from '../ships.js';

const LOGO = art('ui/logo_compact'), GATE = arts('title/interlude#', ['sky', 'fleet', 'sea', 'wreck', 'flight', 'gate', 'glow']);
const FOLDED = arts('ui/chart_route_fold#', ['sheet', 'route', 'inked']), OPEN = art('ui/chart_route_open#sheet'), RAIL = art('ui/chart_route_rail#sheet');
const MEDALS = arts(
  'ui/warning_',
  SECTORS.slice(1).map(s => s.badge),
);
const LEAF = 158, BARE = { shade: null };
const BLANK = [280, 297];
const BOLTS = [0.9, 2.05], WORDS = 0.5, UNFOLD = [0.12, 0.17, 0.22];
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

function part(layer, sprite, k, sx, sy, w, h, x, top, short) {
  if (!short) {
    piece(layer, sprite, k, sx, sy, w, h, x, top + sy);
    return;
  }
  const end = sy + h, from = Math.max(sy, BLANK[1]);
  if (sy < BLANK[0]) piece(layer, sprite, k, sx, sy, w, Math.min(end, BLANK[0]) - sy, x, top + sy);
  if (end > from) piece(layer, sprite, k, sx, from, w, end - from, x, top + from - BLANK[1] + BLANK[0]);
}

function foldedSheet(layer, k, here, x, y, rise, short, known) {
  const { sheet, route, inked } = FOLDED, { w, h } = sheet;
  part(layer, sheet, k < known ? k : k + STAGES.length, 0, 0, w, h, x, y, short);
  part(layer, route, k, 0, 0, w, h, x, y, short);
  if (k < here) part(layer, inked, k, 0, h - rise, w, rise, x, y, short);
}

function openSheet(layer, k, wide, x, y, short) {
  const { w, h } = OPEN, tall = h - (short ? BLANK[1] - BLANK[0] : 0);
  layer.rect(x + 2, y + 3, wide, tall, table[0]);
  part(layer, OPEN, k, (w - wide) >> 1, 0, wide, h, x, y, short);
  if (wide === w) return;
  layer.rect(x, y, 5, tall, ivory[2]);
  layer.rect(x + wide - 5, y, 5, tall, ivory[2]);
}

function voyage(layer, { here, known }, first, last, x, y, age, still, short) {
  const { w: folded, h } = FOLDED.sheet, spread = OPEN.w - folded, turns = still ? 3 : UNFOLD.filter(at => age >= at).length;
  const grown = folded + Math.round((spread * turns) / 3), left = OPEN.w + folded - grown;
  const flown = still ? 1 : Math.floor(Math.min(1, Math.max(0, age - 0.35) / 0.9) * 18) / 18;
  for (let k = first; k <= last; k++) {
    const wide = k === here ? grown : k === here - 1 ? left : folded;
    if (wide === folded) foldedSheet(layer, k, here, x, y, k === here - 1 ? Math.round(h * flown) : h, short, known);
    x += wide;
  }
  for (let k = last, right = x; k >= first; k--) {
    const wide = k === here ? grown : k === here - 1 ? left : folded;
    right -= wide;
    if (wide !== folded) openSheet(layer, k, wide, right, y, short);
  }
}

function sheetHead(layer, x, y, title, name, under) {
  panel(layer, 'paper', x, y, LEAF, OPEN.h + 3);
  write(layer, title, x + 12, y + 12, { ...BARE, tint: INK });
  rule(layer, 'double', x + 12, y + 23, LEAF - 27);
  write(layer, measure(name, 'display') > LEAF - 27 ? name.replace(/^THE /, '') : name, x + 12, y + 36, { ...BARE, size: 'display', tint: RED_DEEP });
  write(layer, under[0] + under.slice(1).toLowerCase(), x + 12, y + 55, { ...BARE, size: 'text', tint: INK_SOFT });
  rule(layer, 'pencil', x + 12, y + 70, LEAF - 27);
}

function aircraftSheet(layer, x, y, { player: p, score }) {
  const ship = SHIPS[p.shipId], right = x + LEAF - 15, rows = [
    ['Score', comma(score)], ['Lives', p.lives], [ship.special, p.bombs], ['Hull', p.hp], ['Shield', p.shield], ['Power', p.level], ['Escorts', p.escorts],
    ['Sidewinder', p.sidewinder], ['Signature', p.signature],
  ];
  sheetHead(layer, x, y, 'Your aircraft', ship.name, ship.role);
  rows.forEach(([label, value], k) => {
    const top = y + 86 + k * 23;
    write(layer, label, x + 12, top + 1, { ...BARE, tint: INK_SOFT });
    write(layer, String(value), right, top - 1, { ...BARE, align: 1, size: 'numeral', tint: value ? INK : INK_FAINT });
    if (k < rows.length - 1) layer.rect(x + 12, top + 14, LEAF - 27, 1, ivory[3]);
  });
}

function flagshipSheet(layer, x, y, { badge, flagship, hull, phases, advice }) {
  sheetHead(layer, x, y, 'Flagship file', flagship, hull);
  phases.forEach((name, k) => {
    write(layer, String(k + 1), x + 13, y + 85 + k * 23, { ...BARE, size: 'numeral', tint: INK_SOFT });
    write(layer, name, x + 25, y + 87 + k * 23, { ...BARE, tint: INK });
  });
  rule(layer, 'pencil', x + 12, y + 158, LEAF - 27);
  paragraph(layer, advice, x + 12, y + 172, LEAF - 27, { ...BARE, tint: INK });
  place(layer, MEDALS[badge], 0, x + ((LEAF - 60) >> 1), y + 232);
}

function shallowCard(layer, w, h, stage, age, { still, waiting, left: inset, right: outset, act, landed, slip, known }) {
  const sector = sectorAt(stage), here = stage - 1, more = here < STAGES.length - 1 ? 1 : 0, from = Math.max(16, inset),
    chart = w - Math.max(16, outset) - RAIL.w - OPEN.w - more * FOLDED.sheet.w, y = (h - OPEN.h + BLANK[1] - BLANK[0]) >> 1;
  part(layer, RAIL, here, 0, 0, RAIL.w, RAIL.h, chart, y, true);
  voyage(layer, { here, known }, here, here + more, chart + RAIL.w, y, age, still, true);
  place(layer, LOGO, tagged(LOGO, 'dark'), from - 2, 14);
  write(layer, act.name, from, 50, { tint: brass[4] });
  write(layer, act.title, from, 62, { tint: brass[4] });
  write(layer, 'SECTOR ' + two(stage), from, 82, { size: 'display', depth: 2, tint: oxblood[4] });
  if (!landed) return;
  const under = headline(layer, sector.name, from, 104 - slip, chart - from - 12);
  write(layer, sector.line, from, under + 4, { size: 'text', tint: ivory[4] });
  flagTag(layer, from, under + 20, sector.flagship);
  if (waiting) write(layer, 'Loading the sector', from, h - 24, { size: 'text', tint: ivory[3] });
}

export function sectorCard(layer, w, h, stage, age, { still = false, touch = false, pad = false, waiting = false, left: inset = 0, right: outset = 0, game, known = stage } = {}) {
  const sector = sectorAt(stage), act = actAt(stage), wide = w >= 720, landed = still || age > 0.12;
  const slip = still || age > 0.17 ? 0 : 3, heading = act.name + '   ' + act.title;
  chartTable(layer, w, h);
  if (h < SHALLOW) {
    shallowCard(layer, w, h, stage, age, { still, waiting, left: inset, right: outset, act, landed, slip, known });
    return;
  }
  if (wide) {
    const oy = Math.max(0, (h - 450) >> 1), chart = (w - FOLDED.sheet.w * 5 - OPEN.w) >> 1,
      flanked = game && chart >= LEAF + 24, left = flanked ? chart - LEAF - 12 : chart, right = w - left;
    voyage(layer, { here: stage - 1, known }, 0, STAGES.length - 1, chart, oy + 122, age, still);
    if (flanked) {
      aircraftSheet(layer, left, oy + 122, game);
      flagshipSheet(layer, right - LEAF, oy + 122, sector);
    }
    place(layer, LOGO, tagged(LOGO, 'dark'), left - 2, oy + 10);
    write(layer, heading, left, oy + 42, { tint: brass[4] });
    if (landed) headline(layer, sector.name, left, oy + 58 - slip, 500);
    write(layer, 'SECTOR ' + two(stage), right, oy + 42, { align: 1, size: 'display', depth: 2, tint: oxblood[4] });
    write(layer, sector.line, right, oy + 62, { align: 1, size: 'text', tint: ivory[4] });
    if (!flanked) flagTag(layer, right - 148, oy + 76, sector.flagship);
    if (waiting || !touch)
      write(layer, waiting ? 'Loading the sector' : (pad ? PAD.a : keycap('ENTER')) + ' fly on', right, oy + 433, { align: 1, size: 'text', tint: ivory[3] });
    return;
  }
  const cx = w >> 1, here = stage - 1, lines = wrap(sector.name, 262, 'titling').length, tall = 46 + lines * 32 + OPEN.h;
  const top = Math.max(6, (h - tall - 26) >> 1), y = top + 38 + lines * 32, aside = w >= RAIL.w + OPEN.w + FOLDED.sheet.w * 2 + 12;
  const first = aside ? Math.max(0, here - 1) : here, last = aside ? Math.min(STAGES.length - 1, here + 1) : here;
  const across = RAIL.w + OPEN.w + (last - first) * FOLDED.sheet.w, left = (w - across) >> 1;
  write(layer, heading, cx, top, { align: 0.5, tint: brass[4] });
  write(layer, 'SECTOR ' + two(stage), cx, top + 13, { align: 0.5, size: 'display', depth: 2, tint: oxblood[4] });
  if (landed) headline(layer, sector.name, cx, top + 34 - slip, 262, { align: 0.5 });
  voyage(layer, { here, known }, first, last, left + RAIL.w, y, age, still);
  place(layer, RAIL, here, left, y);
  write(layer, sector.line, cx, y + OPEN.h + 7, { align: 0.5, size: 'text', tint: ivory[4] });
  if (waiting) write(layer, 'Loading the sector', cx, y + OPEN.h + 19, { align: 0.5, size: 'text', tint: ivory[3] });
}

export function waitPage(layer, w, h) {
  chartTable(layer, w, h);
  write(layer, 'Loading the chart', w >> 1, h >> 1, { align: 0.5, size: 'text', tint: ivory[3] });
}

function through(layer, w, h, age, still) {
  const { sky, fleet, sea, wreck, flight, gate, glow } = GATE, view = look(sky, w, h),
    k = still ? 0.35 : Math.min(1, age / ACT_PAGE), push = k * k * 0.7 + k * 0.3;
  const [first] = glow.tag('sea'), [flash, after] = glow.tag('strike'),
    since = still ? 9 : Math.min(...BOLTS.map(at => (age >= at ? age - at : 9)));
  const wave = still ? first : sea.at(age, 'sea'),
    lit = since < 0.06 ? flash : since < 0.17 ? after : since > 0.24 && since < 0.3 ? flash : wave;
  const climb = Math.round((1 - k) * 22) - 6, near = { dx: -Math.round(push * 80), dy: Math.round(push * 20) },
    far = { dx: Math.round(push * 44), dy: Math.round(push * 9) }, away = { dx: Math.round(k * 5), dy: climb };
  const middle = Math.round(sky.w * 0.53), level = glow.points.horizon[0][1] + 10, craft = flight.frames[0],
    plume = { from: craft.ox - 16, to: craft.ox + craft.w + 5, top: craft.oy - 8, bottom: craft.oy + craft.h + 14 };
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
  const act = actAt(stage), cx = w >> 1, y = top + (w >= 700 ? 26 : 20), style = { align: 0.5, depth: 2 };
  through(layer, w, h, age, still);
  if (!still && age <= WORDS) return;
  write(layer, act.name, cx, y, { ...style, tint: brass[4] });
  if (!still && age <= WORDS + 0.15) return;
  const under = headline(layer, act.title, cx, y + 15 - (still || age > WORDS + 0.2 ? 0 : 3), w - 16, style);
  write(layer, act.line, cx, under, { align: 0.5, size: 'text', tint: ivory[4] });
}
