import { art, arts } from '../core/atlas.js';
import { LIT, rgba } from '../core/batch.js';
import { wrap } from '../core/math.js';
import { effect } from '../registry.js';
import { FIRE, SPARK, FOAM, SMOKE, GOLD, SAND, CYAN } from './effects.js';

const BLAST = [art('fx/blast_small'), art('fx/blast_medium'), art('fx/blast_large')], POP = art('fx/pop');
const SHELL = [art('fx/shell_small'), art('fx/shell_medium'), art('fx/shell_large')];
const PUFF = art('fx/smoke');
const SPLASH = art('fx/splash'), PLUME = art('fx/plume'), COLUMN = art('fx/splash_large'), RING = art('fx/ripple_ring');
const SPARKS = arts('fx/spark_', ['steel', 'hull', 'armour', 'core']);
const EMBER = art('fx/ember'), GUN_FLASH = art('fx/enemy_muzzle'), MUZZLE = art('enemies/muzzle');
const FLASHES = { red: '#ff7a50', amber: '#ffb070', rose: '#ff5aa0', cyan: '#c8f070', magenta: '#e070ff', void: '#9a6ae8', mirror: '#b8c8e8', shard: '#ff5aa0' };
const FLEETS = [null, 'oxblood', 'harbour', 'crown', 'monsoon', 'forge', 'mirror'];
const DEBRIS = arts('fx/debris_', [...FLEETS.slice(1), 'steel']);
export const scrap = view => FLEETS[view.game.stage] || 'steel';
const FLOTSAM = art('fx/flotsam');
const falling = suffix => ({ scout: art(`enemies/scout${suffix}`), wing: art(`enemies/wing${suffix}`), ace: art(`enemies/ace${suffix}`) });
const FALLING = falling(''), GARRISONS = { 2: falling('_harbour'), 3: falling('_crown') };
export const airframe = (view, type) => (GARRISONS[view.game.stage] || FALLING)[type];

const SUNK = rgba(70, 104, 124), SOAKED = rgba(148, 156, 168);
export const AFLOAT = new Set(['hull', 'mine', 'torpedoEnemy']);
export const MOUNTED = new Set(['hullTurret', 'tailGunner', 'foundryBay', 'stationTurret']);
const PLATED = new Set([...AFLOAT, ...MOUNTED, 'turret', 'station', 'foundry', 'mini', 'tether']);
const PUSH = 46;
const pick = (fx, ...names) => names[Math.floor(fx.random(names.length))];
const LOOKS = ['burst', 'burst_b', 'burst_c'];
const variant = (fx, sprite) => pick(fx, ...LOOKS.filter(tag => sprite.tags[tag]));
export const wet = (view, x, y) => !!view.sector.sea && !view.sea.landAt(x, y);

export function splash(view, x, y, size = 0) {
  const { fx, sea } = view;
  if (!view.sector.sea) return;
  if (!wet(view, x, y)) {
    fx.burst(x, y, 4 + size * 6, 40 + size * 25, 0.4 + size * 0.15, SAND, { fall: 60, sea: true, size: size ? 2 : 1 });
    return;
  }
  fx.play([SPLASH, PLUME, COLUMN][size], x, y, { layer: 'low', sea: true, speed: fx.random(0.88, 1.12) });
  if (size === 1 || (!size && fx.random() < 0.22))
    fx.play(RING, x, y, { layer: 'wash', sea: true, delay: 0.06 + size * 0.1, speed: fx.random(0.8, 1) * (size ? 1 : 1.5) });
  sea.splat(x, y, [2.4, 6, 9][size], [2.4, 5, 8][size], { up: [0.18, 0.38, 0.5][size], foam: [0.45, 0.9, 1][size], air: [0.1, 0.35, 0.5][size] });
  if (size > 1) fx.ring(x, y, { from: 6, to: 34, life: 0.9, foam: 0.5, up: 0.12 });
}

