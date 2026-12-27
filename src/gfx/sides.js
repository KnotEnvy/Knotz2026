import { art, arts } from './core/atlas.js';
import { PAD, keycap, measure, paragraph, wrap, write } from './core/text.js';
import { amber, brass, graticule, ivory, neatline, oxblood, NIGHT, INK, INK_FAINT, INK_SOFT, PAPER, panel, place, rule, slate, tagged, RED, RED_DEEP } from './kit.js';
import { chainShown, over, times } from './hud.js';
import { bossWarningProgress } from '../timeline.js';
import { actAt, SECTORS, STAGES, comma, sectorAt, two } from '../campaign.js';
import { SHIPS } from '../ships.js';
import { flightTime } from '../progress.js';
import { flank, WIDE } from '../ui/layout.js';
import { deckKey, drawDeck } from './deck.js';

const DRUM = art('ui/panel_drum'), LAMP = art('ui/panel_lamp'), FACE = art('ui/panel_wake_dial#face'),
  NEEDLE = art('ui/panel_wake_dial#needle');
const LOGO = art('ui/logo_compact'), FLAG = art('ui/stamp_flagship'), SEAL = art('ui/stamp_cleared'),
  SPOT = [0, [-68, -4], [-68, -4], [-68, -4], [8, 27], [-68, -4], [-68, -14]];
const PLATES = [null, ...[1, 2, 3, 4, 5, 6].map(k => ['print', 'route', 'inked'].map(layer => art('ui/chart_sector' + k + '#' + layer)))];
const BADGES = arts(
  'ui/badge_',
  SECTORS.slice(1).map(s => s.badge),
);
const PICKUPS = ['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector'].map(name => art('fx/pickup_' + name));
const OUTER = 128, VAST = 1020;
const BARE = { shade: null };

function chartPlate(layer, stage, x, y, progress, small) {
  const [print, route, inked] = PLATES[stage] || PLATES[1], label = two(stage) + ' ' + sectorAt(stage).name,
    stop = Math.round(progress * (inked.length - 1));
  panel(layer, 'chart', x, y, 211, 267);
  place(layer, print, Math.min(stop, print.length - 1), x + 14, y + 14);
  place(layer, route, Math.min(stop, route.length - 1), x + 14, y + 14);
  if (progress > 0) place(layer, inked, stop, x + 14, y + 14);
  const size = small ? 'display' : 'label', w = measure(label, size) + 10, h = small ? 22 : 15;
  layer.rect(x + 17, y + 15, w, h, PAPER);
  layer.outline(x + 17, y + 15, w, h, INK);
  write(layer, label, x + 22, y + (small ? 19 : 20), { ...BARE, size, tint: INK });
}

function stores(layer, x, y, wide, p, small) {
  const tight = (232 - wide) / 20, pad = 12 - Math.round(6 * tight), pitch = 108 - Math.round(8 * tight);
  const cells = [
    ['POWER', p.level], ['ESCORTS', p.escorts], ['SIDEWINDER', p.sidewinder], ['SIGNATURE', p.signature], ['SHIELD', p.shield],
    ['REFLECTOR', Math.ceil(p.reflector || 0)],
  ];
  panel(layer, 'board', x, y, wide, small ? 154 : 115);
  if (small) {
    cells.forEach(([label, value], k) => {
      const cy = y + 9 + k * 23, style = { size: 'display', depth: 2, tint: value ? ivory[5] : slate[3] };
      layer.whole(PICKUPS[k], 0, x + 20, cy + 7);
      write(layer, label, x + 36, cy, style);
      write(layer, String(value || 0), x + wide - 14, cy, { ...style, align: 1 });
    });
    return;
  }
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
  cut(0, 16, 0);
  cut(26, f.w - 26, 16);
  [...digits].forEach((ch, k) => {
    if (ch !== ' ') write(layer, ch, x + 8 + k * 11, y + 4, { ...BARE, align: 0.5, size: 'numeral', tint });
  });
}

function instruments(layer, x, y, wide, game, small) {
  const p = game.player, ended = over(game), ready = p.wake >= 0.5, resting = p.rollCooldown > 0 && !ended, dark = resting || ended;
  panel(layer, 'board', x, y, wide, 115);
  x -= Math.round((232 - wide) * 0.3);
  place(layer, FACE, 0, x + 10, y + 10);
  place(layer, NEEDLE, Math.round(Math.min(1, p.wake) * 32), x + 10, y + 10);
  place(layer, LAMP, tagged(LAMP, dark ? 'off' : 'on'), x + 112, y + 46);
  const tint = dark ? slate[3] : ready ? amber[3] : ivory[4];
  if (small) {
    write(layer, 'ROLL', x + 132, y + 37, { size: 'display', depth: 2, tint });
    write(layer, resting ? 'COOLING' : ready ? 'CHARGED' : 'READY', x + 132, y + 56, { size: 'display', depth: 2, tint });
    return;
  }
  write(layer, resting ? 'ROLL COOLING' : ready ? 'ROLL CHARGED' : 'ROLL READY', x + 132, y + 51, { tint });
}

