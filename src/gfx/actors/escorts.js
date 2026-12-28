import { art } from '../core/atlas.js';
import { FLIP, LIT, WHITE, rgba, struck } from '../core/batch.js';
import { ESCORT_FALL } from '../../sim/escorts.js';
import { effect } from '../registry.js';
import { blast, debris, flotsam, smoulder, splash, wet } from '../fx/combat.js';
import { FIRE, SMOKE, SPARK } from '../fx/effects.js';

const kit = name => ({ craft: art('aircraft/' + name), fall: art('aircraft/' + name + '_fall') });
const CRAFTS = { kestrel: kit('escort'), manta: kit('escort_manta'), wraith: kit('escort_wraith') };
const TRAIL = art('fx/escort_flame'), BURNING = art('fx/escort_fire'), CHUTE = art('fx/parachute'), STUN = art('fx/stun_arc'), BREACH = art('fx/shell_small');
const BLINK = rgba(255, 255, 255, 150), BLOW = struck(1);
const STATES = [null, 'burn', 'chip', 'bank'], LIFT = 18, LEAN = 360, FLASH = 0.1, STRUCK_FOR = 1.6;
const GREET = [0.55, 1.25], SALUTE = 0.62, SALUTE_AFTER = 1.1, SALUTE_GAP = 0.13;
const { peels: PEELS, sinks: FALLS, drifts: ADRIFT } = ESCORT_FALL, FLINCH = 0.7, HANGS = 1.9, BAILS = 0.4, FLOATS = 9;
const crew = { since: -1, shaken: 0, missed: 0, at: -1, seen: [] };

function turned(sprite, k, left) {
  const [from, to] = sprite.tag('roll'), n = to - from + 1, turn = Math.floor(k * n) % n;
  return from + (left && turn ? n - turn : turn);
}

function pose(sprite, slot, i, p) {
  if (p.roll > 0) return turned(sprite, 1 - p.roll / (p.rollTime || 0.25), p.rollX < 0);
  const k = (crew.since - SALUTE_AFTER - slot.rank * SALUTE_GAP) / SALUTE;
  if (crew.since >= 0 && k >= 0 && k < 1 && slot.hp > 1) return turned(sprite, k, slot.side < 0 || (!slot.side && i % 2 > 0));
  const [from, to] = sprite.tag(STATES[slot.hp]), half = (to - from) / 2, waggle = slot.age > GREET[0] && slot.age < GREET[1] ? Math.sin((slot.age - GREET[0]) * 18) : 0;
  return from + Math.round(half + Math.max(-1, Math.min(1, slot.vx / LEAN + waggle)) * half);
}

function idle(slot, i, time, focus) {
  if (slot.hp < 2) return [Math.round(Math.sin(time * 23 + i) * 0.9), Math.round(Math.sin(time * 7 + i * 2))];
  if (crew.shaken > 0) return [Math.round(Math.sin(time * 34 + i * 2) * 2 * crew.shaken), Math.round(2 * crew.shaken)];
  if (focus) return [0, 0];
  return [Math.round(Math.sin(time * 1.1 + i * 2.3) * 0.8), Math.round(Math.sin(time * 0.8 + i * 1.7) * 1.2)];
}

function suffer(view, slot, x, y, i) {
  const { fx, dt, time, hero, light, reduced } = view, rate = slot.hp < 2 ? 30 : 18;
  if (fx.random() < dt * rate) fx.particle(x + fx.random(-1, 1), y + 3, fx.random(-6, 8), fx.random(34, 58), fx.random(0.35, 0.7), SMOKE, { size: fx.random() < 0.6 ? 2 : 1, drag: 0.8 });
  if (slot.hp > 1) return;
  hero.whole(BURNING, BURNING.at(time + i * 0.11), x, y);
  light.add(x, y + 7, 13, '#ff8a3c', reduced ? 0.2 : 0.18 + 0.08 * Math.sin(time * 27 + i));
}

