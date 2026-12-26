import { art } from './core/atlas.js';
import { measure, write } from './core/text.js';
import { amber, brass, glass, ivory, NIGHT, oxblood, panel, place, rule, slate, tagged, INK, INK_SOFT } from './kit.js';
import { actBreak, bossWarningProgress, interludeProgress, BOSS_WARNING_LEAD } from '../timeline.js';
import { comma, sectorAt, two } from '../campaign.js';

const DROP = slate[0], BRIGHT = ivory[5], DIM = ivory[3];
const ICONS = art('ui/hud_icons'), LIFE = art('ui/hud_life'), BOMB = art('ui/hud_bomb'), MARKER = art('ui/hud_marker'),
  HULL = art('ui/hud_hull');
const VANE = art('ui/hud_wake'), BAR = art('ui/hud_boss'), HAZARD = art('ui/hud_hazard'), SEAL = art('ui/stamp_cleared'), HEAD = art('ui/letterhead');
const PLACES = [1, 2, 3, 4, 5, 6].map(n => art('ui/place_sector' + n));
const PRESS = [
    [-0.1, -14],
    [-0.05, -6],
    [0, 0],
    [0.07, -9],
  ],
  LOW = 182,
  LANDFALL = 84;
const VANES = 16, CELL = 38, BAND = 150;
const LOADOUT = [
  ['power', 'level'], ['escort', 'escorts'], ['sidewinder', 'sidewinder'], ['signature', 'signature'], ['shield', 'shield'],
  ['reflector', 'reflector'],
];
const TONES = { plain: [slate[2], ivory[4]], alert: [oxblood[4], ivory[5]], gain: [glass[2], glass[3]], prize: [brass[3], brass[5]] };
const SHADE = [224, 216, 204, 168, 96, 40];
const step = (value, count) => Math.round(value * count);

function marker(hud, name, x, y) {
  const index = tagged(MARKER, name), f = MARKER.frames[index];
  for (const [dx, dy] of [[1, 1], [1, 0], [0, 1]])
    hud.put(x + f.ox + dx, y + f.oy + dy, f.w, f.h, f.page, f.u, f.v, 4, 255, DROP, 0);
  place(hud, MARKER, index, x, y);
}

export function points(hud, game, x, y) {
  write(hud, String(Math.floor(game.score)).padStart(8, '0'), x, y, { size: 'numeral' });
}

export function chain(hud, game, left, y) {
  if (game.combo < 1.05) return;
  const x = write(hud, '×' + game.combo.toFixed(1), left, y, { size: 'numeral', tint: amber[3] });
  write(hud, 'CHAIN', x + 4, y, { tint: DIM });
  hud.rect(x + 4, y + 8, 27, 2, DROP);
  hud.rect(x + 3, y + 7, step(Math.max(0, Math.min(1, game._comboClock / 4)), 27), 2, amber[3]);
}

export function stock(hud, p, x, y, drop) {
  for (let k = 0; k < p.lives; k++) place(hud, LIFE, 0, x - k * 13, y);
  for (let k = 0; k < p.bombs; k++) place(hud, BOMB, 0, x + 6 - k * 8, y + drop);
}

const trail = { id: 0, phase: 0, at: 1 };
function flagship(hud, boss, time, game, dt) {
  const phase = Math.max(1, Math.min(3, boss.phase || 1)) - 1, foot = game._bossGate(phase + 1),
    health = (boss.hp / boss.maxHp - foot) / (game._bossGate(phase) - foot);
  write(hud, boss.name, 135, 3, { align: 0.5, track: 1 });
  place(hud, BAR, 0, 74, 11);
  for (let k = 0; k < 3; k++) {
    const live = k === phase, guard = live && boss.guard, at = 75 + k * 40;
    const left = guard && boss.plate ? boss.plate.left : health,
      fill = k > phase ? CELL : live ? Math.max(1, step(Math.max(0, Math.min(1, left)), CELL)) : 0;
    if (live && !guard) {
      if (trail.id !== boss.id || trail.phase !== k) Object.assign(trail, { id: boss.id, phase: k, at: left });
      trail.at = Math.max(left, trail.at - dt * 0.12);
      hud.rect(at + fill, 12, step(Math.min(1, trail.at), CELL) - fill, 5, ivory[4]);
    }
    hud.rect(at, 12, fill, 5, guard ? slate[3] : live ? oxblood[4] : oxblood[2]);
    hud.rect(at, 12, fill, 1, guard ? ivory[4] : live ? oxblood[5] : oxblood[3]);
    if (guard) for (let x = Math.floor(time * 10) % 6; x < fill - 1; x += 6) hud.rect(at + x, 13, 2, 4, ivory[3]);
  }
}

