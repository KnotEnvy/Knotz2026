import { art } from '../core/atlas.js';
import { clamp } from '../core/math.js';
import { actor, effect } from '../registry.js';
import { blast, cargo, embers, flotsam, muzzle, smoulder, splash, wet } from '../fx/combat.js';
import { bailOut, oilFire } from '../fx/survivors.js';
import { SPARK, VIOLET } from '../fx/effects.js';
import { fly, put, watch } from './common.js';
import { rigging } from './fittings.js';

const FIRE = art('enemies/mini_fire');
const TELL = 0.7, AFTER = 0.45, LIFT = 22, HEIGHT = 240, WASH = 0.2, SHUDDER = 0.35;
const STATES = ['level', 'damaged', 'crippled'];

const doors = (charge, spent) => (charge > 0 ? (charge < 0.45 ? 1 : 2) : spent > 0.4 ? 2 : spent > 0 ? 1 : 0);
const hammer = (charge, spent) => (charge > 0 ? (charge < 0.4 ? 1 : 2) : spent > 0.62 ? 3 : spent > 0.3 ? 4 : spent > 0 ? 5 : 0);
const part = (at, piece, vx, vy, lasts, bang = -1, sinks = false) => ({ at, piece, vx, vy, lasts, bang, sinks });

const SHIPS = {
  1: {
    hull: art('enemies/mini'),
    pose: doors,
    fires: [[], ['fire_1', 'fire_2', 'fire_4'], ['fire_1', 'fire_2', 'fire_3', 'fire_4', 'fire_5']],
    smoke: ['smoke_l', 'smoke_r'],
    charge: '#ffb24a',
    sheds: [part(0, 0, -64, 34, 0.85, 1, true), part(0, 1, 64, 34, 0.85, 1, true)],
    death: [
      part(0.5, 0, -70, 30, 0.9, 0, true),
      part(0.95, 1, 70, 30, 0.9, 0, true),
      part(1.6, 2, 0, -46, 0.9, 1),
      part(2.35, 3, -10, 6, 0.8, 2),
      part(2.35, 4, 0, 64, 0.75, -1, true),
    ],
    pops: [0.02, 0.28, 0.72, 1.2, 1.45, 1.9, 2.15],
    spill: [[1.05, -9, 6, -1], [1.25, 8, -2, 1], [1.45, -5, 16, -1], [1.7, 11, 12, 1], [1.85, -12, -4, -1], [2.05, 6, 22, 1]],
    crew: [[0.7, -8, -30], [1.3, 7, -24], [1.9, -3, 4]],
    slick: 2.6,
  },
  2: {
    hull: art('enemies/mini_harbour'),
    mate: art('enemies/mate_harbour'),
    pose: hammer,
    fires: [[], ['fire_1', 'fire_2', 'fire_3'], ['fire_1', 'fire_2', 'fire_3', 'fire_4']],
    smoke: [],
    charge: '#ffd27a',
    lamp: ['heavy', 34, '#ff9a3c', 0.34],
    sheds: [part(0, 0, -58, -18, 0.9, 1), part(0, 5, 44, 46, 0.7, 1)],
    death: [
      part(0.12, 7, 0, 84, 0.55, -1, true),
      part(0.4, 6, 0, 96, 0.5, 0),
      part(0.65, 0, -66, -24, 0.8, 0),
      part(0.75, 1, 66, -24, 0.8, 1),
      part(1.05, 3, -52, 28, 0.8, 0),
      part(1.15, 4, 50, 16, 0.8, 0),
      part(1.15, 5, 58, 44, 0.7, -1),
      part(1.55, 2, 0, 12, 0.6, 2),
    ],
    pops: [0.02, 0.3, 0.55, 0.9, 1.3],
  },
  3: {
    hull: art('enemies/mini_crown'),
    mate: art('enemies/mate_crown'),
    pose: doors,
    fires: [[], ['fire_1', 'fire_2'], ['fire_1', 'fire_2', 'fire_3', 'fire_4', 'fire_5']],
    smoke: [],
    charge: '#b070ff',
    lamp: ['heavy', 24, '#9a5cff', 0.22],
    sheds: [part(0, 2, -84, 8, 0.8, 1), part(0, 3, 84, 8, 0.8, 1)],
    death: [
      part(0.15, 2, -92, -6, 0.8, 0),
      part(0.32, 3, 92, -6, 0.8, 0),
      part(0.7, 0, 0, -74, 0.85, 1),
      part(1.05, 1, 12, -20, 0.7, 0),
      part(1.4, 4, 0, 34, 0.6, 2, true),
    ],
    pops: [0.02, 0.5, 0.88, 1.2],
  },
};

