import { art } from '../core/atlas.js';
import { smoulder, wet } from '../fx/combat.js';

const JET = art('enemies/jet'), JETS = { 3: art('enemies/jet_crown'), 6: art('enemies/mirror_jet') };
const TELL = art('enemies/tell'), WOUND = art('enemies/wound');
const LEANS = ['left', 'dir', 'right'], POWERS = ['idle', 'cruise', 'burn'];
const TURN = 1.1, CHARGE = 0.36, RECENT = 0.1, JUMP = 1200;
const GLOW = { red: '#ff5a3c', amber: '#ffb842', rose: '#ff2c8a', cyan: '#b8ec5c', magenta: '#e060ff', void: '#965ae0', mirror: '#a4b6d8', shard: '#ff2c8a' };

const flights = new WeakMap();
const marks = new WeakMap();
const shown = new WeakMap();

export const telling = (e, time) => Math.abs(time - shown.get(e)) < RECENT;

function named(sprite, start) {
  let known = marks.get(sprite);
  if (!known) {
    if (!sprite.frames.length) return [];
    marks.set(sprite, (known = {}));
  }
  return (known[start] ||= Object.keys(sprite.points).filter(name => name.startsWith(start)));
}

export function flight(e, view, angle) {
  let f = flights.get(e);
  if (!f) {
    const speed = Math.hypot(e.vx || 0, e.vy || 0);
    flights.set(e, (f = { x: e.x, y: e.y, angle, bank: 0, lean: 0, speed, pull: 0, top: speed, power: 1 }));
  }
  const dt = view.dt;
  if (!(dt > 0)) return f;
  const turn = Math.atan2(Math.sin(angle - f.angle), Math.cos(angle - f.angle)) / dt, speed = Math.hypot(e.x - f.x, e.y - f.y) / dt;
  if (speed > JUMP) return Object.assign(f, { x: e.x, y: e.y, angle });
  const ease = Math.min(1, dt * 6);
  f.bank += (Math.max(-1, Math.min(1, turn / TURN)) - f.bank) * ease;
  f.pull += ((speed - f.speed) / dt - f.pull) * Math.min(1, dt * 4);
  f.speed += (speed - f.speed) * ease;
  f.top = Math.max(f.top * (1 - dt * 0.1), f.speed);
  if (Math.abs(f.bank) > 0.5) f.lean = Math.sign(f.bank);
  else if (Math.abs(f.bank) < 0.28) f.lean = 0;
  if (f.speed < f.top * 0.45 || f.pull < -90) f.power = 0;
  else if (f.pull > 70 || Math.abs(f.bank) > 0.85) f.power = 2;
  else if (f.speed > f.top * 0.6 && Math.abs(f.pull) < 40) f.power = 1;
  Object.assign(f, { x: e.x, y: e.y, angle });
  return f;
}

export const leaning = (sprite, angle, state, lean = state.lean) => sprite.dir(angle, sprite.tags.left ? LEANS[lean + 1] : 'dir');

export function flame(view, x, y, way, power, seed = 0) {
  const jet = JETS[view.game.stage] || JET;
  view.air.whole(jet, jet.tag(POWERS[power])[0] + way * 2 + (Math.floor(view.time * 15 + seed) & 1), x, y);
}

export function exhaust(view, sprite, frame, x, y, way, power, seed = 0) {
  for (const name of named(sprite, 'nozzle')) {
    const [dx, dy] = sprite.point(name, frame);
    flame(view, x + dx, y + dy, way, power, seed);
  }
}

function ports(view, sprite, frame, x, y, cell) {
  const guns = named(sprite, 'gun'), found = guns.length ? guns : named(sprite, 'nose');
  if (!found.length) view.air.whole(TELL, cell, x, y);
  for (const name of found) {
    const [dx, dy] = sprite.point(name, frame);
    view.air.whole(TELL, cell, x + dx, y + dy);
  }
}

export function firing(view, sprite, frame, x, y, kind) {
  ports(view, sprite, frame, x, y, TELL.tag(kind)[0] + 3);
}

export function charge(view, sprite, frame, e, x, y, kind) {
  const lead = e.fireAt - e.age;
  if (!(lead < CHARGE) || lead < 0 || !view.game._mayFire(e, view.game.player)) return;
  shown.set(e, view.time);
  const step = Math.min(3, Math.floor((1 - lead / CHARGE) * 4));
  ports(view, sprite, frame, x, y, TELL.tag(kind)[0] + step);
  if (step > 1) view.light.add(x, y, 22, GLOW[kind] || GLOW.red, 0.3);
}

export function wound(view, e, x, y, angle, reach, state) {
  if (!(e.hp < e.maxHp * 0.5)) return;
  const wx = x + Math.round(Math.cos(angle) * reach), wy = y + Math.round(Math.sin(angle) * reach);
  view.air.whole(WOUND, WOUND.at(view.time + e.id * 0.13, 'burn'), wx, wy);
  if (view.dt > 0 && view.fx.random() < view.dt * (state.speed > 60 ? 11 : 5)) smoulder(view, wx, wy);
}

export function wash(view, x, y, lift, reach, rate) {
  if (!(view.dt > 0) || view.fx.random() > view.dt * rate) return;
  const sx = x + Math.round(lift * 0.62) + view.fx.random(-reach, reach), sy = y + lift + view.fx.random(-reach, reach) * 0.7;
  if (wet(view, sx, sy)) view.sea.splat(sx, sy, 4, 3, { foam: 0.55, air: 0.6, up: 0.06 });
}
