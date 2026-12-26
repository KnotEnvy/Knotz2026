import { art } from './core/atlas.js';
import { keycap, measure, padkey, paragraph, write } from './core/text.js';
import { amber, brass, glass, graticule, ivory, NIGHT, INK, INK_FAINT, INK_SOFT, PAPER, panel, place, rule, slate, RED, RED_DEEP } from './kit.js';
import { bossWarningProgress } from '../timeline.js';
import { comma, sectorAt, two } from '../campaign.js';
import { SHIPS } from '../ships.js';
import { flank, WIDE } from '../ui/layout.js';

const DRUM = art('ui/panel_drum'), LAMP = art('ui/panel_lamp'), FACE = art('ui/panel_wake_dial#face'), NEEDLE = art('ui/panel_wake_dial#needle');
const LOGO = art('ui/logo_compact'), STAMP = art('ui/stamp');
const PLATES = [null, ...[1, 2, 3, 4, 5, 6].map(k => ['print', 'route', 'inked'].map(layer => art('ui/chart_sector' + k + '#' + layer, 178, 236)))];
const BADGES = Object.fromEntries(['vesper', 'aurelia', 'crown', 'leviathan', 'halcyon', 'sovereign'].map(name => [name, art('ui/badge_' + name)]));
const BARE = { shade: null };
const tagged = (sprite, name) => sprite.tag(name)[0];

export function chartPlate(layer, stage, x, y, progress = 0, named = true) {
  const [print, route, inked] = PLATES[stage] || PLATES[1], sector = sectorAt(stage), label = two(stage) + ' ' + sector.name;
  panel(layer, 'chart', x, y, 211, 267);
  if (print.standing) blank(layer, x + 14, y + 14, progress);
  else {
    const stop = Math.round(progress * (inked.length - 1));
    place(layer, print, Math.min(stop, print.length - 1), x + 14, y + 14);
    place(layer, route, Math.min(stop, route.length - 1), x + 14, y + 14);
    if (progress > 0) place(layer, inked, stop, x + 14, y + 14);
  }
  if (!named) return;
  const w = measure(label) + 10;
  layer.rect(x + 18, y + 18, w, 15, PAPER);
  layer.outline(x + 18, y + 18, w, 15, INK);
  write(layer, label, x + 23, y + 23, { ...BARE, tint: INK });
}

function blank(layer, x, y, progress) {
  for (let k = 10; k < 178; k += 28) layer.rect(x + k, y, 1, 236, INK_FAINT);
  for (let k = 8; k < 236; k += 28) layer.rect(x, y + k, 178, 1, INK_FAINT);
  for (let k = 26; k < 222; k += 6) layer.rect(x + 88, y + k, 1, 3, INK_SOFT);
  const run = Math.round(196 * progress);
  layer.rect(x + 88, y + 222 - run, 2, run, RED);
  layer.outline(x + 84, y + 17, 9, 9, RED_DEEP);
  write(layer, 'UNSURVEYED', x + 89, y + 228, { ...BARE, align: .5, tint: INK_SOFT });
}

function stores(layer, x, y, wide, p) {
  const tight = (232 - wide) / 20, pad = 12 - Math.round(6 * tight), pitch = 108 - Math.round(8 * tight);
  const cells = [['POWER', p.level], ['ESCORTS', p.escorts], ['SIDEWINDER', p.sidewinder], ['SIGNATURE', p.signature], ['SHIELD', p.shield]];
  panel(layer, 'board', x, y, wide, 115);
  cells.forEach(([label, value], k) => {
    const cx = x + pad + k % 2 * pitch, cy = y + 12 + (k >> 1) * 31;
    named(layer, label, cx, cy + 3, 66);
    drum(layer, String(value || 0).padStart(2), cx + 70, cy, value ? ivory[5] : slate[3]);
  });
  const cx = x + pad + pitch, cy = y + 74, left = Math.ceil(26 * Math.min(1, (p.reflector || 0) / 6));
  named(layer, 'REFLECTOR', cx, cy + 3, 66);
  layer.rect(cx + 70, cy + 4, 30, 11, NIGHT);
  layer.rect(cx + 72, cy + 6, left, 7, glass[3]);
  layer.rect(cx + 72, cy + 6, left, 1, ivory[5]);
}

