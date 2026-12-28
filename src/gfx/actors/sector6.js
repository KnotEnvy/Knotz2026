import { art, arts } from '../core/atlas.js';
import { LIT, WHITE, crop, struck } from '../core/batch.js';
import { SHIP_IDS } from '../../ships.js';
import { actor, death, effect } from '../registry.js';
import { blast, debris } from '../fx/combat.js';
import { CYAN, STEEL } from '../fx/effects.js';
import { bailOut } from '../fx/survivors.js';
import { fly, hot, lost, mounted, put, watch } from './common.js';
import { blink, watchman } from './fittings.js';
import { charge, flame, flight } from './life.js';
import { pickup } from './pickups.js';

const ECHO = arts('enemies/echo_', SHIP_IDS);
const ESCORT = arts('enemies/mirror_', SHIP_IDS);
const SHADE = arts('aircraft/shade_', SHIP_IDS);
const SATELLITE = art('enemies/satellite');
const STATION = art('enemies/station');
const TURRETS = arts('enemies/station_turret_', ['mix', 'shard', 'void']);
const STUMP = art('enemies/station_stump');
const TETHER = art('enemies/tether');
const ARC = art('enemies/mirror_arc');
const THRUST = { kestrel: 15, manta: 12, wraith: 16 };
const HUB = 1, VENTS = 0.9, FOLDS = 0.39, EMITTER = 7, LENS = 9, CORE = 6, RISES = 0.5, LEAN = Math.cos(Math.PI / 10), SIGHT = { mix: 0, shard: -3, void: 1 };

function facing(e) {
  if (e.age > e.leaveAt) return Math.PI * Math.max(0, 1 - (e.age - e.leaveAt) / 0.3);
  return Math.PI - (Math.max(-1, Math.min(1, (e.vx || 0) / 320)) * Math.PI) / 8;
}

actor('echo', (e, view) => {
  const sprite = ECHO[e.ship] || ECHO.kestrel, frame = sprite.dir(facing(e));
  if (!e.phasing) {
    exhaust(e, view, THRUST[e.ship] || THRUST.kestrel);
    const at = fly(sprite, frame, e, view);
    charge(view, sprite, frame, e, at.x, at.y + 6, 'mirror');
    return;
  }
  const x = view.px(e.x), y = view.px(e.y), k = Math.min(1, e.age / 0.8),
    torn = Math.round((1 - k) * 9) * (e.age % 0.1 < 0.05 ? 1 : -1);
  const f = sprite.frames[frame], mid = sprite.px - f.ox, half = Math.round(((k - 0.3) / 0.7) * (f.w / 2 + 1));
  view.air.sprite(sprite, sprite.dir(facing(e), k < 0.3 ? 'far' : 'near'), x - (k < 0.6 ? torn : 0), y);
  if (half > 0) {
    const from = Math.max(0, mid - half), to = Math.min(f.w, mid + half);
    view.air.frame(sprite, { ...f, u: f.u + from, w: to - from, ox: f.ox + from }, x, y, LIT);
    if (sprite.glow?.[frame]) view.air.frame(sprite, sprite.glow[frame], x, y);
  }
  view.light.add(x, y, 30 - 18 * k, '#8a5ad8', 0.7);
});

actor('shade', (s, view) => {
  const sprite = SHADE[s.ship] || SHADE.kestrel, lean = (Math.max(-1, Math.min(1, s.vx / 320)) * Math.PI) / 8;
  const angle = s.turn * Math.PI + lean * (1 - s.turn), x = view.px(s.x), y = view.px(s.y);
  const filled = s.whole ? 1 : s.from > s.top ? Math.max(0, (s.from - s.y) / (s.from - s.top)) : 0;
  if (filled < 1) view.air.sprite(sprite, sprite.dir(angle, s.age < RISES ? 'far' : 'dir'), x, y);
  if (!filled) return;
  const f = sprite.frames[sprite.dir(angle, 'whole')], bone = crop(f, f.ox, 0, f.w, Math.round(filled * sprite.h));
  if (bone) view.air.frame(sprite, bone, x, y);
});

