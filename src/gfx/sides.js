import { art, arts } from './core/atlas.js';
import { PAD, keycap, measure, paragraph, write } from './core/text.js';
import { amber, brass, graticule, ivory, neatline, NIGHT, INK, INK_FAINT, INK_SOFT, oxblood, PAPER, panel, place, rule, slate, tagged, RED, RED_DEEP } from './kit.js';
import { bossWarningProgress } from '../timeline.js';
import { SECTORS, comma, sectorAt, two } from '../campaign.js';
import { SHIPS } from '../ships.js';
import { flank, WIDE } from '../ui/layout.js';
import { deckKey, drawDeck } from './deck.js';
import { chainShown } from './hud.js';

const DRUM = art('ui/panel_drum'), LAMP = art('ui/panel_lamp'), FACE = art('ui/panel_wake_dial#face'),
  NEEDLE = art('ui/panel_wake_dial#needle');
const LOGO = art('ui/logo_compact'), FLAG = art('ui/stamp_flagship'), SEAL = art('ui/stamp_cleared'),
  SPOT = [0, [-68, -4], [-68, -4], [-68, -4], [8, 27], [-68, -4], [-68, -14]];
const PLATES = [null, ...[1, 2, 3, 4, 5, 6].map(k => ['print', 'route', 'inked'].map(layer => art('ui/chart_sector' + k + '#' + layer)))];
const BADGES = arts(
  'ui/badge_',
  SECTORS.slice(1).map(s => s.badge),
);
const BARE = { shade: null };

function chartPlate(layer, stage, x, y, progress) {
  const [print, route, inked] = PLATES[stage] || PLATES[1], label = two(stage) + ' ' + sectorAt(stage).name,
    stop = Math.round(progress * (inked.length - 1));
  panel(layer, 'chart', x, y, 211, 267);
  place(layer, print, Math.min(stop, print.length - 1), x + 14, y + 14);
  place(layer, route, Math.min(stop, route.length - 1), x + 14, y + 14);
  if (progress > 0) place(layer, inked, stop, x + 14, y + 14);
  const w = measure(label) + 10;
  layer.rect(x + 17, y + 15, w, 15, PAPER);
  layer.outline(x + 17, y + 15, w, 15, INK);
  write(layer, label, x + 22, y + 20, { ...BARE, tint: INK });
}

function stores(layer, x, y, wide, p) {
  const tight = (232 - wide) / 20, pad = 12 - Math.round(6 * tight), pitch = 108 - Math.round(8 * tight);
  const cells = [
    ['POWER', p.level], ['ESCORTS', p.escorts], ['SIDEWINDER', p.sidewinder], ['SIGNATURE', p.signature], ['SHIELD', p.shield],
    ['REFLECTOR', Math.ceil(p.reflector || 0)],
  ];
  panel(layer, 'board', x, y, wide, 115);
  cells.forEach(([label, value], k) => {
    const cx = x + pad + (k % 2) * pitch, cy = y + 12 + (k >> 1) * 31;
    named(layer, label, cx, cy + 3, 66);
    drum(layer, String(value || 0).padStart(2), cx + 70, cy, value ? ivory[5] : slate[3]);
  });
}

function named(layer, label, x, y, w) {
  panel(layer, 'placard', x, y, w, 13);
  write(layer, label, x + (w >> 1), y + 3, { ...BARE, align: 0.5, tint: ivory[4] });
}

function drum(layer, digits, x, y, tint) {
  const f = DRUM.frames[0],
    cut = (sx, w, dx) => layer.put(x + dx, y + f.oy, w, f.h, f.page, f.u + sx, f.v, 0, 255, 0xffffffff, 0);
  if (digits.length === 2) {
    cut(0, 16, 0);
    cut(26, f.w - 26, 16);
  } else place(layer, DRUM, 0, x, y);
  [...digits].forEach((ch, k) => {
    if (ch !== ' ') write(layer, ch, x + 8 + k * 11, y + 4, { ...BARE, align: 0.5, size: 'numeral', tint });
  });
}

const chainLeft = game => (game.combo < 1.05 ? 0 : Math.ceil(Math.max(0, Math.min(1, game._comboClock / 4)) * 13));

