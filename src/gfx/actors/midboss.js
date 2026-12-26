import { art } from '../core/atlas.js';
import { clamp } from '../core/math.js';
import { actor, effect } from '../registry.js';
import { blast, embers, flotsam, muzzle, slick, smoulder, splash, wet } from '../fx/combat.js';
import { fly, put } from './common.js';

const FIRE = art('enemies/mini_fire');
const TELL = 0.7, AFTER = 0.45, ARRIVE = 3.2, LIFT = 22;

const doors = (charge, spent) => (charge > 0 ? (charge < 0.45 ? 1 : 2) : spent > 0.4 ? 2 : spent > 0 ? 1 : 0);
const hammer = (charge, spent) => (charge > 0 ? (charge < 0.4 ? 1 : 2) : spent > 0.62 ? 3 : spent > 0.3 ? 4 : spent > 0 ? 5 : 0);
const FIRES = ['fire_1', 'fire_2', 'fire_3', 'fire_4'];
const SHIPS = {
  1: {
    hull: art('enemies/mini'),
    pose: doors,
    fires: [...FIRES, 'fire_5'],
    smoke: ['smoke_l', 'smoke_r'],
    charge: '#ffb24a',
    pieces: [[-58, 10], [58, 10], [0, -52], [-14, -18], [8, 44]],
  },
  2: {
    hull: art('enemies/mini_harbour'),
    pose: hammer,
    fires: FIRES,
    smoke: [],
    charge: '#ffd27a',
    lamp: ['heavy', 30, '#ff9a3c', 0.3],
    pieces: [[0, -46], [-52, 6], [52, 6], [6, 18], [0, 52]],
  },
  3: {
    hull: art('enemies/mini_crown'),
    pose: doors,
    fires: FIRES,
    smoke: [],
    charge: '#b070ff',
    lamp: ['heavy', 24, '#9a5cff', 0.22],
    pieces: [[0, -50], [-10, -22], [-56, 8], [56, 8], [4, 46]],
  },
};

const crews = new WeakMap();
const afloat = new Set();
const of = view => SHIPS[view.game.stage] || SHIPS[1];

function crew(e) {
  let s = crews.get(e);
  if (!s) {
    crews.set(e, (s = { volley: e.volley || 0, shot: -9, heavy: false, hurt: false, settled: false, x: 0, y: 0, frame: 0 }));
    afloat.add(s);
  }
  return s;
}

function burning(ship, hull, frame, view, x, y, seed) {
  const { air, light, fx, time, dt } = view;
  ship.fires.forEach((name, n) => {
    const [fx0, fy0] = hull.point(name, frame), px = x + fx0, py = y + fy0;
    air.whole(FIRE, FIRE.at(time + seed + n * 0.17, n % 2 ? 'lick' : 'flame'), px, py);
    light.add(px, py, 22, '#ff8a3c', 0.28 + 0.1 * Math.sin(time * 17 + n * 2.3 + seed));
    if (fx.random() < dt * 2.2) smoulder(view, px + fx.random(-2, 2), py - 4 + fx.random(-2, 1), fx.random() < 0.5);
    if (fx.random() < dt * 0.4) embers(view, px, py, 1, 3);
  });
}

function wounded(ship, hull, frame, view, x, y) {
  ship.fires.slice(0, 3).forEach((name, n) => {
    const [px, py] = hull.point(name, frame);
    view.fx.after(n * 0.11, (v, bx, by) => blast(v, bx, by, n ? 0 : 1), x + px, y + py);
  });
}

