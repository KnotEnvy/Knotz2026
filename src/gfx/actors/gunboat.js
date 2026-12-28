import { CELL, art } from '../core/atlas.js';
import { SILHOUETTE, WHITE, crop, rgba } from '../core/batch.js';
import { coverWithLand } from '../sectors/stage.js';
import { effect } from '../registry.js';
import { hot, sail } from './common.js';
import { deckhand } from './fittings.js';
import { charge } from './life.js';
import { blast, embers, flotsam, smoulder, splash } from '../fx/combat.js';
import { FIRE, GOLD } from '../fx/effects.js';
import { oilFire, overboard } from '../fx/survivors.js';

const fleet = (boat, gun, debris) => ({ boat: art(`enemies/${boat}`), gun: art(`enemies/${gun}`), debris });
const RED = fleet('gunboat_north', 'deck_turret', 'oxblood');
const FLEETS = { 2: fleet('gunboat_harbour', 'deck_turret_harbour', 'steel'), 3: fleet('gunboat_crown', 'deck_turret_crown', 'steel') };
const of = view => FLEETS[view.game.stage] || RED;
const BLAST = art('fx/blast_ship');
const SWAP = 0.33, FOUNDER = { founder: 2.4, broke: 0.9 }, SINKING = { founder: 4.2, broke: 3 };

function afloat(sea, sprite, frame, { x, y }) {
  const cut = sprite.frames[frame], left = x - sprite.px, top = y - sprite.py, hull = rgba(0, 255, 0, 0);
  for (let row = cut.oy; row < cut.oy + cut.h; row += CELL) {
    let from = -1;
    for (let col = cut.ox; col <= cut.ox + cut.w; col += CELL) {
      const open = col < cut.ox + cut.w && !sea.landAt(left + col, top + row);
      if (open && from < 0) from = col;
      if (open || from < 0) continue;
      sea.mask.frame(sprite, crop(cut, from, row, col - from, CELL), x, y, SILHOUETTE, hull);
      from = -1;
    }
  }
}

function bore(view, x, y, size) {
  const { sea, fx, dt } = view, reach = size > 1 ? 13 : 5;
  for (let k = -reach; k <= reach; k++) {
    const sx = x + k * 7 + fx.random(-3, 3), sy = y - Math.abs(k) * 5 + fx.random(-3, 3);
    if (fx.random() < dt * 34 && !sea.landAt(sx, sy)) sea.splat(sx, sy, 7, 5, { foam: 0.75, air: 0.6, up: 0.22 });
  }
}

export function gunboat(e, view) {
  const { boat, gun } = of(view), hurt = e.hp < e.maxHp * 0.5, frame = boat.at(e.age + e.seed * 1.5, hurt ? 'damaged' : 'level');
  const { mask } = view.sea, marks = mask.count, at = sail(boat, frame, e, view, { reach: 0.6 }), [mx, my] = boat.point('turret', frame), p = view.game.player;
  const turn = gun.dir(Math.atan2(p.x - e.x, e.y - p.y));
  view.sea.surface.sprite(gun, turn, at.x + mx, at.y + my, 0, WHITE, hot(e));
  charge(view, gun, turn, e, at.x + mx, at.y + my, 'magenta');
  deckhand(view, boat, frame, e, at.x, at.y);
  if (e.lee) {
    mask.count = marks;
    afloat(view.sea, boat, frame, at);
    coverWithLand(view, at.x - boat.px, at.y - boat.py, boat.w, boat.h);
  }
  if (e.surf) bore(view, at.x, at.y + 30, e.surf);
  if (hurt && view.fx.random() < view.dt * 4) smoulder(view, at.x + view.fx.random(-5, 5), at.y + view.fx.random(4, 18), view.fx.random() < 0.8);
  if (hurt) view.light.add(at.x + 3, at.y + 2, 26, '#ff8a3c', 0.35 + 0.1 * Math.sin(view.time * 23 + e.id));
}

function founder(view, { boat: sprite, gun: turret, debris }, gun, x, y, fate) {
  const { fx } = view, speed = 13, broke = fate === 'broke', holds = FOUNDER[fate] || FOUNDER.broke, sinking = SINKING[fate] || SINKING.broke;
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
      flotsam(v, sx, sy, 5, 20);
      if (broke) oilFire(v, sx + 2, sy + 12, false, 3);
    },
    x,
    y,
  );
  if (broke) splash(view, x + 3, y + 2, 2);
  overboard(view, x, y, broke ? 3 : 5, 16, broke ? 0.5 : 0.9);
  embers(view, x, y, 8, 14);
  const wreck = sprite.tag('wreck')[0], start = sprite.tag('damaged')[0], [mx, my] = sprite.point('turret', start);
  fx.wreck({
    x,
    y,
    sea: true,
    draw(w, v) {
      const { sea } = v, r = (a, b) => v.fx.random(a, b), px = Math.round(w.x), k = (w.age - holds) / sinking;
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
  founder(view, boat, boat.gun.dir(Math.atan2(p.x - e.x, e.y - p.y)), x, y, e.fate);
});

effect('sluice', (e, view) => {
  view.camera.kick(0, 1, 4);
  for (const at of [0.5, 1, 1.5]) view.fx.after(at, v => v.camera.kick(at % 1 ? 1 : -1, 2, 3));
});

effect('fuse', (e, view, x, y) => {
  const steps = 9;
  for (let k = 1; k <= steps; k++)
    view.fx.after(
      (e.value * k) / steps,
      (v, sx, sy) => {
        v.fx.burst(sx, sy, 7, 46, 0.45, FIRE);
        v.fx.burst(sx, sy, 3, 70, 0.6, GOLD);
        v.light.flash(sx, sy, 40, '#ffb04a', 0.8, 0.25, true);
      },
      x + ((e.dx / 2) * k) / steps,
      y + ((e.dy / 2) * k) / steps,
    );
});