function instruments(layer, x, y, wide, { game, model, reduced }) {
  const p = game.player, ready = p.wake >= 0.5, resting = p.rollCooldown > 0, chain = chainShown(model, game, reduced).toFixed(1).replace('.', ''),
    lost = model.loss ? oxblood[4] : amber[3];
  panel(layer, 'board', x, y, wide, 115);
  x -= Math.round((232 - wide) * 0.3);
  place(layer, FACE, 0, x + 10, y + 10);
  place(layer, NEEDLE, Math.round(Math.min(1, p.wake) * 32), x + 10, y + 10);
  place(layer, LAMP, tagged(LAMP, resting ? 'off' : 'on'), x + 112, y + 14);
  write(layer, resting ? 'ROLL COOLING' : ready ? 'ROLL CHARGED' : 'ROLL READY', x + 132, y + 19, {
    tint: resting ? slate[3] : ready ? amber[3] : ivory[4],
  });
  drum(layer, '×' + chain, x + 112, y + 44, lost);
  layer.rect(x + 135, y + 55, 2, 2, ivory[5]);
  named(layer, 'CHAIN', x + 158, y + 47, 54);
  layer.rect(x + 158, y + 63, 54, 4, NIGHT);
  layer.rect(x + 159, y + 64, chainLeft(game) * 4, 2, lost);
}

function controls(layer, x, y, wide, special) {
  const right = x + wide - 15, across = wide - 27;
  panel(layer, 'paper', x, y, wide, wide < 232 ? 203 : 192);
  write(layer, 'CONTROLS', x + 12, y + 10, { ...BARE, tint: INK });
  rule(layer, 'double', x + 12, y + 20, across);
  const rows = [
    [[...'WASD'].map(keycap).join(' '), 'MOVE'],
    [keycap('SPACE'), 'FIRE'],
    [keycap('SHIFT'), 'FOCUS'],
    [keycap('C'), 'ROLL'],
    [keycap('X'), special],
    [keycap('ESC'), 'PAUSE'],
  ];
  rows.forEach(([keys, label], k) => {
    write(layer, keys, x + 12, y + 32 + k * 17, { ...BARE, size: 'text', tint: INK });
    write(layer, label, right, y + 33 + k * 17, { ...BARE, align: 1, tint: INK_SOFT });
  });
  rule(layer, 'pencil', x + 12, y + 136, across);
  write(layer, `${PAD.stick} move  ${PAD.a} fire  ${PAD.x} roll  ${PAD.b} ${special.toLowerCase()}`, x + 12, y + 144, {
    ...BARE,
    size: 'text',
    tint: INK_SOFT,
  });
  paragraph(layer, 'Graze shots to fill WAKE. Past the red mark, the roll is charged.', x + 12, y + 158, across, { ...BARE, tint: INK });
}

const filed = (game, model) => game._transition > 0 && (!model.slip || model.slip.age >= model.slip.stampAt);

function dossier(layer, x, y, wide, game, model) {
  const brief = model.touch, right = x + wide - 15, across = wide - 27;
  const sector = sectorAt(game.stage), badge = BADGES[sector.badge], boss = game.boss,
    title = measure(sector.flagship, 'display') > wide - 56 ? sector.flagship.replace(/^THE /, '') : sector.flagship,
    fallen = game._transition > 0, phase = boss ? boss.phase : fallen ? 4 : 0;
  panel(layer, 'paper', x, y, wide, brief ? 136 : 192);
  write(layer, 'FLAGSHIP FILE', x + 12, y + 10, { ...BARE, tint: INK });
  if (!brief) write(layer, 'SECTOR ' + two(game.stage), right, y + 10, { ...BARE, align: 1, tint: INK_SOFT });
  rule(layer, 'double', x + 12, y + 20, across);
  place(layer, badge, tagged(badge, 'met'), x + 12, y + 32);
  write(layer, title, x + 46, y + 32, { ...BARE, size: 'display', tint: phase ? RED_DEEP : INK });
  write(layer, brief ? sector.hull[0] + sector.hull.slice(1).toLowerCase() : sector.hull, x + 46, y + (brief ? 49 : 51), {
    ...BARE,
    ...(brief && { size: 'text' }),
    tint: INK_SOFT,
  });
  rule(layer, 'pencil', x + 12, y + 65, across);
  sector.phases.forEach((name, k) => {
    const ty = y + 78 + k * 17, live = phase === k + 1, done = phase > k + 1;
    write(layer, String(k + 1), x + 14, ty - 1, { ...BARE, size: 'numeral', tint: live ? RED_DEEP : INK_SOFT });
    const end = write(layer, name, x + 28, ty, { ...BARE, tint: live ? RED_DEEP : done ? INK_FAINT : INK });
    if (done) layer.rect(x + 25, ty + 3, end - x - 22, 1, RED);
    if (live) {
      layer.rect(right - 5, ty + 1, 5, 5, RED);
      layer.rect(end + 5, ty + 3, right - 11 - end, 1, INK_FAINT);
    }
  });
  if (brief) return;
  rule(layer, 'pencil', x + 12, y + 126, across);
  if (filed(game, model)) place(layer, SEAL, game.stage - 1, x + wide - 130, y + 131);
  else if (!fallen) paragraph(layer, sector.advice, x + 12, y + 138, across, { ...BARE, tint: INK_SOFT });
}

