import { art } from '../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, rgba } from '../core/batch.js';
import { wrap } from '../core/math.js';
import { lastLook } from '../actors/common.js';
import { deathFor, effect } from '../registry.js';
import { CYAN, FIRE, FOAM, SPARK, STEEL } from './effects.js';
import { AFLOAT, MOUNTED, airframe, blast, debris, embers, fling, flotsam, pop, scrap, smoulder, splash, wet } from './combat.js';
import { bailOut, oilFire } from './survivors.js';

const downed = (names, fleet = '') => Object.fromEntries(names.map(name => [name, art(`enemies/${name}_downed${fleet}`)]));
const LIGHT = ['scout', 'wing', 'ace'];
const FLEETS = {
  1: { ...downed(LIGHT), ...downed(['bomber', 'carrier']) },
  2: { ...downed(LIGHT, '_harbour'), ...downed(['bomber', 'carrier'], '_harbour') },
  3: { ...downed(LIGHT, '_crown'), ...downed(['carrier'], '_crown') },
  4: downed(['interceptor']),
  5: { ...downed(['interceptor'], '_forge'), ...downed(['sky_ace']) },
};
const AWAY = { 5: art('enemies/box_bomber_far') };
const FALLERS = new Set([...LIGHT, 'interceptor', 'skyAce', 'scavenger', 'drone', 'echo']);
const NONE = { frames: [], tags: {} }, SHEETS = { skyAce: 'sky_ace' };
const wreckage = (view, type) => FLEETS[view.game.stage]?.[SHEETS[type] || type] || NONE;
const WOUND = art('enemies/wound'), FLAME = art('enemies/mini_fire'), SMALL = art('fx/blast_small');
const SIZE = { scout: 0, wing: 0, drone: 0, torpedoEnemy: 0, hullTurret: 0, tailGunner: 0, stationTurret: 0, foundryBay: 0, tether: 0, mini: 2, station: 2, foundry: 2, hull: 2 };
const HEIGHT = 9, LOW = 5, STUNNED = 0.045, BRIGHT = { 3: 46 };
const SINKS = 0.55, DEEP = 0.4, SMALLER = [['far_a', 0.3], ['far_b', 0.5]], RECEDES = [0.16, 0.28, 0.4, 0.52], SHRINKS = [0.86, 0.72, 0.58, 0.46];
const ROLLS = ['dir', 'right', 'dir', 'left'], WOBBLE = ['dir', 'left', 'dir', 'right'];
const MOODS = { scout: 'wave', wing: 'wave', ace: 'fist' };
const SOAKED = rgba(168, 172, 180), SUNK = rgba(70, 104, 124), COLD = rgba(116, 122, 156);
const ADRIFT = 2.2, CLEAR = 45;
const HOPS = [0.36, 0.62], SINKING = 2.3;
const HEAVY = {
  bomber: { lift: 18, crew: 2, halves: [['half_a', 0, 1], ['half_b', 0, -1]], reach: 14 },
  carrier: { lift: 18, crew: 3, halves: [['half_a', 1, 0], ['half_b', -1, 0]], reach: 16 },
  boxBomber: { lift: 22, crew: 2, ablaze: [[-0.26, 0.04], [0.22, -0.08], [0.02, 0.2], [-0.08, -0.22]] },
};
const VEERS = [0.16, 0.38, 0.62], TURN = 11.25, ENGINE = [21, 4], JET = [0.9, 0.44], SPUTTERS = 0.7;
const FIRES = ['fire_1', 'fire_2', 'fire_3', 'fire_4', 'fire_5'], SPREAD = [0, 0.18, 0.34, 0.46, 0.58], BREAK = 0.72, TIP = 0.6;

const have = sprite => sprite.frames.length > 0 && sprite.frames[0].page >= 0;
const owns = (dx, dy, [px, py], second) => (dx ? px * dx : py * dy) > (second ? 0 : -1);
const dim = k => {
  const s = Math.round(k * 3) / 3;
  return rgba(172 - 44 * s, 150 - 46 * s, 152 - 44 * s);
};
const dusk = depth => {
  const s = Math.min(1, Math.round(depth * 6) / 5);
  return rgba(128 - 80 * s, 104 - 64 * s, 108 - 24 * s);
};
const course = (vx, vy) => Math.atan2(vx, -vy);
const descent = (view, k, height) => {
  if (view.sector.airless) return [0, 0];
  if (!view.sky) return [Math.round(height * (1 - k * k)), 0];
  const s = k / SINKS;
  return s < 1 ? [Math.round(height * (1 - s * s)), 0] : [0, (k - SINKS) / (1 - SINKS)];
};
const receding = (view, parts, k) => {
  if (!view.sky) return null;
  let tag = null;
  for (const [name, from] of SMALLER) if (k >= from && parts.tags[name]) tag = name;
  return tag;
};

