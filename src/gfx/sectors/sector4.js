import { art, layout } from '../core/atlas.js';
import { LIT } from '../core/batch.js';
import { FOAM } from '../fx/effects.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';

const STAGE = layout('world/sector4');
const FLAMES = [art('world/sea_fire'), art('world/sea_fire_small')];
const PALL = art('world/pall');
const sea = states.typhoon, { mountain } = sea;
const FIELD = 620;
const LADEN = 118;
const EMBER = '#e2582a';
const WEATHER = [
  { at: 0, height: .7, breaks: .92, rain: .35, fall: .18 },
  { at: 700, height: .8, breaks: .86, rain: .55, fall: .3 },
  { at: 1700, height: 1, breaks: .76, rain: .8, fall: .45 },
  { at: 2200, height: 1.45, breaks: .6, rain: 1, fall: .7 },
  { at: 2950, height: 1.2, breaks: .74, rain: .7, fall: .4 },
  { at: 3700, height: 1.25, breaks: .68, rain: .9, fall: .55 },
  { at: 4300, height: 1.05, breaks: .78, rain: .2, fall: .12 },
  { at: 4640, height: 1.15, breaks: .74, rain: .3, fall: .2 },
  { at: 5000, height: 1.5, breaks: .58, rain: 1, fall: .8 },
  { at: 5500, height: 1.2, breaks: .72, rain: .9, fall: .6 },
];
const BREAK = [3900, 4240, 4640, 5020], GLOOM = [.66, .76, .8], COPPER = [.92, .8, .62], ambient = [...GLOOM];
const wrap = (v, n) => ((v % n) + n) % n;
let split = null;

function weather(scroll) {
  const next = WEATHER.findIndex(w => w.at > scroll), b = WEATHER[next < 0 ? WEATHER.length - 1 : next], a = next > 0 ? WEATHER[next - 1] : b;
  const k = b === a ? 0 : (scroll - a.at) / (b.at - a.at), mix = key => a[key] + (b[key] - a[key]) * k;
  mountain.height = mix('height');
  mountain.breaks = mix('breaks');
  sea.rain[0] = mix('rain');
  sea.rain[3] = mix('fall');
  const open = Math.max(0, Math.min(1, (scroll - BREAK[0]) / (BREAK[1] - BREAK[0]), (BREAK[3] - scroll) / (BREAK[3] - BREAK[2])));
  GLOOM.forEach((v, i) => { ambient[i] = v + (COPPER[i] - v) * open; });
  return open;
}

function spindrift(view) {
  const { fx, sea: water, dt, scroll, across } = view, tries = Math.min(40, dt * 1500 * fx.thin);
  for (let i = 0; i < tries; i++) {
    const x = fx.random(270), y = fx.random(450);
    if (water.ridge(x + 8 + across, y - scroll) > .97) fx.particle(x, y, fx.random(8, 30), fx.random(10, 52), fx.random(.3, .8), FOAM, { drag: .6, sea: true });
  }
}

function smoke(view, x, y, rate) {
  const { fx, dt } = view;
  if (fx.random() < dt * rate) fx.play(PALL, x + fx.random(2, 12), y, { layer: 'low', sea: true, vx: fx.random(14, 30), vy: fx.random(12, 26), speed: fx.random(.5, .8), tag: fx.random() < .5 ? 'a' : 'b' });
}

function flame(view, x, y, i, small = false) {
  const sprite = FLAMES[small ? 1 : 0], { time } = view;
  view.sea.glow.frame(sprite, sprite.glow[sprite.at(time * (.9 + i % 3 * .1) + i * .37)], x, y - Math.round(sprite.h * .3));
}