const crews = new WeakMap();
const afloat = new Set();

function crew(e, ship, game) {
  let s = crews.get(e);
  if (!s) {
    const second = game.enemies.some(o => o !== e && o.type === 'mini' && !o.dead && o.baseX < e.baseX);
    crews.set(e, (s = { hull: (second && ship.mate) || ship.hull, volley: e.volley || 0, shot: -9, heavy: false, hurt: 0, struck: -9, landed: false, x: 0, y: 0 }));
    afloat.add(s);
  }
  return s;
}

function burning(names, hull, frame, view, x, y, seed) {
  const { air, light, fx, time, dt } = view;
  names.forEach((name, n) => {
    const [fx0, fy0] = hull.point(name, frame), px = x + fx0, py = y + fy0;
    air.whole(FIRE, FIRE.at(time + seed + n * 0.17, n % 2 ? 'lick' : 'flame'), px, py);
    light.add(px, py, 22, '#ff8a3c', 0.28 + 0.1 * Math.sin(time * 17 + n * 2.3 + seed));
    if (fx.random() < dt * 2.2) smoulder(view, px + fx.random(-2, 2), py - 4 + fx.random(-2, 1), fx.random() < 0.5);
    if (fx.random() < dt * 0.4) embers(view, px, py, 1, 3);
  });
}

function loosed(p, x, y) {
  return { ...p, x, y, t: 0, state: 'falls' };
}

function tumble(p, hull, frame, v) {
  const [mx, my] = hull.point('mass', frame), { fx, dt } = v;
  if (p.state === 'falls') {
    const k = p.t / p.lasts;
    p.t += dt;
    p.x += p.vx * dt + v.drift * k;
    p.y += (p.vy + 70 * k) * dt + v.slide * k;
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k));
    if (k < 1) {
      v.sea.shadow(hull, frame, px, py, lift);
      put(lift > 8 ? v.air : v.low, hull, frame, px, py);
      if (fx.random() < dt * 16) smoulder(v, px + mx + fx.random(-5, 5), py + my + fx.random(-5, 5), fx.random() < 0.4);
      return true;
    }
    if (!wet(v, px + mx, py + my)) {
      blast(v, px + mx, py + my, 0, true);
      return false;
    }
    splash(v, px + mx, py + my, p.sinks ? 2 : 1);
    if (!p.sinks) {
      flotsam(v, px + mx, py + my, 1, 8);
      return false;
    }
    p.state = 'sinks';
    p.t = 0;
  }
  p.t += dt;
  p.x += v.drift;
  p.y += v.slide;
  const sunk = p.t / 1.1, px = Math.round(p.x), py = Math.round(p.y);
  if (sunk >= 1) return false;
  v.sea.founder(hull, frame, px, py, Math.max(0.02, sunk), 0);
  if (fx.random() < dt * 14) v.sea.splat(px + mx + fx.random(-10, 10), py + my + fx.random(-8, 8), 3, 2.5, { foam: 0.7, air: 0.5, up: 0.1 });
  return true;
}

function shed(view, hull, piece, x, y) {
  const frame = hull.tag('wreck')[0] + piece.piece, [mx, my] = hull.point('mass', frame), p = loosed(piece, x, y);
  if (piece.bang >= 0) blast(view, x + mx, y + my, piece.bang);
  view.fx.wreck({ x, y, draw: (w, v) => tumble(p, hull, frame, v) });
}

function landing(view, x, y) {
  const { fx, sea } = view, at = y + LIFT;
  for (const side of [-1, 1]) splash(view, x + side * 38, at + 14, 1);
  if (!wet(view, x, at)) return;
  fx.ring(x, at, { from: 18, to: 124, life: 1.3, foam: 0.7, up: 0.25, width: 6 });
  sea.splat(x, at, 44, 30, { up: 0.5, foam: 0.6, air: 0.5 });
}