function show(view, sprite, frame, x, y, lift, tint = WHITE, embers = true, depth = 0) {
  const { sky } = view;
  if (sky && depth > DEEP) return sky.deep.sprite(sprite, frame, x, y, 0, dusk(depth));
  const layer = lift > LOW ? view.air : view.low;
  if (view.sector.sea) view.sea.shadow(sprite, frame, x, y, lift);
  if (sky) {
    sky.shadow(sprite, frame, x, y, lift);
    sky.sink(sprite, frame, x, y, depth);
  }
  const cold = view.sector.airless;
  layer.sprite(sprite, frame, x, y, LIT, cold ? COLD : depth > 0 ? dusk(depth) : tint);
  if (embers && sprite.glow && !cold) layer.frame(sprite, sprite.glow[frame], x, y);
}

const flecks = view => (view.sector.airless ? SPARK : FIRE);

function vent(view, x, y, dx, dy) {
  view.fx.particle(x + dx * 4, y + dy * 4, dx * 110 + view.fx.random(-12, 12), dy * 110 + view.fx.random(-12, 12), 0.3, CYAN, { size: 1, drag: 0.3 });
  view.light.add(x + dx * 6, y + dy * 6, 12, '#b8fff6', 0.4);
}

function hulk(view, x, y, vx, vy, sprite, base, turns, turn, way, kind) {
  view.fx.wreck({
    x,
    y,
    vx,
    vy,
    turn,
    spin: way * 3,
    jet: view.fx.random(0.2, 0.7),
    blow: 0,
    light: true,
    draw(w, v) {
      const dt = v.dt, p = v.game.player, { fx } = v;
      if ((w.jet -= dt) <= 0) {
        const a = fx.random(Math.PI * 2);
        Object.assign(w, { jet: fx.random(0.7, 1.3), blow: 0.3, ax: Math.cos(a), ay: Math.sin(a), spin: (fx.random() < 0.5 ? -1 : 1) * fx.random(2, 7) });
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.turn += w.spin * dt;
      const px = Math.round(w.x), py = Math.round(w.y);
      if (w.blow > 0) {
        w.blow -= dt;
        w.vx -= w.ax * 30 * dt;
        w.vy -= w.ay * 30 * dt;
        vent(v, px, py, w.ax, w.ay);
      }
      if (px < -30 || px > 300 || py < -30 || py > 480) return false;
      if (w.age > ADRIFT || (Math.abs(px - v.px(p.x)) < CLEAR && Math.abs(py - v.px(p.y)) < CLEAR)) {
        ditch(v, px, py, 1, kind);
        return false;
      }
      show(v, sprite, base + wrap(Math.floor(w.turn), turns), px, py, 0, COLD, false);
      if (fx.random() < dt * 2) fx.particle(px, py, fx.random(-30, 30), fx.random(-30, 30), 0.4, SPARK, { size: 1, drag: 0 });
      return true;
    },
  });
}

function ditch(view, x, y, size, kind) {
  if (view.sky) {
    view.sky.burst(x, y, size, size > 0);
    if (size) view.light.flash(x, y, 40 + size * 26, '#ff9a48', 0.5, 0.9, true);
    return;
  }
  if (view.sector.airless) {
    debris(view, x, y, 2 + size * 2, 36, kind);
    view.fx.burst(x, y, 4 + size * 3, 60, 0.5, STEEL, { drag: 0.5 });
    return;
  }
  if (wet(view, x, y)) {
    splash(view, x, y, size);
    if (size) flotsam(view, x, y, 2, 9);
    return;
  }
  view.fx.play(SMALL, x, y, { sea: true, tag: 'burst_b' });
  debris(view, x, y, 2, 60, kind);
  if (view.sector.sea) ashore(view, x, y, 1.3 + size * 0.9);
}

function ashore(view, x, y, lasts) {
  const flicker = view.fx.random(1), reach = BRIGHT[view.game.stage] || 30;
  view.fx.wreck({
    x,
    y,
    sea: true,
    light: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), left = lasts - w.age;
      if (left > 0) {
        v.low.whole(FLAME, FLAME.at(w.age + flicker, left < 0.5 ? 'lick' : 'flame'), px, py);
        v.light.add(px, py - 2, reach, '#ff8a3c', 0.34 + 0.1 * Math.sin(w.age * 19 + flicker * 6));
      }
      if (v.fx.random() < v.dt * (left > 0 ? 5 : 2)) smoulder(v, px + v.fx.random(-2, 2), py - 3, left <= 0 || v.fx.random() < 0.5, true);
      return left > -1.6;
    },
  });
}