const OWN = {
  convoy(view, e, x, y) {
    const { sea: water, light, flow } = view, at = water.vessel(e.sprite, e.sprite.at(view.time * .7 + e.x), x, y, { vx: flow.across, vy: -(e.vy || 0) - 14, wash: .9, reach: .35, awash: e.sprite.h > 230 ? LADEN : 0 });
    y += at.y;
    const bow = y - (e.sprite.h >> 1) + 10;
    if (view.dt && bow > -20 && bow < 440 && water.ridge(x + 8 + view.across, bow - 10 - view.scroll) > .8 && view.fx.random() < view.dt * 5) view.fx.breaker(x + view.fx.random(-12, 12), bow);
    if (e.tow) for (let k = 0; k < 6; k++) water.under.rect(x, y - (e.sprite.h >> 1) - k * 3, 1, 2, 0xff40382c);
    if (!e.ablaze) return;
    light.add(x, y, 110, EMBER, .4 + .06 * Math.sin(view.time * 11 + e.x));
    e.ablaze.forEach(([dx, dy], i) => { flame(view, x + dx, y + dy, i, i > 0); smoke(view, x + dx, y + dy - 12, 2.4); });
  },
  lightship(view, e, x, y) {
    const { sea: water, light, time } = view, at = water.vessel(e.sprite, e.sprite.at(time), x, y, { vx: 0, vy: -6, wash: 1, reach: .6 }), turn = time * .8;
    for (let k = 1; k < 9; k++) light.add(x + Math.cos(turn) * k * 22, y - 8 + Math.sin(turn) * k * 22, 22 + k * 9, '#e6ecc8', .25 - k * .016);
    light.add(x, y - 22 + at.y, 30, '#ffe2a0', .34);
  },
  adrift(view, e, x, y) { view.sea.vessel(e.sprite, e.sprite.at(view.time * 1.2 + e.x), x, y, { vx: view.flow.across, vy: -7, wash: .8, wake: .5, reach: .9 }); },
  fire(view, e, x, y) {
    const { sea: water, light, dt, time } = view;
    for (let i = 0; i < 2; i++) water.splat(x + view.fx.random(-1.2, 1.2) * e.reach, y + view.fx.random(-.7, 1.1) * e.reach, view.fx.random(6, 20), view.fx.random(4, 11), { oil: dt * 5 });
    light.add(x, y, e.reach * 3, EMBER, .36 + .05 * Math.sin(time * 9 + e.x));
    for (let i = 0; i < e.count; i++) {
      const a = i * 2.4 + e.x, r = e.reach * .8 * Math.sqrt(i / e.count), fx = Math.round(x + Math.cos(a) * r), fy = Math.round(y + Math.sin(a) * r * .7);
      flame(view, fx, fy + water.bob(fx, fy).y, i + e.x, i > 0);
      smoke(view, fx, fy - 14, 1.2);
    }
  },
  spout(view, e, x, y) {
    const { sea: water, low, dt, time } = view;
    water.splat(x + 3, y, 30, 17, { ring: 7, foam: dt * 1.4, air: dt * 5 });
    low.sprite(e.sprite, e.sprite.at(time), x, y - 74, LIT);
  },
};
const BLOW = 6.5;
OWN.whale = (view, e, x, y) => {
  const { sea: water, fx, dt, time } = view, beat = (time + e.x * .13) % BLOW;
  water.under.sprite(e.sprite, e.sprite.at(time + e.x * .3), x, y);
  if (beat < .5) for (let n = 0; n < 2; n++) if (fx.random() < dt * 40) fx.particle(x + 7 + fx.random(-2, 2), y - 32, fx.random(-4, 12), fx.random(-20, -4), fx.random(.5, 1.1), FOAM, { drag: 1.4, sea: true, size: fx.random() < .4 ? 2 : 1 });
  if (beat < 1.4) water.splat(x + 7, y - 28, 8, 6, { foam: dt * 1.6, up: .04 });
};
const last = ['spout'];

sector(4, {
  sea, pace: 60, ambient, lightning: [.75, .88, .92],
  draw(view) {
    split ||= { ground: { ...STAGE, pieces: [], life: STAGE.life.filter(e => !OWN[e.layer]) }, own: STAGE.life.filter(e => OWN[e.layer]).sort((a, b) => last.includes(a.layer) - last.includes(b.layer)) };
    view.sea.daybreak(1 - weather(view.scroll));
    for (const { item, y } of along(STAGE.pieces, 0, view.scroll, piece => piece.sprite.h)) {
      view.sea.ground(item.sprite, 0, item.x - view.across, y);
      surge(view, item.sprite, item.x - view.across, y, 5);
    }
    drawStage(split.ground, view);
    for (const { item, y } of along(split.own, STAGE.loop, view.scroll, () => 150)) {
      const seen = Math.max(0, y + 60) / 60, x = item.x + (item.vx || 0) * seen - view.across;
      OWN[item.layer](view, item, Math.round(view.across ? wrap(x + 170, FIELD) - 170 : x), Math.round(y - (item.vy || 0) * seen));
    }
    spindrift(view);
  },
});
