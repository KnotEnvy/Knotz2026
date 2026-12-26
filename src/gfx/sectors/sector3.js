import { art, layout } from '../core/atlas.js';
import { LIT, SILHOUETTE, rgba, color } from '../core/batch.js';
import { particleRamp } from '../fx/effects.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { lightningAt } from '../../timeline.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';

const STAGE = layout('world/sector3');
const FIRE = art('world/beacon_fire'), BRIDGE = art('world/crown_bridge');
const HULLS = [art('world/wreck_bow'), art('world/wreck_stern')];
const JELLIES = [art('world/jelly_small'), art('world/jelly'), art('world/jelly_large'), art('world/jelly_small'), art('world/jelly')];
const STEAM = particleRamp('#8c8f94', '#5f6872', '#3d4754', '#242e3b');
const NIGHT = rgba(4, 6, 12, 255), MOON = color('#9fb0c8');
const EMBERS = ['#fff2b0', '#ffc94a', '#fb8a1e'].map(hex => color(hex));
const SLAG = ['#fb8a1e', '#de4a16', '#a01f18'].map(hex => color(hex));
const TAU = Math.PI * 2;
const HOLD = [150, 350], CRAWL = 1.5;
const SPAN = { x: 135, y: 4576, lift: 60 };
const HOURS = [[0, 0], [560, 0], [980, 1], [4420, 1], [4800, 0.62]];
const half = piece => (piece.sprite.h >> 1) + 60;
const sea = states.maelstrom, { eye } = sea;
const MOONLIT = [1.04, 1.1, 1.2], INSIDE = [...sea.land];
let own = null;

function hour(scroll) {
  const i = Math.max(
      1,
      HOURS.findIndex(([at]) => at > scroll),
    ),
    [a, from] = HOURS.at(i - 1 || 0),
    [b, to] = HOURS[i] || HOURS.at(-1);
  return scroll >= HOURS.at(-1)[0] ? HOURS.at(-1)[1] : from + ((to - from) * Math.max(0, scroll - a)) / (b - a);
}

function beacon(view, { x, power }, y, i) {
  const flicker = 0.82 + 0.1 * Math.sin(view.time * 13 + i) + 0.08 * Math.sin(view.time * 29 + i * 3);
  view.sea.glow.frame(FIRE, FIRE.glow[FIRE.at(view.time + i * 0.3)], x, y - 6);
  view.light.add(x, y + 26, 120, '#ff7a2c', flicker * 0.5 * power, 1.2);
  view.light.add(x, y - 4, 44, '#ffc26a', flicker * 0.45 * power);
}

function swarm(view, e, x, y) {
  for (let i = 0; i < e.count; i++) {
    const a = i * 2.4, r = 9 * Math.sqrt(i + 0.4), sprite = JELLIES[i % JELLIES.length], t = view.time + i * 0.37;
    const jx = Math.round(x + Math.cos(a) * r * 1.3 + Math.sin(t * 0.5 + i) * 3),
      jy = Math.round(y + Math.sin(a) * r * 1.6 + Math.sin(t * 0.37 + i * 2) * 3);
    if (view.sea.landAt(jx, jy)) continue;
    view.sea.glow.frame(sprite, sprite.glow[sprite.at(t)], jx, jy);
  }
}

function whirl(view, e, x, y) {
  const { time } = view;
  Object.assign(eye, { x, y, radius: e.radius });
  for (let i = 0; i < e.hulls; i++) {
    const r = e.radius * (0.62 + (i % 3) * 0.24), w = 0.5 * (e.radius / r) ** 1.5, a = time * w + (i * TAU) / e.hulls,
      sprite = HULLS[i % 2];
    const hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r * 0.88;
    view.sea.vessel(sprite, sprite.dir(a + Math.PI), Math.round(hx), Math.round(hy), {
      vx: -Math.sin(a) * r * w,
      vy: Math.cos(a) * r * w,
      wash: 1,
      wake: 0.7,
      reach: 0.6,
    });
  }
  view.light.add(x, y, e.radius * 2.2, '#1f8f98', 0.3);
}

function hold(view, e, x, y) {
  const { boss } = view.game;
  if (boss && !boss.dead && y > HOLD[0] && y < HOLD[1]) view.steer(CRAWL, 0);
}

