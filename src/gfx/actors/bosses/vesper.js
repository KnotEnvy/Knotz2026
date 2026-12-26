import { art, arts } from '../../core/atlas.js';
import { LIT, rgba } from '../../core/batch.js';
import { TAU, clamp } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { blast, embers, flotsam, muzzle, slick, smoulder, splash } from '../../fx/combat.js';
import { put } from '../common.js';
import { cracked, falling, flare, salvo, swing } from './common.js';

const HULL = art('bosses/vesper'), CRACKS = art('bosses/vesper_cracks');
const MAIN = art('bosses/vesper_turret'), SIDE = art('bosses/vesper_side_turret');
const CORE = art('bosses/vesper_core'), CHARGE = art('bosses/vesper_charge'), FLAME = art('bosses/vesper_engine');
const LAMPS = art('bosses/vesper_lights'), BURN = art('bosses/vesper_burn'), KEEL = art('bosses/vesper_wreck');
const PIECE = arts('bosses/vesper_piece_', ['pod', 'bow', 'wing_l', 'wing_r', 'prow_r', 'stern']);
const SCOUT = art('enemies/scout'), WASH = art('world/sea_wash');
const OMEN = art('bosses/vesper_omen'), GLINT = art('bosses/vesper_glint');

const LIFT = 26, ARRIVE = 2.8, TELL = 0.5;
const PASS = { x: 240, from: 530, to: 318, bend: 36, enters: 0.3, wheels: 1.35, slows: 2.25, hangs: 2.65, drift: 16 };
const HANG = [PASS.x - PASS.bend * 2, PASS.to + PASS.drift];
const GLINTS = [[2.5, 58, 40], [2.86, 104, 26]], SHINE = [[0.5, -62, -4], [1.05, 14, 40]];
const SUN = '#ffd9a8', RUN = rgba(150, 255, 236);
const GUNS = [['a', 'gun_a', MAIN], ['b', 'gun_b', MAIN], ['l', 'gun_l', SIDE], ['r', 'gun_r', SIDE]];
const DEAD = [[], [7], [7, 2, 4]];
const VENTS = [[], [1, 2], [1, 2, 3, 4, 5, 6, 7]];
const BREAKUP = [
  { sprite: PIECE.wing_l, vx: -62, vy: -8, fall: 0.7, sink: 1.2 },
  { sprite: PIECE.wing_r, vx: 62, vy: -8, fall: 0.8, sink: 1.3 },
  { sprite: PIECE.stern, vx: 0, vy: -55, fall: 0.85, sink: 1.2 },
  { sprite: PIECE.prow_r, vx: 10, vy: 62, fall: 0.5, sink: 1.1 },
  { sprite: KEEL, vx: 0, vy: 10, fall: 1, sink: 1.5 },
];

let ship = null, heralded = -9;

const bearing = (sprite, frame) => ((frame % 16) / 16) * TAU;

function crew(b) {
  if (ship?.id !== b.id)
    ship = {
      id: b.id,
      phase: 1,
      turned: -9,
      salvo: b.salvo || 0,
      shot: -9,
      fired: '',
      told: '',
      iris: 0,
      aim: { a: Math.PI, b: Math.PI, l: Math.PI, r: Math.PI },
      x: 0,
      y: 0,
    };
  return ship;
}

function downwash(view, x, y, power) {
  const { sea, fx, dt } = view, r = (a, b) => fx.random(a, b);
  if (!view.sector.sea || power <= 0) return;
  if (sea.state.drawn) {
    if (power > 0.4) sea.press(WASH, x, y);
    if (r(0, 1) < dt * 26 * power) {
      const a = r(0, TAU);
      sea.splat(x + Math.sin(a) * r(84, 100), y + 6 + Math.cos(a) * r(64, 78), 4, 2.5, { up: 0.04 });
    }
    return;
  }
  for (const keel of [-15, 15]) {
    if (r(0, 1) < dt * 46 * power) sea.splat(x + keel + r(-3, 3), y + r(-30, 46), 7, 10, { up: -0.16 * power, air: 0.2 * power });
    if (r(0, 1) < dt * 44 * power) sea.splat(x + keel + r(-9, 9), y + r(46, 62), 3.5, 3, { up: 0.08, foam: 0.42 * power, air: 0.26 });
    if (r(0, 1) < dt * 34 * power) sea.splat(x + keel * 2 + r(-3, 3), y + r(-14, 52), 3, 4, { foam: 0.36 * power, up: 0.05 });
  }
  if (r(0, 1) < dt * 30 * power) sea.splat(x + r(-1, 1) * 66, y + r(-26, 4), 8, 5, { up: 0.05, foam: 0.12 * power, air: 0.2 * power });
  if (r(0, 1) < dt * 22 * power) sea.splat(x + r(-12, 12), y + r(-98, -64), 10, 7, { up: 0.07, foam: 0.16 * power, air: 0.34 * power });
  if (r(0, 1) < dt * 26 * power) {
    const a = r(0, TAU);
    sea.splat(x + Math.sin(a) * r(70, 92), y + 8 + Math.cos(a) * r(52, 70), 4, 2.5, { foam: 0.3 * power, up: 0.04 });
  }
}

