import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { effect } from '../registry.js';
import { SPARK, particleRamp } from '../fx/effects.js';
import { SHIP_IDS } from '../../sim/player.js';

const PARTS = Object.fromEntries(SHIP_IDS.map(id => [id, art('aircraft/' + id + '_parts')]));
const KIT = art('fx/flight_kit');
const BRASS = particleRamp('#e8c46a', '#b08238', '#6a4a30', '#3a2c2c');
const VAPOUR = particleRamp('#dce8e4', '#a8c4d0', '#7ba0ba');
const HURT = [null, 'hurt.1', 'hurt.2', 'hurt.3'], GLINT = ['glint.0', 'glint.1', 'glint.2', 'glint.3'], SPARKS = ['spark.0', 'spark.1', 'spark.2'];
const COIL = ['coil.0', 'coil.1', 'coil.2'], RACK_L = ['rack_l.fire', 'rack_l.empty', 'rack_l.empty', 'rack_l.load', 'rack_l.load'], RACK_R = RACK_L.map(name => name.replace('_l', '_r')), HEAT = ['heat.hot', 'heat.hot', 'heat.warm', 'heat.warm'];
const ROLLING = 1.3, SNAP = 13, CLIMB = 40, SLIDE = 150, FAST = 250, STILL = 40, BRAKE = 0.34, RECOIL = 0.6, LONG = 0.6, PAUSE = 0.25;
const NEAR = 260, FAR = 460, ASIDE = 36, BEHIND = 24, LOOK = 0.2, SWEEP = 0.05, FLICK = 0.045, TRAIL = 0.3, REST = 0.6, BREATH = 1.2;
const CHARGE = 0.03, RELOAD = 0.05, COOL = 0.16, DOORS = 0.4, STOW = 0.32, SMOKERS = ['gun_l', 'gun_r', 'wing_l', 'wing_r'];
const FRESH = { spin: 0, fast: 9, brake: 0, pulse: 0, side: 0, burst: 0, idle: 9, fired: false, quit: false, gaze: 'head.n', looked: 0, glint: 9, shine: 5, spark: 9, flick: 1, puff: 0, calm: 0,
  turn: 0, bob: 0, lost: 0, coil: 9, racks: 9, rack: 0, heat: 9, doors: 0 };
const rig = { ship: '', time: -1, bank: 0, tips: [0, 0, 0, 0], ...FRESH };

function danger(p, game) {
  let best = NEAR * NEAR, dx = 0, dy = 0, found = false;
  for (const b of game.bullets) {
    const x = b.x - p.x, y = b.y - p.y, d = x * x + y * y;
    if (d >= best) continue;
    best = d;
    dx = x;
    dy = y;
    found = true;
  }
  if (!found) {
    best = FAR * FAR;
    for (const e of game.enemies) {
      if (e.dead || e.hidden) continue;
      const x = e.x - p.x, y = e.y - p.y, d = x * x + y * y;
      if (d >= best) continue;
      best = d;
      dx = x;
      dy = y;
      found = true;
    }
  }
  if (!found) return 'head.n';
  if (dy > BEHIND) return dx < 0 ? 'head.bl' : 'head.br';
  return dx < -ASIDE ? 'head.l' : dx > ASIDE ? 'head.r' : 'head.n';
}

