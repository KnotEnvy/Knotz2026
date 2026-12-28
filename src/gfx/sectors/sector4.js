import { art, layout } from '../core/atlas.js';
import { LIT } from '../core/batch.js';
import { between, wrap } from '../core/math.js';
import { FOAM } from '../fx/effects.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { folk } from './folk.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';
import { bossWarningProgress, interludeProgress } from '../../timeline.js';
import { BOSS_WARNING_LEAD } from '../../sim/constants.js';

const STAGE = layout('world/sector4');
const FLAMES = [art('world/sea_fire'), art('world/sea_fire_small')];
const PALL = art('world/pall');
const sea = states.typhoon, { mountain } = sea;
const FIELD = 620;
const LADEN = 118;
const QUENCH = 0.8;
const EMBER = '#e2582a';
const WEATHER = [
  { at: 0, height: 0.7, breaks: 0.92, fall: 0.18 },
  { at: 700, height: 0.8, breaks: 0.86, fall: 0.3 },
  { at: 1700, height: 1, breaks: 0.76, fall: 0.45 },
  { at: 2200, height: 1.45, breaks: 0.6, fall: 0.7 },
  { at: 2950, height: 1.2, breaks: 0.74, fall: 0.4 },
  { at: 3700, height: 1.25, breaks: 0.68, fall: 0.55 },
  { at: 4300, height: 1.05, breaks: 0.78, fall: 0.12 },
  { at: 4640, height: 1.15, breaks: 0.74, fall: 0.2 },
  { at: 5000, height: 1.5, breaks: 0.58, fall: 0.8 },
  { at: 5500, height: 1.2, breaks: 0.72, fall: 0.6 },
];
const BREAK = [3900, 4240, 4640, 5020], GLOOM = [0.66, 0.76, 0.8], COPPER = [0.92, 0.8, 0.62], ambient = [...GLOOM];
let split = null;

function weather(scroll) {
  const { a, b, k } = between(WEATHER, scroll), mix = key => a[key] + (b[key] - a[key]) * k;
  mountain.height = mix('height');
  mountain.breaks = mix('breaks');
  sea.drawn.rain = mix('fall');
  const open = Math.max(0, Math.min(1, (scroll - BREAK[0]) / (BREAK[1] - BREAK[0]), (BREAK[3] - scroll) / (BREAK[3] - BREAK[2])));
  GLOOM.forEach((v, i) => {
    ambient[i] = v + (COPPER[i] - v) * open;
  });
  return open;
}

function spindrift(view) {
  const { fx, sea: water, dt, scroll, across } = view, tries = Math.min(40, dt * 1500 * fx.thin);
  for (let i = 0; i < tries; i++) {
    const x = fx.random(270), y = fx.random(450);
    if (water.ridge(x + 8 + across, y - scroll) > 0.97)
      fx.particle(x, y, fx.random(8, 30), fx.random(10, 52), fx.random(0.3, 0.8), FOAM, { drag: 0.6, sea: true });
  }
}

function smoke(view, x, y, rate, low = false) {
  const { fx, dt } = view;
  if (fx.random() < dt * rate)
    fx.play(PALL, x + fx.random(2, 12), y, {
      layer: 'low',
      sea: true,
      vx: low ? fx.random(8, 14) : fx.random(14, 30),
      vy: low ? fx.random(5, 10) : fx.random(12, 26),
      speed: low ? fx.random(0.9, 1.2) : fx.random(0.5, 0.8),
      tag: (low ? 'low_' : '') + (fx.random() < 0.5 ? 'a' : 'b'),
    });
}

function burning({ game }) {
  if (game.boss || interludeProgress(game) >= 0) return 0;
  return 1 - Math.min(1, (Math.max(0, bossWarningProgress(game)) * BOSS_WARNING_LEAD) / QUENCH);
}

function flame(view, x, y, i, small = false) {
  const sprite = FLAMES[small ? 1 : 0], { time } = view;
  view.sea.glow.frame(sprite, sprite.glow[sprite.at(time * (0.9 + (i % 3) * 0.1) + i * 0.37)], x, y);
}

