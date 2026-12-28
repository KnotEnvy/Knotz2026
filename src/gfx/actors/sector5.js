import { art } from '../core/atlas.js';
import { LIT, rgba } from '../core/batch.js';
import { blast, lid } from '../fx/combat.js';
import { bailOut } from '../fx/survivors.js';
import { actor, actorFor, death, deathFor, effect } from '../registry.js';
import { fly, hot, lost, mounted, put, watch } from './common.js';
import { aircrew, gunner, works } from './fittings.js';
import { charge, exhaust, flight, leaning, wound } from './life.js';

const BOMBER = { dive: art('enemies/box_bomber'), climb: art('enemies/box_bomber_north') };
const BOMBERS = { 6: { climb: art('enemies/mirror_box_bomber_north') } };
const GUNNERS = { 6: art('enemies/mirror_tail_gunner') }, GUNNER = art('enemies/tail_gunner');
const ACES = { 6: art('enemies/mirror_sky_ace') }, SKY_ACE = art('enemies/sky_ace');
const DRONE = art('enemies/drone');
const FOUNDRY = { small: art('enemies/foundry_small'), large: art('enemies/foundry_large') };
const BAY = art('enemies/foundry_bay');
const BATTERY = art('enemies/foundry_turret');
const PUFF = art('fx/smoke');
const ACE_ROLL = 0.42, SALUTE = [0.36, 0.72], BEAT = 0.12, LIFT = 28, CREW = 4, DUSK = [48, 40, 84], FALLS = 2.8, WATCH = { large: [0, -36], small: [24, -22] };

const smoke = (view, x, y, speed = 0.7) => view.fx.play(PUFF, x, y, { layer: 'air', vx: view.fx.random(-4, 8), vy: view.fx.random(-26, -14), speed });

actor('boxBomber', (e, view) => {
  const fleet = BOMBERS[view.game.stage] || BOMBER, turret = GUNNERS[view.game.stage] || GUNNER;
  const sprite = e.climb ? fleet.climb : fleet.dive, worn = e.hp < e.maxHp * 0.5;
  const at = fly(sprite, sprite.at(e.age, worn ? 'damaged' : 'level'), e, view, { lift: 22 });
  aircrew(view, sprite, e, at.x, at.y);
  for (const { x, y } of lost(e, at, view.game)) put(view.air, turret, turret.tag('stump')[0], x, y);
  if (worn && view.fx.random() < view.dt * 7) smoke(view, at.x + view.fx.random(-20, 20), at.y, 1);
});

actor('tailGunner', (e, view) => {
  const at = mounted(e, view), turret = GUNNERS[view.game.stage] || GUNNER;
  const frame = turret.dir(e.aim + Math.PI / 2);
  put(view.air, turret, frame, at.x, at.y, hot(e));
  gunner(view, e, at.x, at.y);
  charge(view, turret, frame, e, at.x, at.y, e.round || 'red');
});

death('tailGunner', (e, view, x, y) => {
  const turret = GUNNERS[view.game.stage] || GUNNER;
  blast(view, x, y, 0, false, 'steel');
  if (!view.sector.airless) lid(view, turret, x, y, e.side || 1);
});

actor('skyAce', (e, view) => {
  const sprite = ACES[view.game.stage] || SKY_ACE, angle = Math.PI + e.angle, state = flight(e, view, angle), way = sprite.dir(angle),
    rolling = e.dodge > 0, lead = e.fireAt - e.age;
  let frame = lead > SALUTE[0] && lead < SALUTE[1] ? sprite.dir(angle, Math.floor(lead / BEAT) & 1 ? 'left' : 'right') : leaning(sprite, angle, state);
  if (rolling) {
    const [from, to] = sprite.tag('roll'), step = Math.min(to - from, Math.floor((1 - e.dodge / ACE_ROLL) * (to - from + 1)));
    frame = e.dodgeDir > 0 ? to - step : from + step;
  }
  const at = fly(sprite, frame, e, view, {
    lift: 15,
    under: (x, y) => rolling || exhaust(view, sprite, frame, x, y, way, state.power, e.id),
  });
  if (rolling) return;
  wound(view, e, at.x, at.y, angle, 5, state);
  charge(view, sprite, frame, e, at.x, at.y, 'cyan');
});

actor('drone', (e, view) => {
  const frame = DRONE.at(e.age, 'spin'), at = fly(DRONE, frame, e, view);
  if (!e.dive && !e.fired) charge(view, DRONE, frame, e, at.x, at.y - 1, 'rose');
});