export function drawEscorts(p, view, x, y, blink) {
  const { hero, sea, sky, time, dt, sector } = view, { craft } = CRAFTS[p.shipId], dead = p.empTime > 0;
  if (crew.since >= 0 && (crew.since += dt) > 3) crew.since = -1;
  crew.shaken = Math.max(0, crew.shaken - dt / FLINCH);
  if (p.escorts) {
    crew.seen.length = p.escorts;
    crew.at = time;
  }
  for (const [i, slot] of p.escortSlots.entries()) {
    const [dx, dy] = idle(slot, i, time, p.focus), frame = pose(craft, slot, i, p);
    const ex = x + Math.round((slot.x - p.x) / 2) + dx, ey = y + Math.round((slot.y - p.y) / 2) + dy, since = STRUCK_FOR - slot.guard;
    const hit = slot.hp < 3 && slot.mend < STRUCK_FOR && slot.guard > 0;
    const seen = (crew.seen[i] ||= {});
    seen.x = ex;
    seen.y = ey;
    seen.side = slot.side || (i % 2 ? 1 : -1);
    seen.state = STATES[slot.hp];
    if (sector.sea) sea.shadow(craft, frame, ex, ey, LIFT);
    sky?.shadow(craft, frame, ex, ey, LIFT);
    hero.sprite(craft, frame, ex, ey, LIT, WHITE, hit && since < FLASH ? BLOW : blink || (hit && Math.floor(slot.guard * 15) % 2) ? BLINK : 0);
    if (craft.glow[frame]) hero.frame(craft, craft.glow[frame], ex, ey);
    if (dead) {
      const beat = Math.floor(time * 14) + i * 5;
      if (beat % 4 !== 3) hero.sprite(STUN, ((beat >> 2) + beat) % 4, ex, ey + (beat % 3) - 1, beat & 2 ? FLIP : 0);
    } else if (slot.hp > 1 || Math.sin(time * 31 + i) > -0.2) {
      const [nx, ny] = craft.point('nozzle', frame);
      hero.whole(TRAIL, TRAIL.at(time + i * 0.07), ex + nx, ey + ny);
    }
    if (slot.hp < 3) {
      const [wx, wy] = craft.point('wound', frame);
      suffer(view, slot, ex + wx, ey + wy, i);
    }
  }
}

function dinghy(view, x, y) {
  view.fx.wreck({
    x,
    y,
    sea: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), at = v.sea.bob(w.x, w.y, 0.6);
      if (w.age < 1.2) v.sea.surface.sprite(CHUTE, CHUTE.at(w.age, 'spent'), px - 7, py + 3, 0);
      v.sea.surface.sprite(CHUTE, CHUTE.at(w.age, 'raft'), px, py + at.y, 0);
      return w.age < FLOATS;
    },
  });
}

export function bailOut(view, x, y, side) {
  view.fx.wreck({
    x,
    y,
    age: -BAILS,
    side,
    draw(w, v) {
      if (w.age < 0) return true;
      const k = Math.min(1, w.age / HANGS), opened = CHUTE.seconds('open');
      w.x += w.side * 12 * (1 - k) * v.dt + v.drift * k;
      w.y += (12 + 10 * k) * v.dt + v.slide * k * 0.6;
      const px = Math.round(w.x), py = Math.round(w.y), frame = w.age < opened ? CHUTE.at(w.age, 'open') : CHUTE.at(w.age - opened, 'sway');
      v.sea.shadow(CHUTE, frame, px, py, Math.round(16 * (1 - k)) + 2);
      v.low.sprite(CHUTE, frame, px, py, LIT);
      if (k < 1) return py < 480;
      if (!wet(v, px, py + 6)) return false;
      splash(v, px, py + 6, 0);
      dinghy(v, px, py + 6);
      return false;
    },
  });
}

function burst(view, x, y, side) {
  if (view.sector.airless) view.fx.play(BREACH, x, y, { tag: 'burst' });
  else blast(view, x, y, 1);
  view.light.flash(x, y, 90, '#ffd9a8', 0.4, 1.3);
  view.camera.kick(side, 1, 3);
  debris(view, x, y, 3, 85);
}