function fall(view, e, x, y, draw, landed) {
  view.fx.wreck({
    id: e.wreck,
    x,
    y,
    k: 0,
    light: true,
    draw(w, v) {
      if (w.ended) {
        if (w.ended === 'down') landed(w, v);
        return false;
      }
      const s = v.game.wrecks.find(o => o.id === w.id);
      if (!s) return false;
      w.x = v.px(s.x);
      w.y = v.px(s.y);
      w.vx = s.vx / 2;
      w.vy = s.vy / 2;
      w.k = Math.min(1, s.age / s.life);
      return draw(w, v, s) !== false;
    },
  });
}

function piece(view, sprite, tag, turn0, x, y, vx, vy, spin, life, kind) {
  const [first] = sprite.tag(tag);
  view.fx.wreck({
    x,
    y,
    vx,
    vy,
    turn: 0,
    light: true,
    draw(w, v) {
      const dt = v.dt, k = w.age / life, slow = Math.exp(-dt * 1.8);
      w.x += w.vx * dt + v.drift * k;
      w.y += (w.vy + 50 * k) * dt + v.slide * k;
      w.vx *= slow;
      w.vy *= slow;
      w.turn += dt * spin;
      const px = Math.round(w.x), py = Math.round(w.y);
      if (k >= 1) {
        ditch(v, px, py, 0, kind);
        return false;
      }
      const [lift, depth] = descent(v, k, HEIGHT);
      show(v, sprite, first + wrap(turn0 + Math.floor(w.turn), 16), px, py, lift, dim(k), true, depth);
      if (depth > DEEP) return true;
      if (v.fx.random() < dt * 10) v.fx.particle(px, py, v.fx.random(-10, 10), v.fx.random(-14, 4), 0.25, flecks(v), { size: 1 });
      if (v.fx.random() < dt * 5) smoulder(v, px, py);
      return true;
    },
  });
}

function trail(view, x, y, rate, wisps = 0.6) {
  if (view.sector.airless) {
    if (view.fx.random() < view.dt * rate * 0.6) view.fx.particle(x, y, view.fx.random(-34, 34), view.fx.random(-34, 34), 0.35, SPARK, { size: 1, drag: 0 });
    return;
  }
  if (view.fx.random() < view.dt * rate) smoulder(view, x + view.fx.random(-2, 2), y + view.fx.random(-2, 2), view.fx.random() < wisps);
}

function clipped(e, view, x, y, type, turn0, kind) {
  const parts = wreckage(view, type), side = e.side * (turn0 > 4 && turn0 < 12 ? -1 : 1), [first] = parts.tag(side < 0 ? 'clip_l' : 'clip_r'), { fx } = view;
  piece(view, parts, side < 0 ? 'tip_l' : 'tip_r', turn0, x, y, e.side * fx.random(55, 95), fx.random(-70, -20), -18 * side, fx.random(0.5, 0.75), kind);
  fx.burst(x + e.side * 5, y, 5, 120, 0.3, SPARK, { drag: 2.4 });
  fall(
    view,
    e,
    x,
    y,
    (w, v) => {
      w.turn = (w.turn || 0) + v.dt * (16 - 7 * w.k) * side;
      const [lift, depth] = descent(v, w.k, HEIGHT);
      show(v, parts, first + wrap(turn0 + Math.floor(w.turn), 16), w.x, w.y, lift, dim(w.k), true, depth);
      if (depth > DEEP) return;
      v.fx.particle(w.x, w.y, v.fx.random(-12, 12), v.fx.random(-16, 2), 0.26, flecks(v), { size: 1 });
      trail(v, w.x, w.y, 7);
    },
    (w, v) => ditch(v, w.x, w.y, 1, kind),
  );
}