function pour(view) {
  const { sea: water, fx, light, scroll, time, dt } = view;
  for (const [x, lip, foot, wet] of STAGE.falls) {
    const top = 450 + scroll - lip, base = 450 + scroll - foot;
    if (base < -20 || top > 460) continue;
    const drop = base - top;
    for (let k = 0; k < 2; k++) {
      const at = (time * (34 + (x % 5) * 4) + x * 17 + k * drop * 0.5) % drop;
      water.glow.rect(x, Math.round(top + at), 1, Math.min(4, Math.ceil(drop - at)), x > 215 ? EMBERS[1 + ((x + k) % 2)] : SLAG[(x + k) % 3]);
    }
    if (wet && fx.random() < dt * 2.6)
      fx.particle(x + fx.random(-3, 3), base + 2, fx.random(2, 9), fx.random(-16, -6), fx.random(1.2, 2.8), STEAM, {
        size: fx.random() < 0.5 ? 3 : 2,
        drag: 0.3,
        sea: true,
      });
    if (wet && x % 3 === 0) light.add(x, base + 6, 92, '#ff6a1e', 0.3);
    if (wet && x % 4 === 0) water.splat(x, base + 3, 5, 3, { foam: 0.16, up: 0.05 * Math.sin(time * 9 + x) });
  }
  STAGE.race.forEach(([x, y], i) => {
    const at = 450 + scroll - y;
    if (i % 2) light.add(x, at, 84, '#ff6a1e', (0.08 + Math.max(0, x - 170) * 0.0026) * (1 + 0.15 * Math.sin(time * 2.3 + i * 1.7)));
    if (i) {
      const [px, py] = STAGE.race[i - 1], k = (time * 0.4 + i * 0.37) % 1;
      for (let n = 0; n < 3; n++) {
        const t = (k + n / 3) % 1;
        water.glow.rect(Math.round(px + (x - px) * t + Math.sin(n * 3 + i) * 2), Math.round(450 + scroll - py + (py - y) * t), 2, 1, SLAG[n]);
      }
    }
  });
}

function span(view, dark) {
  const y = 450 + view.scroll - SPAN.y;
  if (y < -90 || y > 540) return;
  view.sea.shadow(BRIDGE, 0, SPAN.x, y + 14, SPAN.lift);
  view.low.sprite(BRIDGE, 0, SPAN.x, y, dark ? SILHOUETTE : LIT, dark ? NIGHT : MOON);
}

const OWN = { swarm, eye: whirl, hold };

sector(3, {
  sea,
  pace: 60,
  ambient: [0.5, 0.48, 0.76],
  lightning: [0.7, 0.74, 0.95],
  draw(view) {
    own ||= {
      ground: { ...STAGE, life: STAGE.life.filter(e => !OWN[e.layer]) },
      life: STAGE.life.filter(e => OWN[e.layer]),
      fires: STAGE.fires.map(([x, y, power]) => ({ x, y, power })),
    };
    eye.y = 2000;
    const { reduced, scroll, time } = view, strike = reduced ? null : lightningAt(time, 3),
      dark = strike && strike.age >= 0.12 && strike.age < 0.155;
    const inside = hour(scroll);
    view.sea.daybreak(inside);
    MOONLIT.forEach((v, i) => {
      sea.land[i] = v + (INSIDE[i] - v) * inside;
    });
    drawStage(own.ground, view);
    for (const { item, y } of along(own.life, STAGE.loop, scroll, e => (e.radius || 40) * 2 + 60)) {
      const seen = Math.max(0, y + 60) / 60;
      OWN[item.layer](view, item, Math.round(item.x + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen));
    }
    pour(view);
    own.fires.forEach((fire, i) => {
      const y = 450 + scroll - fire.y;
      if (y > -120 && y < 540) beacon(view, fire, Math.round(y), i);
    });
    for (const [x, at, radius] of STAGE.pools) {
      const y = 450 + scroll - at;
      if (y > -60 && y < 510) view.light.add(x, y, radius, '#ffa04a', 0.34);
    }
    for (const [x, at] of STAGE.sparks) {
      const y = 450 + scroll - at;
      if (y > -4 && y < 454) {
        view.sea.glow.rect(x - 1, y - 1, 2, 3, EMBERS[1]);
        view.sea.glow.rect(x - 1, y, 2, 1, EMBERS[0]);
      }
    }
    span(view, dark);
    for (const { item, y } of along(STAGE.pieces, STAGE.loop, scroll, half)) {
      surge(view, item.sprite, item.x, y, 3);
      if (dark) view.sea.surface.sprite(item.sprite, 0, item.x, y, SILHOUETTE, NIGHT);
    }
  },
});
