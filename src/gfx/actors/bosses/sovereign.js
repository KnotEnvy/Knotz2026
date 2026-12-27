import { art, arts } from '../../core/atlas.js';
import { GRID, LIT, SILHOUETTE, WHITE, color } from '../../core/batch.js';
import { clamp } from '../../core/math.js';
import { SPARK, STEEL, VIOLET } from '../../fx/effects.js';
import { actor, effect } from '../../registry.js';
import { SHIP_IDS } from '../../../ships.js';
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
const SUN = art('bosses/sovereign_sun');
const WRECK = art('bosses/sovereign_wreck');
const ECHO = arts('enemies/echo_', SHIP_IDS);
const HALF = 36, SPRING = -40, SILL = 52, ARC = 16, REACH = 52, TOP = -92;
const EYE = 15, PORTS = [[-55, 2], [56, 2]], ENGINES = [[-118, 77], [117, 89]], MAST = [-55, -101];
const KINDS = ['power', 'escort', 'sidewinder', 'signature'];
const DAY = '#cfe6e2', DUSK = '#8a5ad8', DAWN = '#ffe6bc', ALARM = '#ff5a8c', JET = color('#8fd4ff');
const SUNRISE = ['#e08058', '#f6b46e', '#ffe2aa'].map(c => color(c));
const GHOST = ['#4a2a9a', '#8a5ad8', '#e4d8ff'].map(c => color(c)), SHADE = color('#44548e'), MIRRORED = color('#b4bcec'), REVERSED = color('#4a5290'), EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]],
  BEYOND = color('#6e7cae'), CORE = [-66, 77];
const FOUND = 3.4, SCAN = 0.9;
const WIPE = 0.45, DRIFT_PACE = 5, DRIFT_MOST = 18;
const DANCERS = 5, SHAPES = 'abcac', RING = [100, 34], PACE = 0.26, TILT = -16;
const DRIFT = [[0, 7, -52], [1, 2.2, -72]];
const BREAK = 1.6, RISE = 4.8;
const SKY = [
  [-95, '#30487a'], [-60, '#547aa8'], [-32, '#749cac'], [-14, '#98bed0'], [-5, '#c6deda'], [0, '#e0eada'], [3, '#fff4c8'], [12, '#308b8c'],
  [50, '#1c7180'], [130, '#125b74'], [999, '#0e4666'],
].map(([until, hex]) => [until, color(hex)]);
const CELL = [5, 2], SOFT = 150, FAR = 470, SPREAD = 2.4, SINK = 1.4, CURVE = 780;
const PIECES = [['hood', -3, -9, 1.6], ['west', -8, -3, 2.2], ['east', 9, -2, 2.6], ['wpier', -13, 3, 1.9], ['epier', 12, 5, 2.4], ['foot', 1, 8, 3]];
const seen = new WeakMap();

const stage = (lead, span) => (lead < span * 0.3 ? 2 : lead < span * 0.65 ? 1 : 0);
const span = dy => (dy >= SPRING ? HALF : SPRING - dy < REACH ? Math.sqrt(REACH * REACH - (SPRING - dy) ** 2) - ARC : -1);