function named(layer, label, x, y, w) {
  panel(layer, 'placard', x, y, w, 13);
  write(layer, label, x + (w >> 1), y + 3, { ...BARE, align: .5, tint: ivory[4] });
}

function drum(layer, digits, x, y, tint) {
  const f = DRUM.frames[0], cut = (sx, w, dx) => layer.put(x + dx, y + f.oy, w, f.h, f.page, f.u + sx, f.v, 0, 255, 0xffffffff, 0);
  if (digits.length === 2) { cut(0, 16, 0); cut(26, f.w - 26, 16); }
  else place(layer, DRUM, 0, x, y);
  [...digits].forEach((ch, k) => { if (ch !== ' ') write(layer, ch, x + 8 + k * 11, y + 4, { ...BARE, align: .5, size: 'numeral', tint }); });
}

function instruments(layer, x, y, wide, game) {
  const p = game.player, ready = p.wake >= .5, resting = p.rollCooldown > 0, chain = game.combo.toFixed(1).replace('.', '');
  panel(layer, 'board', x, y, wide, 115);
  x -= Math.round((232 - wide) * .3);
  place(layer, FACE, 0, x + 10, y + 10);
  place(layer, NEEDLE, Math.round(Math.min(1, p.wake) * 32), x + 10, y + 10);
  place(layer, LAMP, tagged(LAMP, ready ? 'on' : 'off'), x + 112, y + 14);
  write(layer, ready ? 'ROLL CHARGED' : resting ? 'ROLL' : 'ROLL READY', x + 132, y + 19, { tint: ready ? ivory[5] : resting ? slate[3] : ivory[3] });
  drum(layer, '×' + chain, x + 112, y + 44, amber[3]);
  layer.rect(x + 135, y + 55, 2, 2, ivory[5]);
  named(layer, 'CHAIN', x + 158, y + 47, 54);
}

function controls(layer, x, y, wide, special) {
  const right = x + wide - 15, across = wide - 27;
  panel(layer, 'paper', x, y, wide, wide < 232 ? 203 : 192);
  write(layer, 'CONTROLS', x + 12, y + 10, { ...BARE, tint: INK });
  rule(layer, 'double', x + 12, y + 20, across);
  const rows = [[[...'WASD'].map(keycap).join(' '), 'MOVE'], [keycap('SPACE'), 'FIRE'], [keycap('SHIFT'), 'FOCUS'], [keycap('C'), 'ROLL'], [keycap('X'), special], [keycap('ESC'), 'PAUSE']];
  rows.forEach(([keys, label], k) => {
    write(layer, keys, x + 12, y + 32 + k * 17, { ...BARE, size: 'text', tint: INK });
    write(layer, label, right, y + 33 + k * 17, { ...BARE, align: 1, tint: INK_SOFT });
  });
  rule(layer, 'pencil', x + 12, y + 136, across);
  write(layer, `${padkey('stick')} move  ${padkey('a')} fire  ${padkey('x')} roll  ${padkey('b')} ${special.toLowerCase()}`, x + 12, y + 144, { ...BARE, size: 'text', tint: INK_SOFT });
  paragraph(layer, 'Graze shots to fill WAKE. Past the red mark, the roll is charged.', x + 12, y + 158, across, { ...BARE, tint: INK });
}