const padRows = special => [
  [PAD.stick, 'MOVE'],
  [PAD.a, 'FIRE'],
  [PAD.lb, 'FOCUS'],
  [PAD.x, 'ROLL'],
  [PAD.b, special],
  [PAD.menu, 'PAUSE'],
];
const keyRows = special => [
  [[...'WASD'].map(keycap).join(' '), 'MOVE'],
  [keycap('SPACE'), 'FIRE'],
  [keycap('SHIFT'), 'FOCUS'],
  [keycap('C'), 'ROLL'],
  [keycap('X'), special],
  [keycap('ESC'), 'PAUSE'],
];

function scoreBoard(layer, x, y, wide, game, model, best, reduced) {
  const { loss } = model, tint = loss ? oxblood[5] : amber[3], right = x + wide - 14;
  panel(layer, 'board', x, y, wide, 34);
  write(layer, comma(Math.floor(game.score)), x + 12, y + 9, { size: 'display', depth: 2, tint: best ? brass[4] : ivory[5] });
  if (game.combo < 1.05 && !loss) return;
  times(layer, chainShown(model, game, reduced), right, y + 6, tint);
  layer.rect(right - 40, y + 24, 40, 2, NIGHT);
  layer.rect(right - 40, y + 24, chainLeft(game), 2, tint);
}

