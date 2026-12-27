import { art, arts } from '../../core/atlas.js';
import { FLIP, LIT, WHITE, rgba } from '../../core/batch.js';
import { ease } from '../../core/math.js';
import { blast, scrap } from '../../fx/combat.js';
import { FIRE, STEEL } from '../../fx/effects.js';
import { effect } from '../../registry.js';
import { interludeLength, interludeProgress } from '../../../timeline.js';
import {
  ALARM, BALL, CRACKS, DANCERS, DAWN, DAY, DRIFT_MOST, EYE, GLASS, GUN, HALF, HULL, IRIS, MEMORY, PANE, PORTS, SHAPES, SHARD, SILL, TOP, dance, dancer,
  within,
} from './sovereign.js';

const WRECK = art('bosses/sovereign_wreck');
const MORNING = art('bosses/sovereign_dawn');
const GLITTER = art('bosses/sovereign_glitter');
const FLAMES = arts('bosses/sovereign_', ['blaze', 'streamer', 'fringe', 'lick']);
const TRAIL = art('bosses/sovereign_trail');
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

function gather(view, x, y, still, k, front) {
  const way = ease(k), turn = k < 0.45 ? 2 : k < 0.8 ? 1 : 0;
  for (let n = 0; n < DANCERS; n++) {
    const d = dancer(n, still, 1);
    if (k < 0.45 ? d.front !== front : !front) continue;
    view.air.sprite(
      PANE,
      PANE.tag(d.shape)[0] + turn,
      Math.round(x + d.x + (SLOTS[n][0] - d.x) * way),
      Math.round(y + EYE + d.y + (SLOTS[n][1] - EYE - d.y) * way),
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
      air.sprite(GUN, GUN.tag(g.type)[0] + 1, x + Math.round(g.ox / 2), y + Math.round(g.oy / 2), LIT);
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
