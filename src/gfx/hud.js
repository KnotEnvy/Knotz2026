import { art, arts } from './core/atlas.js';
import { color } from './core/batch.js';
import { measure, write } from './core/text.js';
import { amber, brass, glass, ivory, NIGHT, oxblood, panel, place, rule, slate, tagged, INK, INK_SOFT } from './kit.js';
import { actBreak, bossWarningProgress, interludeProgress } from '../timeline.js';
import { BOSS_WARNING_LEAD } from '../sim/constants.js';
import { comma, sectorAt, two } from '../campaign.js';

const DROP = slate[0], BRIGHT = ivory[5], DIM = ivory[3];
const LIFE = art('ui/hud_life'), BOMB = art('ui/hud_bomb'), MARKER = art('ui/hud_marker'),
  HULL = art('ui/hud_hull'), SHIELD = art('ui/hud_shield'), ROLL = art('ui/hud_roll'), SHEET = art('ui/hud_wake_wide');
const VANE = art('ui/hud_wake'), BAR = art('ui/hud_boss'), HAZARD = art('ui/hud_hazard'), SEAL = art('ui/stamp_cleared'), HEAD = art('ui/letterhead');
const STORES = arts('fx/pickup_', ['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb']),
  STORED = { level: 'power', escorts: 'escort', bombs: 'bomb' };
const PLACES = [1, 2, 3, 4, 5, 6].map(n => art('ui/place_sector' + n));
const FLAGSHIPS = ['vesper', 'aurelia', 'crown', 'leviathan', 'halcyon', 'sovereign'].map(name => art('ui/warning_' + name));
const LIVERY = [
  ['#92bea4', '#3c8696', '#1c4850', '#0c1628'],
  ['#f59a3e', '#86331d', '#511e1b', '#160a10'],
  ['#8a5ad8', '#4c3286', '#221642', '#0f1129'],
  ['#6d8594', '#405364', '#2a3949', '#101722'],
  ['#b46f7e', '#88537c', '#623f73', '#1f193a'],
  ['#547aa8', '#30487a', '#1d284e', '#0f132a'],
].map(shades => shades.map(shade => color(shade)));
const PRESS = [
    [-0.1, -14],
    [-0.05, -6],
    [0, 0],
    [0.07, -9],
  ],
  LOW = 182,
  LANDFALL = 84;
const RAIL = 110, EDGE = 21, SLIM = 18, BOLD_EDGE = 27, VANES = 16, CELL = 38, BAND = 150, TITLE = 165, SPELL = 0.5, LETTER = 0.09;
const TONES = { plain: [slate[2], ivory[4]], alert: [oxblood[4], ivory[5]], gain: [glass[2], glass[3]], prize: [brass[3], brass[5]] };
const WORDS = {
  level: amber[2], escorts: slate[4], sidewinder: amber[3], signature: brass[4], shield: glass[3], reflector: color('#c08aff'), bombs: oxblood[5],
  route: ivory[5], loss: oxblood[4],
};
const VIOLET = [color('#54307e'), color('#8a58c8'), color('#c08aff')], RUNS_OUT = 2.5, ROLLS = 0.5, SPILL = 8;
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

export function chainShown({ loss }, game, reduced) {
  if (!loss) return game.combo;
  return reduced || loss.age >= ROLLS ? game.combo : Math.max(game.combo, loss.to + (loss.from - loss.to) * (1 - loss.age / ROLLS));
}

export function chain(hud, game, model, right, y, reduced) {
  const { loss } = model;
  if (game.combo < 1.05 && !loss) return;
  const left = right - 27, tint = !loss ? amber[3] : loss.age % 0.2 < 0.1 && !reduced ? oxblood[5] : oxblood[4];
  write(hud, '×' + chainShown(model, game, reduced).toFixed(1), left - 4, y, { size: 'numeral', tint, align: 1 });
  write(hud, 'CHAIN', left, y, { tint: loss ? tint : DIM });
  hud.rect(left - 1, y + 7, 28, 3, DROP);
  hud.rect(left - 1, y + 7, step(Math.max(0, Math.min(1, game._comboClock / 4)), 27), 2, tint);
}