function controls(layer, x, y, wide, special) {
  const right = x + wide - 15, across = wide - 27;
  panel(layer, 'paper', x, y, wide, wide < 232 ? 203 : 192);
  write(layer, 'CONTROLS', x + 12, y + 10, { ...BARE, tint: INK });
  rule(layer, 'double', x + 12, y + 20, across);
  keyRows(special).forEach(([keys, label], k) => {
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
const advised = ({ small, strip }) => (small && strip?.note ? strip : null);

function briefCard(layer, x, y, wide, game, model) {
  const { stage, boss } = game, { badge, flagship, hull, phases } = sectorAt(stage), emblem = BADGES[badge], hint = advised(model),
    lines = (text, top, tint) => {
      for (const words of wrap(text.toUpperCase(), wide - 24, 'display')) {
        write(layer, words, x + 11, top, { ...BARE, size: 'display', tint });
        top += 18;
      }
      return top;
    };
  panel(layer, 'paper', x, y, wide, 112);
  if (hint) {
    const under = lines(hint.text, y + 14, RED_DEEP);
    rule(layer, 'pencil', x + 10, under + 3, wide - 23);
    lines(hint.note, under + 13, INK);
    return;
  }
  rule(layer, 'pencil', x + 10, y + 39, wide - 23);
  place(layer, emblem, tagged(emblem, 'met'), x + 10, y + 9);
  write(layer, flagship.replace(/^THE /, ''), x + 41, y + 14, { ...BARE, size: 'display', tint: boss || game._transition > 0 ? RED_DEEP : INK });
  if (filed(game, model)) place(layer, SEAL, stage - 1, x + ((wide - SEAL.w) >> 1), y + 46);
  else if (boss) {
    lines('Phase ' + boss.phase + ' of 3', y + 50, INK_SOFT);
    lines(phases[boss.phase - 1], y + 69, INK);
  } else lines(hull, y + 50, INK_SOFT);
}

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
  write(layer, title, x + (wide < 170 ? 41 : 46), y + 32, { ...BARE, size: 'display', tint: phase ? RED_DEEP : INK });
  write(layer, brief ? sector.hull[0] + sector.hull.slice(1).toLowerCase() : sector.hull, x + (wide < 170 ? 41 : 46), y + (brief ? 49 : 51), {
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

function voyageLog(layer, x, y, game, known) {
  const here = game.stage, { practiceStage: drill } = game, pitch = 62, at = n => y + 34 + (STAGES.length - n) * pitch;
  panel(layer, 'paper', x, y, OUTER, 422);
  write(layer, 'ROUTE', x + 10, y + 10, { ...BARE, tint: INK });
  write(layer, actAt(here).name, x + OUTER - 14, y + 10, { ...BARE, align: 1, tint: INK_SOFT });
  rule(layer, 'double', x + 10, y + 20, OUTER - 24);
  for (const n of STAGES) {
    const top = at(n), past = !drill && n < here, now = n === here, { name, flagship, badge } = sectorAt(n), medal = BADGES[badge];
    if (n > 1) for (let dy = 29; dy < pitch - 2; dy += 5) layer.rect(x + 21, top + dy, 1, 3, past || now ? RED : INK_FAINT);
    place(layer, medal, tagged(medal, past || now ? 'met' : 'locked'), x + 9, top);
    const [first, ...rest] = wrap(name, OUTER - 54, 'label'), tint = now ? RED_DEEP : past ? INK : INK_FAINT;
    write(layer, two(n), x + 40, top + 1, { ...BARE, size: 'numeral', tint });
    if (n > known) continue;
    [first, ...rest].forEach((line, k) => write(layer, line, x + 40, top + 13 + k * 9, { ...BARE, tint }));
    if (past) layer.rect(x + 57, top + 5, OUTER - 71, 1, RED);
    if (now) write(layer, flagship, x + 40, top + 14 + (rest.length + 1) * 9, { ...BARE, size: 'text', tint: INK_SOFT });
  }
}

function flightLog(layer, x, y, game) {
  const { stats: s, player } = game, right = x + OUTER - 14, ship = SHIPS[player.shipId];
  panel(layer, 'paper', x, y, OUTER, 206);
  write(layer, 'FLIGHT LOG', x + 10, y + 10, { ...BARE, tint: INK });
  rule(layer, 'double', x + 10, y + 20, OUTER - 24);
  write(layer, ship.name, x + 10, y + 32, { ...BARE, size: 'display', tint: RED_DEEP });
  rule(layer, 'pencil', x + 10, y + 53, OUTER - 24);
  const rows = [
    ['TIME', flightTime(game.time).replace(/\.\d$/, '')],
    ['KILLS', s.kills],
    ['GRAZES', s.grazes],
    ['ROLLS', s.rolls],
    ['HITS TAKEN', s.hitsTaken],
    ['ACCURACY', s.shotsFired ? Math.round(Math.min(1, s.shotsHit / s.shotsFired) * 100) + '%' : '0%'],
  ];
  rows.forEach(([label, value], k) => {
    write(layer, label, x + 10, y + 68 + k * 21, { ...BARE, tint: INK_SOFT });
    write(layer, String(value), right, y + 66 + k * 21, { ...BARE, align: 1, size: 'numeral', tint: INK });
  });
}

function keyCard(layer, x, y, special, pad) {
  panel(layer, 'paper', x, y, OUTER, 208);
  write(layer, 'CONTROLS', x + 10, y + 10, { ...BARE, tint: INK });
  rule(layer, 'double', x + 10, y + 20, OUTER - 24);
  (pad ? padRows : keyRows)(special).forEach(([keys, label], k) => {
    write(layer, keys, x + 10, y + 36 + k * 27, { ...BARE, size: 'text', tint: INK });
    write(layer, label, x + OUTER - 14, y + 37 + k * 27, { ...BARE, align: 1, tint: INK_SOFT });
  });
}

const chainLeft = game => Math.round(Math.max(0, Math.min(1, game._comboClock / 4)) * 40);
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
    over(game),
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
    model.record,
    topped(game, model),
    ...(model.small ? [Math.floor(game.score), chainShown(model, game, view.reduced).toFixed(1), !!model.loss, chainLeft(game)] : []),
    advised(model)?.text,
    model.known,
    model.lesson,
    settle(model.leafed),
    w >= VAST && Math.floor(game.time * 2),
    model.touch,
    model.pad,
    model.small,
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
  chartPlate(layer, game.stage, left, fy + 12, game.practiceStage || game._transition > 0 ? 1 : game.boss ? 1 : game.progress, model.small);
  if (sighted(game)) {
    const [dx, dy] = SPOT[game.stage] || SPOT[1], [mx, my] = (PLATES[game.stage] || PLATES[1])[0].points.flagship[0];
    place(layer, FLAG, 0, left + 14 + mx + dx, fy + 26 + my + dy);
  }
  stores(layer, left, fy + 290, wide, game.player, model.small);
  if (!model.small) place(layer, LOGO, tagged(LOGO, 'dark'), left + 2, fy + 420);
  instruments(layer, right, fy + 12, wide, game, model.small);
  const best = topped(game, model);
  if (!model.small) panel(layer, 'tag', right, fy + 136, wide, 19);
  if (model.small) scoreBoard(layer, right, fy + 129, wide, game, model, best, view.reduced);
  else if (best) write(layer, 'NEW BEST', right + 18, fy + 142, { ...BARE, tint: RED_DEEP });
  else write(layer, model.record ? 'BEST ' + comma(model.record) : 'NO BEST YET', right + 18, fy + 142, { ...BARE, size: 'text', tint: INK });
  if (game.practiceStage && !model.small) write(layer, 'UNRANKED DRILL', right + wide - 10, fy + 142, { ...BARE, align: 1, tint: INK_SOFT });
  if (left >= OUTER + gap && !model.small) {
    voyageLog(layer, left - gap - OUTER, fy + 12, game, model.known);
    flightLog(layer, right + wide + gap, fy + 12, game);
    if (!model.lesson || sighted(game)) keyCard(layer, right + wide + gap, fy + 226, SHIPS[game.player.shipId]?.special || 'NOVA', model.pad);
  }
  if (model.touch) {
    if (model.small) briefCard(layer, right, fy + 166, wide - model.thumb - 9, game, model);
    else dossier(layer, right, fy + 166, wide - 56, game, model);
    return;
  }
  if (model.lesson && !sighted(game)) controls(layer, right, fy + 166, wide, SHIPS[game.player.shipId]?.special || 'NOVA');
  else dossier(layer, right, fy + 166 + settle(model.leafed), wide, game, model);
}
