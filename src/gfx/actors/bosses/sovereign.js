import { art, arts } from '../../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, color } from '../../core/batch.js';
import { clamp, ease } from '../../core/math.js';
import { SPARK, STEEL, VIOLET } from '../../fx/effects.js';
import { actor, effect } from '../../registry.js';
import { SHIP_IDS } from '../../../ships.js';
import { hot } from '../common.js';
import { muster } from './common.js';

export const HULL = art('bosses/sovereign');
export const GLASS = art('bosses/sovereign_glass');
export const MEMORY = art('bosses/sovereign_memory');
export const CRACKS = art('bosses/sovereign_cracks');
const VAULT = art('bosses/sovereign_vault');
export const BALL = art('bosses/sovereign_eye');
export const IRIS = art('bosses/sovereign_iris');
export const PANE = art('bosses/sovereign_pane');
export const SHARD = art('bosses/sovereign_shard');
export const GUN = art('bosses/sovereign_gun');
const TELL = art('bosses/sovereign_tell');
const SEAM = art('bosses/sovereign_seam');
const CLOUD = art('bosses/sovereign_cloud');
const ECHO = arts('enemies/echo_', SHIP_IDS);
const SPRING = -40, ARC = 16, REACH = 52;
export const HALF = 36, SILL = 52, TOP = -92, EYE = 15, PORTS = [[-55, 2], [56, 2]];
const ENGINES = [[-118, 77], [117, 89]], MAST = [-55, -101];
export const DAY = '#cfe6e2', DAWN = '#ffe6bc', ALARM = '#ff5a8c';
const DUSK = '#8a5ad8', JET = color('#8fd4ff');
const SUNRISE = ['#e08058', '#f6b46e', '#ffe2aa'].map(c => color(c));
const GHOST = ['#4a2a9a', '#8a5ad8', '#e4d8ff'].map(c => color(c)), SHADE = color('#44548e'), MIRRORED = color('#b4bcec');
const REVERSED = color('#4a5290'), EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]], BEYOND = color('#6e7cae'), CORE = [-66, 77];
const FOUND = 3.4, SCAN = 0.9, SHOWN = 1.1;
export const DRIFT_MOST = 18, DANCERS = 5, SHAPES = 'abcac';
const WIPE = 0.45, DRIFT_PACE = 5, RING = [100, 34], PACE = 0.26, TILT = -16;
const DRIFT = [[0, 7, -52], [1, 2.2, -72]];
const stage = (lead, span) => (lead < span * 0.3 ? 2 : lead < span * 0.65 ? 1 : 0);
const span = dy => (dy >= SPRING ? HALF : SPRING - dy < REACH ? Math.sqrt(REACH * REACH - (SPRING - dy) ** 2) - ARC : -1);

export const wiped = k => TOP + Math.round(k * (SILL - TOP + 2));

export function within(layer, sprite, index, x, y, gx, gy, { flags = 0, tint = WHITE, flash = 0, top = TOP, bottom = SILL } = {}) {
  const f = sprite.frames[index];
  if (!f || f.page < 0) return;
  const left = x - sprite.px + f.ox, up = y - sprite.py + f.oy;
  let row = 0;
  while (row < f.h) {
    const dy = up + row - gy, tall = Math.min(2, f.h - row, bottom - dy + 1);
    if (tall <= 0) break;
    if (dy < top) {
      row += 2;
      continue;
    }
    if (dy >= SPRING) {
      const flat = Math.min(f.h - row, bottom - dy + 1);
      const x0 = Math.max(left, gx - HALF), x1 = Math.min(left + f.w, gx + HALF);
      if (flat > 0 && x1 > x0) layer.put(x0, up + row, x1 - x0, flat, f.page, f.u + x0 - left, f.v + row, flags, 255, tint, flash);
      break;
    }
    const half = Math.floor(Math.min(span(dy), span(dy + tall - 1))), x0 = Math.max(left, gx - half),
      x1 = Math.min(left + f.w, gx + half);
    if (x1 > x0) layer.put(x0, up + row, x1 - x0, tall, f.page, f.u + x0 - left, f.v + row, flags, 255, tint, flash);
    row += 2;
  }
}

