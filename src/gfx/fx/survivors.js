import { art } from '../core/atlas.js';
import { LIT, rgba } from '../core/batch.js';
import { smoulder, splash, wet } from './combat.js';
import { CYAN, STEEL } from './effects.js';

const CHUTE = art('fx/chute'), CAPSULE = art('fx/capsule'), ADRIFT = art('fx/adrift'), OIL = art('fx/oil_fire'), OIL_SMALL = art('fx/oil_fire_small');
const HEIGHT = 24, SINK = 9, SWAY = 1.5, ADRIFT_FOR = 12, SWALLOWED = 1.3, DEEP = 0.4, DUSK = rgba(92, 78, 124);
const LAMP = 0.9, HAILS = [1.4, 4.6], LEAVES = 8;
const HANDS = ['float', 'swim', 'raft', 'belt', 'swim', 'float'];

function settle(view, x, y, mood) {
  const dry = !wet(view, x, y);
  if (!dry) splash(view, x, y, 0);
  view.fx.wreck({
    x,
    y,
    sea: true,
    light: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y) + (dry ? 0 : v.sea.bob(w.x, w.y, 0.6).y), layer = dry ? v.low : v.sea.surface;
      const silk = ADRIFT.at(w.age * 0.9, 'wet', false);
      if (silk >= 0) layer.sprite(ADRIFT, silk, px + 2, py - 3, dry ? LIT : 0);
      layer.sprite(ADRIFT, ADRIFT.at(w.age, dry || mood === 'fist' ? 'hail' : 'swim'), px, py, dry ? LIT : 0);
      return w.age < ADRIFT_FOR;
    },
  });
}

function capsule(view, x, y, vx, vy, wait) {
  const { fx } = view, a = fx.random(Math.PI * 2), beat = fx.random(LAMP);
  fx.wreck({
    x,
    y,
    vx: vx * 0.3 + Math.cos(a) * 20,
    vy: vy * 0.3 + Math.sin(a) * 14 - 8,
    age: -wait,
    light: true,
    draw(w, v) {
      if (w.age < 0) return true;
      const t = w.age, dt = v.dt, px = Math.round(w.x), py = Math.round(w.y), hails = t > HAILS[0] && t < HAILS[1];
      if (!w.out) {
        w.out = true;
        v.fx.burst(px, py, 5, 70, 0.3, STEEL, { drag: 1 });
      }
      if (t > LEAVES) {
        w.vy -= 120 * dt;
        v.fx.particle(px, py + 4, v.fx.random(-8, 8), 70, 0.25, CYAN, { drag: 0.3 });
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      if (px < -8 || px > 278 || py < -8 || py > 458) return false;
      const frame = hails ? CAPSULE.at(t, 'wave') : CAPSULE.tag('drift')[0] + ((t + beat) % LAMP < 0.16 ? 1 : 0);
      v.air.sprite(CAPSULE, frame, px, py, LIT);
      if (hails) v.light.add(px + (frame & 1 ? -2 : 2), py - 7, 9, '#eaf6ff', 0.8);
      else if ((t + beat) % LAMP < 0.16) v.light.add(px + 2, py - 3, 13, '#ffc45a', 0.9);
      return true;
    },
  });
}

export function bailOut(view, x, y, vx, vy, mood = 'wave', wait = 0) {
  if (view.sector.airless) return capsule(view, x, y, vx, vy, wait);
  const { fx } = view, lasts = fx.random(2.7, 3.5), sway = fx.random(6.28);
  fx.wreck({
    x,
    y,
    vx: vx * 0.5 + fx.random(-14, 14),
    vy: vy * 0.5 - 30,
    age: -wait,
    light: true,
    draw(w, v) {
      if (w.age < 0) return true;
      const dt = v.dt, k = Math.min(1, w.age / lasts), ease = Math.exp(-dt * 2.4), open = CHUTE.seconds('open');
      w.vx *= ease;
      w.vy *= ease;
      w.x += w.vx * dt + v.drift * k;
      w.y += (w.vy + SINK) * dt + v.slide * k;
      const px = Math.round(w.x + (w.age > open ? Math.sin(w.age * 2.1 + sway) * SWAY : 0)), py = Math.round(w.y), { sky } = v;
      const depth = sky ? Math.max(0, (w.age - lasts) / SWALLOWED) : 0;
      if (k >= 1 && !sky) settle(v, px, py, mood);
      if (sky ? depth >= 1 : k >= 1) return false;
      const frame = w.age < open ? CHUTE.at(w.age, 'open') : CHUTE.at(w.age, k > 0.3 && k < 0.78 ? mood : 'swing'), lift = Math.round(HEIGHT * (1 - k));
      if (depth > DEEP) {
        sky.deep.sprite(CHUTE, frame, px, py, 0, DUSK);
        return true;
      }
      if (v.sector.sea) v.sea.shadow(CHUTE, frame, px, py, lift);
      if (sky) {
        sky.shadow(CHUTE, frame, px, py, lift);
        sky.sink(CHUTE, frame, px, py, depth);
      }
      (depth > 0 ? v.low : v.air).sprite(CHUTE, frame, px, py, LIT);
      return true;
    },
  });
}

export function overboard(view, x, y, count, reach, wait = 0.35) {
  const { fx } = view, first = Math.floor(fx.random(HANDS.length));
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, tag = HANDS[(first + i) % HANDS.length], beat = i * 0.4;
    fx.wreck({
      x: x + side * 9,
      y: y + fx.random(-reach, reach),
      vx: side * fx.random(7, 15),
      age: -(wait + i * 0.28 + fx.random(0.2)),
      sea: true,
      light: true,
      draw(w, v) {
        if (w.age < 0) return true;
        if (!w.wet) {
          if (!wet(v, w.x, w.y)) return false;
          w.wet = true;
          splash(v, Math.round(w.x), Math.round(w.y), 0);
        }
        w.vx *= Math.exp(-v.dt * 0.9);
        if (!v.sea.landAt(w.x + Math.sign(w.vx) * 3, w.y)) w.x += w.vx * v.dt;
        v.sea.surface.sprite(ADRIFT, ADRIFT.at(w.age + beat, tag), Math.round(w.x), Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y);
        return w.age < ADRIFT_FOR;
      },
    });
  }
}

export function oilFire(view, x, y, big = true, lasts = 4) {
  if (!wet(view, x, y)) return;
  const flicker = view.fx.random(1);
  view.fx.wreck({
    x,
    y,
    sea: true,
    light: true,
    draw(w, v) {
      const k = w.age / lasts, small = !big || k > 0.7, sprite = small ? OIL_SMALL : OIL;
      if (k >= 1) return false;
      const px = Math.round(w.x), py = Math.round(w.y) + v.sea.bob(w.x, w.y, 0.5).y;
      if (v.fx.random() < v.dt * 6) v.sea.splat(w.x + v.fx.random(-6, 6), w.y + v.fx.random(-2, 3), small ? 6 : 11, small ? 4 : 6, { oil: 0.2 });
      v.low.whole(sprite, sprite.at(w.age + flicker, 'burn'), px, py);
      v.light.add(px, py - 2, small ? 16 : 28, '#ff8a3c', 0.26 + 0.08 * Math.sin(w.age * 19 + flicker * 6));
      if (v.fx.random() < v.dt * (small ? 2 : 4)) smoulder(v, px + v.fx.random(-5, 5), py - 3, v.fx.random() < 0.6, true);
      return true;
    },
  });
}