function deck(s, b, view, x, y, frame) {
  const { air, light, fx, time } = view;
  light.add(x - 34, y - 8, 78, SUN, 0.24);
  light.add(x + 40, y + 4, 44, SUN, 0.08);
  if (b.age >= ARRIVE && time - (s.wash || 0) > 1.4) {
    s.wash = time;
    if (view.sector.sea) fx.ring(x, y + 14, { from: 44, to: 124, life: 1.8, foam: 0.3, up: 0.1, width: 5 });
  }
  if (frame > 1 || b.age < ARRIVE) return;
  for (const [rail, lag] of [[-15, 0], [15, 1.3]]) {
    const k = ((time + lag) % 2.6) / 0.8;
    if (k >= 1) continue;
    const ry = Math.round(-30 + k * 51);
    if (ry > -15 && ry < -8) continue;
    air.rect(x + rail, y + ry, 1, 3, RUN);
    air.rect(x + rail, y + ry - 4, 1, 2, RUN, 120);
    if (k > 0.9) light.add(x + rail, y + 24, 22, '#3cd8c4', 0.3);
  }
}

function guns(s, b, view, x, y, frame, live) {
  const { air, light } = view, p = view.game.player;
  for (const [key, point, sprite] of GUNS) {
    const [gx, gy] = HULL.point(point, frame), tx = x + gx, ty = y + gy;
    if (live) s.aim[key] = swing(s.aim[key], b.age < ARRIVE ? Math.PI : Math.atan2(p.x / 2 - tx, ty - p.y / 2), 2.6 * view.dt);
    const telling = live && s.told.includes(key), turn = sprite.dir(s.aim[key], telling ? 'tell' : 'dir'),
      a = bearing(sprite, turn);
    const kick = live && s.fired.includes(key) && b.age - s.shot < 0.1 ? 1 : 0, kx = tx - Math.round(Math.sin(a) * kick),
      ky = ty + Math.round(Math.cos(a) * kick);
    put(air, sprite, turn, kx, ky, flare(b));
    if (!telling) continue;
    const [mx, my] = sprite.point('muzzle', turn), k = clamp(1 - (b.fireAt - b.age) / TELL);
    air.whole(CHARGE, Math.min(5, Math.floor(k * 6)), tx + mx, ty + my);
    light.add(tx + mx, ty + my, 26, '#ff4c9a', 0.35 * k);
  }
}

function volley(s, view, x, y, frame) {
  for (const [key, point, sprite] of GUNS) {
    if (!s.fired.includes(key)) continue;
    const [gx, gy] = HULL.point(point, frame), turn = sprite.dir(s.aim[key]), [mx, my] = sprite.point('muzzle', turn),
      a = bearing(sprite, turn);
    muzzle(view, x + gx + mx, y + gy + my, Math.sin(a), -Math.cos(a));
  }
}

function heart(s, b, view, x, y, frame, open) {
  const { air, light, time } = view, [cx, cy] = HULL.point('core', frame);
  s.iris = clamp(s.iris + ((open ? 1 : -1) * view.dt) / 0.36);
  const [first] = CORE.tag('open'),
    cell =
      s.iris <= 0 ? CORE.tag('shut')[0] : s.iris < 1 ? first + Math.min(3, Math.floor(s.iris * 4)) : CORE.at(time * (b.phase > 2 ? 1.7 : 1), 'pulse');
  put(air, CORE, cell, x + cx, y + cy, flare(b));
  if (s.iris > 0) light.add(x + cx, y + cy, 52, '#3cd8c4', s.iris * (0.5 + 0.16 * Math.sin(time * (b.phase > 2 ? 13 : 7))));
}