function arriving(e, s, view) {
  const stage = view.game.stage, k = clamp(e.age / e.arrive), { fx, dt } = view, x = view.px(e.x), y = view.px(e.y);
  if (stage === 1) {
    const high = view.px(e.holdY - e.y), sea = view.px(e.holdY), near = 1 - high / HEIGHT;
    if (high <= 0 && !s.landed) {
      s.landed = e.age || dt;
      landing(view, x, sea);
    }
    if (high > 0 && Math.floor(e.age / WASH) !== Math.floor((e.age - dt) / WASH) && wet(view, x, sea + LIFT))
      fx.ring(x, sea + LIFT, { from: 6, to: 30 + near * 60, life: 0.6, foam: 0.3 + near * 0.3, up: 0.08, width: 4 });
    return [Math.round(high), s.landed && k < 1 ? Math.round(7 * Math.sin((Math.PI * (e.age - s.landed)) / (e.arrive - s.landed))) : 0];
  }
  if (stage === 3 && k < 1 && fx.random() < dt * 60)
    fx.particle(x + fx.random(-4, 4), y - 52, fx.random(-12, 12), fx.random(-90, -40), 0.45, VIOLET, { size: 2, drag: 0.5 });
  if (stage === 2 && k < 1 && fx.random() < dt * 30) {
    const [hx, hy] = s.hull.point('heavy', 0);
    fx.particle(x + hx + fx.random(-14, 14), y + hy, Math.sign(e.fromX - e.baseX) * fx.random(20, 60), fx.random(-30, 10), 0.5, SPARK, { fall: 90 });
  }
  if (k >= 1 && !s.landed) {
    s.landed = true;
    if (stage === 3 && wet(view, x, y + LIFT)) fx.ring(x, y + LIFT, { from: 10, to: 76, life: 1, foam: 0.45, up: 0.16, width: 5 });
  }
  return [0, 0];
}

actor('mini', (e, view) => {
  const ship = SHIPS[view.game.stage], s = crew(e, ship, view.game), hull = s.hull, { light, fx, time, dt } = view;
  const volley = e.volley || 0, lead = e.fireAt - e.age, hurt = e.hurt || 0;
  if (volley !== s.volley) {
    s.volley = volley;
    s.shot = e.age;
    s.heavy = volley % 2 === 0;
    s.gun = e.gun;
    s.fired = true;
  }
  const charge = volley % 2 ? clamp(1 - lead / TELL) : 0, spent = s.heavy ? clamp(1 - (e.age - s.shot) / AFTER) : 0;
  const frame = hull.tag(STATES[hurt])[0] + ship.pose(charge, spent);
  const [high, dip] = arriving(e, s, view), reels = e.age - s.struck < SHUDDER ? (Math.floor(e.age * 30) % 2 ? 1 : -1) : 0;
  const shown = dip || reels ? { ...e, x: e.x + reels * 2, y: e.y + dip * 2 } : e;
  const { x, y } = fly(hull, frame, shown, view, { lift: LIFT + high });
  rigging(view, hull, frame, x, y, hurt);
  const [hx, hy] = hull.point('heavy', frame);
  if (hull.points.watch) {
    const [wx, wy] = hull.point('watch', frame);
    watch(view, x + wx, y + wy, { seed: e.id, large: true, lead });
  }
  while (s.hurt < hurt) {
    shed(view, hull, ship.sheds[s.hurt++], x, y);
    s.struck = e.age;
    light.flash(x, y, 120, '#ffd9a0', 0.3, 1.2);
  }
  if (hurt) burning(ship.fires[hurt], hull, frame, view, x, y, e.seed * 9);
  else
    for (const name of ship.smoke) {
      const [px, py] = hull.point(name, frame);
      if (fx.random() < dt * 5) smoulder(view, x + px + fx.random(-1, 1), y + py - 2, true);
    }
  if (charge > 0) {
    const beat = charge > 0.45 && Math.sin(e.age * 34) > 0 ? 0.5 : 0;
    light.add(x + hx, y + hy, 20 + charge * 20, ship.charge, 0.15 + charge * 0.25 + beat * 0.4);
  }
  if (ship.lamp) {
    const [name, reach, tint, power] = ship.lamp, [lx, ly] = hull.point(name, frame);
    light.add(x + lx, y + ly, reach, tint, power + 0.05 * Math.sin(time * 9 + e.seed * 7));
  }
  if (s.fired) {
    s.fired = false;
    if (s.heavy) light.flash(x + hx, y + hy, 90, ship.charge, 0.2, 1.1);
    else
      ['gun_l', 'gun_r'].forEach((name, n) => {
        if (!(s.gun & (1 << n))) return;
        const [gx, gy] = hull.point(name, frame), p = view.game.player;
        muzzle(view, x + gx, y + gy, p.x / 2 - (x + gx), p.y / 2 - (y + gy));
      });
  }
  Object.assign(s, { x, y, seen: time, stage: view.game.stage, lost: hurt });
});