const court = b => ({ guns: [], rowAt: b.rowAt, rowed: -9 });

function sky(view, x, y, flash) {
  const { air, time } = view;
  air.sprite(GLASS, GLASS.at(time, 'day'), x, y, 0, WHITE, flash);
  for (const [cloud, pace, dy] of DRIFT) within(air, CLOUD, cloud, x + Math.round((time * pace + cloud * 61) % 116) - 58, y + dy, x, y);
  if (time % 3.2 < 0.3) air.rect(x - 14, y - 3, 2, 1, WHITE);
}

function picture(view, x, y, memory, down, line, flash) {
  if (memory) within(view.air, MEMORY, memory - 1, x, y + down, x, y, { flash, bottom: line });
  else sky(view, x, y, flash);
}

function wipe({ air, light }, x, y, line) {
  air.rect(x - HALF, y + line, HALF * 2, 2, WHITE);
  light.add(x, y + line, 70, DAY, 0.8);
}

function glass(known, b, view, x, y, flash) {
  const since = b.age - b.memoryAt, down = Math.min(DRIFT_MOST, Math.floor(since * DRIFT_PACE));
  if (known.memory !== b.memory) Object.assign(known, { memory: b.memory, left: known.down ?? DRIFT_MOST });
  known.down = down;
  if (b.memory && since < WIPE) {
    picture(view, x, y, b.memory - 1, known.left, SILL, flash);
    const line = wiped(since / WIPE);
    picture(view, x, y, b.memory, down, line, flash);
    wipe(view, x, y, line);
  } else picture(view, x, y, b.memory, down, SILL, flash);
  if (b.memory) within(view.air, CRACKS, b.memory - 1, x, y, x, y);
}

function reflection(b, view, x, y, bottom) {
  const { air, game } = view, p = game.player, [gx, gy] = game._sovereignGlass(b), rx = view.px(gx), ry = view.px(gy);
  const sprite = ECHO[b.ship] || ECHO.kestrel, lean = (Math.max(-1, Math.min(1, (p.vx || 0) / 320)) * Math.PI) / 8;
  const frame = sprite.dir(Math.PI - lean), found = clamp((b.age - FOUND - SCAN) / 0.4);
  const split = p.roll > 0 ? 4 : 0;
  within(air, sprite, frame, rx + 2 - split * 1.5, ry + (split ? 0 : 2), x, y, { flags: SILHOUETTE, tint: SHADE, bottom });
  if (found < 0.5) within(air, sprite, frame, rx + split, ry, x, y, { flags: SILHOUETTE, tint: WHITE, bottom });
  else {
    for (const [dx, dy] of EDGE) within(air, sprite, frame, rx + split + dx, ry + dy, x, y, { flags: SILHOUETTE, tint: MIRRORED, bottom });
    within(air, sprite, frame, rx + split, ry, x, y, { tint: REVERSED, bottom });
  }
  return { x: rx, y: ry };
}

function route(b, view, x, y) {
  const { gap, turnAt } = b.answer, lead = (turnAt || b.mirrorAt) - b.age;
  if (lead > SHOWN) return;
  const [gx] = view.game._sovereignGlass(b, gap), rx = view.px(gx), ry = y + EYE, sprite = ECHO[b.ship] || ECHO.kestrel, frame = sprite.dir(Math.PI);
  within(view.air, sprite, frame, rx + 2, ry + 2, x, y, { flags: SILHOUETTE, tint: SHADE });
  within(view.air, sprite, frame, rx, ry, x, y, SHOWN - lead < 0.12 ? { flags: SILHOUETTE } : { tint: WHITE });
  view.light.add(rx, ry, 34, DAY, 0.9);
}

export function dancer(n, time, grown) {
  const a = time * PACE + (n * Math.PI * 2) / DANCERS, k = 0.1 + 0.9 * ease(grown);
  return {
    x: Math.round(Math.cos(a) * RING[0] * k),
    y: Math.round((TILT - Math.sin(a) * RING[1]) * k),
    front: Math.sin(a) > 0,
    turn: Math.floor(time * 1.5 + n * 2.6) % 8,
    shape: SHAPES[n],
  };
}

