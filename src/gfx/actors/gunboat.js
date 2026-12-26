import { art } from '../core/atlas.js';
import { WHITE } from '../core/batch.js';
import { effect } from '../registry.js';
import { hot, sail } from './common.js';
import { charge } from './life.js';
import { blast, embers, flotsam, slick, smoulder, splash } from '../fx/combat.js';

const fleet = (boat, gun, debris) => ({ boat: art(`enemies/${boat}`), gun: art(`enemies/${gun}`), debris });
const RED = fleet('gunboat_north', 'deck_turret', 'oxblood');
const FLEETS = { 2: fleet('gunboat_harbour', 'deck_turret_harbour', 'steel'), 3: fleet('gunboat_crown', 'deck_turret_crown', 'steel') };
const of = view => FLEETS[view.game.stage] || RED;
const BLAST = art('fx/blast_ship');
const SWAP = 0.33, FOUNDER = 1.5, SINKING = 4.2;

export function gunboat(e, view) {
  const { boat, gun } = of(view), hurt = e.hp < e.maxHp * 0.5, frame = boat.at(e.age + e.seed * 1.5, hurt ? 'damaged' : 'level');
  const at = sail(boat, frame, e, view, { reach: 0.6 }), [mx, my] = boat.point('turret', frame), p = view.game.player;
  const turn = gun.dir(Math.atan2(p.x - e.x, e.y - p.y));
  view.sea.surface.sprite(gun, turn, at.x + mx, at.y + my, 0, WHITE, hot(e));
  charge(view, gun, turn, e, at.x + mx, at.y + my, 'magenta');
  if (hurt && view.fx.random() < view.dt * 4) smoulder(view, at.x + view.fx.random(-5, 5), at.y + view.fx.random(4, 18), view.fx.random() < 0.8);
  if (hurt) view.light.add(at.x + 3, at.y + 2, 26, '#ff8a3c', 0.35 + 0.1 * Math.sin(view.time * 23 + e.id));
}

function founder(view, { boat: sprite, gun: turret, debris }, gun, x, y) {
  const { fx } = view, speed = 13;
  fx.play(BLAST, x, y, { sea: true });
  view.light.flash(x, y, 130, '#ff9a48', 0.9, 1.7, true);
  fx.ring(x, y, { from: 10, to: 84, life: 1, foam: 0.75, up: 0.2, width: 5 });
  fx.after(
    0.28,
    (v, sx, sy) => {
      blast(v, sx + 4, sy + 9, 0, true, debris);
      splash(v, sx - 12, sy - 8, 1);
    },
    x,
    y,
  );
  fx.after(
    0.5,
    (v, sx, sy) => {
      slick(v, sx + 2, sy + 6, 2, 11);
      flotsam(v, sx, sy, 5, 20);
    },
    x,
    y,
  );
  embers(view, x, y, 8, 14);
  const wreck = sprite.tag('wreck')[0], start = sprite.tag('damaged')[0], [mx, my] = sprite.point('turret', start);
  fx.wreck({
    x,
    y,
    sea: true,
    draw(w, v) {
      const { sea } = v, r = (a, b) => v.fx.random(a, b), px = Math.round(w.x), k = (w.age - FOUNDER) / SINKING;
      w.y -= speed * Math.exp(-w.age * 1.6) * v.dt;
      const py = Math.round(w.y);
      if (k >= 1.2) return false;
      if (w.age < SWAP) {
        const bob = sea.vessel(sprite, start, px, py, { wake: 0.6, vy: -speed });
        sea.surface.sprite(turret, gun, px + mx, py + bob.y + my);
        return true;
      }
      if (k < 1) sea.vessel(sprite, wreck, px, py, { wake: 0, sunk: Math.max(0, k), reach: 0.5 });
      const line = py + sprite.h * (0.42 - Math.max(0, k) * 0.85);
      if (k > 0 && r(1) < v.dt * 26) sea.splat(w.x + r(-11, 11), line + r(-4, 6), 3, 2.5, { foam: 0.7, air: 0.5, up: 0.1 });
      if (k > 0 && r(1) < v.dt * 12) sea.splat(w.x + r(-8, 8), py + r(-20, 22), 2.5, 2, { foam: 0.6, air: 0.7, up: 0.1 });
      if (k < 0.6) {
        if (r(1) < v.dt * 7) smoulder(v, w.x + r(-6, 6), Math.min(line, py) - r(0, 16), r(1) < 0.4, true);
        if (r(1) < v.dt * 9) v.light.flash(w.x, py - 6, 44, '#ff8a3c', 0.2, 0.7, true);
        if (r(1) < v.dt * 3) embers(v, w.x, py - 6, 1, 6);
      }
      return true;
    },
  });
}

effect('explode', (e, view, x, y) => {
  if (e.value !== 'turret' || !view.sector.sea) return;
  const boat = of(view), p = view.game.player;
  founder(view, boat, boat.gun.dir(Math.atan2(p.x - e.x, e.y - p.y)), x, y);
});