function tumbling(e, view, x, y, type, live, turn0, kind) {
  const way = e.side || 1, rolls = ROLLS.filter(tag => live.tags[tag]), turns = rolls.length ? 16 : live.frames.length, parts = wreckage(view, type);
  view.fx.burst(x, y, 6, 170, 0.3, SPARK, { drag: 2.4 });
  fall(
    view,
    e,
    x,
    y,
    (w, v) => {
      w.turn = (w.turn || 0) + v.dt * (v.sector.airless ? 11 : 26) * way;
      const [lift, depth] = descent(v, w.k, HEIGHT), far = receding(v, parts, w.k), turn = wrap(turn0 + Math.floor(w.turn), turns);
      if (far) show(v, parts, parts.tag(far)[0] + turn, w.x, w.y, lift, dim(w.k), false, depth);
      else show(v, live, (rolls.length ? live.tag(rolls[Math.floor(w.age * 9) % rolls.length])[0] : 0) + turn, w.x, w.y, lift, dim(w.k), false, depth);
      if (depth < DEEP) trail(v, w.x, w.y, 4);
    },
    (w, v) => {
      if (v.sector.airless) hulk(v, w.x, w.y, w.vx, w.vy, live, rolls.length ? live.tag('dir')[0] : 0, turns, turn0 + w.turn, way, kind);
      else ditch(v, w.x, w.y, 1, kind);
    },
  );
}

function skid(view, x, y, vx, vy) {
  const far = Math.hypot(vx, vy) || 1;
  for (let i = 1; i <= 3; i++) {
    const sx = x + (vx / far) * i * 7, sy = y + (vy / far) * i * 7;
    if (wet(view, sx, sy)) view.sea.splat(sx, sy, 5 - i, 4 - i, { foam: 0.7, air: 0.5, up: 0.12 });
  }
}

function flying(e, view, x, y, type, live, kind) {
  const fate = e.fate, burns = fate === 'burn', glides = fate === 'glide' && !view.sky, parts = wreckage(view, type);
  if (fate === 'bail') {
    view.fx.burst(x, y - 2, 4, 90, 0.25, SPARK, { drag: 2.4 });
    bailOut(view, x, y, e.vx / 2, e.vy / 2, MOODS[type] || 'wave');
  }
  fall(
    view,
    e,
    x,
    y,
    (w, v, s) => {
      const a = course(s.vx, s.vy), lean = glides ? 'dir' : WOBBLE[Math.floor(w.age * (burns ? 7 : 2.4) + w.id) % WOBBLE.length];
      const frame = live.dir(a, live.tags[lean] ? lean : 'dir'), tx = w.x - Math.round(Math.sin(a) * 5), ty = w.y + Math.round(Math.cos(a) * 5);
      const [fallen, depth] = descent(v, w.k, HEIGHT), lift = glides ? Math.round(HEIGHT * (1 - w.k * 0.85)) : fallen, far = receding(v, parts, w.k);
      w.turn = live.dir(a) - live.tag('dir')[0];
      if (far) show(v, parts, parts.tag(far)[0] + w.turn, w.x, w.y, lift, dim(w.k), false, depth);
      else show(v, live, frame, w.x, w.y, lift, dim(w.k), false, depth);
      if (depth > DEEP) return;
      if (!burns) {
        trail(v, tx, ty, glides ? 6 : 4, 1);
        return;
      }
      if (v.sector.airless) return vent(v, tx, ty, -Math.sin(a), Math.cos(a));
      (lift > LOW ? v.air : v.low).whole(WOUND, WOUND.at(v.time + w.id * 0.13, 'burn'), tx, ty);
      v.light.add(tx, ty, (BRIGHT[v.game.stage] || 30) * 0.7, '#ff8a3c', 0.3);
      v.fx.particle(tx, ty, -w.vx * 0.3 + v.fx.random(-10, 10), -w.vy * 0.3 + v.fx.random(-10, 10), 0.3, FIRE, { size: 2 });
      trail(v, tx, ty, 9, 0.45);
    },
    (w, v) => {
      if (v.sector.airless) return hulk(v, w.x, w.y, w.vx, w.vy, live, live.tag('dir')[0], 16, w.turn, e.side || 1, kind);
      if (glides && wet(v, w.x, w.y)) return skipping(v, w.x, w.y, w.vx, w.vy, type, live, w.turn);
      ditch(v, w.x, w.y, 1, kind);
      skid(v, w.x, w.y, w.vx, w.vy);
    },
  );
}