export function dance(view, x, y, grown, front, time, hush) {
  for (let n = 0; n < DANCERS; n++) {
    const d = dancer(n, time, grown);
    if (d.front !== front) continue;
    const turn = hush ? 2 : d.turn, frame = PANE.tag(d.shape)[0] + turn;
    view.air.sprite(PANE, frame, x + d.x, y + d.y, turn > 2 && turn < 6 ? LIT : 0);
    if (turn === 0) view.light.add(x + d.x, y + d.y, 30, DAY, 0.3);
  }
}

function guns({ guns: known }, b, view, x, y) {
  b.weapons.forEach((w, i) => {
    known[i] ??= b.age;
    const [first] = GUN.tag(w.type), lead = w.fireAt - b.age,
      gx = x + Math.round(w.ox / 2), gy = y + Math.round(w.oy / 2);
    const frame = first + (b.age - known[i] < 0.5 ? 0 : lead < 0.55 && b.phase > 1 ? 2 : 1);
    view.air.sprite(GUN, frame, gx, gy, LIT);
    view.air.frame(GUN, GUN.glow[frame], gx, gy);
    if (frame === first + 2) view.light.add(gx, gy + 38, 22, DAWN, 0.7);
  });
}

function eye(view, x, y, charge, flash = 0) {
  const { air, light, time, game } = view, p = game.player, cy = y + EYE;
  const lx = Math.round(Math.max(-8, Math.min(8, (view.px(p.x) - x) / 12))),
    ly = Math.round(Math.max(-3, Math.min(8, (view.px(p.y) - cy) / 20)));
  const frame = charge >= 0 ? IRIS.tag('charge')[0] + charge : IRIS.at(time, 'idle'), ball = BALL.at(time, 'idle');
  air.sprite(BALL, ball, x, cy, 0, WHITE, flash);
  air.sprite(IRIS, frame, x + lx, cy + ly);
  if (charge >= 0) light.add(x + lx, cy + ly, 30 + charge * 12, ALARM, 0.5 + charge * 0.3);
}

function flare(view, x, y, lead, span = 0.6) {
  const frame = TELL.tag('flare')[0] + stage(lead, span);
  view.air.frame(TELL, TELL.glow[frame], x, y);
  view.light.add(x, y, 18, DAY, 0.7);
}

function engines(b, view, x, y) {
  const { air, light, time } = view, braking = b.age < FOUND;
  ENGINES.forEach(([ex, ey], i) => {
    if (b.phase === 3 && (i === 0 || (time * 9) % 3 < 1.4)) return;
    const long = (braking ? 7 : 3) + (Math.floor(time * 14 + i * 3) % 2) * (braking ? 3 : 2);
    air.rect(x + ex - 1, y + ey, 4, long, JET);
    air.rect(x + ex, y + ey, 2, long - 2, WHITE);
    light.add(x + ex + 1, y + ey + 4, braking ? 26 : 14, DAY, 0.6);
  });
  if (b.phase < 3 && time % 1.8 < 0.25) light.add(x + MAST[0], y + MAST[1], 18, ALARM, 0.8);
}

function body(b, view, x, y, state, flash = 0) {
  const [frame] = HULL.tag(state), f = HULL.frames[frame], hour = view.sector.dawn?.() ?? 0;
  for (let k = Math.min(2, hour - 2); k > 0; k--) within(view.air, HULL, frame, x - k, y + k, x, y, { flags: SILHOUETTE, tint: SUNRISE[hour - 2 - k] });
  if (f.page < 0) view.air.sprite(HULL, frame, x, y, LIT, WHITE, flash);
  else {
    const left = x - HULL.px + f.ox, top = y - HULL.py + f.oy;
    const west = Math.max(0, Math.min(f.w, x + CORE[0] - left)), east = Math.max(west, Math.min(f.w, x + CORE[1] - left));
    if (west > 0) view.low.put(left, top, west, f.h, f.page, f.u, f.v, LIT, 255, BEYOND, 0);
    if (east < f.w) view.low.put(left + east, top, f.w - east, f.h, f.page, f.u + east, f.v, LIT, 255, BEYOND, 0);
    view.air.put(left + west, top, east - west, f.h, f.page, f.u + west, f.v, LIT, 255, WHITE, flash);
  }
  view.air.frame(HULL, HULL.glow[frame], x, y);
  engines(b, view, x, y);
}