function exhaust(e, view, reach) {
  const angle = facing(e), fx = Math.sin(angle), fy = -Math.cos(angle), way = (Math.round(angle / (Math.PI / 8)) + 16) % 16;
  const { power } = flight(e, view, angle);
  for (const side of [-3, 3])
    flame(view, Math.round(view.px(e.x) - fx * reach - fy * side), Math.round(view.px(e.y) - fy * reach + fx * side), way, power, e.id);
  view.light.add(view.px(e.x) - fx * (reach + 4), view.px(e.y) - fy * (reach + 4), 12, '#8a5ad8', 0.6);
}

actor('mirrorEscort', (e, view) => {
  const sprite = ESCORT[e.style] || ESCORT.kestrel;
  fly(sprite, sprite.at(e.age + e.slot * 0.23, 'idle'), e, view);
});

actor('satellite', (e, view) => {
  const { x, y } = fly(SATELLITE, SATELLITE.at(e.age + e.id * 0.41, 'tumble'), e, view);
  watch(view, x, y + LENS, { seed: e.id, large: true });
  blink(view, e, x, y + LENS);
  if (e.anchored) view.light.add(x, y + EMITTER, 18 + (e.age % 0.16 < 0.08 ? 6 : 0), '#8a5ad8', 0.9);
});

actor('station', (e, view) => {
  const hurt = e.hp < e.maxHp * 0.5 || e.turretsAlive <= 2;
  const frame = STATION.at(e.age, hurt ? 'damaged' : 'level'), x = view.px(e.x), y = view.px(e.y);
  const flash = e.flash > 0.04 ? struck(e.flash * 2) : 0;
  put(view.air, STATION, frame, x, y, flash);
  watchman(view, STATION, e, x, y, hurt);
  watch(view, x, y + CORE, { seed: e.id, large: true });
  view.mounts.set(e.id, { x, y });
  stumps(e, { x, y }, view);
});

function stumps(station, at, view) {
  for (const { x, y } of lost(station, at, view.game)) {
    put(view.air, STUMP, 0, x, y);
    if (view.fx.random() < view.dt * 2.5) view.fx.burst(x, y, 4, 70, 0.35, STEEL, { drag: 3 });
  }
}

actor('stationTurret', (e, view) => {
  const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.mix;
  const turn = Math.round((e.aim + Math.PI / 2) / (Math.PI / 8)) * (Math.PI / 8), back = SIGHT[e.gun] ?? 0;
  put(view.air, gun, gun.dir(e.aim + Math.PI / 2), at.x, at.y, hot(e));
  watch(view, at.x + Math.round(Math.sin(turn) * back), at.y - Math.round(Math.cos(turn) * LEAN * back), { seed: e.id, lead: e.fireAt - e.age });
});

actor('tether', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), dx = view.px(e.tx ?? e.x) - x, dy = view.px(e.ty ?? e.y) - y;
  const length = Math.hypot(dx, dy), ux = dx / (length || 1), uy = dy / (length || 1), phase = Math.floor(view.game.time * 16),
    turn = Math.round((((Math.atan2(uy, ux) % Math.PI) + Math.PI) % Math.PI) / (Math.PI / 8)) % 8;
  for (let d = 18, n = 0; d < length - 5; d += 12, n++)
    view.shots.sprite(ARC, turn * 2 + ((n + phase) & 1), Math.round(x + ux * d), Math.round(y + uy * d));
  const [link] = TETHER.tag('link');
  for (let d = 18 + ((view.game.time * 45) % 13); d < length - 4; d += 13)
    view.shots.sprite(TETHER, link + (Math.floor(d / 13) % 2), Math.round(x + ux * d), Math.round(y + uy * d));
  if (e.carrying) {
    const loot = pickup(e.carrying.type);
    view.air.whole(loot, loot.at(e.age), x, y);
  }
  view.air.sprite(TETHER, TETHER.at(e.age, 'head'), x, y, 0, WHITE, hot(e));
  view.light.add(x, y, 26, '#8a5ad8', 0.7);
});

