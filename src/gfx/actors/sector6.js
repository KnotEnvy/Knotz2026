import { art } from '../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, color, struck } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { blast, debris } from '../fx/combat.js';
import { STEEL } from '../fx/effects.js';
import { fly, hot, mounted } from './common.js';

const ECHO = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('enemies/echo_' + ship, 40, 44)]));
const ESCORT = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('enemies/mirror_' + ship, 40, 36)]));
const SATELLITE = art('enemies/satellite', 48, 30);
const STATION = art('enemies/station', 176, 74);
const TURRETS = Object.fromEntries(['mix', 'shard', 'void'].map(gun => [gun, art('enemies/station_turret_' + gun, 'dev/turret')]));
const STUMP = art('enemies/station_stump', 'enemies/turret_stump');
const TETHER = art('enemies/tether', 14, 14);
const LOOT = Object.fromEntries(['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb'].map(kind => [kind, art('fx/pickup_' + kind, 'dev/pickup_' + kind)]));
const SHEATH = color('#6a3cc0'), CORE = color('#e4d8ff'), TEAR = color('#4a2a9a'), RIFT = color('#8a5ad8');
const THRUST = { echo_kestrel: 15, echo_manta: 12, echo_wraith: 16 };
const EMITTER = 7;

const seats = new WeakMap();

function facing(e) {
  if (e.age > e.leaveAt) return Math.PI * Math.max(0, 1 - (e.age - e.leaveAt) / .3);
  return Math.PI - Math.max(-1, Math.min(1, (e.vx || 0) / 320)) * Math.PI / 8;
}

actor('echo', (e, view) => {
  const sprite = ECHO[e.ship] || ECHO.kestrel, frame = sprite.tags.dir ? sprite.dir(facing(e)) : 0;
  if (!e.phasing) {
    exhaust(e, view, THRUST['echo_' + e.ship] || THRUST.echo_kestrel);
    fly(sprite, frame, e, view);
    return;
  }
  const x = view.px(e.x), y = view.px(e.y), k = Math.min(1, e.age / .8), torn = Math.round((1 - k) * 9) * (e.age % .1 < .05 ? 1 : -1);
  const f = sprite.frames[frame], mid = sprite.px - f.ox, half = Math.round((k - .3) / .7 * (f.w / 2 + 1));
  if (k < .6) view.air.sprite(sprite, frame, x + torn, y, SILHOUETTE, TEAR);
  view.air.sprite(sprite, frame, x - (k < .6 ? torn : 0), y, SILHOUETTE, k < .3 ? RIFT : k < .6 ? CORE : RIFT);
  if (half > 0) {
    const from = Math.max(0, mid - half), to = Math.min(f.w, mid + half);
    view.air.frame(sprite, { ...f, u: f.u + from, w: to - from, ox: f.ox + from }, x, y, LIT);
    if (sprite.glow?.[frame]) view.air.frame(sprite, sprite.glow[frame], x, y);
  }
  view.light.add(x, y, 30 - 18 * k, '#8a5ad8', .7);
});

function exhaust(e, view, reach) {
  const angle = facing(e), fx = Math.sin(angle), fy = -Math.cos(angle), long = Math.floor(view.game.time * 18 + e.id) % 2;
  for (const side of [-3, 3]) {
    const x = view.px(e.x) - fx * reach - fy * side, y = view.px(e.y) - fy * reach + fx * side;
    view.air.line(x, y, x - fx * (5 + long * 3), y - fy * (5 + long * 3), SHEATH, 3);
    view.air.line(x, y, x - fx * (2 + long * 2), y - fy * (2 + long * 2), CORE, 1);
  }
  view.light.add(view.px(e.x) - fx * (reach + 4), view.px(e.y) - fy * (reach + 4), 12, '#8a5ad8', .6);
}

actor('mirrorEscort', (e, view) => {
  const sprite = ESCORT[e.style] || ESCORT.kestrel;
  fly(sprite, sprite.tags.idle ? sprite.at(e.age + e.slot * .23, 'idle') : 0, e, view);
});

actor('satellite', (e, view) => {
  const { x, y } = fly(SATELLITE, SATELLITE.tags.tumble ? SATELLITE.at(e.age + e.id * .41, 'tumble') : 0, e, view);
  if (e.anchored) view.light.add(x, y + EMITTER, 18 + (e.age % .16 < .08 ? 6 : 0), '#8a5ad8', .9);
});

actor('station', (e, view) => {
  const hurt = e.hp < e.maxHp * .5 || (e.turrets.length > 2 && e.turretsAlive <= 2);
  const frame = STATION.tags.level ? STATION.at(e.age, hurt ? 'damaged' : 'level') : 0, x = view.px(e.x), y = view.px(e.y);
  const flash = e.flash > .04 ? struck(e.flash * 2) : 0;
  view.air.sprite(STATION, frame, x, y, LIT, WHITE, flash);
  if (STATION.glow) view.air.frame(STATION, STATION.glow[frame], x, y);
  view.mounts.set(e.id, { x, y });
  stumps(e, { x, y }, view);
});