function rail(hud, game) {
  const done = step(Math.max(0, Math.min(1, game.progress)), 78);
  write(hud, two(game.stage), 92, 5, { align: 1, tint: DIM });
  hud.rect(97, 9, 78, 1, DROP);
  hud.rect(96, 8, 78, 1, DIM);
  for (let k = 0; k < 5; k++) hud.rect(96 + ((k * 77) >> 2), 7, 1, 3, DIM);
  hud.rect(96, 8, done, 1, BRIGHT);
  marker(hud, 'flag', 176, 6);
  marker(hud, 'craft', 94 + done, 6);
}

export function arsenal(hud, p, x, y, pitch, size = 'label') {
  for (const [icon, key] of LOADOUT) {
    const value = Math.ceil(p[key] || 0);
    place(hud, ICONS, tagged(ICONS, icon), x, y);
    write(hud, String(value), x + 10, y + (size === 'label' ? 1 : 0), { size, tint: value ? BRIGHT : slate[3] });
    x += pitch;
  }
}

export function hullBar(hud, p, time, hurt, left, y) {
  const low = p.hp <= 1 && time % 0.5 < 0.25, x = write(hud, 'HULL', left, y, { tint: low ? oxblood[5] : DIM }) + 4;
  for (let k = 0; k < p.maxHp; k++)
    place(hud, HULL, tagged(HULL, k < p.hp ? (low ? 'hit' : 'full') : k < p.hp + hurt ? 'hit' : 'empty'), x + k * 8, y);
}

export function wakeBar(hud, p, right, y) {
  const charged = p.wake >= 0.5, lit = step(p.wake, VANES), left = right - VANES * 5 - 1;
  write(hud, 'WAKE', left - 5, y, { align: 1, tint: DIM });
  for (let k = 0; k < VANES; k++)
    place(hud, VANE, tagged(VANE, k < lit ? (charged ? 'charged' : 'fill') : 'empty'), left + k * 5 + (k >= VANES / 2 ? 2 : 0), y);
  hud.rect(left + (VANES / 2) * 5, y - 2, 1, 9, charged ? brass[4] : DIM);
}

function shade(layer, y, rows, fall) {
  for (let k = 0; k < SHADE.length; k++) layer.rect(0, fall > 0 ? y + k * rows : y - (k + 1) * rows, 270, rows, NIGHT, SHADE[k]);
}

function warning(layer, game, progress, reduced) {
  const seconds = progress * BOSS_WARNING_LEAD, left = BOSS_WARNING_LEAD - seconds;
  const open = reduced ? 1 : seconds < 0.06 ? 0.3 : seconds < 0.12 ? 1.08 : left < 0.06 ? 0.2 : left < 0.12 ? 0.6 : 1;
  const tall = Math.round(56 * open), y = BAND + 23 - (tall >> 1) - 8,
    frame = reduced ? 0 : Math.floor(seconds / 0.06) % HAZARD.length;
  layer.rect(0, y, 270, tall + 16, NIGHT);
  for (let x = 0; x < 270; x += 16) {
    place(layer, HAZARD, frame, x, y);
    place(layer, HAZARD, HAZARD.length - 1 - frame, x, y + tall + 8);
  }
  layer.rect(0, y + 8, 270, tall, oxblood[4]);
  layer.rect(0, y + 8, 270, 1, oxblood[5]);
  layer.rect(0, y + 7 + tall, 270, 1, oxblood[2]);
  if (open < 1) return;
  write(layer, 'WARNING', 135, BAND - 1, { size: 'titling', shade: oxblood[1], align: 0.5, track: 2, depth: 2 });
  const { flagship } = sectorAt(game.stage), half = (measure(flagship, 'display') >> 1) + 9;
  write(layer, flagship, 135, BAND + 33, { size: 'display', shade: oxblood[1], align: 0.5 });
  for (const x of [12, 135 + half]) layer.rect(x, BAND + 38, 123 - half, 2, oxblood[2]);
}

function strip(hud, { text, tone = 'plain', age = 1, left = 1, note }, y, reduced) {
  const [edge, ink] = TONES[tone], w = measure(text) + (note ? measure(note, 'text') + 7 : 0),
    open = reduced ? 1 : Math.min(1, age / 0.1, left / 0.1), x = 135 - (w >> 1), half = Math.round((w / 2 + 7) * open);
  hud.rect(135 - half, y + 9, half * 2, 1, edge);
  if (open < 1) return;
  hud.rect(135 - half, y - 3, half * 2, 12, NIGHT);
  const next = write(hud, text, x, y, { tint: ink });
  if (note) write(hud, note, next + 6, y, { tint: BRIGHT, size: 'text' });
}

