import { art, arts } from '../../core/atlas.js';
import { LIT, WHITE } from '../../core/batch.js';
import { TAU, clamp } from '../../core/math.js';
import { smoulder, splash, wet } from '../../fx/combat.js';
import { FIRE, GOLD } from '../../fx/effects.js';
import { put } from '../common.js';
import { GOLDEN, HANG, LIFT, MOLTEN, MURK, drop, quench, rise } from './aurelia-molten.js';
import { dropping, falling, plunge, spot } from './common.js';

const HULL = art('bosses/aurelia'), POT = art('bosses/aurelia_crucible'), CROWN = art('bosses/aurelia_crown');
const STEAM = art('bosses/aurelia_steam'), SPILL = art('bosses/aurelia_spill');
const PIECE = arts('bosses/aurelia_piece_', ['stern', 'bow', 'yoke_l', 'yoke_r', 'left', 'right', 'port_fore', 'port_aft', 'star_fore', 'star_aft']);
const BREAKUP = [
  { sprite: PIECE.port_aft, dx: -63, dy: 12, vx: -40, vy: -38, fall: 1.3, burn: 1, sink: 1.8 },
  { sprite: PIECE.star_aft, dx: 63, dy: 12, vx: 46, vy: -28, fall: 1.2, burn: 0.9, sink: 1.6 },
  { sprite: PIECE.port_fore, dx: -63, dy: 12, vx: -38, vy: 54, fall: 1.05, burn: 1.2, sink: 1.6 },
  { sprite: PIECE.star_fore, dx: 63, dy: 12, vx: 34, vy: 60, fall: 1.1, burn: 1.1, sink: 1.6 },
  { sprite: PIECE.stern, dx: 0, dy: 0, vx: 6, vy: -50, fall: 1.15, burn: 0.8, sink: 1.2 },
  { sprite: PIECE.yoke_l, dx: 0, dy: 0, vx: -16, vy: 34, fall: 0.9, burn: 1.4, sink: 1.5 },
  { sprite: PIECE.yoke_r, dx: 0, dy: 0, vx: 14, vy: 40, fall: 0.95, burn: 1.3, sink: 1.5 },
  { sprite: PIECE.bow, dx: 0, dy: 0, vx: -4, vy: 66, fall: 0.8, burn: 1.1, sink: 1.2 },
  { sprite: PIECE.left, dx: 0, dy: 0, vx: -26, vy: -16, fall: 0.9, burn: 1.4, sink: 1.5 },
  { sprite: PIECE.right, dx: 0, dy: 0, vx: 26, vy: 14, fall: 0.95, burn: 1.3, sink: 1.5 },
];

function cloud(view, x, y, count, wide, tall, life) {
  const { fx } = view, puffs = [];
  for (let i = 0; i < count; i++) {
    const a = ((i + fx.random(0.8)) / count) * TAU, far = fx.random(0.8, 1.3);
    puffs.push({
      x: Math.cos(a) * wide * far,
      y: Math.sin(a) * tall * far,
      at: fx.random(0, life * 0.3),
      vx: Math.cos(a) * 5 + fx.random(2, 7),
      vy: Math.sin(a) * 4 - fx.random(2, 8),
      kind: Math.floor(fx.random(4)),
      last: life * fx.random(0.6, 1),
    });
  }
  puffs.sort((a, b) => a.y - b.y);
  fx.wreck({
    x,
    y,
    sea: true,
    draw(w, v) {
      const [wall] = STEAM.tag('wall'), [rag] = STEAM.tag('rag'), [drift] = STEAM.tag('drift');
      for (const p of puffs) {
        const t = w.age - p.at;
        if (t < 0 || t > p.last) continue;
        const k = t / p.last, cell = t < 0.24 ? drift + 1 + Math.floor(t / 0.08) : k > 0.72 ? rag + (p.kind % 3) : wall + p.kind;
        v.low.sprite(STEAM, cell, Math.round(w.x + p.x + p.vx * t), Math.round(w.y + p.y + p.vy * t), LIT);
      }
      return w.age < life;
    },
  });
}