function drift(sprite, seconds, parts, folds = 0) {
  return (view, x, y) => {
    const [first] = sprite.tag('wreck'), [hx, hy] = parts[HUB];
    view.fx.wreck({
      x,
      y,
      draw(w, v) {
        const t = w.age - folds;
        if (t >= seconds) return false;
        if (t < 0) {
          const px = Math.round(w.x), py = Math.round(w.y);
          v.low.sprite(sprite, sprite.at(w.age, 'fold'), px, py, LIT);
          if (v.fx.random() < v.dt * 14) v.fx.burst(px + v.fx.random(-18, 18), py + v.fx.random(-4, 4), 2, 60, 0.3, STEEL, { drag: 2 });
          return true;
        }
        if (folds && !w.gone) {
          blast(v, Math.round(w.x), Math.round(w.y), 1);
          v.camera.kick(0, 1, 2);
        }
        w.gone ||= [];
        w.free ||= [];
        parts.forEach(([vx, vy, leaves = 0], i) => {
          if (w.gone[i]) return;
          const held = Math.min(t, leaves), loose = Math.max(0, t - leaves), cut = sprite.frames[first + i];
          const px = Math.round(w.x + hx * held + vx * loose), py = Math.round(w.y + hy * held + vy * loose);
          const cx = px - sprite.px + cut.ox + cut.w / 2, cy = py - sprite.py + cut.oy + cut.h / 2, way = Math.sign(vx - hx);
          if (leaves && loose > 0 && !w.free[i]) {
            w.free[i] = true;
            blast(v, cx - (way * cut.w) / 2, cy, 0);
            v.camera.kick(0, 1, 2);
            bailOut(v, cx, cy, vx, vy, 'wave', 0.3);
          }
          if (leaves && loose > 0 && loose < VENTS)
            for (const side of [-6, 6]) v.fx.particle(cx - (way * cut.w) / 2, cy + side, -way * v.fx.random(60, 110), v.fx.random(-14, 14), 0.3, CYAN, { drag: 0.4 });
          if (t > seconds - 0.35 * (parts.length - i)) {
            const big = cut.w > 40;
            w.gone[i] = true;
            blast(v, cx, cy, big ? 1 : 0);
            debris(v, cx, cy, big ? 9 : 4, big ? 90 : 60, 'mirror');
            v.fx.burst(cx, cy, big ? 16 : 8, 80, 0.5, STEEL, { drag: 3 });
            return;
          }
          v.low.sprite(sprite, first + i, px, py, LIT);
          if (v.fx.random() < v.dt * 5)
            v.fx.burst(px + v.fx.random(-sprite.w / 8, sprite.w / 8), py + v.fx.random(-8, 8), 3, 60, 0.3, STEEL, { drag: 3 });
        });
        return true;
      },
    });
  };
}

const satelliteBreaks = drift(SATELLITE, 3.5, [[-14, 5], [1, 11], [15, 3]], FOLDS);
const stationBreaks = drift(STATION, 8, [[-9, 7, 0.5], [1, 12], [11, 5, 1.8]]);

death('satellite', (e, view, x, y) => blast(view, x - 2, y - 10, 0));
effect('satelliteDown', (e, view, x, y) => satelliteBreaks(view, x, y));
effect('stationDown', (e, view, x, y) => {
  stationBreaks(view, x, y);
  for (let i = 0; i < 9; i++)
    view.fx.after(0.12 + i * 0.2, (v, sx, sy) => blast(v, sx + v.fx.random(-80, 80), sy + v.fx.random(-24, 24), i % 3 ? 0 : 1), x, y);
});