function within(layer, sprite, index, x, y, gx, gy, { flags = 0, tint = WHITE, flash = 0, alpha = 255, top = TOP, bottom = SILL } = {}) {
  const f = sprite.frames[index];
  if (!f || f.page < 0) return;
  const left = x - sprite.px + f.ox, up = y - sprite.py + f.oy;
  for (let row = 0; row < f.h; row += 2) {
    const dy = up + row - gy, tall = Math.min(2, f.h - row, bottom - dy + 1);
    if (dy < top || tall <= 0) continue;
    const half = Math.floor(Math.min(span(dy), span(dy + tall - 1))), x0 = Math.max(left, gx - half),
      x1 = Math.min(left + f.w, gx + half);
    if (x1 > x0) layer.put(x0, up + row, x1 - x0, tall, f.page, f.u + x0 - left, f.v + row, flags, alpha, tint, flash);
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

function morning(view, k, sx, sy) {
  const { low } = view, reach = k * (FAR + SOFT), [w, h] = CELL, limbs = [], across = [];
  for (let x = 0; x < 270; x += w) {
    limbs.push(sy + Math.round((x + w / 2 - sx) ** 2 / CURVE));
    across.push((x + w / 2 - sx) / SPREAD);
  }
  for (let y = 0; y < 450; y += h) {
    let from = 0, tint = 0, shade = 0;
    for (let i = 0; i <= limbs.length; i++) {
      const dy = y + 1 - limbs[i], d = Math.hypot(across[i], dy > 0 ? dy * SINK : dy);
      const alpha = i < limbs.length ? Math.min(255, Math.floor(clamp((reach - d) / SOFT) * 16) * 16) : -1,
        next = alpha > 0 ? SKY.find(band => dy < band[0])[1] : 0;
      if (alpha === shade && next === tint) continue;
      if (shade > 0) low.rect(from * w, y, (i - from) * w, h, tint, shade, GRID);
      from = i;
      tint = next;
      shade = alpha;
    }
  }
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
  const next = ((b.volley2 || 0) + 1) % 3, lead = mirror < 0.55 ? mirror : 9;
  air.sprite(VAULT, 0, x, y);
  eye(b, view, x, y, lead < 9 && next !== 2 ? stage(lead, 0.55) : -1);
  ghosts(b, view, x, y);
  air.sprite(GLASS, GLASS.tag('theft')[0], x, y, 0, WHITE, flash);
  if (lead < 9 && next === 1) flare(view, x, y + EYE, lead, 0.55);
  body(b, view, x, y, 'theft', flash);
  if (lead < 9 && next === 2)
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

effect('mirrorShatter', (e, view, x, y) => {
  const { fx, light } = view, still = view.time, weapons = e.weapons || [], cy = y + EYE;
  light.flash(x, cy, 120, ALARM, 0.4, 1.4);
  for (let i = 0; i < 5; i++)
    fx.after(0.2 + i * 0.28, v => {
      v.fx.burst(x + v.fx.random(-14, 14), cy + v.fx.random(-14, 14), 8, 110, 0.5, SPARK, { drag: 0 });
      v.light.flash(x, cy, 70, DAWN, 0.2, 1);
    });
  fx.after(BREAK, v => {
    v.light.flash(x, cy, 240, DAWN, 1.2, 2);
    scatter(v, x, cy, 54, 190, { life: [2.2, 4.4] });
    v.fx.burst(x, cy, 30, 160, 0.9, STEEL, { drag: 0 });
    for (let n = 0; n < DANCERS; n++) {
      const d = dancer(n, still, 1);
      v.fx.after(Math.hypot(d.x, d.y) / 240, u => scatter(u, x + d.x, cy + d.y, 9, 80, { life: [2, 4], panes: 1 }));
    }
  });
  fx.wreck({
    x,
    y,
    draw(w, v) {
      const t = w.age, after = t - BREAK, game = v.game, won = game.mode === 'victory', full = won || game._transition < 1.4;
      if ((game.mode !== 'playing' && !won) || game.stage !== 6) return false;
      if (after < 0) {
        const crack = BALL.tag('crack')[0] + Math.min(2, Math.floor(t / (BREAK / 3))),
          shake = t > BREAK * 0.5 ? Math.round(Math.sin(t * 90)) : 0;
        dance(v, w.x, w.y + EYE, 1 + t * 0.1, false, still, true);
        v.air.sprite(HULL, HULL.tag('ballet')[0], w.x, w.y, LIT);
        v.air.sprite(BALL, crack, w.x + shake, w.y + EYE);
        v.air.frame(BALL, BALL.glow[crack], w.x + shake, w.y + EYE);
        v.air.sprite(IRIS, IRIS.tag('charge')[0] + 2, w.x + Math.round(Math.sin(t * 23) * 7), w.y + EYE + Math.round(Math.cos(t * 31) * 5));
        weapons.forEach(g =>
          v.air.sprite(
            GUN,
            GUN.tag(KINDS.includes(g.type) ? g.type : 'signature')[0] + 1,
            w.x + Math.round(g.ox / 2),
            w.y + Math.round(g.oy / 2),
            LIT,
          ),
        );
        dance(v, w.x, w.y + EYE, 1 + t * 0.1, true, still, true);
        v.light.add(w.x, w.y + EYE, 40 + t * 34, DAWN, 0.4 + t * 0.5);
        return true;
      }
      const rise = clamp(after / RISE), ease = rise * rise * (3 - 2 * rise);
      w.light = full ? Math.min(1, (w.light || 0) + v.dt * 0.5) : Math.max(w.light || 0, 0.44 * ease + 0.22 * clamp((after - RISE) / 3));
      morning(v, w.light, w.x, w.y + EYE);
      const sun = SUN.tag('rise')[0] + Math.min(6, Math.floor(after / 0.5));
      v.low.frame(SUN, SUN.glow[sun], w.x, w.y + EYE);
      v.light.add(w.x, w.y + EYE, 150 + 60 * rise, DAWN, 0.5 + rise);
      PIECES.forEach(([name, vx, vy, pace]) =>
        v.air.sprite(
          WRECK,
          WRECK.tag(name)[0] + Math.min(3, Math.floor(after / pace)),
          Math.round(w.x + vx * after),
          Math.round(w.y + vy * after),
          LIT,
        ),
      );
      if (after < 3 && v.fx.random() < v.dt * 8) scatter(v, w.x + v.fx.random(-60, 60), w.y + v.fx.random(-80, 60), 1, 30, { life: [1.5, 3] });
      return true;
    },
  });
});