function ghosts(b, view, x, y) {
  const echo = b.echoAt - b.age;
  if (echo < 0.7 && echo > 0)
    for (const side of [-1, 1])
      within(view.air, ECHO[b.ship] || ECHO.kestrel, 0, x + side * Math.round(8 + echo * 16), y + EYE, x, y, {
        flags: SILHOUETTE,
        tint: GHOST[echo > 0.45 ? 0 : echo > 0.2 ? 1 : 2],
      });
}

actor('boss:THE SOVEREIGN', (b, view) => {
  const { air, light, time } = view, x = view.px(b.x), y = view.px(b.y), flash = hot(b), known = muster(b, court);
  if (b.rowAt !== known.rowAt) Object.assign(known, { rowAt: b.rowAt, rowed: b.age });
  view.mounts.set(b.id, { x, y });
  const desperate = b.phase === 3 && b.guard, mirror = b.mirrorAt - b.age, aim = b.aimAt - b.age;
  if (b.phase === 3) {
    const row = desperate ? Math.min(0.2, b.curtainAt - b.age) : b.rowAt - b.age, hush = row < 0.45 || b.age - known.rowed < 0.3;
    dance(view, x, y + EYE, b.ballet, false, time, hush);
    body(b, view, x, y, 'ballet', flash);
    const ring = b.ringAt - b.age;
    eye(view, x, y, ring < 0.6 ? stage(ring, 0.6) : -1, flash);
    if (!desperate && mirror < 0.55) flare(view, x, y + EYE, mirror, 0.55);
    guns(known, b, view, x, y);
    dance(view, x, y + EYE, b.ballet, true, time, hush);
    if (row < 0.7) {
      const frame = SEAM.tag('crack')[0] + (row < 0.12 ? 3 : row < 0.3 ? 2 : row < 0.5 ? 1 : 0);
      air.frame(SEAM, SEAM.glow[frame], 135, y + 30, 0, WHITE, 0, desperate && (time * 14) % 2 < 1 ? 170 : 255);
    }
    light.add(x, y + EYE, 80, DUSK, 0.4);
    return;
  }
  if (b.phase === 1) {
    const line = wiped((b.age - FOUND) / SCAN), found = b.age >= FOUND + SCAN,
      glare = GLASS.tag('glare')[0];
    if (found) glass(known, b, view, x, y, flash);
    else if (b.age < FOUND) air.sprite(GLASS, glare, x, y);
    else {
      within(air, GLASS, GLASS.tag('day')[0], x, y, x, y, { bottom: line });
      within(air, GLASS, glare, x, y, x, y, { top: line + 1 });
      wipe(view, x, y, line);
    }
    if (b.age >= FOUND) {
      ghosts(b, view, x, y);
      const at = reflection(b, view, x, y, found ? SILL : line);
      if (found && mirror < 0.6) flare(view, at.x, at.y + 15, mirror);
      if (found && (b.memory || b.rank > 0 || !b.escortsAlive) && aim < 0.6) air.frame(TELL, TELL.glow[TELL.tag('ripple')[0] + stage(aim, 0.6)], x, y + EYE);
    }
    body(b, view, x, y, 'intact', flash);
    light.add(x, y - 16, 150, DAY, found ? 0.55 : 0.7);
    light.add(x, y + 120, 110, DAY, 0.3);
    return;
  }
  const next = (b.volley2 + 1) % 3, lead = mirror < 0.55 ? mirror : 9;
  air.sprite(VAULT, 0, x, y);
  eye(view, x, y, lead < 9 && next !== 2 ? stage(lead, 0.55) : -1);
  ghosts(b, view, x, y);
  air.sprite(GLASS, GLASS.tag('theft')[0], x, y, 0, WHITE, flash);
  if (lead < 9 && next === 1) flare(view, x, y + EYE, lead, 0.55);
  if (b.answer) route(b, view, x, y);
  body(b, view, x, y, 'theft', flash);
  if (lead < 9 && next === 2 && !b.answer)
    for (const [px, py] of PORTS) {
      air.frame(TELL, TELL.glow[TELL.tag('port')[0] + (lead < 0.25 ? 1 : 0)], x + px, y + py);
      light.add(x + px, y + py, 22, ALARM, 0.8);
    }
  guns(known, b, view, x, y);
  light.add(x, y - 40, 110, DAY, 0.25);
  light.add(x, y + EYE, 60, DUSK, 0.45 + Math.sin(time * 2.4) * 0.12);
});