export function debris(view, x, y, count, speed, kind = 'steel', aim = null) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const a = aim && i % 3 ? aim.angle + fx.random(-aim.spread, aim.spread) : fx.random(Math.PI * 2), v = speed * fx.random(0.45, 1) * (aim && i % 3 ? 1.25 : 1);
    if (view.sector.airless) {
      fx.play(DEBRIS[kind], x, y, {
        tag: pick(fx, 'a', 'b', 'c'),
        vx: Math.cos(a) * v * 0.8,
        vy: Math.sin(a) * v * 0.8,
        life: fx.random(1.6, 3),
        speed: fx.random(0.5, 1.1),
        layer: 'low',
      });
      continue;
    }
    fx.play(DEBRIS[kind], x, y, {
      tag: pick(fx, 'a', 'b', 'c'),
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v + 12,
      drag: 1.4,
      life: fx.random(0.45, 0.95),
      speed: fx.random(0.8, 1.3),
      layer: 'low',
      then: (v2, px, py) => {
        if (v2.sky) v2.sky.burst(px - 5, py - 8, 0, false);
        else splash(v2, px, py, 0);
      },
    });
  }
}

export function embers(view, x, y, count, reach, wait = 0) {
  const { fx } = view;
  for (let i = 0; i < count; i++)
    fx.play(EMBER, x + fx.random(-reach, reach), y + fx.random(-reach, reach), {
      vx: fx.random(-20, 26),
      vy: fx.random(-34, 6),
      delay: wait + fx.random(0.5),
      speed: fx.random(0.5, 1),
    });
}

export function smoulder(view, x, y, wisp = true, sea = false) {
  if (view.sector.airless) return;
  view.fx.play(PUFF, x, y, {
    tag: wisp ? 'wisp' : pick(view.fx, 'puff', 'puff_b'),
    vx: view.fx.random(5, 13),
    vy: view.fx.random(-16, -7),
    sea,
    speed: view.fx.random(0.75, 1.1),
  });
}

function shove(view, x, y, reach) {
  for (const a of view.fx.anims) {
    if (a.sprite !== PUFF || a.age < 0) continue;
    const dx = a.x - x, dy = a.y - y, far = Math.hypot(dx, dy);
    if (far > reach || far < 1) continue;
    const push = (PUSH * (1 - far / reach)) / far;
    a.vx += dx * push;
    a.vy += dy * push;
    a.drag = a.drag || 2;
  }
}

function vacuum(view, x, y, size, kind) {
  const { fx, light } = view, delay = Math.min(0.2, fx.salvo++ * 0.035);
  fx.play(SHELL[size], x, y, { tag: variant(fx, SHELL[size]), delay, speed: fx.random(0.9, 1.1) });
  if (size > 1)
    for (let i = 0; i < 2; i++)
      fx.play(SHELL[0], x + fx.random(-36, 36), y + fx.random(-30, 30), { tag: variant(fx, SHELL[0]), delay: 0.16 + i * 0.14 });
  light.flash(x, y, [70, 130, 220][size], '#fff0d0', [0.12, 0.18, 0.3][size], [1.6, 2, 2.6][size]);
  fx.burst(x, y, [4, 8, 18][size], [70, 105, 150][size], [0.7, 1, 1.6][size], SPARK, { drag: 0 });
  debris(view, x, y, [2, 5, 12][size], [55, 80, 120][size], kind);
}