function burning(view, x, y, frame, rate = 1) {
  const { air, light, fx, time, dt } = view;
  if (!frame) return;
  air.whole(BURN, BURN.at(time, 'burn_' + (frame + 1)), x, y);
  for (const n of VENTS[frame]) {
    const [vx, vy] = HULL.point('smoke_' + n, frame), px = x + vx, py = y + vy;
    light.add(px, py, 34, '#ff8a3c', 0.3 + 0.12 * Math.sin(time * 19 + n * 2.1));
    if (fx.random() < dt * 2.6 * rate) smoulder(view, px + fx.random(-3, 3), py + fx.random(-3, 2), fx.random() < 0.45);
    if (fx.random() < dt * 0.5 * rate) embers(view, px, py, 1, 4);
  }
}

function engines(s, b, view, x, y, frame, thrust) {
  const { air, time } = view, was = DEAD[frame - 1] || [];
  for (let n = 1; n <= 7; n++) {
    const failing = DEAD[frame].includes(n),
      sputter = failing && !was.includes(n) && b.age - s.turned < 1.5 && Math.sin(b.age * 43 + n * 5) > 0.3;
    if (failing && !sputter) continue;
    const [nx, ny] = HULL.point('nozzle_' + n, frame), cell = FLAME.at(time + n * 0.07, 'burn');
    if (thrust > 0.2) air.whole(FLAME, cell, x + nx, y + ny - 5);
    air.whole(FLAME, cell, x + nx, y + ny);
  }
  view.light.add(x, y - 54, 80, '#28ceba', 0.22 + thrust * 0.3);
}

function scatter(view, x, y) {
  const racks = [1, 2, 3, 4].map(n => {
    const [rx, ry] = HULL.point('rack_' + n, 0);
    return { x: x + rx, y: y + ry, side: Math.sign(rx), far: Math.abs(rx) > 50 };
  });
  view.fx.wreck({
    x,
    y,
    draw(w, v) {
      let seen = false;
      for (const c of racks) {
        const t = Math.max(0, w.age - (c.far ? 0 : 0.16)), vx = c.side * 190 * t * t, vy = 46 - 70 * t;
        c.x += vx * v.dt;
        c.y += vy * v.dt;
        const px = Math.round(c.x), py = Math.round(c.y), turn = SCOUT.dir(Math.atan2(vx, -vy));
        if (px < -24 || px > 294) continue;
        seen = true;
        if (v.sector.sea) v.sea.shadow(SCOUT, turn, px, py, 14);
        v.low.sprite(SCOUT, turn, px, py, LIT);
      }
      return seen;
    },
  });
}

function shed(view, sprite, x, y, vx, vy, fall, sink) {
  view.fx.wreck({ sprite, x, y, vx, vy, fall, sink, draw: tumble });
}

function tumble(w, v) {
  const { sprite, fall, sink } = w, { sea, fx } = v, r = (a, b) => fx.random(a, b), k = Math.min(1, w.age / fall),
    [mx, my] = sprite.point('mass');
  if (k < 1) {
    w.x += w.vx * v.dt;
    w.y += w.vy * v.dt;
    const px = Math.round(w.x), py = Math.round(w.y), lift = Math.round(LIFT * (1 - k * k));
    if (v.sector.sea) sea.shadow(sprite, 0, px, py, lift);
    (lift > 9 ? v.air : v.low).sprite(sprite, 0, px, py, LIT);
    if (r(0, 1) < v.dt * 14) smoulder(v, px + mx + r(-5, 5), py + my + r(-5, 5), r(0, 1) < 0.4);
    return true;
  }
  if (!v.sector.sea) return false;
  const px = Math.round(w.x), py = Math.round(w.y), under = (w.age - fall) / sink;
  if (!w.sea) {
    w.sea = true;
    splash(v, px + mx, py + my, sprite === KEEL ? 2 : 1);
    for (let i = 0; i < 2; i++) fx.after(0.05 + i * 0.09, (q, sx, sy) => splash(q, sx + r(-16, 16), sy + r(-12, 12), 1), px + mx, py + my);
    fx.ring(px + mx, py + my, { from: 8, to: 46, life: 0.9, foam: 0.35, up: 0.2, width: 4 });
    v.light.flash(px + mx, py + my, 90, '#ff9a48', 0.5, 0.9, true);
  }
  if (under >= 1.15) return false;
  if (under < 1) sea.vessel(sprite, 0, px, py, { wake: 0, sunk: Math.max(0, under), reach: 0.4 });
  if (r(0, 1) < v.dt * 30) sea.splat(px + mx + r(-18, 18), py + my + r(-14, 14), 3, 2.5, { foam: 0.7, air: 0.6, up: 0.08 });
  if (under < 0.55 && r(0, 1) < v.dt * 7) smoulder(v, px + mx + r(-8, 8), py + my + r(-10, 4), r(0, 1) < 0.4, true);
  if (under < 0.55 && r(0, 1) < v.dt * 8) v.light.flash(px + mx, py + my, 46, '#ff8a3c', 0.2, 0.7, true);
  return true;
}