function hearth(view, x, y) {
  const FALL = 0.5, HOT = 0.9, STEP = 0.34, SINK = 1.5, [first, last] = SPILL.tag('cool'), [lx, ly] = SPILL.point('lip');
  view.fx.wreck({
    x,
    y,
    draw(w, v) {
      const { fx, sea, light } = v, r = (a, b) => fx.random(a, b), k = Math.min(1, w.age / FALL), since = w.age - FALL - HOT,
        cell = since < 0 ? SPILL.at(w.age, 'full') : Math.min(last, first + Math.floor(since / STEP)),
        heat = since < 0 ? 1 : clamp(1 - since / (STEP * (last - first)));
      if (k < 1) {
        w.x += ((LIFT * 0.62) / FALL) * v.dt;
        w.y += (LIFT / FALL) * v.dt;
        const px = Math.round(w.x), py = Math.round(w.y), lift = Math.round(LIFT * (1 - k));
        sea.shadow(SPILL, cell, px, py, lift);
        put(lift > 9 ? v.air : v.low, SPILL, cell, px, py);
        light.add(px, py + lift, 120, MOLTEN, 0.8);
        return true;
      }
      const px = Math.round(w.x), py = Math.round(w.y), afloat = wet(v, px, py);
      if (!w.sea) {
        w.sea = true;
        quench(v, px, py, 1);
        if (afloat) fx.after(0, (q, sx, sy) => cloud(q, sx, sy, 14, 30, 26, 2.4), px, py);
      }
      light.add(px, py, 150, MOLTEN, 0.85 * heat + 0.1 * (cell < last), 0.8);
      if (heat > 0 && fx.random() < v.dt * 16 * heat)
        fx.particle(px + r(-12, 12), py + r(-16, 16), r(-30, 30), r(-90, -30), r(0.3, 0.6), GOLD, { fall: 200, sea: true });
      if (!afloat) {
        put(v.low, SPILL, cell, px, py);
        if (heat > 0 && fx.random() < v.dt * 5) smoulder(v, px + r(-10, 10), py + r(-14, 10), false, true);
        return py < 520;
      }
      const gone = (since - STEP * (last - first - 2)) / SINK;
      if (gone >= 1) return false;
      if (gone > 0) plunge(v, SPILL, cell, px, py, gone, MURK);
      else sea.vessel(SPILL, cell, px, py, { wake: 0, reach: 0.4 });
      if (fx.random() < v.dt * (4 + 14 * heat + (gone > 0 ? 8 : 0)))
        rise(v, px + (heat > 0.5 ? lx + r(-3, 5) : r(-14, 14)), py + (heat > 0.5 ? ly + r(-2, 5) : r(-18, 18)), 0.8, 1.2);
      return true;
    },
  });
}

function tumble(p, v) {
  const { sea, fx } = v, r = (a, b) => fx.random(a, b), sprite = p.sprite, [mx, my] = sprite.point('mass'),
    k = Math.min(1, p.age / p.fall);
  if (k < 1) {
    p.x += p.vx * v.dt;
    p.y += p.vy * v.dt;
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k));
    sea.shadow(sprite, 0, px, py, lift);
    dropping(v, sprite, px, py, lift);
    v.light.add(px + mx, py + my + lift, 70, GOLDEN, 0.4);
    if (r(0, 1) < v.dt * 12) smoulder(v, px + mx + r(-6, 6), py + my + r(-6, 6), r(0, 1) < 0.4);
    if (r(0, 1) < v.dt * 10) fx.particle(px + mx + r(-8, 8), py + my + r(-8, 8), r(-20, 20), r(10, 60), r(0.3, 0.6), GOLD, { fall: 140 });
    return true;
  }
  const px = Math.round(p.x), py = Math.round(p.y), afloat = wet(v, px + mx, py + my), since = p.age - p.fall;
  if (!p.sea) {
    p.sea = true;
    quench(v, px + mx, py + my, 1);
    if (afloat) for (let i = 0; i < 2; i++) fx.after(0.06 + i * 0.1, (q, sx, sy) => quench(q, sx + r(-18, 18), sy + r(-12, 12), 0), px + mx, py + my);
  }
  const flicker = 0.3 + 0.12 * Math.sin(p.age * 17 + mx);
  if (!afloat) {
    v.low.sprite(sprite, 0, px, py, LIT);
    v.low.frame(sprite, sprite.glow[0], px, py, 0, WHITE, 0, 255 * clamp(1.4 - since * 0.25, 0.35, 1));
    v.light.add(px + mx, py + my, 60, '#ff8a3c', flicker);
    if (r(0, 1) < v.dt * 5) smoulder(v, px + mx + r(-10, 10), py + my + r(-8, 4), r(0, 1) < 0.4, true);
    return py < 520;
  }
  if (since < p.burn) {
    sea.vessel(sprite, 0, px, py, { wake: 0, reach: 0.4 });
    v.light.add(px + mx, py + my, 70, '#ff9a48', flicker + 0.15);
    if (r(0, 1) < v.dt * 9) rise(v, px + mx + r(-16, 16), py + my + r(-12, 12), 0.8, 1.2);
    if (r(0, 1) < v.dt * 4) smoulder(v, px + mx + r(-8, 8), py + my + r(-8, 4), false, true);
    return true;
  }
  const gone = (since - p.burn) / p.sink;
  if (gone >= 1) return false;
  plunge(v, sprite, 0, px, py, gone, MURK);
  v.light.add(px + mx, py + my, 60, '#ff9a48', flicker * (1 - gone));
  if (r(0, 1) < v.dt * 12) rise(v, px + mx + r(-16, 16), py + my + r(-10, 10), 0.8, 1.2);
  return true;
}

