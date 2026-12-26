import { art, arts } from '../core/atlas.js';
import { LIT, SILHOUETTE, color, crop, struck } from '../core/batch.js';
import { SHIP_IDS } from '../../ships.js';
import { actor, effect } from '../registry.js';
import { blast, debris } from '../fx/combat.js';
import { STEEL } from '../fx/effects.js';
import { fly, hot, lost, mounted, put } from './common.js';
import { charge, flame, flight } from './life.js';
import { pickup } from './pickups.js';

const ECHO = arts('enemies/echo_', SHIP_IDS);
const ESCORT = arts('enemies/mirror_', SHIP_IDS);
const SATELLITE = art('enemies/satellite');
const STATION = art('enemies/station');
const TURRETS = arts('enemies/station_turret_', ['mix', 'shard', 'void']);
const STUMP = art('enemies/station_stump');
const TETHER = art('enemies/tether');
const SHEATH = color('#6a3cc0'), CORE = color('#e4d8ff'), TEAR = color('#4a2a9a'), RIFT = color('#8a5ad8');
const THRUST = { kestrel: 15, manta: 12, wraith: 16 };
const EMITTER = 7;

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
  if (k < 0.6) view.air.sprite(sprite, frame, x + torn, y, SILHOUETTE, TEAR);
  view.air.sprite(sprite, frame, x - (k < 0.6 ? torn : 0), y, SILHOUETTE, k < 0.3 ? RIFT : k < 0.6 ? CORE : RIFT);
  if (half > 0) {
    const from = Math.max(0, mid - half), to = Math.min(f.w, mid + half);
    view.air.frame(sprite, { ...f, u: f.u + from, w: to - from, ox: f.ox + from }, x, y, LIT);
    if (sprite.glow?.[frame]) view.air.frame(sprite, sprite.glow[frame], x, y);
  }
  view.light.add(x, y, 30 - 18 * k, '#8a5ad8', 0.7);
});

const SLICE = 9, DRIFT = 26;

actor('shade', (s, view) => {
  const sprite = ECHO[s.ship] || ECHO.kestrel, lean = (Math.max(-1, Math.min(1, s.vx / 320)) * Math.PI) / 8;
  const frame = sprite.dir(s.turn * Math.PI + lean * (1 - s.turn)), f = sprite.frames[frame], x = view.px(s.x), y = view.px(s.y);
  if (s.whole) {
    put(view.air, sprite, frame, x, y);
    view.light.add(x, y, 34, '#8a5ad8', 0.8);
    return;
  }
  const slip = Math.floor(s.age * 11) % 3 - 1;
  view.air.sprite(sprite, frame, x + slip, y + 1, SILHOUETTE, RIFT);
  view.air.sprite(sprite, frame, x, y, SILHOUETTE, TEAR);
  for (let top = Math.floor(s.age * DRIFT) % (SLICE * 2) - SLICE * 2; top < f.h; top += SLICE * 2) {
    const slice = crop(f, f.ox, f.oy + top, f.w, SLICE);
    if (slice) view.air.frame(sprite, slice, x, y, LIT);
  }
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
  if (e.anchored) view.light.add(x, y + EMITTER, 18 + (e.age % 0.16 < 0.08 ? 6 : 0), '#8a5ad8', 0.9);
});

actor('station', (e, view) => {
  const hurt = e.hp < e.maxHp * 0.5 || (e.turrets.length > 2 && e.turretsAlive <= 2);
  const frame = STATION.at(e.age, hurt ? 'damaged' : 'level'), x = view.px(e.x), y = view.px(e.y);
  const flash = e.flash > 0.04 ? struck(e.flash * 2) : 0;
  put(view.air, STATION, frame, x, y, flash);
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
  put(view.air, gun, gun.dir(e.aim + Math.PI / 2), at.x, at.y, hot(e));
});

actor('tether', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), dx = view.px(e.tx ?? e.x) - x, dy = view.px(e.ty ?? e.y) - y;
  const length = Math.hypot(dx, dy), ux = dx / (length || 1), uy = dy / (length || 1), phase = Math.floor(view.game.time * 16);
  let px = x + ux * 12, py = y + uy * 12;
  for (let d = 20; d - 8 < length; d += 8) {
    const k = Math.min(d, length), jitter = k < length ? (((d / 8) * 7 + phase * 3) % 5) - 2 : 0;
    const nx = Math.round(x + ux * k - uy * jitter), ny = Math.round(y + uy * k + ux * jitter);
    view.shots.line(px, py, nx, ny, SHEATH, 3);
    view.shots.line(px, py, nx, ny, CORE, 1);
    px = nx;
    py = ny;
  }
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

function drift(sprite, seconds, parts) {
  return (view, x, y) => {
    const [first] = sprite.tag('wreck');
    view.fx.wreck({
      x,
      y,
      draw(w, v) {
        if (w.age >= seconds) return false;
        w.gone ||= [];
        parts.forEach(([vx, vy], i) => {
          if (w.gone[i]) return;
          const px = Math.round(w.x + vx * w.age), py = Math.round(w.y + vy * w.age), cut = sprite.frames[first + i];
          if (w.age > seconds - 0.35 * (parts.length - i)) {
            const cx = px - sprite.px + cut.ox + cut.w / 2, cy = py - sprite.py + cut.oy + cut.h / 2, big = cut.w > 40;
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

const satelliteBreaks = drift(SATELLITE, 3.5, [[-14, 5], [1, 11], [15, 3]]);
const stationBreaks = drift(STATION, 8, [[-9, 7], [1, 12], [11, 5]]);

effect('satelliteDown', (e, view, x, y) => satelliteBreaks(view, x, y));
effect('stationDown', (e, view, x, y) => {
  stationBreaks(view, x, y);
  for (let i = 0; i < 9; i++)
    view.fx.after(0.12 + i * 0.2, (v, sx, sy) => blast(v, sx + v.fx.random(-80, 80), sy + v.fx.random(-24, 24), i % 3 ? 0 : 1), x, y);
});