function stumps(station, at, view) {
  let known = seats.get(station);
  if (!known) seats.set(station, known = new Map());
  const live = new Set();
  for (const e of view.game.enemies) if (e.parentId === station.id && !e.dead) { known.set(e.id, e); live.add(e.id); }
  for (const [id, turret] of known) {
    if (live.has(id)) continue;
    const x = at.x + Math.round(turret.ox / 2), y = at.y + Math.round(turret.oy / 2);
    view.air.sprite(STUMP, 0, x, y, LIT);
    if (STUMP.glow) view.air.frame(STUMP, STUMP.glow[0], x, y);
    if (view.fx.random() < view.dt * 2.5) view.fx.burst(x, y, 4, 70, .35, STEEL, { drag: 3 });
  }
}

actor('stationTurret', (e, view) => {
  const at = mounted(e, view), gun = TURRETS[e.gun] || TURRETS.mix, frame = gun.dir(e.aim + Math.PI / 2);
  view.air.sprite(gun, frame, at.x, at.y, LIT, WHITE, hot(e));
  if (gun.glow) view.air.frame(gun, gun.glow[frame], at.x, at.y);
});

actor('tether', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), dx = view.px(e.tx ?? e.x) - x, dy = view.px(e.ty ?? e.y) - y;
  const length = Math.hypot(dx, dy), ux = dx / (length || 1), uy = dy / (length || 1), phase = Math.floor(view.game.time * 16);
  let px = x + ux * 12, py = y + uy * 12;
  for (let d = 20; d - 8 < length; d += 8) {
    const k = Math.min(d, length), jitter = k < length ? (d / 8 * 7 + phase * 3) % 5 - 2 : 0;
    const nx = Math.round(x + ux * k - uy * jitter), ny = Math.round(y + uy * k + ux * jitter);
    view.shots.line(px, py, nx, ny, SHEATH, 3);
    view.shots.line(px, py, nx, ny, CORE, 1);
    px = nx;
    py = ny;
  }
  const [link] = TETHER.tag('link');
  for (let d = 18 + view.game.time * 45 % 13; d < length - 4; d += 13) view.shots.sprite(TETHER, link + (Math.floor(d / 13) % 2), Math.round(x + ux * d), Math.round(y + uy * d));
  if (e.carrying) {
    const loot = LOOT[e.carrying.type] || LOOT.power;
    view.air.whole(loot, loot.at(e.age), x, y);
  }
  view.air.sprite(TETHER, TETHER.tags.head ? TETHER.at(e.age, 'head') : 0, x, y, 0, WHITE, hot(e));
  view.light.add(x, y, 26, '#8a5ad8', .7);
});

function drift(sprite, seconds, parts) {
  return (view, x, y) => {
    if (!sprite.tags.wreck) return;
    const [first] = sprite.tag('wreck');
    view.fx.wreck({ x, y, draw(w, v) {
      if (w.age >= seconds) return false;
      w.gone ||= [];
      parts.forEach(([vx, vy], i) => {
        if (w.gone[i]) return;
        const px = Math.round(w.x + vx * w.age), py = Math.round(w.y + vy * w.age), cut = sprite.frames[first + i];
        if (w.age > seconds - .35 * (parts.length - i)) {
          const cx = px - sprite.px + cut.ox + cut.w / 2, cy = py - sprite.py + cut.oy + cut.h / 2, big = cut.w > 40;
          w.gone[i] = true;
          blast(v, cx, cy, big ? 1 : 0);
          debris(v, cx, cy, big ? 9 : 4, big ? 90 : 60, 'mirror');
          v.fx.burst(cx, cy, big ? 16 : 8, 80, .5, STEEL, { drag: 2 });
          return;
        }
        v.low.sprite(sprite, first + i, px, py, LIT);
        if (v.fx.random() < v.dt * 5) v.fx.burst(px + v.fx.random(-sprite.w / 8, sprite.w / 8), py + v.fx.random(-8, 8), 3, 60, .3, STEEL, { drag: 3 });
      });
      return true;
    } });
  };
}

const satelliteBreaks = drift(SATELLITE, 3.5, [[-14, 5], [1, 11], [15, 3]]);
const stationBreaks = drift(STATION, 8, [[-9, 7], [1, 12], [11, 5]]);

effect('satelliteDown', (e, view, x, y) => satelliteBreaks(view, x, y));
effect('stationDown', (e, view, x, y) => {
  stationBreaks(view, x, y);
  for (let i = 0; i < 9; i++) view.fx.after(.12 + i * .2, (v, sx, sy) => blast(v, sx + v.fx.random(-80, 80), sy + v.fx.random(-24, 24), i % 3 ? 0 : 1), x, y);
});
