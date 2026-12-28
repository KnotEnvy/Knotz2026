import { art } from '../core/atlas.js';
import { LIT, SILHOUETTE, rgba } from '../core/batch.js';
import { debris } from '../fx/combat.js';
import { CYAN } from '../fx/effects.js';
import { actor, death } from '../registry.js';
import { hot } from './common.js';
import { charge, exhaust, flight, leaning, wound } from './life.js';

const HUNTER = art('enemies/sky_ace'), STRIKE = art('fx/strike'), ARC = art('fx/dread_arc');
const SOOT = rgba(74, 70, 112), PALE = rgba(200, 228, 255), LIFT = 16, REACH = 5;
const SEIZED = 0.5, CRAWL = 0.07, LIVE = 16, PACE = 1.5, SEATS = [[-9, 3, 2], [9, 3, 6], [-5, -4, 4], [5, -4, 4], [0, 8, 0], [0, -9, 4], [-7, 8, 1], [7, 8, 7]];
const shown = new Map();

actor('hunter', (e, view) => {
  if (e.state === 'stalk') return;
  const angle = e.aim + Math.PI / 2, state = flight(e, view, angle), way = HUNTER.dir(angle), frame = leaning(HUNTER, angle, state), x = view.px(e.x), y = view.px(e.y);
  if (view.sector.sea) view.sea.shadow(HUNTER, frame, x, y, LIFT);
  exhaust(view, HUNTER, frame, x, y, way, state.power, e.id);
  view.air.sprite(HUNTER, frame, x, y, LIT, SOOT, hot(e));
  view.light.add(x, y, 30, '#8fd0ff', 0.5);
  view.mounts.set(e.id, { x, y });
  shown.set(e.side, { frame, x, y });
  wound(view, e, x, y, angle, REACH, state);
  charge(view, HUNTER, frame, e, x, y, 'cyan');
});

function taken(view, x, y) {
  const { fx, light } = view;
  fx.play(STRIKE, x, y, { layer: 'bursts', speed: PACE });
  light.flash(x, y, 240, '#bcdcff', 0.4, 1.8);
  light.flash(x, y - 150, 170, '#8fb8ff', 0.25, 1.2);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, v = fx.random(170, 250);
    fx.particle(x + Math.cos(a) * 6, y + Math.sin(a) * 6, Math.cos(a) * v, Math.sin(a) * v, fx.random(0.25, 0.45), CYAN, { size: i % 3 ? 1 : 2, drag: 2.4 });
  }
  debris(view, x, y, 5, 80, 'steel');
  if (view.sector.sea && !view.sea.landAt(x, y)) fx.ring(x + 10, y + LIFT, { from: 6, to: 60, life: 0.8, foam: 0.7, up: 0.18, width: 4 });
  view.camera.kick(0, 1, 4);
  fx.wreck({
    x,
    y,
    light: true,
    draw(w, v) {
      v.sky?.bolt(w.x, w.x, w.y, 1 - w.age / 0.35, 0.6);
      return w.age < 0.35;
    },
  });
}

death('hunter', (e, view, x, y) => {
  const { fx, light } = view;
  let seen = null;
  for (const look of shown.values()) if (!seen || Math.hypot(look.x - x, look.y - y) < Math.hypot(seen.x - x, seen.y - y)) seen = look;
  const frame = seen ? seen.frame : HUNTER.dir(0), seat = Math.floor(fx.random(SEATS.length));
  light.flash(x, y, 80, '#bcdcff', 0.15, 1.2);
  fx.wreck({
    x,
    y,
    vx: (e.vx || 0) / 2,
    vy: (e.vy || 0) / 2,
    light: true,
    draw(w, v) {
      const dt = v.dt, slow = Math.exp(-dt * 5), beat = Math.floor(w.age / CRAWL), white = beat % 3 === 0;
      w.vx *= slow;
      w.vy *= slow;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      const px = Math.round(w.x) + (beat & 1 ? 1 : -1), py = Math.round(w.y);
      if (w.age >= SEIZED) {
        taken(v, px, py);
        return false;
      }
      if (v.sector.sea) v.sea.shadow(HUNTER, frame, px, py, LIFT);
      v.sky?.shadow(HUNTER, frame, px, py, LIFT);
      v.air.sprite(HUNTER, frame, px, py, white ? SILHOUETTE : LIT, white ? PALE : SOOT);
      for (let i = 0; i < 2; i++) {
        const [dx, dy, turn] = SEATS[(seat + beat * 3 + i * 4) % SEATS.length];
        v.air.sprite(ARC, LIVE + turn * 2 + (Math.floor(w.age * 24) & 1), px + dx, py + dy);
      }
      v.light.add(px, py, 40, '#8fd0ff', 0.6 + (white ? 0.3 : 0));
      if (v.fx.random() < dt * 30) v.fx.particle(px, py, v.fx.random(-70, 70), v.fx.random(-70, 70), 0.2, CYAN, { drag: 2 });
      return true;
    },
  });
});
