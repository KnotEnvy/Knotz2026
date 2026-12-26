import { art } from '../core/atlas.js';
import { LIT, WHITE, rgba } from '../core/batch.js';
import { blast } from '../fx/combat.js';
import { actor, actorFor, effect } from '../registry.js';
import { fly, hot, mounted } from './common.js';

const BOMBER = { dive: art('enemies/box_bomber'), climb: art('enemies/box_bomber_north') };
const GUNNER = art('enemies/tail_gunner');
const ACE = art('enemies/sky_ace');
const DRONE = art('enemies/drone');
const FOUNDRY = { small: art('enemies/foundry_small'), large: art('enemies/foundry_large') };
const BAY = art('enemies/foundry_bay');
const BATTERY = art('enemies/foundry_turret');
const PUFF = art('fx/smoke', 'dev/smoke');
const ACE_ROLL = .42, LIFT = 28, DUSK = [48, 40, 84], FALLS = 2.8;

function put(view, sprite, frame, x, y, flash = 0) {
  view.air.sprite(sprite, frame, x, y, LIT, WHITE, flash);
  if (sprite.glow) view.air.frame(sprite, sprite.glow[frame], x, y);
}

const crews = new WeakMap();
function lost(parent, game) {
  let seen = crews.get(parent);
  if (!seen) crews.set(parent, seen = new Map());
  const alive = new Set();
  for (const e of game.enemies) if (e.parentId === parent.id && !e.dead) { seen.set(e.id, e); alive.add(e.id); }
  return [...seen.values()].filter(e => !alive.has(e.id));
}

const smoke = (view, x, y, speed = .7) => view.fx.play(PUFF, x, y, { layer: 'air', vx: view.fx.random(-4, 8), vy: view.fx.random(-26, -14), speed });

actor('boxBomber', (e, view) => {
  const sprite = e.climb ? BOMBER.climb : BOMBER.dive, worn = e.hp < e.maxHp * .5;
  const at = fly(sprite, sprite.at(e.age, worn ? 'damaged' : 'level'), e, view, { lift: 22 });
  for (const gun of lost(e, view.game)) put(view, GUNNER, GUNNER.tag('stump')[0], at.x + Math.round(gun.ox / 2), at.y + Math.round(gun.oy / 2));
  if (worn && view.fx.random() < view.dt * 7) smoke(view, at.x + view.fx.random(-20, 20), at.y, 1);
});

actor('tailGunner', (e, view) => {
  const at = mounted(e, view);
  put(view, GUNNER, GUNNER.dir(e.aim + Math.PI / 2), at.x, at.y, hot(e));
});

actor('skyAce', (e, view) => {
  let frame = ACE.dir(Math.PI + e.angle);
  if (e.dodge > 0) {
    const [from, to] = ACE.tag('roll'), step = Math.min(to - from, Math.floor((1 - e.dodge / ACE_ROLL) * (to - from + 1)));
    frame = e.dodgeDir > 0 ? to - step : from + step;
  }
  fly(ACE, frame, e, view, { lift: 15 });
});

actor('drone', (e, view) => fly(DRONE, DRONE.at(e.age, 'spin'), e, view));

actor('foundry', (e, view) => {
  const sprite = e.large ? FOUNDRY.large : FOUNDRY.small, worn = e.hp < e.maxHp * .5;
  const frame = sprite.at(e.age, worn ? 'damaged' : 'level');
  const at = fly(sprite, frame, e, view, { lift: 28 });
  view.mounts.get(e.id).foundry = true;
  for (const part of lost(e, view.game)) {
    const [mount, tag] = part.type === 'foundryBay' ? [BAY, 'destroyed'] : [BATTERY, 'stump'];
    put(view, mount, mount.tag(tag)[0], at.x + Math.round(part.ox / 2), at.y + Math.round(part.oy / 2));
  }
  for (let n = 0, stack; (stack = sprite.point('stack_' + n, frame)); n++) {
    if (view.fx.random() < view.dt * (worn ? 5 : 2.4)) smoke(view, at.x + stack[0], at.y + stack[1] - 4);
  }
  if (worn && view.fx.random() < view.dt * 8) smoke(view, at.x + view.fx.random(-.35, .35) * sprite.w, at.y + view.fx.random(-.2, .25) * sprite.h, 1);
});

function hatch(open) {
  if (open <= .02) return BAY.tag('closed')[0];
  const [from, to] = BAY.tag('opening');
  return open >= 1 ? BAY.tag('open')[0] : from + Math.floor(open * (to - from + 1));
}

actor('foundryBay', (e, view) => {
  const at = mounted(e, view);
  put(view, BAY, hatch(e.open), at.x, at.y, hot(e));
  if (e.open > .1) view.light.add(at.x, at.y, 22, '#ff8a3a', e.open * .35);
});

const deckTurret = actorFor('hullTurret');
actor('hullTurret', (e, view) => {
  if (!view.mounts.get(e.parentId)?.foundry) return deckTurret(e, view);
  const at = mounted(e, view);
  put(view, BATTERY, BATTERY.dir(e.aim + Math.PI / 2), at.x, at.y, hot(e));
});

function founder(view, sprite, frame, x, y) {
  const cut = sprite.frames[frame], out = cut.ox + cut.w / 2 - sprite.px, down = cut.oy + cut.h / 2 - sprite.py;
  view.fx.wreck({ x, y, vx: out * .3 + view.fx.random(-6, 6), vy: 6 + down * .3, draw(w, v) {
    if (w.age >= FALLS) return false;
    const fall = w.age / FALLS, lift = LIFT * (1 - fall * fall), sunk = Math.max(0, (w.age - 1.3) / (FALLS - 1.3)), dim = Math.min(1, Math.round(sunk * 6) / 5);
    w.vy += 22 * v.dt;
    w.x += w.vx * v.dt;
    w.y += w.vy * v.dt;
    const px = Math.round(w.x + (LIFT - lift) * .62), py = Math.round(w.y + LIFT - lift);
    const tint = rgba(...DUSK.map(c => 255 - (255 - c) * dim), 255);
    if (v.sky && sunk > .4) v.sky.deep.sprite(sprite, frame, px, py, 0, tint);
    else {
      v.sky?.shadow(sprite, frame, px, py, lift);
      v.sky?.sink(sprite, frame, px, py, sunk);
      v.low.sprite(sprite, frame, px, py, LIT, tint);
      if (sprite.glow) v.low.frame(sprite, sprite.glow[frame], px, py);
    }
    if (sunk < .5 && v.fx.random() < v.dt * 7) smoke(v, px + out + v.fx.random(-8, 8), py + down + v.fx.random(-6, 6));
    if (!w.struck && sunk > .3) { w.struck = true; v.sky?.burst(px + out, py + down, 1); }
    return true;
  } });
}

effect('foundryDown', (e, view, x, y) => {
  const sprite = FOUNDRY[e.value] || FOUNDRY.small, [from, to] = sprite.tag('wreck');
  for (let frame = from; frame <= to; frame++) founder(view, sprite, frame, x, y);
  for (let i = 0; i < 7; i++) view.fx.after(.12 + i * .17, v => blast(v, x + v.fx.random(-.42, .42) * sprite.w, y + v.fx.random(-.3, .4) * sprite.h + i * 4, i % 3 === 1 ? 1 : 0));
});