function tally(hud, game, slip, reduced) {
  const age = slip.age, rows = slip.rows, drop = reduced || age > 0.7 ? 0 : age > 0.65 ? 2 : age > 0.6 ? -40 : -300,
    since = age - slip.stampAt, press = reduced ? -1 : PRESS.findLastIndex(([at]) => since >= at),
    jolt = press === 2 ? 2 : press === 3 && since < 0.11 ? 1 : 0;
  const low = game.stage === 6, x = 36, y = (low ? LOW - drop : 88 + drop) + jolt, h = 126 + rows.length * 13,
    ink = [x + 74, y + h - 61], stage = game.stage - 1;
  panel(hud, 'paper', x, y, 201, h);
  write(hud, 'SECTOR ' + two(game.stage), x + 12, y + 12, { tint: INK_SOFT, shade: null });
  write(hud, sectorAt(game.stage).name, x + 186, y + 12, { tint: INK, shade: null, align: 1 });
  place(hud, HEAD, stage, x + 11, y + 25);
  rule(hud, 'double', x + 12, y + 58, 174);
  rows.forEach(([label, value], k) => {
    if (age < 1 + k * 0.14 && !reduced) return;
    write(hud, label, x + 12, y + 69 + k * 13, { tint: INK_SOFT, shade: null });
    write(hud, typeof value === 'number' ? comma(value) : value, x + 186, y + 67 + k * 13, { tint: INK, shade: null, align: 1, size: 'numeral' });
  });
  if (since >= (reduced ? 0 : PRESS[3][0])) place(hud, SEAL, stage, ...ink);
  if (press < 0 || since > 0.12) return;
  const lift = PRESS[press][1];
  if (lift) hud.rect(ink[0] - 2 - (lift >> 1), ink[1] + 3, SEAL.w, SEAL.h - 4, NIGHT, 90);
  panel(hud, 'board', ink[0] - 3, ink[1] - 1 + lift, SEAL.w + 6, SEAL.h + 3);
}

function naming(hud, { key, text, note, age }, { deck, wide, touch }, reduced) {
  const slot = LOADOUT.findIndex(([, name]) => name === key), low = slot >= 0;
  if (low && wide) return;
  const beside = !low && touch && !deck && !wide, at = key === 'lives' ? 14 : 20;
  const w = measure(text) + measure(note, 'text') + 18, over = low ? (deck ? 15 + slot * 43 : 9 + slot * 30) : deck ? 211 : 257;
  const y = low ? (deck ? 431 : 406) : deck ? 7 : beside ? 27 : key === 'lives' ? 19 : 29,
    x = Math.max(3, Math.min((beside ? 233 : 267) - w, over - (w >> 1)));
  const open = reduced || age >= 0.12, half = open ? 0 : age < 0.06 ? 6 : 2;
  if (beside) {
    const reach = key === 'lives' ? 22 : 18;
    hud.rect(228, at - 1, 4, y - at + 1, NIGHT);
    hud.rect(228, at - 1, reach + 3, 4, NIGHT);
    hud.rect(229, at, 2, y - at, brass[4]);
    hud.rect(229, at, reach + 1, 2, brass[4]);
  }
  hud.rect(x, y + half, w, 14 - half * 2, NIGHT);
  hud.outline(x, y + half, w, 14 - half * 2, brass[beside ? 4 : 3]);
  if (!beside) for (let k = 0; k < 4; k++) hud.rect(over - 3 + k, low ? y + 13 + k : y - k, 7 - k * 2, 1, brass[3]);
  if (!open) return;
  const next = write(hud, text, x + 6, y + 4, { tint: brass[4] });
  write(hud, note, next + 6, y + 4, { size: 'text', tint: BRIGHT });
}

function landfall(hud, { stage, age }, reduced) {
  const name = PLACES[stage - 1], [from, to] = name.tag('hold'), end = name.length - 1, frame = reduced ? from : name.at(age, [0, end], false);
  if (reduced ? age < name.spans(0, end) / 1000 : frame >= 0) place(hud, name, reduced ? Math.min(from + 1, to) : frame, 0, LANDFALL);
}

export function drawHud(view) {
  const { game, hud, model, time, reduced } = view, p = game.player, act = bossWarningProgress(game);
  if (game.mode === 'playing' || game.mode === 'paused') {
    shade(hud, 0, model.deck ? 3 : 5, 1);
    if (!model.deck) {
      points(hud, game, 5, 4);
      stock(hud, p, 253, 3, 13);
    }
    if (game.boss) flagship(hud, game.boss, time, game, view.dt);
    else if (!game.practiceStage) rail(hud, game);
    if (model.wide) hullBar(hud, p, time, model.hurt || 0, 5, 17);
    else if (!model.deck) {
      shade(hud, 450, 6, -1);
      chain(hud, game, 5, 16);
      arsenal(hud, p, 5, 425, 30);
      hullBar(hud, p, time, model.hurt || 0, 5, 438);
      wakeBar(hud, p, 265, 438);
    }
  }
  if (act >= 0) warning(hud, game, act, reduced);
  else if (model.slip?.age && interludeProgress(game) >= 0 && !actBreak(game)) tally(hud, game, model.slip, reduced);
  else {
    if (model.naming) naming(hud, model.naming, model, reduced);
    if (model.beat) landfall(hud, model.beat, reduced);
    if (model.strip) strip(hud, model.strip, 28, reduced);
  }
}