export function times(layer, value, right, y, tint) {
  const digits = value.toFixed(1), left = right - measure(digits, 'display');
  write(layer, digits, left, y, { size: 'display', depth: 2, tint });
  write(layer, '×', left - 2, y + 2, { size: 'numeral', align: 1, tint });
}

export function stock(hud, p, right, y) {
  for (let k = 0; k < p.bombs; k++) place(hud, BOMB, 0, right - 7 - k * 9, y);
  const at = right - Math.max(3, p.bombs) * 9 - 12;
  write(hud, String(p.lives), at, y + 1, { size: 'numeral' });
  place(hud, LIFE, 0, at - 14, y);
}

function boldStock(hud, p, right, y) {
  for (let k = 0; k < p.bombs; k++) place(hud, BOMB, 0, right - 7 - k * 9, y + 2);
  const at = right - Math.max(3, p.bombs) * 9 - 3;
  write(hud, String(p.lives), at, y, { size: 'display', align: 1 });
  place(hud, LIFE, 0, at - measure(String(p.lives), 'display') - 14, y + 1);
}

const trail = { id: 0, phase: 0, at: 1 };
function flagship(hud, boss, x, time, game, dt, bold) {
  const phase = Math.max(1, Math.min(3, boss.phase || 1)) - 1, foot = game._bossGate(phase + 1),
    health = (boss.hp / boss.maxHp - foot) / (game._bossGate(phase) - foot);
  const y = bold ? 18 : 12, long = bold ? measure(boss.name, 'display') > 120 : measure(boss.name, 'label', 1) > 76, name = long ? boss.name.replace(/^THE /, '') : boss.name;
  if (bold) write(hud, name, x, 2, { align: 0.5, size: 'display' });
  else {
    const count = phase + 1 + '/3', end = write(hud, name, x - ((measure(name, 'label', 1) + 7 + measure(count)) >> 1), 2, { track: 1 });
    write(hud, count, end + 6, 2, { tint: DIM });
  }
  place(hud, BAR, 0, x - 61, y - 1);
  for (let k = 0; k < 3; k++) {
    const live = k === phase, guard = live && boss.guard, at = x + 20 - k * 40;
    const left = guard && boss.plate ? boss.plate.left : health,
      fill = k > phase ? CELL : live ? Math.max(1, step(Math.max(0, Math.min(1, left)), CELL)) : 0;
    if (live && !guard) {
      if (trail.id !== boss.id || trail.phase !== k) Object.assign(trail, { id: boss.id, phase: k, at: left });
      trail.at = Math.max(left, trail.at - dt * 0.12);
      hud.rect(at + fill, y, step(Math.min(1, trail.at), CELL) - fill, 5, ivory[4]);
    }
    hud.rect(at, y, fill, 5, guard ? slate[3] : live ? oxblood[4] : oxblood[3]);
    hud.rect(at, y, fill, 1, guard ? ivory[4] : live ? oxblood[5] : oxblood[4]);
    if (guard) for (let n = Math.floor(time * 10) % 6; n < fill - 1; n += 6) hud.rect(at + n, y + 1, 2, 4, ivory[3]);
  }
}

function rail(hud, game) {
  const done = step(Math.max(0, Math.min(1, game.progress)), 78);
  write(hud, two(game.stage), RAIL - 4, 4, { align: 1, tint: DIM });
  hud.rect(RAIL + 1, 8, 78, 1, DROP);
  hud.rect(RAIL, 7, 78, 1, DIM);
  for (let k = 0; k < 5; k++) hud.rect(RAIL + ((k * 77) >> 2), 6, 1, 3, DIM);
  hud.rect(RAIL, 7, done, 1, BRIGHT);
  marker(hud, 'flag', RAIL + 80, 5);
  marker(hud, 'craft', RAIL - 2 + done, 5);
}

export function hullBar(hud, p, time, hurt, left, y, bold) {
  const low = p.hp <= 1 && time % 0.5 < 0.25, tint = low ? oxblood[5] : DIM,
    x = !bold ? write(hud, 'HULL', left, y + 1, { tint }) + 4 : bold.under ? left : write(hud, 'HULL', left, 2, { tint, size: 'display' }) + 6;
  if (bold?.under) write(hud, 'HULL', left, 2, { tint, size: 'display' });
  for (let k = 0; k < p.maxHp; k++)
    place(hud, HULL, tagged(HULL, k < p.hp ? (low ? 'hit' : 'full') : k < p.hp + hurt ? 'hit' : 'empty'), x + k * 8, y);
  for (let k = p.shield - 1; k >= 0; k--) place(hud, SHIELD, 0, x + p.maxHp * 8 + 2 + k * 7, y);
}

