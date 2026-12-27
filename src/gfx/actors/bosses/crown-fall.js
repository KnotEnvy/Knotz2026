import { art, arts } from '../../core/atlas.js';
import { LIT, WHITE } from '../../core/batch.js';
import { TAU, clamp } from '../../core/math.js';
import { blast, debris, smoulder, splash, wet } from '../../fx/combat.js';
import { SPARK, VIOLET } from '../../fx/effects.js';
import { put } from '../common.js';
import { LAMP, LIFT, MURK, PALE, WHITE_HOT, breath } from './crown-lance.js';
import { dropping, falling, plunge, spot } from './common.js';

const HULL = art('bosses/crown'), TINE = art('bosses/crown_tine'), ORB = art('bosses/crown_eye');
const BURST = art('bosses/crown_burst'), SHARD = art('bosses/crown_shard');
const PIECE = arts('bosses/crown_piece_', ['iris', 'arc_n', 'arc_ne', 'arc_nw', 'arc_e', 'arc_w', 'arc_s']);
const BREAKUP = [
  { sprite: PIECE.iris, vx: 0, vy: 16, at: 0, fall: 0.7, burn: 0.5, sink: 1.2, size: 2 },
  { sprite: PIECE.arc_n, vx: 4, vy: -50, at: 0.05, fall: 0.95, burn: 1.2, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_ne, vx: 46, vy: -28, at: 0.14, fall: 1, burn: 1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_nw, vx: -46, vy: -26, at: 0.2, fall: 0.9, burn: 1.3, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_e, vx: 50, vy: 20, at: 0.3, fall: 1.05, burn: 0.9, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_w, vx: -52, vy: 22, at: 0.36, fall: 1, burn: 1.1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_s, vx: -3, vy: 44, at: 0.5, fall: 1.1, burn: 1.2, sink: 1.4, size: 2 },
];

function strike(view, x, y, size) {
  const { fx, light } = view;
  if (!wet(view, x, y)) {
    blast(view, x, y, size ? 1 : 0, true);
    fx.burst(x, y, 10, 90, 0.5, SPARK, { drag: 2, fall: 120, sea: true });
    return;
  }
  splash(view, x, y, size);
  fx.ring(x, y, { from: 8, to: 34 + size * 26, life: 0.9 + size * 0.3, foam: 0.45, up: 0.2, width: 4 + size });
  light.flash(x, y, 90 + size * 40, PALE, 0.5, 1, true);
  for (let i = 0; i < 4 + size * 4; i++)
    fx.after(fx.random(0.3), (v, px, py) => breath(v, px, py), x + fx.random(-14, 14) * (1 + size * 0.5), y + fx.random(-10, 10) * (1 + size * 0.4));
}

function tumble(p, v) {
  const { sea, fx } = v, r = (a, b) => fx.random(a, b), sprite = p.sprite, [mx, my] = sprite.point('mass'),
    k = Math.min(1, p.age / p.fall);
  if (k < 1) {
    p.x += p.vx * v.dt * (1 - k * 0.5);
    p.y += p.vy * v.dt * (1 - k * 0.5);
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k));
    sea.shadow(sprite, 0, px, py, lift);
    const layer = dropping(v, sprite, px, py, lift);
    if (p.orb) layer.whole(ORB, ORB.tag('dead')[0], px + p.orb[0], py + p.orb[1]);
    v.light.add(px + mx, py + my + lift, 80, LAMP, 0.5);
    if (r(0, 1) < v.dt * 14) fx.particle(px + mx + r(-12, 12), py + my + r(-12, 12), r(-20, 20), r(10, 60), r(0.3, 0.6), VIOLET, { fall: 140 });
    if (r(0, 1) < v.dt * 8) smoulder(v, px + mx + r(-8, 8), py + my + r(-8, 8), r(0, 1) < 0.4);
    return true;
  }
  const px = Math.round(p.x), py = Math.round(p.y), afloat = wet(v, px + mx, py + my), since = p.age - p.fall;
  if (!p.sea) {
    p.sea = true;
    strike(v, px + mx, py + my, p.size);
    if (afloat) for (let i = 0; i < 2; i++) fx.after(0.08 + i * 0.1, (q, sx, sy) => strike(q, sx + r(-22, 22), sy + r(-14, 14), 0), px + mx, py + my);
  }
  const flicker = 0.3 + 0.12 * Math.sin(p.age * 17 + mx);
  if (!afloat) {
    v.low.sprite(sprite, 0, px, py, LIT);
    v.low.frame(sprite, sprite.glow[0], px, py, 0, WHITE, 0, 255 * clamp(1.4 - since * 0.25, 0.35, 1));
    v.light.add(px + mx, py + my, 60, LAMP, flicker);
    return py < 520;
  }
  if (since < p.burn) {
    sea.vessel(sprite, 0, px, py, { wake: 0, reach: 0.4 });
    sea.glow.frame(sprite, sprite.glow[0], px, py);
    v.light.add(px + mx, py + my, 70, LAMP, flicker + 0.15);
    if (r(0, 1) < v.dt * 8) breath(v, px + mx + r(-18, 18), py + my + r(-12, 12));
    return true;
  }
  const gone = (since - p.burn) / p.sink;
  if (gone >= 1) return false;
  plunge(v, sprite, 0, px, py, gone, MURK);
  v.light.add(px + mx, py + my, 60, LAMP, flicker * (1 - gone));
  if (r(0, 1) < v.dt * 10) breath(v, px + mx + r(-16, 16), py + my + r(-10, 10));
  return true;
}