actor('foundry', (e, view) => {
  const sprite = FOUNDRY[e.foundryClass], worn = e.hp < e.maxHp * 0.5;
  const frame = sprite.at(e.age, worn ? 'damaged' : 'level');
  const at = fly(sprite, frame, e, view, { lift: 28 }), [wx, wy] = WATCH[e.foundryClass];
  watch(view, at.x + wx, at.y + wy, { seed: e.id, large: true });
  view.mounts.get(e.id).foundry = true;
  works(view, sprite, e.foundryClass, e, at.x, at.y);
  for (const { type, x, y } of lost(e, at, view.game)) {
    const [mount, tag] = type === 'foundryBay' ? [BAY, 'destroyed'] : [BATTERY, 'stump'];
    put(view.air, mount, mount.tag(tag)[0], x, y);
  }
  for (let n = 0; sprite.points['stack_' + n]; n++) {
    const [dx, dy] = sprite.point('stack_' + n, frame);
    if (view.fx.random() < view.dt * (worn ? 5 : 2.4)) smoke(view, at.x + dx, at.y + dy - 4);
  }
  if (worn && view.fx.random() < view.dt * 8)
    smoke(view, at.x + view.fx.random(-0.35, 0.35) * sprite.w, at.y + view.fx.random(-0.2, 0.25) * sprite.h, 1);
});

function hatch(open) {
  if (open <= 0.02) return BAY.tag('closed')[0];
  const [from, to] = BAY.tag('opening');
  return open >= 1 ? BAY.tag('open')[0] : from + Math.floor(open * (to - from + 1));
}

actor('foundryBay', (e, view) => {
  const at = mounted(e, view);
  put(view.air, BAY, hatch(e.open), at.x, at.y, hot(e));
  if (e.open > 0.1) view.light.add(at.x, at.y, 22, '#ff8a3a', e.open * 0.35);
});

const deckTurret = actorFor('hullTurret');
actor('hullTurret', (e, view) => {
  if (!view.mounts.get(e.parentId)?.foundry) return deckTurret(e, view);
  const at = mounted(e, view);
  put(view.air, BATTERY, BATTERY.dir(e.aim + Math.PI / 2), at.x, at.y, hot(e));
});

const deckGun = deathFor('hullTurret');
death('hullTurret', (e, view, x, y) => {
  if (!view.sky) return deckGun(e, view, x, y);
  blast(view, x, y, 0, false, 'steel');
  lid(view, BATTERY, x, y, e.side || 1);
});

function founder(view, sprite, frame, x, y) {
  const cut = sprite.frames[frame], out = cut.ox + cut.w / 2 - sprite.px, down = cut.oy + cut.h / 2 - sprite.py;
  view.fx.wreck({
    x,
    y,
    vx: out * 0.3 + view.fx.random(-6, 6),
    vy: 6 + down * 0.3,
    draw(w, v) {
      if (w.age >= FALLS) return false;
      const fall = w.age / FALLS, lift = LIFT * (1 - fall * fall), sunk = Math.max(0, (w.age - 1.3) / (FALLS - 1.3)),
        dim = Math.min(1, Math.round(sunk * 6) / 5);
      w.vy += 22 * v.dt;
      w.x += w.vx * v.dt;
      w.y += w.vy * v.dt;
      const px = Math.round(w.x + (LIFT - lift) * 0.62), py = Math.round(w.y + LIFT - lift);
      const tint = rgba(...DUSK.map(c => 255 - (255 - c) * dim), 255);
      if (v.sky && sunk > 0.4) v.sky.deep.sprite(sprite, frame, px, py, 0, tint);
      else {
        v.sky?.shadow(sprite, frame, px, py, lift);
        v.sky?.sink(sprite, frame, px, py, sunk);
        v.low.sprite(sprite, frame, px, py, LIT, tint);
        v.low.frame(sprite, sprite.glow[frame], px, py);
      }
      if (sunk < 0.5 && v.fx.random() < v.dt * 7) smoke(v, px + out + v.fx.random(-8, 8), py + down + v.fx.random(-6, 6));
      if (!w.struck && sunk > 0.3) {
        w.struck = true;
        v.sky?.burst(px + out, py + down, 1);
      }
      return true;
    },
  });
}

effect('foundryDown', (e, view, x, y) => {
  const sprite = FOUNDRY[e.value] || FOUNDRY.small, [from, to] = sprite.tag('wreck');
  for (let frame = from; frame <= to; frame++) founder(view, sprite, frame, x, y);
  for (let i = 0; i < CREW; i++)
    bailOut(view, x + view.fx.random(-0.3, 0.3) * sprite.w, y + view.fx.random(-0.2, 0.2) * sprite.h, view.fx.random(-40, 40), 10, i % 2 ? 'fist' : 'wave', 0.3 + i * 0.45);
  for (let i = 0; i < 7; i++)
    view.fx.after(0.12 + i * 0.17, v =>
      blast(v, x + v.fx.random(-0.42, 0.42) * sprite.w, y + v.fx.random(-0.3, 0.4) * sprite.h + i * 4, i % 3 === 1 ? 1 : 0),
    );
});