function wakeBar(hud, p) {
  const charged = p.wake >= 0.5, lit = step(p.wake, VANES), left = 108, y = 440;
  hud.rect(77, y - 5, 116, 1, brass[2]);
  hud.rect(75, y - 4, 120, 1, NIGHT);
  hud.rect(75, y - 3, 120, 13 + SPILL, NIGHT);
  for (const x of [75, 194]) hud.rect(x, y - 3, 1, 13 + SPILL, brass[2]);
  for (const x of [76, 193]) hud.rect(x, y - 4, 1, 1, brass[2]);
  write(hud, 'WAKE', left - 5, y, { align: 1, tint: DIM });
  for (let k = 0; k < VANES; k++)
    place(hud, VANE, tagged(VANE, k < lit ? (charged ? 'charged' : 'fill') : 'empty'), left + k * 5 + (k >= VANES / 2 ? 2 : 0), y);
  hud.rect(left + (VANES / 2) * 5, y - 2, 1, 9, charged ? brass[4] : oxblood[4]);
}

export const over = game => game._transition > 0 || (game.mode !== 'playing' && game.mode !== 'paused');

export function wakeBoard(layer, p, left, y, ended) {
  const charged = p.wake >= 0.5, resting = p.rollCooldown > 0 || ended, lit = step(p.wake, VANES), half = left + 127;
  write(layer, 'WAKE', left, y, { tint: DIM });
  write(layer, resting && !ended ? 'ROLL COOLING' : charged ? 'ROLL CHARGED' : 'ROLL READY', left + 250, y, {
    align: 1,
    tint: resting ? slate[3] : charged ? amber[3] : DIM,
  });
  for (let k = 0; k < VANES; k++)
    place(layer, SHEET, tagged(SHEET, k < lit ? (charged ? 'charged' : 'fill') : 'empty'), left - 1 + k * 15 + (k >= VANES / 2 ? 9 : 0), y + 11);
  layer.rect(half, y + 9, 1, 15, charged ? brass[4] : oxblood[4]);
}

function band(hud, edge) {
  hud.rect(-SPILL, -SPILL, 270 + SPILL * 2, SPILL + edge, NIGHT);
  hud.rect(-SPILL, edge, 270 + SPILL * 2, 1, brass[2]);
}

function boldWord(hud, { text, key, value, age }, p, px, reduced) {
  const store = value && STORES[STORED[key] || key], lines = store ? [value] : value ? [text, value] : text.split(' '), tint = WORDS[key],
    w = store ? 19 + measure(value, 'display') : Math.max(...lines.map(line => measure(line, 'display'))), x = px(p.x),
    side = x + 30 + w > 266 ? -1 : 1, slide = reduced || age > 0.08 ? 0 : 4, left = side > 0 ? x + 28 - slide : x - 28 - w + slide, y = px(p.y) - 7;
  if (store) hud.whole(store, 0, left + 7, y + 7);
  lines.forEach((line, k) => {
    const top = y + (k - (lines.length - 1) / 2) * 17;
    if (key === 'loss' && k) times(hud, Number(line.slice(1)), left + w, top, oxblood[5]);
    else write(hud, line, store ? left + 19 : left, top, { tint: store ? BRIGHT : tint, size: 'display', depth: 2 });
  });
}

const span = ({ text, value }) => measure(text) + (value ? measure(value, 'numeral') + 5 : 0);
const sideOf = (word, x) => (x + 30 + span(word) > 266 ? -1 : 1);

function beside(hud, word, p, px, reduced) {
  const { text, key, value, age } = word, x = px(p.x), w = span(word), side = sideOf(word, x),
    slide = reduced || age > 0.08 ? 0 : 4, left = side > 0 ? x + 28 - slide : x - 28 - w + slide, y = px(p.y) - 6, tint = WORDS[key];
  const next = write(hud, text, left, y + 1, { tint, depth: 2 });
  if (value) write(hud, value, next + 5, y, { tint: key === 'loss' ? oxblood[5] : BRIGHT, size: 'numeral', depth: 2 });
}