actor('mini', (e, view) => {
  const ship = of(view), hull = ship.hull, s = crew(e), { light, fx, time, dt } = view;
  const volley = e.volley || 0, lead = e.fireAt - e.age;
  if (volley !== s.volley) {
    s.volley = volley;
    s.shot = e.age;
    s.heavy = volley % 2 === 0;
    s.gun = e.gun;
    s.fired = true;
  }
  const charge = volley % 2 ? clamp(1 - lead / TELL) : 0, spent = s.heavy ? clamp(1 - (e.age - s.shot) / AFTER) : 0;
  const damaged = e.hp < e.maxHp * 0.5, frame = hull.tag(damaged ? 'damaged' : 'level')[0] + ship.pose(charge, spent);
  const coming = clamp(1 - e.age / ARRIVE), at = fly(hull, frame, e, view, { lift: Math.round(LIFT + coming * coming * 30) }),
    { x, y } = at;
  const [hx, hy] = hull.point('heavy', frame);
  if (damaged && !s.hurt) {
    s.hurt = true;
    wounded(ship, hull, frame, view, x, y);
  }
  if (damaged) burning(ship, hull, frame, view, x, y, e.seed * 9);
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
        if (s.gun !== 2 && s.gun !== n) return;
        const [gx, gy] = hull.point(name, frame), p = view.game.player;
        muzzle(view, x + gx, y + gy, p.x / 2 - (x + gx), p.y / 2 - (y + gy));
      });
  }
  if (!s.settled && e.holdY && e.y >= e.holdY) {
    s.settled = true;
    if (view.sector.sea) fx.ring(x, y + 14, { from: 20, to: 84, life: 1.2, foam: 0.4, up: 0.12, width: 5 });
  }
  Object.assign(s, { x, y, frame, seen: time, stage: view.game.stage });
});

function fall(view, hull, frame, x, y, vx, vy, lasts) {
  const [mx, my] = hull.point('mass', frame);
  view.fx.wreck({
    x,
    y,
    vx,
    vy,
    draw(w, v) {
      const k = w.age / lasts, { fx } = v;
      if (k < 1) {
        w.x += w.vx * v.dt + v.drift * k;
        w.y += (w.vy + 60 * k) * v.dt + v.slide * k;
        const px = Math.round(w.x), py = Math.round(w.y), lift = Math.round(LIFT * (1 - k * k));
        if (v.sector.sea) v.sea.shadow(hull, frame, px, py, lift);
        put(lift > 8 ? v.air : v.low, hull, frame, px, py);
        if (fx.random() < v.dt * 16) smoulder(v, px + mx + fx.random(-5, 5), py + my + fx.random(-5, 5), fx.random() < 0.4);
        return true;
      }
      const px = Math.round(w.x) + mx, py = Math.round(w.y) + my;
      if (v.sector.airless) return false;
      if (v.sector.sea && wet(v, px, py)) {
        splash(v, px, py, 1);
        flotsam(v, px, py, 1, 8);
      } else blast(v, px, py, 0, !!v.sector.sea);
      return false;
    },
  });
}

effect('explode', (e, view, x, y) => {
  if (e.value !== 'mini') return;
  let s = null;
  for (const c of afloat) {
    if (view.time - c.seen > 0.5) {
      afloat.delete(c);
      continue;
    }
    if (!s || Math.hypot(c.x - x, c.y - y) < Math.hypot(s.x - x, s.y - y)) s = c;
  }
  if (!s || Math.hypot(s.x - x, s.y - y) > 40) return;
  afloat.delete(s);
  const ship = SHIPS[s.stage] || SHIPS[1], hull = ship.hull, [first, last] = hull.tag('wreck'), { fx } = view;
  for (let f = first; f <= last; f++) {
    const [vx, vy] = ship.pieces[f - first] || [0, 0], [mx, my] = hull.point('mass', f);
    fall(view, hull, f, s.x, s.y, vx, vy, 0.75 + (f - first) * 0.12);
    if ((f - first) % 2) fx.after(0.18 + (f - first) * 0.1, (v, bx, by) => blast(v, bx, by, 0), s.x + mx, s.y + my);
  }
  if (view.sector.sea && wet(view, x, y + 12)) fx.after(1.1, (v, bx, by) => slick(v, bx, by, 1, 6), x, y + 12);
});