export function blast(view, x, y, size, afloat = false, kind = 'steel', heat = true, aim = null) {
  if (view.sector.airless) {
    vacuum(view, x, y, size, kind);
    return;
  }
  const { fx, light } = view, lift = afloat ? 0 : 14, delay = Math.min(0.2, fx.salvo++ * 0.035);
  shove(view, x, y, [26, 44, 70][size]);
  fx.play(BLAST[size], x, y, { tag: variant(fx, BLAST[size]), sea: afloat, delay, speed: fx.random(0.9, 1.12) });
  if (size > 1)
    for (let i = 0; i < 2; i++)
      fx.play(BLAST[0], x + fx.random(-34, 34), y + fx.random(-30, 30), {
        tag: variant(fx, BLAST[0]),
        delay: 0.2 + i * 0.17,
        sea: afloat,
        speed: fx.random(0.9, 1.1),
      });
  light.flash(x + lift * 0.4, y + lift, [54, 96, 170][size], '#ff9a48', [0.35, 0.6, 1][size], [1, 1.3, 1.8][size], afloat);
  fx.burst(x, y, [3, 6, 16][size], [80, 150, 330][size], [0.35, 0.45, 0.6][size], SPARK, { drag: 2.4 });
  debris(view, x, y, [2, 4, 9][size], [70, 95, 140][size], kind, aim);
  embers(view, x, y, [0, 3, 8][size], [6, 14, 30][size], [0, 0.2, 0.45][size]);
  if (!size && !afloat && fx.random() < 0.6) fx.after(0.24 + delay, (v, sx, sy) => smoulder(v, sx, sy - 3), x, y);
  view.sky?.burst(x, y, size, heat);
  if (!view.sector.sea || !wet(view, x, y)) return;
  if (!afloat && size === 1) fx.ring(x + 9, y + lift, { from: 5, to: 30, life: 0.6, foam: 0.3, up: 0.14, width: 3 });
  if (afloat || size > 1) {
    fx.ring(x, y + lift, {
      from: 8,
      to: size > 1 ? 110 : 52,
      life: size > 1 ? 1.2 : 0.8,
      foam: size > 1 ? 0.6 : 0.5,
      up: 0.2,
      width: size > 1 ? 5 : 4,
    });
    view.sea.splat(x, y + lift, size > 1 ? 22 : 12, size > 1 ? 18 : 10, { up: 0.4, foam: afloat ? 0.5 : 0.15, air: afloat ? 0.8 : 0.3 });
  }
}

const SCORCHED = rgba(214, 208, 204), CHARRED = rgba(150, 140, 140);
const TEARS = [
  (t, n) => [0, 2, 1, 3, 1, 0, 2, 1][n % 8] - 1,
  (t, n, w) => Math.round((t - 0.5) * w * 0.6) + (n % 2),
  (t, n, w) => Math.round(w * 0.14) - (t > 0.35 && t < 0.7 ? Math.round(w * 0.3) : 0) + (n % 3 ? 0 : 1),
];
export function fling(view, look, x, y) {
  const { fx } = view, { sprite } = look, side = fx.random() < 0.5 ? -1 : 1, turns = sprite.tags.dir || sprite.tags.spin,
    life = fx.random(0.55, 0.8), tear = TEARS[look.id % TEARS.length];
  fx.wreck({
    x,
    y,
    vx: side * fx.random(60, 110),
    vy: fx.random(-80, 10),
    turn: 0,
    draw(w, v) {
      const slow = Math.exp(-v.dt * 2.2);
      w.x += w.vx * v.dt;
      w.y += (w.vy + 30) * v.dt;
      w.vx *= slow;
      w.vy *= slow;
      w.turn += v.dt * 15 * side;
      const count = turns ? turns[1] - turns[0] + 1 : 1;
      const index = turns ? turns[0] + wrap(look.frame - turns[0] + Math.floor(w.turn), count) : look.frame;
      const f = sprite.frames[index], px = Math.round(w.x), py = Math.round(w.y);
      if (!f || f.page < 0) return false;
      if (w.age >= life) {
        if (v.sky) v.sky.burst(px, py, 0, false);
        else if (wet(v, px, py)) splash(v, px, py, 0);
        else if (!v.sector.airless) smoulder(v, px, py);
        return false;
      }
      const left = px - sprite.px + f.ox, top = py - sprite.py + f.oy, mid = sprite.px - f.ox;
      for (let row = 0; row < f.h; row += 2) {
        const cut = Math.max(0, Math.min(f.w, mid + tear(row / f.h, row >> 1, f.w) * side)), from = side < 0 ? 0 : cut,
          to = side < 0 ? cut : f.w;
        if (to > from) v.air.put(left + from, top + row, to - from, Math.min(2, f.h - row), f.page, f.u + from, f.v + row, LIT, 255, SCORCHED, 0);
      }
      if (v.sector.airless) v.fx.particle(px + side * 3, py, v.fx.random(-30, 30), v.fx.random(-30, 30), 0.3, SPARK, { drag: 0 });
      else v.fx.particle(px + side * 3, py, v.fx.random(-10, 10), v.fx.random(-14, 4), 0.28, FIRE, { size: 2 });
      if (v.fx.random() < v.dt * 9) smoulder(v, px + side * 3, py);
      return true;
    },
  });
}