function charged(hud, age, word, p, px, reduced) {
  const x = px(p.x), w = ROLL.w, fits = side => (side > 0 ? x + 28 + w < 266 : x - 28 - w > 4),
    wanted = word ? -sideOf(word, x) : 1, side = fits(wanted) ? wanted : -wanted, left = side > 0 ? x + 28 : x - 28 - w,
    y = px(p.y) - (word && side !== wanted ? 22 : 7), lit = !reduced && age < 0.24 && age % 0.12 < 0.06;
  place(hud, ROLL, tagged(ROLL, lit ? 'flash' : 'mark'), left, y);
}

function runsOut(hud, p, px) {
  if (!(p.reflector > 0 && p.reflector < RUNS_OUT)) return;
  const x = px(p.x) - 14, y = Math.min(431, px(p.y) + 31), lit = Math.ceil((p.reflector / RUNS_OUT) * 26);
  hud.rect(x, y, 28, 4, NIGHT);
  hud.rect(x + 1, y + 1, 26, 2, VIOLET[0]);
  hud.rect(x + 1, y + 1, lit, 1, VIOLET[2]);
  hud.rect(x + 1, y + 2, lit, 1, VIOLET[1]);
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
  const [light, body, low, shade] = LIVERY[game.stage - 1], { flagship } = sectorAt(game.stage), medal = FLAGSHIPS[game.stage - 1];
  layer.rect(0, y + 8, 270, tall, body);
  layer.rect(0, y + 8, 270, 1, light);
  layer.rect(0, y + 7 + tall, 270, 1, low);
  if (open < 1) return;
  place(layer, medal, reduced ? 0 : medal.at(seconds, 'loop', true), 5, BAND - 5);
  write(layer, 'WARNING', TITLE, BAND - 1, { size: 'titling', shade, align: 0.5, track: 2, depth: 2 });
  const half = (measure(flagship, 'display') >> 1) + 7, typed = reduced ? flagship.length : Math.floor((seconds - SPELL) / LETTER);
  if (typed > 0) write(layer, flagship.slice(0, typed), TITLE + 7 - half, BAND + 33, { size: 'display', shade });
  for (const x of [68, TITLE + half]) layer.rect(x, BAND + 38, TITLE - half - 68, 2, low);
}