function scatter(view, x, y, count, speed, { cone = [0, Math.PI * 2], life = [1.2, 2.6], panes = 0 } = {}) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const a = fx.random(cone[0], cone[1]), v = speed * fx.random(0.3, 1), pane = i < panes;
    fx.play(pane ? PANE : SHARD, x + fx.random(-4, 4), y + fx.random(-4, 4), {
      tag: 'abc'[i % 3],
      layer: 'air',
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      drag: 0,
      life: fx.random(life[0], life[1]) * (pane ? 1.3 : 1),
      speed: fx.random(0.4, 1) * (pane ? 0.5 : 1),
    });
  }
}

effect('mirrorCopy', (e, view, x, y) => view.light.flash(x, y, 150, DAY, 0.5, 1.2));

effect('mirrorMemory', (e, view, x, y) => {
  view.light.flash(x, y, 170, DAY, 0.4, 1.3);
  scatter(view, x, y + 40, 12, 110, { cone: [Math.PI * 0.1, Math.PI * 0.9] });
});

effect('mirrorEscortDown', (e, view) => {
  const b = view.game.boss;
  if (b?.sovereign) scatter(view, view.px(b.x), view.px(b.y), 8, 90);
});

effect('bossPhase', (e, view, x, y) => {
  const b = view.game.boss;
  if (!b?.sovereign || e.value < 2) return;
  const { fx, light } = view;
  light.flash(x, y, 190, DAY, 0.6, 1.5);
  if (e.value === 2) {
    scatter(view, x, y + 14, 44, 150, { cone: [Math.PI * 0.08, Math.PI * 0.92], panes: 4 });
    scatter(view, x, y + 14, 16, 90);
    for (const [dx, dy] of [[-12, -8], [14, 4], [-6, 30], [10, 44]])
      fx.after(fx.random(0.05, 0.4), v => {
        scatter(v, x + dx, y + dy, 6, 70);
        v.light.flash(x + dx, y + dy, 50, DAY, 0.25, 1);
      });
    fx.after(0.5, v => v.light.flash(x, y + EYE, 110, ALARM, 1, 1));
    return;
  }
  for (let i = 0; i < 16; i++)
    fx.after(i * 0.04, v => scatter(v, x + v.fx.random(-34, 34), y + v.fx.random(-84, 0), 4, 110, { cone: [-Math.PI * 0.9, -Math.PI * 0.1] }));
  for (const [dx, dy] of [[26, -74], [-56, -78], [0, -104], [96, -4], [-112, -8]])
    fx.after(fx.random(0, 0.5), v => {
      v.fx.burst(x + dx, y + dy, 16, 110, 0.7, STEEL, { drag: 0 });
      v.light.flash(x + dx, y + dy, 60, DAY, 0.3, 1.2);
    });
  scatter(view, x, y + 40, 18, 100, { cone: [Math.PI * 0.1, Math.PI * 0.9] });
});

effect('tetherLost', (e, view, x, y) => {
  view.light.flash(x, y, 70, DUSK, 0.5, 1.3);
  view.fx.burst(x, y, 10, 70, 0.4, VIOLET, { drag: 0 });
});

effect('sovereignGrow', (e, view) => {
  const b = view.game.boss, w = b?.weapons[e.count - 1];
  if (!w) return;
  const gx = view.px(b.x + w.ox), gy = view.px(b.y + w.oy) + 16;
  view.light.flash(gx, gy, 60, DAWN, 0.6, 1.5);
  view.fx.burst(gx, gy, 12, 70, 0.4, SPARK, { drag: 0 });
});