export function pop(view, x, y, kind, aim = null) {
  const { fx, light } = view;
  shove(view, x, y, 22);
  fx.play(POP, x, y, { tag: variant(fx, POP), delay: Math.min(0.12, fx.salvo++ * 0.03), speed: fx.random(0.95, 1.1) });
  light.flash(x + 6, y + 14, 76, '#ffb060', 0.28, 1.3);
  fx.burst(x, y, 7, 150, 0.32, SPARK, { drag: 2.4 });
  debris(view, x, y, 3, 90, kind, aim);
  view.sky?.burst(x, y, 0);
  if (wet(view, x + 8, y + 13)) view.sea.splat(x + 8, y + 13, 8, 6, { ring: 2, up: 0.3, air: 0.25 });
}

export function flotsam(view, x, y, count, reach) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const tag = pick(fx, 'plate', 'rib', 'panel', 'crate'), life = fx.random(5, 9),
      at = [x + fx.random(-reach, reach), y + fx.random(-reach, reach)];
    if (!wet(view, ...at)) continue;
    fx.wreck({
      x: at[0],
      y: at[1],
      vx: fx.random(-4, 5),
      sea: true,
      age: -fx.random(0.2, 0.9),
      draw(w, v) {
        if (w.age < 0) return true;
        w.x += w.vx * v.dt;
        const px = Math.round(w.x), py = Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y;
        if (!w.wet) {
          w.wet = true;
          splash(v, px, py, 0);
        }
        const going = w.age - life + 0.8;
        if (going < 0) v.sea.surface.sprite(FLOTSAM, FLOTSAM.at(w.age, tag), px, py, 0, SOAKED);
        else v.sea.under.sprite(FLOTSAM, FLOTSAM.at(w.age, tag), px + 1, py + 1 + Math.round(going * 4), 0, SUNK);
        return w.age < life;
      },
    });
  }
}

export function cargo(view, x, y, vx, vy, lift) {
  const { fx } = view, tag = pick(fx, 'crate', 'crate', 'panel'), falls = fx.random(0.6, 0.85);
  fx.wreck({
    x,
    y,
    vx,
    vy,
    light: true,
    draw(w, v) {
      const k = w.age / falls, slow = Math.exp(-v.dt * 1.5);
      w.x += w.vx * v.dt + v.drift * k;
      w.y += w.vy * v.dt + v.slide * k;
      w.vx *= slow;
      const px = Math.round(w.x), py = Math.round(w.y), high = Math.round(lift * (1 - k * k)), frame = FLOTSAM.at(w.age * 2, tag);
      if (k < 1) {
        if (v.sector.sea) v.sea.shadow(FLOTSAM, frame, px, py, high);
        (high > 5 ? v.air : v.low).sprite(FLOTSAM, frame, px, py, LIT);
        return true;
      }
      if (wet(v, px, py)) flotsam(v, px, py, 1, 1);
      else if (!v.sector.airless) smoulder(v, px, py);
      return false;
    },
  });
}

export function lid(view, gun, x, y, side) {
  const lasts = view.fx.random(0.6, 0.85), turn0 = Math.floor(view.fx.random(16));
  view.fx.wreck({
    x,
    y,
    vx: side * view.fx.random(26, 52),
    vy: view.fx.random(-58, -24),
    light: true,
    draw(w, v) {
      const k = w.age / lasts, slow = Math.exp(-v.dt * 1.6);
      w.x += w.vx * v.dt + v.drift * k;
      w.y += (w.vy + 80 * k) * v.dt + v.slide * k;
      w.vx *= slow;
      const px = Math.round(w.x), py = Math.round(w.y), high = Math.round(12 * Math.sin(Math.min(1, k) * Math.PI) + 2 * (1 - k));
      if (k >= 1) {
        if (v.sky) v.sky.burst(px, py, 0, false);
        else if (wet(v, px, py)) splash(v, px, py, 0);
        else blast(v, px, py, 0, true, 'steel', false);
        return false;
      }
      const frame = gun.tag('dir')[0] + ((turn0 + Math.floor(w.age * 14) * side + 64) % 16);
      if (v.sector.sea) v.sea.shadow(gun, frame, px, py - high, high + 2);
      v.sky?.shadow(gun, frame, px, py - high, high + 2);
      v.air.sprite(gun, frame, px, py - high, LIT, CHARRED);
      return true;
    },
  });
}