export function sense(p, view) {
  const { dt, time, fx } = view;
  if (rig.ship !== p.shipId || time < rig.time || time - rig.time > 0.5) Object.assign(rig, FRESH, { ship: p.shipId, bank: p.bank || 0 });
  rig.time = time;
  if (!(dt > 0)) return rig;
  const bank = p.bank || 0, speed = Math.hypot(p.vx, p.vy);
  rig.spin += ((bank - rig.bank) / dt - rig.spin) * Math.min(1, dt * 20);
  rig.bank = bank;
  if (Math.abs(rig.spin) > SNAP) rig.turn = TRAIL;
  rig.turn = Math.max(0, rig.turn - dt);
  if (speed < STILL && rig.fast < 0.1 && rig.brake <= 0) rig.brake = BRAKE;
  rig.brake = speed < STILL ? Math.max(0, rig.brake - dt) : 0;
  rig.fast = speed > FAST ? 0 : rig.fast + dt;
  rig.calm = speed < STILL ? rig.calm + dt : 0;
  rig.bob = rig.calm > REST && !view.reduced ? Math.floor((rig.calm - REST) / BREATH) & 1 : 0;
  rig.fired = p.firePulse > rig.pulse + 0.2;
  rig.pulse = p.firePulse;
  rig.idle = rig.fired ? 0 : rig.idle + dt;
  if (rig.fired) {
    rig.side ^= 1;
    rig.coil = 0;
  }
  rig.quit = rig.idle >= PAUSE && rig.burst > LONG;
  if (rig.quit) rig.heat = 0;
  rig.coil += dt;
  rig.racks += dt;
  rig.heat += dt;
  rig.doors = Math.max(0, rig.doors - dt);
  rig.burst = rig.idle < PAUSE ? rig.burst + dt : 0;
  if ((rig.looked -= dt) <= 0) {
    rig.looked = LOOK;
    rig.gaze = danger(p, view.game);
  }
  rig.glint += dt;
  if ((rig.shine -= dt) <= 0) {
    rig.shine = fx.random(4, 8);
    rig.glint = 0;
  }
  rig.lost = Math.max(0, Math.min(3, p.maxHp - p.hp));
  rig.spark += dt;
  if (rig.lost > 1 && (rig.flick -= dt) <= 0) {
    rig.flick = fx.random(0.3, rig.lost > 2 ? 0.9 : 1.7);
    rig.spark = 0;
  }
  return rig;
}

export const leads = name => (name.endsWith('_l') ? rig.side === 0 : rig.side === 1) === name.startsWith('gun');

function loose(p, view, craft, parts, frame, x, y) {
  const { fx, dt } = view, air = !view.sector.airless, [wx, wy] = craft.point('wound', frame) || [0, 0];
  if (rig.fired && craft.points.case_l) {
    const side = rig.side ? 1 : -1, [cx, cy] = craft.point(side < 0 ? 'case_l' : 'case_r', frame);
    fx.particle(x + cx, y + cy, side * fx.random(50, 90) + p.vx * 0.2, fx.random(30, 70), fx.random(0.28, 0.4), BRASS, { drag: 2, fall: 160 });
  }
  if (rig.quit && air && !view.reduced && !parts.tags['heat.hot'])
    for (const name of SMOKERS) {
      if (!craft.points[name]) continue;
      const [gx, gy] = craft.point(name, frame);
      fx.play(KIT, gx, gy - 1, { tag: 'smoke', vy: -5, vx: fx.random(-3, 3), layer: 'hero', follow: p, delay: fx.random(0.06) });
    }
  if (rig.spark === 0) fx.burst(x + wx, y + wy, 2, 60, 0.3, SPARK, { drag: 2, fall: 90 });
  if (rig.lost > 2 && air && (rig.puff -= dt) <= 0) {
    rig.puff = 0.16;
    fx.play(KIT, x + wx + fx.random(-1, 1), y + wy + 2, { tag: 'wisp', vy: 62, vx: fx.random(-4, 4), layer: 'hero' });
  }
  const tips = rig.tips;
  for (let k = 0; k < 2; k++) {
    const [tx, ty] = craft.point(k ? 'tip_r' : 'tip_l', frame) || [0, 0], nx = x + tx, ny = y + ty;
    if (rig.turn > 0 && air && !view.reduced && tips[k * 2 + 1] > 0)
      for (let i = 1; i <= 3; i++)
        fx.particle(tips[k * 2] + ((nx - tips[k * 2]) * i) / 3, tips[k * 2 + 1] + ((ny - tips[k * 2 + 1]) * i) / 3, 0, 26, 0.12 + 0.05 * i, VAPOUR, { drag: 0 });
    tips[k * 2] = nx;
    tips[k * 2 + 1] = ny;
  }
}

let shade = WHITE;

function show(hero, parts, bank, x, y, flash, rest, state) {
  const tag = (state && parts.tags[state]) || parts.tags[rest];
  if (!tag) return;
  hero.sprite(parts, tag[0] + bank, x, y, LIT, shade, flash);
  hero.frame(parts, parts.glow[tag[0] + bank], x, y);
}