function skipping(view, x, y, vx, vy, type, live, turn) {
  const parts = wreckage(view, type), whole = have(parts), level = live.tag('dir')[0] + turn;
  splash(view, x, y, 0);
  view.fx.wreck({
    x,
    y,
    vx: vx * 0.9,
    vy: vy * 0.9,
    hops: 0,
    light: true,
    draw(w, v) {
      const t = w.age, dt = v.dt, [first, last] = HOPS;
      if (t < last) {
        const slow = Math.exp(-dt * 2.8), k = t / last, hop = t < first ? Math.sin((t / first) * Math.PI) * 4 : Math.sin(((t - first) / (last - first)) * Math.PI) * 2;
        w.vx *= slow;
        w.vy *= slow;
        w.x += w.vx * dt + v.drift * k;
        w.y += w.vy * dt + v.slide * k;
        const px = Math.round(w.x), py = Math.round(w.y);
        if (t >= first && !w.hops) {
          w.hops = 1;
          splash(v, px, py, 0);
        }
        if (hop < 1.5 && wet(v, px, py)) v.sea.splat(px, py + 2, 4, 3, { foam: 0.5, air: 0.5, up: 0.1 });
        show(v, live, level, px, py - Math.round(hop), 1, dim(1), false);
        return true;
      }
      if (w.hops < 2) {
        w.hops = 2;
        w.sea = true;
        splash(v, Math.round(w.x), Math.round(w.y), 0);
        v.fx.ring(w.x, w.y, { from: 4, to: 22, life: 0.7, foam: 0.5, up: 0.1, width: 3 });
      }
      const s = (t - last) / SINKING, px = Math.round(w.x), py = Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y, { surface, under } = v.sea;
      if (s >= 1 || !wet(v, px, py)) {
        if (s >= 1) v.fx.ring(w.x, w.y, { from: 3, to: 14, life: 0.6, foam: 0.6, up: 0.06, width: 2 });
        return false;
      }
      if (s < 0.22) surface.sprite(live, level, px, py, 0, SOAKED);
      else if (whole) surface.sprite(parts, parts.tag(s < 0.62 ? 'ditch_a' : 'ditch_b')[0] + turn, px, py + Math.round(s * 3), 0, SOAKED);
      else under.sprite(live, level, px + 1, py + 1 + Math.round(s * 4), 0, SUNK);
      if (v.fx.random() < dt * 16) v.sea.splat(w.x + v.fx.random(-6, 6), w.y + v.fx.random(-5, 5), 3, 2.5, { foam: 0.6, air: 0.6, up: 0.08 });
      return true;
    },
  });
}

function severed(e, view, x, y, type, turn0, kind) {
  const parts = wreckage(view, type), { fx } = view, upright = turn0 % 8 < 2 || turn0 % 8 > 6, a = (turn0 * Math.PI) / 8;
  const halves = upright ? [['port', -1, 0], ['starboard', 1, 0]] : [['fore', 0, -1], ['aft', 0, 1]];
  for (let i = 0; i < 7; i++) fx.particle(x, y, fx.random(-12, 12), fx.random(-190, 190), fx.random(0.14, 0.26), CYAN, { drag: 2.5 });
  view.light.flash(x, y, 44, '#bfe8ff', 0.09, 0.9);
  for (const [tag, ox, oy] of halves) {
    const away = Math.sign(ox * Math.cos(a) - oy * Math.sin(a)) || 1;
    piece(view, parts, tag, turn0, x, y, e.vx * 0.3 + away * fx.random(30, 46), e.vy * 0.3 + fx.random(-14, 10), away * fx.random(5, 9), fx.random(0.65, 0.9), kind);
  }
}

function shredded(e, view, x, y, type, turn0, kind) {
  const { fx } = view, parts = wreckage(view, type);
  blast(view, x, y, type === 'scout' ? 0 : 1, false, kind);
  debris(view, x, y, 4, 130, kind);
  if (!view.sector.airless) embers(view, x, y, 3, 8);
  if (!have(parts)) return;
  for (const side of [-1, 1])
    piece(view, parts, side < 0 ? 'tip_l' : 'tip_r', turn0, x, y, side * fx.random(60, 110), fx.random(-90, 20), side * 20, fx.random(0.45, 0.7), kind);
}