const ROLLS = ['dir', 'right', 'dir', 'left'];
export function crash(view, sprite, x, y, vx, vy, landed = null) {
  const { fx } = view;
  fx.wreck({
    x,
    y,
    vx,
    vy,
    spin: fx.random(-9, 9),
    turn: fx.random(16),
    drop: 0,
    draw(w, v) {
      const dt = v.dt;
      w.x += w.vx * dt + v.drift * w.drop;
      w.y += w.vy * dt + v.slide * w.drop;
      w.turn += w.spin * dt;
      w.drop = Math.min(1, w.drop + dt / 0.85);
      const lift = Math.round(12 * (1 - w.drop)), px = Math.round(w.x), py = Math.round(w.y), sunk = Math.round(w.drop * 3) / 3,
        frame = sprite.tag(ROLLS[Math.floor(w.age * 7) % ROLLS.length])[0] + wrap(Math.floor(w.turn), 16);
      if (v.sector.sea) v.sea.shadow(sprite, frame, px, py, lift);
      if (v.sky) {
        v.sky.shadow(sprite, frame, px, py, lift);
        v.sky.sink(sprite, frame, px, py, w.drop * w.drop * 0.9);
      }
      v.low.sprite(sprite, frame, px, py, LIT, rgba(236 - 44 * sunk, 224 - 62 * sunk, 218 - 66 * sunk));
      if (v.fx.random() < dt * 17) smoulder(v, px + v.fx.random(-4, 4), py + v.fx.random(-3, 3), v.fx.random() < 0.35);
      v.fx.particle(px, py, v.fx.random(-8, 8), v.fx.random(-20, 0), 0.3, FIRE, { size: 2 });
      if (w.drop < 1) return true;
      if (v.sky) {
        v.sky.burst(px, py, 1);
        v.light.flash(px, py, 60, '#ff9a48', 0.5, 1, true);
      }
      if (!v.sector.sea) return false;
      if (wet(v, px, py)) {
        splash(v, px, py, 1);
        flotsam(v, px, py, 2, 9);
        landed?.(v, px, py);
      } else {
        v.fx.play(BLAST[0], px, py, { sea: true, tag: 'burst_b' });
        for (let i = 0; i < 6; i++) v.fx.after(0.3 + i * 0.5, (q, sx, sy) => smoulder(q, sx, sy, true, true), px, py);
      }
      return false;
    },
  });
}

export function muzzle(view, x, y, vx, vy, kind) {
  const flash = MUZZLE.tags[kind] ? MUZZLE : GUN_FLASH, [from, to] = flash.tag(flash === MUZZLE ? kind : 'dir'), aimed = to - from > 15;
  const k = aimed ? wrap(Math.round(Math.atan2(vx, -vy) / (Math.PI / 8)), 16) * 2 : 0;
  view.fx.play(flash, x, y, { tag: aimed ? [from + k, from + k + 1] : [from, to] });
  view.light.flash(x, y, 30, FLASHES[kind] || FLASHES.amber, 0.08, 0.6);
}

const BROADSIDE_TOLL = [
  [0, -98, -12, 1], [0.12, 84, 20, 0], [0.26, -74, 22, 0], [0.4, 104, -8, 1], [0.95, -108, 14, 1], [1.2, 70, -28, 0], [1.45, 96, 16, 1],
  [1.7, -84, -20, 0],
];
const TOLL = [
  [0, -56, -14, 1], [0.12, 44, 24, 0], [0.3, 58, -18, 2], [0.52, -30, 34, 0], [0.66, -78, 12, 1], [0.9, 26, -38, 0], [1.02, 48, 32, 1],
  [1.28, -56, -22, 2], [1.5, 82, 4, 0], [1.62, -20, 42, 1],
];
effect('bossDown', (e, view, x, y) => {
  if (e.value > 4) return;
  const side = view.fx.random() < 0.5 ? -1 : 1;
  for (const [delay, dx, dy, size] of e.value === 4 ? BROADSIDE_TOLL : TOLL)
    view.fx.after(delay, v => blast(v, x + side * dx + v.fx.random(-8, 8), y + dy + v.fx.random(-6, 6), size));
});