const sighted = game => game.boss || game._transition > 0 || bossWarningProgress(game) >= 0;

const topped = (game, model) => !game.practiceStage && model.record > 0 && game.score > model.record;
const settle = age => (age < 0.05 ? -4 : age < 0.1 ? -2 : 0);

export function sidesKey(view, { x, y, w, h }) {
  const { game, model } = view;
  const base = [w, h, x, y, model?.tone];
  if (model?.deck && game) return base.join() + deckKey(view);
  if (w < WIDE || !game) return base.join();
  const p = game.player;
  return [
    ...base,
    game.stage,
    Math.round(game.progress * 16),
    sighted(game),
    game.boss?.phase,
    game._transition > 0,
    filed(game, model),
    p.shipId,
    p.level,
    p.escorts,
    p.sidewinder,
    p.signature,
    p.shield,
    Math.ceil(p.reflector || 0),
    Math.round(p.wake * 32),
    p.wake >= 0.5,
    p.rollCooldown > 0,
    chainShown(model, game, view.reduced).toFixed(1),
    !!model.loss,
    chainLeft(game),
    model.record,
    topped(game, model),
    model.lesson,
    settle(model.leafed),
    model.touch,
  ].join();
}

export function drawSides(layer, view, around) {
  const { x: fx, y: fy, w, h } = around, { game, model } = view;
  graticule(layer, fx - 265, fy, w, h);
  if (!model?.deck || !game) neatline(layer, w, h);
  layer.rect(fx - 3, fy - 3, 276, 456, NIGHT);
  layer.outline(fx - 2, fy - 2, 274, 454, brass[2]);
  if (model?.deck && game) {
    drawDeck(layer, view, around);
    return;
  }
  if (model?.sill) panel(layer, 'board', fx - 3, fy + 453, 279, h - fy - 450);
  if (w < WIDE || !game) return;
  const { gap, panel: wide } = flank(fx), left = fx - gap - wide - 1, right = fx + 270 + gap;
  panel(layer, 'paper', left + 6, fy + 18, 211, 267);
  chartPlate(layer, game.stage, left, fy + 12, game.practiceStage || game._transition > 0 ? 1 : game.boss ? 1 : game.progress);
  if (sighted(game)) {
    const [dx, dy] = SPOT[game.stage] || SPOT[1], [mx, my] = (PLATES[game.stage] || PLATES[1])[0].points.flagship[0];
    place(layer, FLAG, 0, left + 14 + mx + dx, fy + 26 + my + dy);
  }
  stores(layer, left, fy + 290, wide, game.player);
  place(layer, LOGO, tagged(LOGO, 'dark'), left + 2, fy + 420);
  instruments(layer, right, fy + 12, wide, view);
  panel(layer, 'tag', right, fy + 136, wide, 19);
  if (topped(game, model)) write(layer, 'NEW BEST', right + 18, fy + 142, { ...BARE, tint: RED_DEEP });
  else write(layer, model.record ? 'BEST ' + comma(model.record) : 'NO BEST YET', right + 18, fy + 142, { ...BARE, size: 'text', tint: INK });
  if (game.practiceStage) write(layer, 'UNRANKED DRILL', right + wide - 10, fy + 142, { ...BARE, align: 1, tint: INK_SOFT });
  if (model.touch) {
    if (wide > 220) dossier(layer, right, fy + 166, wide - 56, game, model);
    return;
  }
  if (model.lesson && !sighted(game)) controls(layer, right, fy + 166, wide, SHIPS[game.player.shipId]?.special || 'NOVA');
  else dossier(layer, right, fy + 166 + settle(model.leafed), wide, game, model);
}
