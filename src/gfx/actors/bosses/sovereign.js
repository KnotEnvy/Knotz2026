import { art, arts } from '../../core/atlas.js';
import { FLIP, LIT, SILHOUETTE, WHITE, color, rgba } from '../../core/batch.js';
import { clamp } from '../../core/math.js';
import { blast, scrap } from '../../fx/combat.js';
import { FIRE, SPARK, STEEL, VIOLET } from '../../fx/effects.js';
import { actor, effect } from '../../registry.js';
import { SHIP_IDS } from '../../../ships.js';
import { interludeLength, interludeProgress } from '../../../timeline.js';
import { hot } from '../common.js';

const HULL = art('bosses/sovereign');
const GLASS = art('bosses/sovereign_glass');
const MEMORY = art('bosses/sovereign_memory');
const CRACKS = art('bosses/sovereign_cracks');
const VAULT = art('bosses/sovereign_vault');
const BALL = art('bosses/sovereign_eye');
const IRIS = art('bosses/sovereign_iris');
const PANE = art('bosses/sovereign_pane');
const SHARD = art('bosses/sovereign_shard');
const GUN = art('bosses/sovereign_gun');
const TELL = art('bosses/sovereign_tell');
const SEAM = art('bosses/sovereign_seam');
const CLOUD = art('bosses/sovereign_cloud');
const WRECK = art('bosses/sovereign_wreck');
const MORNING = art('bosses/sovereign_dawn');
const GLITTER = art('bosses/sovereign_glitter');
const FLAMES = arts('bosses/sovereign_', ['blaze', 'streamer', 'fringe', 'lick']);
const TRAIL = art('bosses/sovereign_trail');
const ECHO = arts('enemies/echo_', SHIP_IDS);
const HALF = 36, SPRING = -40, SILL = 52, ARC = 16, REACH = 52, TOP = -92;
const EYE = 15, PORTS = [[-55, 2], [56, 2]], ENGINES = [[-118, 77], [117, 89]], MAST = [-55, -101];
const KINDS = ['power', 'escort', 'sidewinder', 'signature'];
const DAY = '#cfe6e2', DUSK = '#8a5ad8', DAWN = '#ffe6bc', ALARM = '#ff5a8c', JET = color('#8fd4ff');
const SUNRISE = ['#e08058', '#f6b46e', '#ffe2aa'].map(c => color(c));
const GHOST = ['#4a2a9a', '#8a5ad8', '#e4d8ff'].map(c => color(c)), SHADE = color('#44548e'), MIRRORED = color('#b4bcec'), REVERSED = color('#4a5290'), EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]],
  BEYOND = color('#6e7cae'), CORE = [-66, 77];