function glint(view, x, y, radius, tint, power) {
  const { fx, time } = view;
  if (time >= fx.glinted && time - fx.glinted < 0.075) return;
  fx.glinted = time;
  view.light.flash(x, y, radius, tint, 0.09, power);
}
effect(['chipHit', 'railHit', 'hit'], (e, view, x, y) => glint(view, x, y - 3, 30, '#ffe6c0', 0.6));
const spark = (view, metal, x, y) => view.fx.play(SPARKS[metal], x, y, { tag: pick(view.fx, 'a', 'b') });
effect(['chipHit', 'railHit'], (e, view, x, y) => {
  const { fx } = view, p = view.game.player, dx = e.x - p.x, dy = e.y - p.y, far = Math.hypot(dx, dy) || 1, rail = e.type === 'railHit';
  spark(view, PLATED.has(e.value) ? 'hull' : 'steel', x + Math.round(fx.random(-2, 2)), y + Math.round(fx.random(-2, 2)));
  for (let i = rail ? 3 : 2; i--;) {
    const speed = fx.random(90, 190), lean = fx.random(-0.5, 0.5), ux = dx / far, uy = dy / far;
    fx.particle(x, y, (ux - uy * lean) * speed, (uy + ux * lean) * speed, fx.random(0.12, 0.22), rail ? CYAN : SPARK, { drag: 3 });
  }
});
effect('bossCoreHit', (e, view, x, y) => {
  spark(view, 'core', x, y);
  glint(view, x, y, 34, '#ffb060', 0.7);
});
effect('missileHit', (e, view, x, y) => {
  view.fx.play(BLAST[0], x, y, { speed: 1.5, tag: variant(view.fx, BLAST[0]) });
  glint(view, x, y, 34, '#ffb060', 0.7);
});
effect('bossArmorHit', (e, view, x, y) => spark(view, 'armour', x, y));
effect('medal', (e, view, x, y) => view.fx.burst(x, y, 2 + e.value, 50, 0.25, CYAN));
effect('mineBurst', (e, view, x, y) => {
  blast(view, x, y, 1, true);
  splash(view, x, y, 1);
});
effect('shoot', (e, view, x, y) => {
  view.light.flash(x, y - 4, 26, '#a8e4ff', 0.07, 0.5);
  if (!view.sector.sea || view.fx.random() > 0.1) return;
  const sx = x + view.fx.random(-14, 14), sy = y - view.fx.random(90, 210);
  view.fx.after(0.18, v => {
    if (sy > 0 && !v.game.enemies.some(o => Math.abs(o.x / 2 - sx) < 26 && Math.abs(o.y / 2 - sy) < 40))
      for (let i = 0; i < 3; i++) v.fx.after(i * 0.07 + v.fx.random(0.05), q => splash(q, sx + v.fx.random(-5, 5), sy - i * 17 + v.fx.random(-5, 5)));
  });
});
effect('bossShot', (e, view, x, y) => view.light.flash(x, y + 14, 70, '#ff7a50', 0.16, 0.8));
effect('playerHit', (e, view, x, y) => {
  blast(view, x, y, 0);
  view.fx.burst(x, y, 20, 160, 0.7, GOLD, { size: 2 });
  debris(view, x, y, 3, 90);
});
effect('lifeLost', (e, view, x, y) => blast(view, x, y, 2));
effect('arsenalScatter', (e, view, x, y) => view.fx.burst(x, y, 26, 170, 0.8, GOLD));
effect('hullDown', (e, view, x, y) => {
  for (let i = 0; i < 8; i++)
    view.fx.after(0.1 + i * 0.16, (v, sx, sy) => blast(v, sx + v.fx.random(-16, 16), sy + v.fx.random(-55, 55), i % 3 ? 0 : 1, true), x, y);
});
effect('gunnerFire', (e, view, x, y) => view.fx.burst(x, y, 2, 40, 0.15, SMOKE));
effect('drop', (e, view, x, y) => view.fx.burst(x, y, 6, 40, 0.4, FOAM));