function turned(s, b, view, x, y) {
  const { fx } = view;
  s.phase++;
  s.turned = b.age;
  if (s.phase === 2) {
    blast(view, x + 50, y - 34, 1);
    fx.after(0.12, v => blast(v, s.x + 63, s.y - 17, 1));
    shed(view, PIECE.pod, x, y, 15, -9, 0.95, 1.3);
    scatter(view, x, y);
  } else {
    blast(view, x - 15, y + 42, 1);
    fx.after(0.1, v => blast(v, s.x, s.y - 28, 1));
    fx.after(0.22, v => blast(v, s.x - 33, s.y - 4, 0));
    shed(view, PIECE.bow, x, y, -4, 12, 0.75, 1.5);
  }
}

function glint(view, x, y, since) {
  const frame = Math.floor(since / 0.06);
  if (view.reduced || since < 0 || frame > 4) return;
  view.air.sprite(GLINT, frame, x, y);
  view.light.add(x, y, 70, SUN, 0.5);
}

function overhead(view, turn, x, y) {
  view.sea.shadow(turn < 16 ? OMEN : HULL, turn < 16 ? turn : 0, x, y, 0);
}

actor('herald:1', (t, view) => {
  heralded = view.time;
  if (!view.sector.sea) return;
  for (const [at, x, y] of GLINTS) glint(view, x, y, t - at);
  if (view.reduced || t >= PASS.hangs) return overhead(view, 16, HANG[0], HANG[1]);
  if (t < PASS.enters) return;
  if (t < PASS.wheels) {
    const k = (t - PASS.enters) / (PASS.wheels - PASS.enters);
    return overhead(view, 0, PASS.x, Math.round(PASS.from + (PASS.to - PASS.from) * k));
  }
  if (t < PASS.slows) {
    const k = (t - PASS.wheels) / (PASS.slows - PASS.wheels), round = (1.55 * k - 0.55 * k * k) * Math.PI;
    const x = PASS.x - PASS.bend + Math.cos(round) * PASS.bend, y = PASS.to - Math.sin(round) * PASS.bend;
    return overhead(view, Math.round((round / Math.PI) * 16), Math.round(x), Math.round(y));
  }
  const k = (t - PASS.slows) / (PASS.hangs - PASS.slows);
  overhead(view, 16, HANG[0], Math.round(PASS.to + PASS.drift * (1 - (1 - k) ** 2)));
});