function goDown(view, sprite, x, y, side) {
  const airless = !!view.sector.airless, tag = airless ? 'tumble' : side < 0 ? 'left' : 'right', [from, to] = sprite.tag(tag), lasts = airless ? ADRIFT : FALLS;
  view.fx.wreck({
    x,
    y,
    vx: side * 84,
    vy: -18,
    draw(w, v) {
      if (w.age >= PEELS && !w.burst) {
        w.burst = true;
        w.vx = side * 30;
        burst(v, Math.round(w.x), Math.round(w.y), side);
      }
      const { dt, fx } = v, k = Math.min(1, w.age / lasts), n = to - from + 1;
      w.vx += side * (airless ? 6 : 34) * dt;
      w.vy += (airless ? 14 : 46) * dt;
      w.x += w.vx * dt + (airless ? 0 : v.drift * k);
      w.y += w.vy * dt + (airless ? 0 : v.slide * k);
      const step = airless ? Math.floor(w.age * 9) % n : Math.min(n - 1, Math.floor(k * n)), frame = from + (airless && side < 0 ? n - 1 - step : step);
      const px = Math.round(w.x), py = Math.round(w.y), lift = Math.round(LIFT * (1 - k)), [wx, wy] = sprite.point('wound', frame), dim = Math.round(k * 3) / 3;
      if (v.sector.sea) v.sea.shadow(sprite, frame, px, py, lift);
      if (v.sky) {
        v.sky.shadow(sprite, frame, px, py, lift);
        v.sky.sink(sprite, frame, px, py, k * k * 0.9);
      }
      (w.burst ? v.low : v.hero).sprite(sprite, frame, px, py, LIT, airless ? WHITE : rgba(255 - 50 * dim, 255 - 60 * dim, 255 - 56 * dim), w.age < FLASH ? BLOW : 0);
      fx.particle(px + wx, py + wy, fx.random(-8, 8), fx.random(-16, 4), 0.26, FIRE, { size: 2 });
      if (!airless && fx.random() < dt * 26) fx.particle(px + wx, py + wy, fx.random(-7, 7), fx.random(-22, -6), fx.random(0.5, 0.9), SMOKE, { size: 2, drag: 1 });
      if (!airless && fx.random() < dt * 6) smoulder(v, px + wx, py + wy);
      if (py > 470) return false;
      if (k < 1) return true;
      if (airless) blast(v, px, py, 0);
      else if (v.sky) v.sky.burst(px, py, 1);
      else if (wet(v, px, py)) {
        splash(v, px, py, 1);
        flotsam(v, px, py, 2, 8);
      } else blast(v, px, py, 0, true);
      return false;
    },
  });
}

function breakAway(view, sprite, x, y, side, state) {
  const [from, to] = sprite.tag(state);
  view.fx.wreck({
    x,
    y,
    vx: side * 40,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), frame = side < 0 ? from : to, [nx, ny] = sprite.point('nozzle', frame);
      w.vx += side * 420 * v.dt;
      w.x += w.vx * v.dt;
      w.y += (w.age < 0.25 ? 50 : -30) * v.dt;
      if (v.sector.sea) v.sea.shadow(sprite, frame, px, py, LIFT);
      v.sky?.shadow(sprite, frame, px, py, LIFT);
      v.hero.sprite(sprite, frame, px, py, LIT);
      v.hero.whole(TRAIL, TRAIL.at(w.age), px + nx, py + ny);
      return px > -20 && px < 290;
    },
  });
}

effect('escortHit', (e, view, x, y) => {
  const { fx } = view;
  fx.burst(x, y, 5, 90, 0.26, SPARK, { drag: 2.4 });
  debris(view, x, y, 1, 70);
});
effect('escortDown', (e, view, x, y) => {
  const { fx, game } = view, side = e.side || (e.slot % 2 ? 1 : -1);
  crew.shaken = 1;
  fx.burst(x, y, 9, 110, 0.4, SPARK, { drag: 2 });
  view.light.flash(x, y, 40, '#ffffff', 0.12, 1.2);
  goDown(view, CRAFTS[game.player.shipId].fall, x, y, side);
  crew.missed++;
  if (view.sector.sea && (crew.missed % 3 === 1 || fx.random() < 0.2)) bailOut(view, x - side * 3, y - 4, side);
});
effect('arsenalScatter', (e, view) => {
  const { craft } = CRAFTS[view.game.player.shipId];
  if (Math.abs(view.time - crew.at) > 0.2) return;
  for (const { x, y, side, state } of crew.seen) breakAway(view, craft, x, y, side, state);
});
effect('bossDown', () => {
  crew.since = 0;
});
