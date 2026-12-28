import { art } from '../core/atlas.js';
import { LIT } from '../core/batch.js';
import { actor, effect } from '../registry.js';
import { SAND } from '../fx/effects.js';
import { DECK } from '../../sim/takeoff.js';

const SHIP = art('world/homeship'), CREW = art('world/homeship_crew'), GULL = art('world/gull');
const MID = DECK.long / 4, HEADWAY = 28, CLIMB = 0.55;
const RUN = DECK.ready, AWAY = DECK.ready + DECK.run, LENGTH = AWAY + DECK.clear;
const LAMPS = [[46, 145, 26, 0.5], [47, 181, 16, 0.4], [0, 352, 18, 0.3]];
const ageOf = game => game.stageTime + LENGTH, wakes = new WeakSet();

export function aloft(game) {
  if (!game.deck) return 1;
  const k = Math.min(1, Math.max(0, (ageOf(game) - AWAY) / CLIMB));
  return game.deck.state === 'away' ? k * (2 - k) : 0;
}
export const idling = game => !!game.deck && game.deck.state === 'ready';

const once = (tag, t) => {
  const frame = CREW.at(t, tag, false);
  return frame < 0 ? CREW.tag(tag)[1] : frame;
};
const loop = (tag, t) => CREW.at(Math.max(0, t), tag);

function signaller(age) {
  if (age < RUN) return loop('signal_hold', age);
  if (age < RUN + 0.23) return once('signal_drop', age - RUN);
  return age < RUN + 0.75 ? loop('signal_down', age) : loop('signal_after', age);
}

function sailor(age, near) {
  if (age < near - 0.55) return loop('sailor_stand', age);
  return age < near ? loop('sailor_brace', age) : loop('sailor_wave', age - near);
}

function runner(age, put, bare) {
  const late = RUN - 0.05, x = -24 + 50 * Math.min(1, age / late), down = age - late, up = down - 0.75;
  if (down < 0) return put(loop('runner_run', age), x, 204);
  if (bare && down < 1.6) put(loop('cap', down), x - 3 - 5 * down, 208 + 60 * down - 9 * Math.sin(Math.min(1, down / 0.45) * Math.PI));
  if (bare && up > 0) return put(loop('runner_bare', up), x - 4 * up, 204 + 46 * up);
  put(down < 0.75 ? once('runner_dive', down) : loop('runner_sit', down), x + 2, 204);
}

function animal(age, kind, put) {
  if (kind === 'cat') {
    const off = age - AWAY + 0.3;
    if (off < 0) put(loop('cat_sit', age), -12, 104);
    else if (off < 0.5) put(loop('cat_run', off), -14 - off * 70, 104 + off * 10);
    return;
  }
  const off = age - RUN - 0.25, ran = Math.min(Math.max(0, off), 1.2);
  put(off <= 0 ? loop('dog_sit', age) : kind === 'hound' && off < 1.2 ? loop('dog_run', off) : loop('dog_bark', off), 29, 258 - (kind === 'hound' ? ran * 64 : 0));
}

function gull(age, view, x, y, put) {
  const flown = age - RUN - 0.6;
  if (flown < 0) return put(loop('gull_sit', age), 0, 1);
  if (flown > 4) return;
  const gx = Math.round(x - 2 - flown * 58), gy = Math.round(y - MID - 3 - flown * 12 - Math.min(1, flown * 3) * 7), frame = GULL.at(flown, 'nw');
  view.low.sprite(GULL, frame, gx, gy, LIT);
  view.sea.shadow(GULL, frame, gx, gy, Math.round(3 + Math.min(1, flown) * 9));
}

function underWay(sea, x, y) {
  for (let k = 0; k < 7; k++) sea.trail({ outline: SHIP.outline, x, y: y + k * 13, vx: 0, vy: -HEADWAY, power: 4 - k * 0.5 });
}

actor('deck', (deck, view) => {
  const { sea, game, light } = view, x = view.px(deck.x), y = view.px(deck.y), age = ageOf(game), kind = (view.model.sortie || 0) % 4;
  if (!wakes.has(deck)) {
    wakes.add(deck);
    underWay(sea, x, y);
  }
  sea.vessel(SHIP, 0, x, y, { vy: -HEADWAY, reach: 0 });
  const put = (frame, dx, s) => sea.surface.sprite(CREW, frame, Math.round(x + dx), Math.round(y - MID + s));
  for (const [dx, s, wide, power] of LAMPS) light.add(x + dx, y - MID + s, wide, '#ffd9a0', power);
  put(loop('radar', age), 46, 151);
  put(loop('lamp', age), 46, 148);
  put(loop('ensign', age), 0, 356);
  put(age < AWAY - 0.3 ? loop('captain_watch', age) : loop(kind === 3 ? 'captain_wave' : 'captain_salute', age), 34, 129);
  put(age < RUN + 0.3 ? loop('fitter_work', age) : loop('fitter_look', age), 18, 233);
  put(signaller(age), 26, 247);
  put(sailor(age, RUN + 0.74 * DECK.run), -27, 196);
  put(sailor(age, RUN + 0.84 * DECK.run), -28, 170);
  runner(age, put, kind === 1);
  animal(age, kind === 2 ? 'cat' : kind === 0 ? 'hound' : 'dog', put);
  gull(age, view, x, y, put);
});

effect('deckRun', (e, view) => {
  for (let i = 0; i < 26; i++)
    view.fx.after(i * 0.03, v => {
      const p = v.game.player, side = i % 2 ? 5 : -5;
      if (v.game.deck?.state === 'run')
        v.fx.particle(v.px(p.x) + side + v.fx.random(-1, 1), v.px(p.y) + 27, side * v.fx.random(1, 5), v.fx.random(150, 240), v.fx.random(0.16, 0.3), SAND, { size: 2, drag: 2 });
    });
});
effect('deckAway', (e, view) => view.camera.kick(0, 1, 2));