actor('boss:VESPER', (b, view) => {
  const s = crew(b), { sea, air, low } = view, x = view.px(b.x), y = view.px(b.y), frame = Math.min(2, b.phase - 1);
  const coming = Math.max(0, 1 - b.age / ARRIVE), lift = Math.round(LIFT + coming * coming * 40);
  s.dives ??= Math.abs(view.time - b.age - heralded) < 0.5;
  const dive = s.dives && coming > 0 && view.sector.sea, near = 1 - coming, close = near * near * (3 - 2 * near);
  while (s.phase < b.phase) turned(s, b, view, x, y);
  if (salvo(s, b)) volley(s, view, x, y, frame);
  if (!s.settled && b.age >= ARRIVE) {
    s.settled = true;
    view.fx.ring(x, y + 16, { from: 34, to: 130, life: 1.5, foam: 0.55, up: 0.16, width: 7 });
  }
  if (dive) {
    const to = [x + Math.round(LIFT * 0.62), y + LIFT];
    overhead(view, 16, Math.round(HANG[0] + (to[0] - HANG[0]) * close), Math.round(HANG[1] + (to[1] - HANG[1]) * close));
    for (const [at, dx, dy] of SHINE) glint(view, x + dx, y + dy, b.age - at);
  } else if (view.sector.sea) sea.shadow(HULL, frame, x, y, lift);
  view.sky?.pass(HULL, frame, b, x, y, lift, LIT);
  downwash(view, x, y, (1 - coming) ** 2);
  if (b.phase === 1)
    for (let n = 1; n <= 4; n++) {
      const [rx, ry] = HULL.point('rack_' + n, 0);
      low.sprite(SCOUT, SCOUT.dir(Math.PI), x + rx, y + ry, LIT);
    }
  put(air, HULL, frame, x, y, flare(b));
  cracked(view, CRACKS, b, frame, x, y);
  deck(s, b, view, x, y, frame);
  engines(s, b, view, x, y, frame, coming);
  burning(view, x, y, frame);
  heart(s, b, view, x, y, frame, b.phase > 1 && !b.guard);
  guns(s, b, view, x, y, frame, true);
  const set = frame + 1;
  if (b.age > 2.1) air.whole(LAMPS, LAMPS.at(view.time, 'idle_' + set), x, y);
  if (/[ab]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_main_' + set), x, y);
  if (/[lr]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_side_' + set), x, y);
  view.mounts.set(b.id, { x, y });
  s.x = x;
  s.y = y;
});

effect('bossDown', (e, view) => {
  if (e.value !== 1 || !ship) return;
  const s = ship, { fx } = view, still = { age: 99, phase: 3, flash: 0, fireAt: 0 }, HOLD = 1.5;
  const parts = BREAKUP.map(p => ({ ...p, x: s.x, y: s.y, age: 0 }));
  ship = null;
  s.told = s.fired = '';
  fx.wreck({
    x: s.x,
    y: s.y,
    draw(w, v) {
      if (w.age < HOLD) {
        const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 61) > 0.4 ? 1 : 0), y = s.y + Math.round(k * 8),
          lift = Math.round(LIFT - k * 11);
        if (v.sector.sea) v.sea.shadow(HULL, 2, x, y, lift);
        downwash(v, x, y, 1 + k);
        v.air.sprite(HULL, 2, x, y, LIT);
        if (k > 0.2) v.air.whole(CRACKS, k > 0.55 ? 8 : 6, x, y, LIT);
        for (let n = 1; n <= 7; n++) {
          if (DEAD[2].includes(n) || k > 0.15 + n * 0.11 || Math.sin(w.age * 47 + n * 5) < k * 2.4 - 1) continue;
          const [nx, ny] = HULL.point('nozzle_' + n, 2);
          v.air.whole(FLAME, FLAME.at(v.time + n * 0.07, 'burn'), x + nx, y + ny);
        }
        burning(v, x, y, 2, 3);
        s.iris = 1;
        heart(s, still, v, x, y, 2, true);
        guns(s, still, v, x, y, 2, false);
        if (Math.sin(w.age * 31) > k * 2.6 - 1.2) v.air.whole(LAMPS, LAMPS.at(v.time, 'idle_3'), x, y);
        const [cx, cy] = HULL.point('core', 2);
        v.light.add(x + cx, y + cy, 44 + k * 30, '#bff6ee', 0.35 + k * 0.35);
        for (const p of parts) {
          p.x = x;
          p.y = y;
        }
        return true;
      }
      if (!w.broke) {
        w.broke = true;
        const [cx, cy] = HULL.point('core', 2);
        blast(v, parts[0].x + cx, parts[0].y + cy, 1);
        v.light.flash(parts[0].x, parts[0].y, 260, '#fff2cc', 0.7, 1.8);
        for (const [, point, sprite] of GUNS) {
          const [gx, gy] = HULL.point(point, 2), a = v.fx.random(TAU);
          v.fx.play(sprite, parts[0].x + gx, parts[0].y + gy, {
            tag: 'dir',
            vx: Math.cos(a) * 70,
            vy: Math.sin(a) * 70 - 20,
            drag: 1.2,
            life: v.fx.random(0.6, 1),
            speed: 2.6,
            then: (q, px, py) => splash(q, px, py, 0),
          });
        }
        v.fx.after(1, (q, px, py) => slick(q, px, py, 2, 9), parts[0].x, parts[0].y + 20);
        v.fx.after(1.2, (q, px, py) => flotsam(q, px, py, 3, 40), parts[0].x, parts[0].y + 10);
      }
      let left = false;
      for (const p of parts) {
        p.age = w.age - HOLD;
        if (falling(p, v, tumble)) left = true;
      }
      return left;
    },
  });
});