function dossier(layer, x, y, wide, game) {
  const right = x + wide - 15, across = wide - 27;
  const sector = sectorAt(game.stage), badge = BADGES[sector.badge], boss = game.boss, fallen = game._transition > 0, phase = boss ? boss.phase : fallen ? 4 : 0;
  panel(layer, 'paper', x, y, wide, 192);
  write(layer, 'FLAGSHIP FILE', x + 12, y + 10, { ...BARE, tint: INK });
  write(layer, 'SECTOR ' + two(game.stage), right, y + 10, { ...BARE, align: 1, tint: INK_SOFT });
  rule(layer, 'double', x + 12, y + 20, across);
  place(layer, badge, tagged(badge, 'met'), x + 12, y + 32);
  write(layer, sector.flagship, x + 46, y + 32, { ...BARE, size: 'display', tint: phase ? RED_DEEP : INK });
  write(layer, sector.hull, x + 46, y + 51, { ...BARE, tint: INK_SOFT });
  rule(layer, 'pencil', x + 12, y + 65, across);
  sector.phases.forEach((name, k) => {
    const ty = y + 78 + k * 17, live = phase === k + 1, done = phase > k + 1;
    write(layer, String(k + 1), x + 14, ty - 1, { ...BARE, size: 'numeral', tint: live ? RED_DEEP : INK_SOFT });
    const end = write(layer, name, x + 28, ty, { ...BARE, tint: live ? RED_DEEP : done ? INK_FAINT : INK });
    if (done) layer.rect(x + 25, ty + 3, end - x - 22, 1, RED);
    if (live) { layer.rect(right - 5, ty + 1, 5, 5, RED); layer.rect(end + 5, ty + 3, right - 11 - end, 1, INK_FAINT); }
  });
  rule(layer, 'pencil', x + 12, y + 126, across);
  if (fallen) place(layer, STAMP, tagged(STAMP, 'cleared'), x + 118, y + 142);
  else paragraph(layer, sector.advice, x + 12, y + 138, across, { ...BARE, tint: INK_SOFT });
}

export const sighted = game => game.boss || game._transition > 0 || bossWarningProgress(game) >= 0;

export function sidesKey({ game, model }, { x, y, w, h }) {
  const base = [w, h, x, y, model?.tone];
  if (w < WIDE || !game) return base.join();
  const p = game.player;
  return [...base, game.stage, Math.round(game.progress * 16), sighted(game), game.boss?.phase, game._transition > 0, p.shipId, p.level, p.escorts, p.sidewinder, p.signature, p.shield,
    Math.ceil(26 * Math.min(1, (p.reflector || 0) / 6)), Math.round(p.wake * 32), p.wake >= .5, p.rollCooldown > 0, game.combo.toFixed(1), Math.floor(Math.max(model.best || 0, game.practiceStage ? 0 : game.score)), model.lesson, model.touch].join();
}

export function drawSides(layer, view, around) {
  const { x: fx, y: fy, w, h } = around, { game, model } = view;
  graticule(layer, fx - 265, fy, w, h);
  layer.rect(fx - 3, fy - 3, 276, 456, NIGHT);
  layer.outline(fx - 2, fy - 2, 274, 454, brass[2]);
  if (model?.sill) panel(layer, 'board', fx - 3, fy + 453, 279, h - fy - 450);
  if (w < WIDE || !game) return;
  const { gap, panel: wide } = flank(fx), left = fx - gap - wide - 1, right = fx + 270 + gap;
  panel(layer, 'paper', left + 6, fy + 18, 211, 267);
  chartPlate(layer, game.stage, left, fy + 12, game.practiceStage || game._transition > 0 ? 1 : game.boss ? 1 : game.progress);
  if (sighted(game)) place(layer, STAMP, tagged(STAMP, 'flagship'), left + 30, fy + 52);
  stores(layer, left, fy + 290, wide, game.player);
  place(layer, LOGO, tagged(LOGO, 'dark'), left + 2, fy + 420);
  instruments(layer, right, fy + 12, wide, game);
  panel(layer, 'tag', right, fy + 136, wide, 19);
  write(layer, 'BEST ' + comma(Math.max(model.best || 0, game.practiceStage ? 0 : game.score)), right + 18, fy + 142, { ...BARE, size: 'text', tint: INK });
  if (game.practiceStage) write(layer, 'UNRANKED DRILL', right + wide - 10, fy + 142, { ...BARE, align: 1, tint: INK_SOFT });
  if (model.touch) return;
  if (model.lesson && !sighted(game)) controls(layer, right, fy + 166, wide, SHIPS[game.player.shipId]?.special || 'NOVA');
  else dossier(layer, right, fy + 166, wide, game);
}