export function airframe(p, view, craft, frame, x, y, flash) {
  const { hero } = view, parts = PARTS[p.shipId], bank = frame - craft.tags.bank[0];
  shade = view.dusk || WHITE;
  if (p.roll > 0 || !parts.tags.bare) {
    hero.sprite(craft, frame, x, y, LIT, shade, flash);
    hero.frame(craft, craft.glow[frame], x, y);
    rig.tips[1] = rig.tips[3] = 0;
    return;
  }
  const roll = rig.spin > ROLLING ? 1 : rig.spin < -ROLLING ? -1 : 0, sink = p.vy > CLIMB, kicked = p.firePulse > RECOIL, wide = p.shipId === 'kestrel' && p.level > 4, stowed = rig.heat < STOW && !!parts.tags['rack_l.load'];
  const stop = rig.brake > 0 || sink;
  hero.sprite(parts, bank, x, y, LIT, shade, flash);
  show(hero, parts, bank, x, y, flash, 'hurt', HURT[rig.lost]);
  show(hero, parts, bank, x, y, flash, 'ail_l', roll > 0 || (sink && !roll) ? 'ail_l.dn' : roll < 0 ? 'ail_l.up' : null);
  show(hero, parts, bank, x, y, flash, 'ail_r', roll < 0 || (sink && !roll) ? 'ail_r.dn' : roll > 0 ? 'ail_r.up' : null);
  show(hero, parts, bank, x, y, flash, 'elev', p.vy < -CLIMB ? 'elev.up' : sink ? 'elev.dn' : null);
  show(hero, parts, bank, x, y, flash, 'fins', stop && parts.tags['fins.brake'] ? 'fins.brake' : p.vx < -SLIDE ? 'fins.l' : p.vx > SLIDE ? 'fins.r' : null);
  show(hero, parts, bank, x, y, flash, 'flaps', stop ? 'flaps.brake' : null);
  show(hero, parts, bank, x, y, flash, 'gun_l', stowed || (kicked && rig.side === 0) ? 'gun_l.back' : null);
  show(hero, parts, bank, x, y, flash, 'gun_r', stowed || (kicked && rig.side === 1) ? 'gun_r.back' : null);
  show(hero, parts, bank, x, y, flash, 'guns', kicked ? (rig.side ? 'guns.r' : 'guns.l') : null);
  show(hero, parts, bank, x, y, flash, 'wing_l', kicked && wide && rig.side === 1 ? 'wing_l.back' : null);
  show(hero, parts, bank, x, y, flash, 'wing_r', kicked && wide && rig.side === 0 ? 'wing_r.back' : null);
  show(hero, parts, bank, x, y, flash, 'rack_l', rig.rack ? null : RACK_L[Math.floor(rig.racks / RELOAD)]);
  show(hero, parts, bank, x, y, flash, 'rack_r', rig.rack ? RACK_R[Math.floor(rig.racks / RELOAD)] : null);
  show(hero, parts, bank, x, y, flash, 'doors', rig.doors > 0 ? 'doors.open' : null);
  show(hero, parts, bank, x, y, flash, 'coil', COIL[Math.floor(rig.coil / CHARGE)] || (p.focus ? 'coil.hold' : null));
  show(hero, parts, bank, x, y, flash, 'heat', HEAT[Math.floor(rig.heat / COOL)]);
  show(hero, parts, bank, x, y, flash, 'pipes', p.vy < -CLIMB ? 'pipes.burn' : null);
  show(hero, parts, bank, x, y, flash, 'head', rig.gaze);
  if (!view.reduced) show(hero, parts, bank, x, y, flash, 'glint', GLINT[Math.floor(rig.glint / SWEEP)]);
  if (rig.lost > 1) show(hero, parts, bank, x, y, flash, 'spark', SPARKS[Math.floor(rig.spark / FLICK)]);
  hero.frame(craft, craft.glow[frame], x, y);
  loose(p, view, craft, parts, frame, x, y);
}

effect('playerHit', () => {
  rig.flick = 0;
});

effect('missileLaunch', () => {
  rig.racks = 0;
  rig.rack ^= 1;
});

effect('torpedoLaunch', e => {
  if (e.value !== 'enemy') rig.doors = DOORS;
});