function shatter(v, x, y) {
  const { fx } = v;
  fx.play(BURST, x, y, { tag: 'break' });
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * TAU + fx.random(-0.2, 0.2), speed = fx.random(90, 230);
    fx.play(SHARD, x + Math.cos(a) * 10, y + Math.sin(a) * 10, {
      tag: 'abcdef'[n % 6],
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.86 + 20,
      drag: 1.5,
      life: fx.random(0.55, 1.05),
      delay: n % 4 ? 0.06 : 0,
      then: (q, px, py) => (wet(q, px, py) ? splash(q, px, py, 0) : q.fx.burst(px, py, 4, 50, 0.3, SPARK, { drag: 2 })),
    });
  }
}

export function fall(view, s, dying) {
  const { fx } = view, HOLD = 1.3, [ex, ey] = HULL.point('eye'),
    parts = BREAKUP.map(p => ({ ...p, x: s.x, y: s.y, age: 0, orb: p.sprite === PIECE.iris ? [ex, ey] : null }));
  const feet = [180, 144, 216, 108, 252, 72, 288, 0].map(deg => 'tip_' + deg);
  s.told = s.fired = '';
  for (const t of s.tines)
    fx.play(TINE, t.x, t.y, {
      tag: [t.frame, t.frame],
      vx: t.side * 80,
      vy: 34,
      drag: 0.8,
      life: 0.8,
      flags: LIT,
      layer: 'air',
      delay: 0,
      then: (v, px, py) => strike(v, px, py + 14, 0),
    });
  fx.wreck({
    x: s.x,
    y: s.y,
    n: 0,
    draw(w, v) {
      if (w.age < HOLD) {
        const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 71) > 0.2 ? 1 : 0), y = s.y + Math.round(k * 5),
          eye = [x + ex, y + ey];
        dying(s, v, x, y, Math.round(LIFT - k * 6), Math.floor(w.age * 14) % 2 === 0 && k < 0.6, k);
        while (w.n < feet.length && w.age > 0.12 + w.n * 0.16) {
          const [px, py] = spot(HULL, x, y, feet[w.n++]);
          blast(v, px, py, w.n % 3 ? 0 : 1);
          v.fx.burst(px, py, 12, 130, 0.5, VIOLET, { drag: 1.8 });
          v.light.flash(px, py, 90, PALE, 0.25, 1.1);
        }
        for (let n = 0; n < 2; n++)
          if (v.fx.random() < v.dt * 60 * (0.3 + k)) {
            const a = v.fx.random(TAU), far = v.fx.random(50, 120), life = v.fx.random(0.3, 0.5);
            v.fx.particle(
              eye[0] + Math.cos(a) * far,
              eye[1] + Math.sin(a) * far,
              (-Math.cos(a) * far) / life,
              (-Math.sin(a) * far) / life,
              life,
              VIOLET,
              { drag: 0, size: n ? 2 : 1 },
            );
          }
        v.light.add(eye[0], eye[1], 60 + k * 80, PALE, k * 0.7);
        for (const p of parts) {
          p.x = x;
          p.y = y;
        }
        return true;
      }
      if (!w.broke) {
        w.broke = true;
        const x = (w.x = parts[0].x), y = (w.y = parts[0].y);
        v.light.flash(x + ex, y + ey, 340, WHITE_HOT, 1, 2.2);
        v.fx.burst(x + ex, y + ey, 70, 240, 1.1, VIOLET, { drag: 1.2 });
        v.fx.burst(x + ex, y + ey, 26, 150, 0.8, SPARK, { drag: 1.6, fall: 90 });
        v.fx.ring(x + 18, y + LIFT + 10, { from: 24, to: 170, life: 1.8, foam: 0.5, up: 0.22, width: 8 });
        v.fx.after(0.35, (q, px, py) => q.fx.ring(px, py, { from: 16, to: 120, life: 1.5, foam: 0.4, up: 0.16, width: 6 }), x + 18, y + LIFT + 10);
        debris(v, x, y, 12, 170);
        shatter(v, x + ex, y + ey);
      }
      let left = w.age - HOLD < 1.5;
      for (const p of parts) {
        p.age = w.age - HOLD - p.at;
        if (p.gone) continue;
        if (p.age < 0) {
          const px = Math.round(p.x) + (Math.sin(w.age * 67 + p.at * 40) > 0.3 ? 1 : 0), py = Math.round(p.y);
          v.sea.shadow(p.sprite, 0, px, py, LIFT - 6);
          put(v.air, p.sprite, 0, px, py);
          left = true;
          continue;
        }
        if (!p.loose) {
          p.loose = true;
          const [mx, my] = p.sprite.point('mass');
          blast(v, Math.round(p.x) + mx, Math.round(p.y) + my, 1);
          v.fx.burst(Math.round(p.x) + mx, Math.round(p.y) + my, 16, 150, 0.6, VIOLET, { drag: 1.6 });
        }
        if (falling(p, v, tumble)) left = true;
      }
      return left;
    },
  });
}