function small(e, view, x, y, type, look, kind, aim) {
  const live = look ? look.sprite : airframe(view, type), whole = have(wreckage(view, type)), { fate } = e;
  const turn0 = look ? look.frame % 16 : live.dir(course(e.vx, e.vy));
  if (fate === 'shred') return shredded(e, view, x, y, type, turn0, kind);
  if (view.sector.airless) blast(view, x, y, e.wreck ? 0 : SIZE[type] ?? 1, false, kind, true, aim);
  else pop(view, x, y, kind, aim);
  if ((type === 'wing' || type === 'ace' || type === 'skyAce') && !view.sector.airless) view.fx.play(SMALL, x + view.fx.random(-9, 9), y + view.fx.random(-7, 7), { tag: 'burst_b', delay: 0.07 });
  if (fate === 'cut') return whole ? severed(e, view, x, y, type, turn0, kind) : look && fling(view, look, x, y);
  if (!e.wreck) return null;
  if (fate === 'clip' && whole) return clipped(e, view, x, y, type, turn0, kind);
  if (fate === 'knock' || fate === 'clip' || fate === 'tumble' || !live.tags.dir) return tumbling(e, view, x, y, type, live, turn0, kind);
  return flying(e, view, x, y, type, live, kind);
}

function stun(view, look) {
  if (view.reduced || !look) return;
  view.fx.wreck({
    x: look.x,
    y: look.y,
    draw(w, v) {
      v.air.sprite(look.sprite, look.frame, look.x, look.y, SILHOUETTE, WHITE);
      return w.age < STUNNED;
    },
  });
}

function heavy(e, view, x, y, type, look, kind, aim) {
  const { fx } = view, spec = HEAVY[type], hulk = wreckage(view, type), parts = have(hulk) ? hulk : null, quick = e.fate === 'break', lists = e.side < 0 ? 'list_l' : 'list_r';
  const order = parts ? FIRES.map((name, n) => [n, parts.point(name, parts.tag(lists)[0])]).sort((p, q) => (p[0] > 1) - (q[0] > 1) || (p[0] > 1 ? p[0] - q[0] : (q[1][0] - p[1][0]) * e.side)) : [];
  const lit = k => (quick ? FIRES.length : SPREAD.filter(at => k >= at).length), broke = quick ? 0.1 : BREAK;
  const cold = !!spec.ablaze && view.sector.airless;
  stun(view, look);
  if (!cold) blast(view, x + Math.round(e.hx / 2), y + Math.round(e.hy / 2), quick ? 2 : 1, false, kind, true, aim);
  for (let i = 0; i < (quick ? 1 : spec.crew); i++) bailOut(view, x + fx.random(-5, 5), y + fx.random(-6, 6), -e.side * 30 + fx.random(-20, 20), e.vy / 2, i % 2 ? 'fist' : 'wave', 0.3 + i * 0.42);
  if (cold) return coast(e, view, x, y, look.sprite, kind);
  if (spec.ablaze) return plunge(e, view, x, y, look.sprite, spec, quick, kind);
  const burn = (v, sprite, frame, px, py, lift, side, count) => {
    for (let n = 0; n < count; n++) {
      const [slot, home] = order[n];
      if (side && !owns(side[0], side[1], home, side[2])) continue;
      const [dx, dy] = sprite.point(FIRES[slot], frame), fx0 = px + dx, fy0 = py + dy;
      (lift > LOW ? v.air : v.low).whole(FLAME, FLAME.at(v.time + slot * 0.17, slot % 2 ? 'lick' : 'flame'), fx0, fy0);
      v.light.add(fx0, fy0, (BRIGHT[v.game.stage] || 30) * 0.75, '#ff8a3c', 0.3 + 0.1 * Math.sin(v.time * 17 + slot * 2.3));
      trail(v, fx0, fy0 - 3, 6);
    }
  };
  fall(
    view,
    e,
    x,
    y,
    (w, v) => {
      const k = w.k, lift = Math.round(spec.lift * (1 - k * k * 0.85)), fires = lit(k);
      if (k >= broke && !w.broken) {
        w.broken = true;
        if (!quick) blast(v, w.x, w.y, parts ? 1 : 2, false, kind);
        debris(v, w.x, w.y, 5, 120, kind);
        v.camera.kick(0, 1, 2);
      }
      if (!parts) {
        if (k >= broke) return;
        show(v, look.sprite, look.sprite.at(w.age, 'damaged'), w.x, w.y, lift, dim(k));
        trail(v, w.x, w.y, 20);
        return;
      }
      if (fires > (w.fires ?? (quick ? fires : 1))) {
        const [dx, dy] = parts.point(FIRES[order[fires - 1][0]], parts.tag(lists)[0]);
        v.fx.play(SMALL, w.x + dx, w.y + dy, { tag: 'burst_b', speed: 1.3 });
        embers(v, w.x + dx, w.y + dy, 2, 4);
      }
      w.fires = fires;
      if (k < broke) {
        const frame = parts.tag(lists)[0] + (k > 0.3 ? 1 : 0);
        show(v, parts, frame, w.x + (k > 0.3 ? e.side : 0), w.y, lift, dim(k * 0.7));
        burn(v, parts, frame, w.x, w.y, lift, null, fires);
        return;
      }
      const apart = (k - broke) / (1 - broke), gap = Math.round(spec.reach * apart * (2 - apart) * 0.5);
      spec.halves.forEach(([tag, dx, dy], n) => {
        const frame = parts.tag(tag)[0] + (apart > TIP ? 1 : 0), px = w.x + dx * gap, py = w.y + dy * gap;
        show(v, parts, frame, px, py, lift, dim(k * 0.8));
        burn(v, parts, frame, px, py, lift, [dx, dy, n], fires);
      });
    },
    (w, v) => {
      if (!wet(v, w.x, w.y)) {
        blast(v, w.x, w.y, 2, true, kind);
        ditch(v, w.x, w.y, 1, kind);
        return;
      }
      spec.halves.forEach(([, dx, dy], n) =>
        v.fx.after(n * 0.16, (q, sx, sy) => splash(q, sx, sy, 2), w.x + (dx * spec.reach) / 2, w.y + (dy * spec.reach) / 2),
      );
      v.camera.kick(0, 1, 3);
      v.light.flash(w.x, w.y, 110, '#ff9a48', 0.5, 1.2, true);
      v.fx.burst(w.x, w.y, 14, 120, 0.7, FOAM, { fall: 120, sea: true, size: 2 });
      flotsam(v, w.x, w.y, 6, 18);
      v.fx.after(0.5, (q, sx, sy) => oilFire(q, sx, sy, true, 3.6), w.x + 3, w.y + 2);
      v.fx.after(0.8, (q, sx, sy) => oilFire(q, sx, sy, false, 2.6), w.x - 12, w.y + 7);
    },
  );
}