const FOUND = 3.4, SCAN = 0.9, SHOWN = 1.1;
const WIPE = 0.45, DRIFT_PACE = 5, DRIFT_MOST = 18;
const DANCERS = 5, SHAPES = 'abcac', RING = [100, 34], PACE = 0.26, TILT = -16;
const DRIFT = [[0, 7, -52], [1, 2.2, -72]];
const BLOWS = [0.02, 0.09, 0.18, 0.3], FAILS = 0.5, GATHERS = 0.4, MENDS = 0.1, BREAK = 2.4;
const SLOTS = [[-17, -62], [16, -44], [-15, -8], [17, 10], [0, 38]];
const RECALL = [[5, 0.2], [4, 0.2], [3, 0.22], [2, 0.24], [1, 0.3]], TURNS = 0.09, LINGER = 0.07;
const BLANK = 0.1, FLOOD = 0.9, FAR = 430, RIM = 5, BLEACH = [[0.2, 0.75], [0.32, 0.5], [0.46, 0.28], [0.6, 0.12]];
const GRAVITY = 150, TIPS = 0.4, GLASS_FALLS = 190;
const PARTS = [
  ['hood', -17, -78, 0.15, -26, -46, -10, 0, [[-17, 33, 'lick', 0], [8, -10, 'streamer', 0.1], [28, -22, 'lick', 0.3]]],
  ['wpier', -111, 34, 0.3, -44, -12, 8, 0, [[-7, -22, 'lick', 0], [40, -66, 'streamer', 0.15], [-7, 0, 'blaze', 0.4]]],
  ['west', -48, -31, 0.4, -34, -22, -9, 2, [[0, 17, 'fringe', 0], [9, -34, 'streamer', 0.2], [8, -8, 'lick', 0.35]]],
  ['east', 54, -21, 0.55, 38, -30, 8, 0, [[0, 23, 'fringe', 0], [4, -27, 'blaze', 0.2], [-12, -6, 'lick', 0.4]]],
  ['epier', 111, 40, 0.7, 40, -18, -8, 1, [[6, -54, 'streamer', 0], [-31, -54, 'lick', 0.2], [4, 4, 'blaze', 0.45]]],
  ['wbase', -51, 22, 0.85, -12, 0, 6, 0, [[0, -36, 'fringe', 0], [-8, 4, 'lick', 0.3], [8, 24, 'lick', 0.5]]],
  ['ebase', 52, 30, 1, 14, 0, -6, 0, [[0, -30, 'fringe', 0], [10, 2, 'streamer', 0.25], [-8, 20, 'lick', 0.5]]],
  ['foot', -25, 67, 1.15, -8, 6, 7, 1, [[28, -6, 'blaze', 0], [-10, -8, 'fringe', 0.2], [-34, -8, 'lick', 0.4]]],
  ['heel', 37, 67, 1.3, 10, 4, -7, 0, [[-36, -6, 'blaze', 0], [6, -8, 'fringe', 0.2], [30, -8, 'lick', 0.4]]],
];
const CATCHES = 0.14, TRAILS = 0.3;
const seen = new WeakMap();

const stage = (lead, span) => (lead < span * 0.3 ? 2 : lead < span * 0.65 ? 1 : 0);
const span = dy => (dy >= SPRING ? HALF : SPRING - dy < REACH ? Math.sqrt(REACH * REACH - (SPRING - dy) ** 2) - ARC : -1);

function within(layer, sprite, index, x, y, gx, gy, { flags = 0, tint = WHITE, flash = 0, top = TOP, bottom = SILL } = {}) {
  const f = sprite.frames[index];
  if (!f || f.page < 0) return;
  const left = x - sprite.px + f.ox, up = y - sprite.py + f.oy;
  for (let row = 0; row < f.h; row += 2) {
    const dy = up + row - gy, tall = Math.min(2, f.h - row, bottom - dy + 1);
    if (dy < top || tall <= 0) continue;
    const half = Math.floor(Math.min(span(dy), span(dy + tall - 1))), x0 = Math.max(left, gx - half),
      x1 = Math.min(left + f.w, gx + half);
    if (x1 > x0) layer.put(x0, up + row, x1 - x0, tall, f.page, f.u + x0 - left, f.v + row, flags, 255, tint, flash);
  }
}

function remember(b) {
  let known = seen.get(b);
  if (!known) seen.set(b, (known = { guns: [], rowAt: b.rowAt, fired: -9 }));
  if (b.rowAt !== known.rowAt) {
    known.rowAt = b.rowAt;
    known.fired = b.age;
  }
  return known;
}

function sky(view, x, y, flash) {
  const { air, time } = view;
  air.sprite(GLASS, GLASS.at(time, 'day'), x, y, 0, WHITE, flash);
  for (const [cloud, pace, dy] of DRIFT) within(air, CLOUD, cloud, x + Math.round((time * pace + cloud * 61) % 116) - 58, y + dy, x, y);
  if (time % 3.2 < 0.3) air.rect(x - 14, y - 3, 2, 1, WHITE);
}

function picture(view, x, y, memory, down, line, flash) {
  if (!memory) {
    sky(view, x, y, flash);
    return;
  }
  within(view.air, MEMORY, memory - 1, x, y + down, x, y, { flash, bottom: line });
}