const OWN = {
  convoy(view, e, x, y) {
    const { sea: water, light, flow } = view,
      at = water.vessel(e.sprite, e.sprite.at(view.time * 0.7 + e.x), x, y, {
        vx: flow.across,
        vy: -(e.vy || 0) - 14,
        wash: 0.9,
        reach: 0.35,
        awash: e.sprite.h > 230 ? LADEN : 0,
      });
    y += at.y;
    folk(view, e, x, y);
    const bow = y - (e.sprite.h >> 1) + 10;
    if (view.dt && bow > -20 && bow < 440 && water.ridge(x + 8 + view.across, bow - 10 - view.scroll) > 0.8 && view.fx.random() < view.dt * 5)
      view.fx.breaker(x + view.fx.random(-12, 12), bow);
    if (e.tow) for (let k = 0; k < 6; k++) water.under.rect(x, y - (e.sprite.h >> 1) - k * 3, 1, 2, 0xff40382c);
    const left = e.ablaze ? burning(view) : 0;
    if (left <= 0) return;
    light.add(x, y, 110, EMBER, (0.4 + 0.06 * Math.sin(view.time * 11 + e.x)) * left);
    e.ablaze.slice(0, Math.ceil(e.ablaze.length * left)).forEach(([dx, dy], i) => {
      flame(view, x + dx, y + dy, i, i > 0);
      smoke(view, x + dx, y + dy - 12, 1.4);
    });
  },
  lightship(view, e, x, y) {
    const { sea: water, light, time } = view,
      at = water.vessel(e.sprite, e.sprite.at(time), x, y, { vx: 0, vy: -6, wash: 1, reach: 0.6 }), turn = time * 0.8;
    for (let k = 1; k < 9; k++) light.add(x + Math.cos(turn) * k * 22, y - 8 + Math.sin(turn) * k * 22, 22 + k * 9, '#e6ecc8', 0.25 - k * 0.016);
    light.add(x, y - 22 + at.y, 30, '#ffe2a0', 0.34);
    folk(view, e, x, y + at.y);
  },
  adrift(view, e, x, y) {
    const at = view.sea.vessel(e.sprite, e.sprite.at(view.time * 1.2 + e.x), x, y, { vx: view.flow.across, vy: -7, wash: 0.8, wake: 0.5, reach: 0.9 });
    folk(view, e, x, y + at.y);
  },
  fire(view, e, x, y) {
    const { sea: water, light, dt, time } = view, left = burning(view);
    if (left <= 0) return;
    for (let i = 0; i < 2; i++)
      water.splat(x + view.fx.random(-1.2, 1.2) * e.reach, y + view.fx.random(-0.7, 1.1) * e.reach, view.fx.random(6, 20), view.fx.random(4, 11), {
        oil: dt * 5 * left,
      });
    light.add(x, y, e.reach * 3, EMBER, (0.36 + 0.05 * Math.sin(time * 9 + e.x)) * left);
    for (let i = 0; i < e.count * left; i++) {
      const a = i * 2.4 + e.x, r = e.reach * 0.8 * Math.sqrt(i / e.count), fx = Math.round(x + Math.cos(a) * r),
        fy = Math.round(y + Math.sin(a) * r * 0.7);
      flame(view, fx, fy + water.bob(fx, fy).y, i + e.x, true);
      smoke(view, fx, fy - 4, 0.45, true);
    }
  },
  spout(view, e, x, y) {
    const { sea: water, low, dt, time, game } = view;
    if (y < 0) e.held = !!game.boss || bossWarningProgress(game) >= 0;
    if (e.held) return;
    water.splat(x + 3, y, 30, 17, { ring: 7, foam: dt * 1.4, air: dt * 5 });
    low.sprite(e.sprite, e.sprite.at(time), x, y - 74, LIT);
  },
};
const BLOW = 6.5;
OWN.whale = (view, e, x, y) => {
  const { sea: water, fx, dt, time } = view, beat = (time + e.x * 0.13) % BLOW;
  water.under.sprite(e.sprite, e.sprite.at(time + e.x * 0.3), x, y);
  if (!e.blow) return;
  const bx = x + e.blow[0], by = y + e.blow[1];
  if (beat < 0.5)
    for (let n = 0; n < 2; n++)
      if (fx.random() < dt * 40)
        fx.particle(bx + fx.random(-2, 2), by, fx.random(-4, 12), fx.random(-20, -4), fx.random(0.5, 1.1), FOAM, {
          drag: 1.4,
          sea: true,
          size: fx.random() < 0.4 ? 2 : 1,
        });
  if (beat < 1.4) water.splat(bx, by + 4, 8, 6, { foam: dt * 1.6, up: 0.04 });
};
const last = ['spout'];

sector(4, {
  sea,
  pace: 60,
  ambient,
  lightning: [0.75, 0.88, 0.92],
  draw(view) {
    split ||= {
      ground: { ...STAGE, pieces: [], life: STAGE.life.filter(e => !OWN[e.layer]) },
      own: STAGE.life.filter(e => OWN[e.layer]).sort((a, b) => last.includes(a.layer) - last.includes(b.layer)),
    };
    view.sea.daybreak(1 - weather(view.scroll));
    for (const { item, y } of along(STAGE.pieces, 0, view.scroll, piece => piece.sprite.h)) {
      view.sea.ground(item.sprite, 0, item.x - view.across, y);
      folk(view, item, item.x - view.across, y);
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