function coast(e, view, x, y, live, kind) {
  const way = e.side || 1, [first] = live.tag('adrift'), [hurt] = live.tag('damaged'), hx = Math.round(e.hx / 2), hy = Math.round(e.hy / 2), { fx } = view;
  fx.burst(x + hx, y + hy, 9, 130, 0.5, SPARK, { drag: 0 });
  debris(view, x + hx, y + hy, 3, 80, kind);
  view.light.flash(x + hx, y + hy, 60, '#dff2ff', 0.1, 1.2);
  fall(
    view,
    e,
    x,
    y,
    (w, v) => {
      const step = Math.min(VEERS.length, VEERS.filter(at => w.k >= at).length), a = (-way * step * TURN * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const turned = (dx, dy) => [dx * c - dy * s, dx * s + dy * c], [ex, ey] = turned(way * ENGINE[0], ENGINE[1]), [jx, jy] = turned(way * JET[0], JET[1]);
      show(v, live, step ? first + (way > 0 ? 0 : VEERS.length) + step - 1 : hurt, w.x, w.y, 0, COLD, false);
      if (w.k < SPUTTERS || Math.floor(w.age * 9) % 3) {
        vent(v, w.x + Math.round(ex), w.y + Math.round(ey), jx, jy);
        v.fx.particle(w.x + ex + jx * 2, w.y + ey + jy * 2, jx * 70 + v.fx.random(-22, 22), jy * 70 + v.fx.random(-22, 22), 0.45, CYAN, { size: 2, drag: 0.6 });
      }
      if (v.fx.random() < v.dt * 4) v.fx.particle(w.x + hx, w.y + hy, v.fx.random(-40, 40), v.fx.random(-40, 40), 0.4, SPARK, { size: 1, drag: 0 });
    },
    (w, v) => {
      blast(v, w.x, w.y, 1, false, kind);
      debris(v, w.x, w.y, 6, 110, kind);
      v.light.flash(w.x, w.y, 190, '#fff0d0', 0.22, 2.4);
      v.camera.kick(0, 1, 2);
    },
  );
}

function plunge(e, view, x, y, live, spec, quick, kind) {
  const away = AWAY[view.game.stage], sinks = view.sky && away && have(away), tag = live.name.endsWith('north') ? 'far_1' : 'far';
  const lit = k => (quick ? spec.ablaze.length : 1 + SPREAD.filter(at => k >= at * 0.6).length);
  debris(view, x, y, quick ? 7 : 3, 120, kind);
  fall(
    view,
    e,
    x,
    y,
    (w, v) => {
      const k = w.k, [lift, depth] = descent(v, k, spec.lift), step = sinks ? RECEDES.filter(at => k >= at).length : 0, size = step ? SHRINKS[step - 1] : 1;
      if (step) show(v, away, away.tag(tag)[0] + step - 1, w.x, w.y, lift, dim(k), false, depth);
      else show(v, live, live.at(w.age, 'damaged'), w.x, w.y, lift, dim(k), false, depth);
      if (depth > DEEP) return;
      const fires = Math.min(spec.ablaze.length, lit(k));
      for (let n = 0; n < fires; n++) {
        const [ax, ay] = spec.ablaze[n], fx0 = w.x + Math.round(ax * live.w * size), fy0 = w.y + Math.round(ay * live.h * size);
        (lift > LOW ? v.air : v.low).whole(FLAME, FLAME.at(v.time + n * 0.17, n % 2 || step > 1 ? 'lick' : 'flame'), fx0, fy0);
        v.light.add(fx0, fy0, 22, '#ff8a3c', 0.3 + 0.1 * Math.sin(v.time * 17 + n * 2.3));
        if (!depth) trail(v, fx0, fy0 - 3, 5);
      }
      if (fires > (w.fires ?? fires)) {
        const [ax, ay] = spec.ablaze[fires - 1];
        v.fx.play(SMALL, w.x + Math.round(ax * live.w * size), w.y + Math.round(ay * live.h * size), { tag: 'burst_b', speed: 1.3 });
      }
      w.fires = fires;
    },
    (w, v) => {
      if (v.sky) {
        v.sky.burst(w.x, w.y, 2);
        v.light.flash(w.x, w.y, 120, '#ff9a48', 0.7, 1.1, true);
        v.fx.after(0.22, (q, sx, sy) => q.sky?.burst(sx, sy, 1), w.x - 14, w.y + 9);
        v.camera.kick(0, 1, 2);
        return;
      }
      blast(v, w.x, w.y, 2, false, kind);
      debris(v, w.x, w.y, 6, 120, kind);
    },
  );
}

effect('explode', (e, view, x, y) => {
  const type = e.value, { fx } = view, own = deathFor(type);
  if (own) own(e, view, x, y);
  if (own || type === 'boss' || type === 'mini' || (type === 'turret' && view.sector.sea)) return;
  const kind = scrap(view), look = lastLook(x, y, view.time), p = view.game.player;
  const direct = e.by && e.by !== 'bomb' && e.by !== 'blast' && e.by !== 'wreck';
  const aim = direct ? { angle: Math.atan2(e.y - p.y, e.x - p.x), spread: 0.7 } : null;
  if (FALLERS.has(type) && (look || (view.sector.sea && LIGHT.includes(type)))) return small(e, view, x, y, type, look, kind, aim);
  if (HEAVY[type] && e.wreck && look) return heavy(e, view, x, y, type, look, kind, aim);
  const afloat = AFLOAT.has(type), size = SIZE[type] ?? 1;
  if (!size && look && !view.sector.airless) pop(view, x, y, kind, aim);
  else blast(view, x, y, size, afloat || (MOUNTED.has(type) && !!view.sector.sea), MOUNTED.has(type) ? 'steel' : kind, true, aim);
  if (look && look.sprite.w < 48 && (!size || fx.random() < 0.5)) fling(view, look, x, y);
});

effect('wreckDown', (e, view, x, y) => {
  const w = view.fx.wrecks.find(o => o.id === e.wreck);
  if (w) Object.assign(w, { ended: e.early ? 'gone' : 'down', x, y });
});

effect('wreckHit', (e, view, x, y) => {
  const { fx } = view, kind = scrap(view);
  pop(view, x, y, kind);
  fx.burst(x, y, 10, 190, 0.4, SPARK, { drag: 2 });
  debris(view, x, y, 3, 120, kind);
  if (e.landing) blast(view, x, y, 1, true, kind);
});