function glass(b, view, x, y, flash) {
  const { air, light } = view, known = remember(b), since = b.age - b.memoryAt, down = Math.min(DRIFT_MOST, Math.floor(since * DRIFT_PACE));
  const line = TOP + Math.round((since / WIPE) * (SILL - TOP + 2));
  if (known.memory !== b.memory) Object.assign(known, { memory: b.memory, left: known.down ?? DRIFT_MOST });
  known.down = down;
  if (b.memory && since < WIPE) {
    picture(view, x, y, b.memory - 1, known.left, SILL, flash);
    picture(view, x, y, b.memory, down, line, flash);
    air.rect(x - HALF, y + line, HALF * 2, 2, WHITE);
    light.add(x, y + line, 70, DAY, 0.8);
  } else picture(view, x, y, b.memory, down, SILL, flash);
  if (b.memory) within(air, CRACKS, b.memory - 1, x, y, x, y);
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

function dancer(n, time, grown) {
  const a = time * PACE + (n * Math.PI * 2) / DANCERS, k = 0.1 + 0.9 * grown * grown * (3 - 2 * grown);
  return {
    x: Math.round(Math.cos(a) * RING[0] * k),
    y: Math.round((TILT - Math.sin(a) * RING[1]) * k),
    front: Math.sin(a) > 0,
    turn: Math.floor(time * 1.5 + n * 2.6) % 8,
    shape: SHAPES[n],
  };
}

function dance(view, x, y, grown, front, time, hush) {
  for (let n = 0; n < DANCERS; n++) {
    const d = dancer(n, time, grown);
    if (d.front !== front) continue;
    const turn = hush ? 2 : d.turn, frame = PANE.tag(d.shape)[0] + turn;
    view.air.sprite(PANE, frame, x + d.x, y + d.y, turn > 2 && turn < 6 ? LIT : 0);
    if (turn === 0) view.light.add(x + d.x, y + d.y, 30, DAY, 0.3);
  }
}

function guns(b, view, x, y) {
  const known = remember(b).guns;
  b.weapons.forEach((w, i) => {
    known[i] ??= b.age;
    const [first] = GUN.tag(KINDS.includes(w.type) ? w.type : 'signature'), lead = w.fireAt - b.age,
      gx = x + Math.round(w.ox / 2), gy = y + Math.round(w.oy / 2);
    const frame = first + (b.age - known[i] < 0.5 ? 0 : lead < 0.55 && b.phase > 1 ? 2 : 1);
    view.air.sprite(GUN, frame, gx, gy, LIT);
    view.air.frame(GUN, GUN.glow[frame], gx, gy);
    if (frame === first + 2) view.light.add(gx, gy + 38, 22, DAWN, 0.7);
  });
}

function eye(b, view, x, y, charge, flash = 0) {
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
  const { air, light, time } = view, x = view.px(b.x), y = view.px(b.y), flash = hot(b), known = remember(b);
  view.mounts.set(b.id, { x, y });
  const desperate = b.phase === 3 && b.guard, mirror = b.mirrorAt - b.age, aim = b.aimAt - b.age;
  if (b.phase === 3) {
    const row = desperate ? Math.min(0.2, b.curtainAt - b.age) : b.rowAt - b.age, hush = row < 0.45 || b.age - known.fired < 0.3;
    dance(view, x, y + EYE, b.ballet, false, time, hush);
    body(b, view, x, y, 'ballet', flash);
    const ring = b.ringAt - b.age;
    eye(b, view, x, y, ring < 0.6 ? stage(ring, 0.6) : -1, flash);
    if (!desperate && mirror < 0.55) flare(view, x, y + EYE, mirror, 0.55);
    guns(b, view, x, y);
    dance(view, x, y + EYE, b.ballet, true, time, hush);
    if (row < 0.7) {
      const frame = SEAM.tag('crack')[0] + (row < 0.12 ? 3 : row < 0.3 ? 2 : row < 0.5 ? 1 : 0);
      air.frame(SEAM, SEAM.glow[frame], 135, y + 30, 0, WHITE, 0, desperate && (time * 14) % 2 < 1 ? 170 : 255);
    }
    light.add(x, y + EYE, 80, DUSK, 0.4);
    return;
  }
  if (b.phase === 1) {
    const line = TOP + Math.round(((b.age - FOUND) / SCAN) * (SILL - TOP + 2)), found = b.age >= FOUND + SCAN,
      glare = GLASS.tag('glare')[0];
    if (found) glass(b, view, x, y, flash);
    else if (b.age < FOUND) air.sprite(GLASS, glare, x, y);
    else {
      within(air, GLASS, GLASS.tag('day')[0], x, y, x, y, { bottom: line });
      within(air, GLASS, glare, x, y, x, y, { top: line + 1 });
      air.rect(x - HALF, y + line, HALF * 2, 2, WHITE);
      light.add(x, y + line, 70, DAY, 0.8);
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
  eye(b, view, x, y, lead < 9 && next !== 2 ? stage(lead, 0.55) : -1);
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
  guns(b, view, x, y);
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

function gather(view, x, y, still, k, front) {
  const ease = k * k * (3 - 2 * k), turn = k < 0.45 ? 2 : k < 0.8 ? 1 : 0;
  for (let n = 0; n < DANCERS; n++) {
    const d = dancer(n, still, 1);
    if (k < 0.45 && d.front !== front) continue;
    if (k >= 0.45 && !front) continue;
    view.air.sprite(
      PANE,
      PANE.tag(d.shape)[0] + turn,
      Math.round(x + d.x + (SLOTS[n][0] - d.x) * ease),
      Math.round(y + EYE + d.y + (SLOTS[n][1] - EYE - d.y) * ease),
    );
  }
}

function recall(view, x, y, age) {
  const { air, light, reduced } = view;
  light.add(x, y - 16, 150, DAY, 0.5 + age * 0.3);
  if (age < MENDS) {
    air.sprite(GLASS, GLASS.tag('glare')[0], x, y);
    return;
  }
  let at = age - MENDS, last = 0;
  for (const [memory, stay] of reduced ? [[1, RECALL.reduce((sum, r) => sum + r[1], 0)]] : RECALL) {
    if (at < stay) {
      const line = SILL - Math.round((at / TURNS) * (SILL - TOP + 2));
      if (last && at < TURNS) {
        within(air, MEMORY, last - 1, x, y + DRIFT_MOST / 2, x, y, { bottom: line });
        within(air, CRACKS, last - 1, x, y, x, y, { bottom: line });
        within(air, MEMORY, memory - 1, x, y + DRIFT_MOST / 2, x, y, { top: line + 1 });
        within(air, CRACKS, memory - 1, x, y, x, y, { top: line + 1 });
        air.rect(x - HALF, y + line, HALF * 2, 2, WHITE);
      } else {
        within(air, MEMORY, memory - 1, x, y + DRIFT_MOST / 2, x, y);
        within(air, CRACKS, memory - 1, x, y, x, y);
      }
      return;
    }
    at -= stay;
    last = memory;
  }
  const swell = Math.min(reduced ? 1 : 2, Math.floor(at / LINGER) - 1);
  air.sprite(GLASS, swell < 0 ? GLASS.tag('day')[0] : GLASS.tag('bloom')[0] + swell, x, y);
  light.add(x, y + EYE, 60 + swell * 30, DAWN, 0.8);
}

function failing(w, view, weapons, still) {
  const { air, light } = view, t = w.age, x = w.x, y = w.y, cy = y + EYE, whole = t >= FAILS + GATHERS;
  if (t < FAILS) dance(view, x, cy, 1, false, still, true);
  else if (!whole) gather(view, x, y, still, (t - FAILS) / GATHERS, false);
  air.sprite(HULL, HULL.tag('ballet')[0], x, y, LIT);
  if (whole) recall(view, x, y, t - FAILS - GATHERS);
  else {
    const crack = BALL.tag('crack')[0] + (t < BLOWS[2] ? 0 : t < BLOWS[3] ? 1 : 2), shake = t < FAILS ? Math.round(Math.sin(t * 90)) : 0;
    air.sprite(BALL, crack, x + shake, cy);
    air.frame(BALL, BALL.glow[crack], x + shake, cy);
    if (t < BLOWS[3]) air.sprite(IRIS, IRIS.tag('charge')[0] + 2, x + Math.round(Math.sin(t * 23) * 7), cy + Math.round(Math.cos(t * 31) * 5));
    light.add(x, cy, 50, t < BLOWS[3] ? ALARM : DAWN, 0.7);
  }
  weapons.forEach((g, i) => {
    if (t < BLOWS[i % BLOWS.length])
      air.sprite(GUN, GUN.tag(KINDS.includes(g.type) ? g.type : 'signature')[0] + 1, x + Math.round(g.ox / 2), y + Math.round(g.oy / 2), LIT);
  });
  if (t < FAILS) dance(view, x, cy, 1, true, still, true);
  else if (!whole) gather(view, x, y, still, (t - FAILS) / GATHERS, true);
}

function flood(view, x, y, reach, flash) {
  const { low } = view, f = MORNING.frames[0], left = x - MORNING.px + f.ox, up = y - MORNING.py + f.oy;
  if (reach >= FAR) {
    low.sprite(MORNING, 0, x, y, 0, WHITE, flash);
    low.sprite(GLITTER, GLITTER.at(view.time, 'lie'), x, y);
    return;
  }
  const half = (r, dy) => (Math.abs(dy) < r ? Math.round(Math.sqrt(r * r - dy * dy)) : 0);
  for (let row = 0; row < f.h; row += 2) {
    const dy = up + row + 1 - y, outer = half(reach, dy), inner = half(reach - RIM, dy);
    if (!outer) continue;
    const x0 = Math.max(left, x - inner), x1 = Math.min(left + f.w, x + inner);
    if (x1 > x0) low.put(x0, up + row, x1 - x0, 2, f.page, f.u + x0 - left, f.v + row, 0, 255, WHITE, flash);
    low.rect(x - outer, up + row, outer - inner, 2, WHITE);
    low.rect(x + inner, up + row, outer - inner, 2, WHITE);
  }
}

function shatter(w, view) {
  const { fx, light, camera } = view, x = w.x, y = w.y, cy = y + EYE;
  w.parts = PARTS.map(([name, cx, cy0, at, vx, vy, turn, bang, fires]) => ({ name, cx, cy: cy0, at, vx, vy, turn, bang, fires, dx: 0, dy: 0, smoke: 0 }));
  w.glass = [];
  for (let i = 0; i < 64; i++) {
    const gx = fx.random(-HALF, HALF), gy = fx.random(TOP + 16, SILL), a = Math.atan2(gy - EYE, gx) + fx.random(-0.5, 0.5), v = fx.random(60, 250);
    w.glass.push({ sprite: SHARD, tag: 'abc'[i % 3], x: x + gx, y: y + gy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, turn: fx.random(4), pace: fx.random(5, 11) });
  }
  SLOTS.forEach(([sx, sy], n) => {
    const a = Math.atan2(sy - EYE, sx || 0.1), v = fx.random(90, 150);
    w.glass.push({ sprite: PANE, tag: SHAPES[n], x: x + sx, y: y + sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, turn: 0, pace: fx.random(3, 6) });
  });
  light.flash(x, cy, 260, DAWN, 1.3, 2);
  fx.burst(x, cy, 36, 200, 1, STEEL, { drag: 0, fall: 120 });
  if (!view.reduced) camera.kick(0, 1, 7);
}

function falling(w, view, after) {
  const { air, fx, dt, time } = view;
  for (const p of w.parts) {
    const since = after - p.at, [first] = WRECK.tag(p.name);
    if (since < 0) {
      air.sprite(WRECK, first, w.x, w.y);
      continue;
    }
    if (p.gone) continue;
    const px = w.x + p.cx + p.dx, py = w.y + p.cy + p.dy;
    if (!p.loose) {
      p.loose = true;
      if (p.bang) blast(view, px, py, p.bang > 1 ? 2 : 0, false, scrap(view));
      fx.burst(px, py, 10, 90, 0.7, FIRE, { drag: 0, fall: 90 });
    }
    p.vy += GRAVITY * dt;
    p.dx += p.vx * dt;
    p.dy += p.vy * dt;
    const tilt = Math.min(3, Math.floor(since / TIPS)), a = (p.turn * tilt * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    air.sprite(WRECK, first + tilt, Math.round(w.x + p.dx), Math.round(w.y + p.dy));
    const alight = p.fires.filter(f => since > f[3]).map(([fx0, fy0, shape, lit], n) => {
      const sprite = FLAMES[since - lit < CATCHES ? 'lick' : shape], x = Math.round(px + fx0 * cos + fy0 * sin), y = Math.round(py - fx0 * sin + fy0 * cos);
      air.sprite(sprite, sprite.at(time + n * 0.17 + p.at, 'burn'), x, y, p.vx > 0 ? FLIP : 0);
      return [x, y];
    });
    if (since > TRAILS && alight.length) {
      const [sx, sy] = alight.reduce((high, at) => (at[1] < high[1] ? at : high));
      view.low.sprite(TRAIL, TRAIL.at(time + p.at, 'drift'), sx, sy - 8, p.vx > 0 ? FLIP : 0);
    }
    if ((p.smoke -= dt) < 0) {
      p.smoke = fx.random(0.1, 0.2);
      fx.particle(px + fx.random(-10, 10), py, fx.random(-20, 20), fx.random(-60, -20), fx.random(0.5, 0.9), FIRE, { drag: 0.6, fall: 60 });
    }
    view.light.add(px, py, 34, DAWN, 0.5);
    if (py > 580) p.gone = true;
  }
  w.glass = w.glass.filter(g => {
    g.vy += GLASS_FALLS * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.turn += g.pace * dt;
    const [from, to] = g.sprite.tag(g.tag);
    air.whole(g.sprite, from + (Math.floor(g.turn) % (to - from + 1)), Math.round(g.x), Math.round(g.y));
    return g.y < 480 && g.x > -30 && g.x < 300;
  });
}

effect('mirrorShatter', (e, view, x, y) => {
  const { fx, light } = view, still = view.time, weapons = e.weapons || [], cy = y + EYE;
  light.flash(x, cy, 120, ALARM, 0.4, 1.4);
  BLOWS.forEach((at, i) =>
    fx.after(at, v => {
      const g = weapons[i], gx = g ? x + Math.round(g.ox / 2) : x + PORTS[i % 2][0], gy = g ? y + Math.round(g.oy / 2) + 16 : y + PORTS[i % 2][1];
      blast(v, gx, gy, g && i === 1 ? 1 : 0, false, scrap(v));
      v.light.flash(x, cy, 70, DAWN, 0.2, 1);
    }),
  );
  fx.wreck({
    x,
    y,
    draw(w, v) {
      const game = v.game, won = game.mode === 'victory', length = interludeLength(game), progress = interludeProgress(game),
        after = (progress < 0 ? length : progress * length) - BREAK;
      if ((game.mode !== 'playing' && !won) || game.stage !== 6) return false;
      if (after < 0) {
        failing(w, v, weapons, still);
        return true;
      }
      if (!w.parts) shatter(w, v);
      const spread = Math.min(1, after / (v.reduced ? FLOOD * 1.6 : FLOOD)), bleach = BLEACH.find(b => after < b[0]);
      const power = bleach ? (v.reduced ? bleach[1] * 0.5 : bleach[1]) : 0;
      flood(v, w.x, w.y + EYE, spread < 1 ? FAR * (1 - (1 - spread) ** 2.4) : FAR, power ? rgba(255, 246, 222, Math.round(power * 255)) : 0);
      falling(w, v, after);
      if (!v.reduced && after < BLANK) v.over.rect(0, 0, 270, 450, WHITE);
      v.light.add(w.x, w.y + EYE, 210, DAWN, 1.3);
      return true;
    },
  });
});
