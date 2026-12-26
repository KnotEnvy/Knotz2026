import { art } from './core/atlas.js';
import { keycap, measure, write } from './core/text.js';
import { brass, ivory, slate, oxblood, graticule, INK, INK_SOFT, PAPER, panel, place, RED, rule, table } from './kit.js';
import { backdrop } from './backdrop.js';
import { chartPlate } from './sides.js';
import { actAt, sectorAt, SECTORS, STAGES, two } from '../campaign.js';

const LOGO = art('ui/logo_compact'), CURSOR = art('ui/cursor'), WIDE = art('ui/chart_route', 800, 450), TALL = art('ui/chart_route_phone', 270, 480), PICTURE = art('title/interlude', 800, 450);
export const CARD_TIME = 2.4;
export const ACT_PAGE = 3;

function disc(layer, x, y, r, tint) {
  for (let dy = -r; dy <= r; dy++) { const half = Math.floor(Math.sqrt((r + .5) ** 2 - dy * dy)); layer.rect(x - half, y + dy, half * 2 + 1, 1, tint); }
}

export function routeMarks(layer, x, y, step, current, { ink = INK, soft = INK_SOFT, ground = PAPER, inked = current } = {}) {
  for (const k of STAGES.keys()) {
    const cx = x + k * step, done = k < current;
    if (k < 5) for (let dx = 9; dx < step - 8; dx += 5) layer.rect(cx + dx, y, 3, 1, k + dx / step < inked ? RED : soft);
    disc(layer, cx, y, done || k === current ? 6 : 5, done || k === current ? RED : soft);
    if (done) { for (let i = 0; i < 6; i++) layer.rect(cx - 2 + i, y + (i < 2 ? i : 2 - (i - 2)), 1, 1, ground); }
    else { disc(layer, cx, y, 4, ground); if (k === current) disc(layer, cx, y, 1, RED); }
    write(layer, two(k + 1), cx + 1, y + 10, { align: .5, shade: null, tint: k <= current ? ink : soft });
  }
}

const head = (text, room) => measure(text, 'titling') <= room ? 'titling' : 'display';

export function sectorCard(layer, w, h, stage, age, { still = false, touch = false } = {}) {
  const sector = sectorAt(stage), act = actAt(stage), wide = w >= 720, route = wide ? WIDE : TALL;
  const inked = still ? 1 : Math.floor(Math.min(1, Math.max(0, age - .25) / 1.1) * 16) / 16, landed = still || age > .12;
  graticule(layer, (w >> 1) - 400, (h >> 1) - 225, w, h);
  const oy = Math.max(0, (h - (wide ? 450 : 480)) >> 1), ox = wide ? (w - 800) >> 1 : (w - 270) >> 1;
  if (!route.standing) {
    const [from] = route.tags['sector' + stage] || [0];
    place(layer, route, from, ox, oy);
  } else {
    const px = ox + (wide ? 72 : 28), py = oy + (wide ? 82 : 12);
    for (const off of [10, 5]) panel(layer, 'paper', px + off, py + off, 211, 267);
    chartPlate(layer, stage, px, py - (landed ? 0 : 3), 0, false);
  }
  const [ax, y] = wide ? [ox + 340, oy + 104] : [w >> 1, oy + 292];
  const align = wide ? 0 : .5, size = head(sector.name, wide ? w - ax - 20 : w - 16), tall = size === 'titling', by = tall ? 14 : 0;
  write(layer, act.name + '   ' + act.title, ax, y, { align, tint: brass[4] });
  write(layer, 'SECTOR ' + two(stage), ax, y + 22, { align, size: 'display', depth: 2, tint: oxblood[4] });
  if (landed) write(layer, sector.name, ax, y + (tall ? 45 : 44) - (still || age > .17 ? 0 : 3), { align, size, depth: 2 });
  const long = measure(sector.name, size), left = wide ? ax : ax - (long >> 1);
  rule(layer, 'route', left, y + 64 + by, Math.round(long * inked));
  write(layer, sector.line, ax, y + 76 + by, { align, size: 'text', tint: ivory[4] });
  const tag = Math.max(150, measure('Flagship: ' + sector.flagship, 'text') + 34), tx = wide ? ax : ax - (tag >> 1);
  panel(layer, 'tag', tx, y + 96 + by, tag, 19);
  write(layer, 'Flagship: ' + sector.flagship, tx + 18, y + 102 + by, { size: 'text', shade: null, tint: INK });
  if (!wide) routeMarks(layer, (w >> 1) - 85, y + 136 + by, 34, stage - 1, { ink: ivory[5], soft: slate[3], ground: table[1], inked: stage - 2 + inked });
  else STAGES.forEach(n => {
    const ry = y + 132 + by + (n - 1) * 13, tint = n === stage ? ivory[5] : n < stage ? ivory[3] : slate[3], here = SECTORS[n];
    if (n === stage) place(layer, CURSOR, 0, ax - 12, ry - 2);
    const from = write(layer, two(n) + '  ' + here.name, ax, ry, { tint }) + 5, to = ax + 250 - measure(here.flagship);
    for (let x = from; x < to - 4; x += 4) layer.rect(x, ry + 5, 1, 1, tint);
    write(layer, here.flagship, ax + 250, ry, { align: 1, tint });
    if (n < stage) layer.rect(ax - 3, ry + 3, Math.round((from - ax) * (n === stage - 1 ? inked : 1)), 1, RED);
  });
  if (!wide) return;
  place(layer, LOGO, LOGO.tag('dark')[0], Math.max(16, ox + 16), oy + 10);
  if (!touch) write(layer, keycap('ENTER') + ' fly on', Math.min(w - 16, ox + 764), oy + 426, { align: 1, size: 'text', tint: ivory[3] });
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