function boldStrip(hud, { text, tone = 'plain', age = 1, left = 1 }, y, reduced) {
  const [edge, ink] = TONES[tone], w = measure(text, 'display'), open = reduced ? 1 : Math.min(1, age / 0.1, left / 0.1), half = Math.round((w / 2 + 7) * open);
  hud.rect(135 - half, y - 3, half * 2, 20, NIGHT);
  hud.rect(135 - half, y + 17, half * 2, 1, edge);
  if (open === 1) write(hud, text, 135, y, { tint: ink, size: 'display', align: 0.5 });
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

function tally(hud, game, slip, reduced, bold) {
  const age = slip.age, rows = slip.rows, drop = reduced || age > 0.7 ? 0 : age > 0.65 ? 2 : age > 0.6 ? -40 : -300,
    since = age - slip.stampAt, press = reduced ? -1 : PRESS.findLastIndex(([at]) => since >= at),
    jolt = press === 2 ? 2 : press === 3 && since < 0.11 ? 1 : 0;
  const pitch = bold ? 19 : 13, wide = bold ? 232 : 201, right = wide - 15, x = bold ? 20 : 36,
    y = (game.stage === 6 ? LOW - drop : (bold ? 70 : 88) + drop) + jolt, h = 126 + (bold ? 8 : 0) + (rows.length + (slip.praise ? 1 : 0)) * pitch, ink = [x + wide - 127, y + h - 61],
    stage = game.stage - 1, { name } = sectorAt(game.stage), top = bold ? y + 8 : y, face = bold ? 'display' : 'label';
  panel(hud, 'paper', x, y, wide, h);
  if (bold) write(hud, two(game.stage) + ' ' + name, x + (wide >> 1) - 1, y + 10, { tint: INK, shade: null, size: 'display', align: 0.5 });
  else {
    write(hud, 'SECTOR ' + two(game.stage), x + 12, y + 12, { tint: INK_SOFT, shade: null });
    write(hud, name, x + right, y + 12, { tint: INK, shade: null, align: 1 });
  }
  place(hud, HEAD, stage, x + ((wide - 179) >> 1), top + 25);
  rule(hud, 'double', x + 12, top + 58, wide - 27);
  const praised = slip.praise && (reduced || age >= 1 + rows.length * 0.14);
  if (praised) {
    const at = top + 71 + rows.length * pitch, [words, bonus] = slip.praise;
    write(hud, words, x + 12, at, { tint: oxblood[3], shade: null, size: face });
    const beside = !bold || measure(words, face) + measure(bonus, 'numeral') + 20 <= right;
    write(hud, bonus, beside ? x + right : x + 12, beside ? at - 2 : at + pitch - 2, { tint: oxblood[3], shade: null, align: beside ? 1 : 0, size: 'numeral' });
  }
  rows.forEach(([label, value, share], k) => {
    if (age < 1 + k * 0.14 && !reduced) return;
    write(hud, share && bold ? 'DOWNED' : label, x + 12, top + 69 + k * pitch, { tint: INK_SOFT, shade: null, size: face });
    if (share && !bold) {
      write(hud, value, x + right - 34, top + 69 + k * pitch, { tint: INK_SOFT, shade: null, align: 1 });
      value = share;
    }
    write(hud, typeof value === 'number' ? comma(value) : value, x + right, top + (bold ? 69 : 67) + k * pitch, {
      tint: INK,
      shade: null,
      align: 1,
      size: bold ? 'display' : 'numeral',
    });
  });
  if (since >= (reduced ? 0 : PRESS[3][0])) place(hud, SEAL, stage, ...ink);
  if (press < 0 || since > 0.12) return;
  const lift = PRESS[press][1];
  if (lift) hud.rect(ink[0] - 2 - (lift >> 1), ink[1] + 3, SEAL.w, SEAL.h - 4, NIGHT, 90);
  panel(hud, 'board', ink[0] - 3, ink[1] - 1 + lift, SEAL.w + 6, SEAL.h + 3);
}

function landfall(hud, { stage, age }, reduced) {
  const name = PLACES[stage - 1], [from, to] = name.tag('hold'), end = name.length - 1, frame = reduced ? from : name.at(age, [0, end], false);
  if (reduced ? age < name.spans(0, end) / 1000 : frame >= 0) place(hud, name, reduced ? Math.min(from + 1, to) : frame, 0, LANDFALL);
}

export function drawHud(view) {
  const { game, hud, model, time, reduced } = view, p = game.player, bold = model.small && model.wide, act = bossWarningProgress(game);
  if (game.mode === 'playing' || game.mode === 'paused') {
    if (act < 0) {
      runsOut(hud, p, view.px);
      if (model.word && bold) boldWord(hud, model.word, p, view.px, reduced);
      else if (model.word) beside(hud, model.word, p, view.px, reduced);
      if (model.charged >= 0) charged(hud, model.charged, model.word, p, view.px, reduced);
    }
    band(hud, bold ? (game.boss ? BOLD_EDGE : SLIM) : model.deck && !game.boss ? 13 : EDGE);
    if (bold) {
      hullBar(hud, p, time, model.hurt || 0, 5, game.boss ? 17 : 4, { under: !!game.boss });
      boldStock(hud, p, 265, 2);
    } else if (!model.deck) {
      hullBar(hud, p, time, model.hurt || 0, 5, 1);
      points(hud, game, 5, 11);
      stock(hud, p, 265, 0);
      chain(hud, game, model, 265, 11, reduced);
      if (!model.wide) wakeBar(hud, p);
    }
    if (game.boss) flagship(hud, game.boss, bold ? 131 : model.deck ? 135 : 141, time, game, view.dt, bold);
    else if (!game.practiceStage && !bold) rail(hud, game);
  }
  if (act >= 0) warning(hud, game, act, reduced);
  else if (model.slip?.age && interludeProgress(game) >= 0 && !actBreak(game)) tally(hud, game, model.slip, reduced, bold);
  else {
    if (model.beat?.age > 0) landfall(hud, model.beat, reduced);
    if (model.strip && !(bold && model.strip.rank === 0)) (bold ? boldStrip : strip)(hud, model.strip, bold ? (game.boss ? 33 : 24) : 28, reduced);
  }
}