function breakUp(view, ship, s) {
  const hull = s.hull, [first] = hull.tag('wreck'), gone = new Set(ship.sheds.slice(0, s.lost).map(p => p.piece));
  const parts = ship.death.filter(p => !gone.has(p.piece)).map(p => loosed(p, s.x, s.y));
  const last = Math.max(...parts.map(p => p.at));
  let pop = 0;
  for (const [at, dx, dy, side] of ship.spill || [])
    view.fx.after(at, (v, sx, sy) => cargo(v, sx, sy + at * 5, side * v.fx.random(28, 52), v.fx.random(-6, 22), LIFT), s.x + dx, s.y + dy);
  (ship.crew || []).forEach(([at, dx, dy], n) => bailOut(view, s.x + dx, s.y + dy, (n % 2 ? 1 : -1) * view.fx.random(14, 30), 8, n % 2 ? 'fist' : 'wave', at));
  if (ship.slick)
    view.fx.after(
      ship.slick + 0.8,
      (v, sx, sy) => {
        if (!wet(v, sx, sy)) return;
        oilFire(v, sx, sy, true, 4);
        oilFire(v, sx - 16, sy + 9, false, 3);
        flotsam(v, sx, sy, 6, 22);
        v.camera.kick(0, 1, 3);
      },
      s.x,
      s.y + LIFT + 20,
    );
  view.fx.wreck({
    x: s.x,
    y: s.y,
    draw(w, v) {
      const { fx } = v, held = parts.filter(p => w.age < p.at), shake = w.age < last && Math.floor(w.age * 30) % 2 ? 1 : 0;
      w.y += v.dt * 5;
      const x = Math.round(w.x) + shake, y = Math.round(w.y);
      while (pop < ship.pops.length && w.age >= ship.pops[pop]) {
        const on = held[pop % Math.max(1, held.length)];
        if (on) {
          const [mx, my] = hull.point('mass', first + on.piece);
          blast(v, x + mx + fx.random(-6, 6), y + my + fx.random(-6, 6), pop % 2);
        }
        pop++;
      }
      let live = false;
      for (const p of parts) {
        const frame = first + p.piece;
        if (w.age < p.at) {
          v.sea.shadow(hull, frame, x, y, LIFT);
          put(v.air, hull, frame, x, y);
          live = true;
          continue;
        }
        if (p.state === 'falls' && !p.t) {
          Object.assign(p, { x: w.x, y: w.y });
          const [mx, my] = hull.point('mass', frame);
          if (p.bang >= 0) blast(v, x + mx, y + my, p.bang);
          if (p.bang > 1) v.light.flash(x + mx, y + my, 150, ship.charge, 0.4, 1.4);
        }
        if (p.state !== 'done' && !tumble(p, hull, frame, v)) p.state = 'done';
        live ||= p.state !== 'done';
      }
      if (fx.random() < v.dt * 12 && held.length) {
        const [mx, my] = hull.point('mass', first + held[0].piece);
        smoulder(v, x + mx + fx.random(-10, 10), y + my + fx.random(-10, 10), false);
      }
      return live;
    },
  });
}

effect('explode', (e, view, x, y) => {
  if (e.value !== 'mini') return;
  let s = null;
  for (const c of afloat) {
    if (Math.abs(view.time - c.seen) > 0.5) {
      afloat.delete(c);
      continue;
    }
    if (!s || Math.hypot(c.x - x, c.y - y) < Math.hypot(s.x - x, s.y - y)) s = c;
  }
  if (!s || Math.hypot(s.x - x, s.y - y) > 40) {
    blast(view, x, y, 2);
    return;
  }
  afloat.delete(s);
  breakUp(view, SHIPS[s.stage], s);
});