export function fall(view, s, craft) {
  const { fx } = view, still = { age: 99, phase: 3, flash: 0, fireAt: 0, guard: false, reactor: s.reactor }, HOLD = 1.5;
  const parts = BREAKUP.map(p => ({ ...p, x: s.x + p.dx, y: s.y + p.dy, age: 0 }));
  s.told = s.fired = '';
  s.lit = true;
  fx.wreck({
    x: s.x,
    y: s.y,
    draw(w, v) {
      if (w.age < HOLD) {
        const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 67) > 0.3 ? 1 : 0), y = s.y + Math.round(k * 6),
          lift = Math.round(LIFT - k * 8);
        still.failed = w.age > 0.8 ? 2 : w.age > 0.3 ? 1 : 0;
        craft(s, still, v, x, y, 2, lift, { rage: k * k });
        for (const name of ['smoke_4', 'throat'])
          if (v.fx.random() < v.dt * 26 * k) {
            const [px, py] = spot(HULL, x, y, name, 2);
            v.fx.particle(px, py, v.fx.random(-90, 90), v.fx.random(-120, 20), v.fx.random(0.4, 0.8), GOLD, { fall: 180, drag: 0.8 });
          }
        for (const p of parts) {
          p.x = x + p.dx;
          p.y = y + p.dy;
        }
        return true;
      }
      if (!w.broke) {
        w.broke = true;
        const x = parts[0].x - parts[0].dx, y = parts[0].y - parts[0].dy, [tx, ty] = spot(HULL, x, y, 'throat');
        v.light.flash(x, y, 300, '#fff0c0', 0.8, 2);
        v.fx.burst(tx, ty, 60, 230, 1.1, GOLD, { drag: 1.2, fall: 170 });
        v.fx.burst(tx, ty, 24, 150, 0.8, FIRE, { drag: 1.6, fall: 90 });
        v.fx.after(0, hearth, tx, ty + 8);
        for (const pot of s.pots)
          if (pot.state !== 'gone')
            v.fx.after(0, (q, px, py) => drop(q, POT, POT.at(0, 'hurt'), px, py, pot.side * 34, 6, pot.state === 'home' ? LIFT : HANG), pot.x, pot.y);
        for (const side of [-1, 1]) {
          const [cx, cy] = spot(HULL, x, y, side < 0 ? 'crown_l' : 'crown_r');
          v.fx.play(CROWN, cx, cy, {
            tag: 'spin',
            vx: side * 60,
            vy: v.fx.random(-10, 50),
            drag: 1,
            life: v.fx.random(0.6, 0.9),
            speed: 3,
            flags: LIT,
            then: (q, px, py) => splash(q, px, py, 0),
          });
        }
      }
      let left = false;
      for (const p of parts) {
        p.age = w.age - HOLD;
        if (falling(p, v, tumble)) left = true;
      }
      return left;
    },
  });
}
