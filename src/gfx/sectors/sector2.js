import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { SMOKE, SPARK } from '../fx/effects.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { lightningAt } from '../../timeline.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';

const STAGE = layout('world/sector2');
const TROLLEY = art('world/trolley');
const DUSK = color('#a9a6b8');
const SODIUM = '#ff9a3c';
const half = piece => (piece.sprite.h >> 1) + 60;
const LAMP = ['#ffe0a0', '#ffb04a', '#d47a34', '#8c5236'].map(hex => color(hex));
const EVENING = [0.68, 0.63, 0.7], NIGHTFALL = [0.48, 0.55, 0.76], ambient = [...EVENING];
const OIL = [
  [96, 1560], [196, 1700], [104, 1850], [186, 2060], [176, 2230], [118, 2420], [232, 2440], [150, 2960], [104, 3140], [196, 3560], [66, 3700],
];
const sea = states.harbour, base = structuredClone({ shore: sea.shore, strength: sea.strength, roll: sea.roll });
const edges = new Map();
const mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
let split = null, wild = 0;

function weather(view) {
  const { scroll } = view, storm = Math.max(0, Math.min(1, (scroll - 200) / 3300)),
    calm = Math.max(0, Math.min(1, (scroll - 430) / 560)), basin = Math.max(0, Math.min(1, (scroll - 3500) / 500));
  view.sea.daybreak(Math.min(1, scroll / 2100));
  EVENING.forEach((v, i) => {
    ambient[i] = mix(v, NIGHTFALL[i], scroll / 2400);
  });
  sea.shore[0] = base.shore[0] * (1 - calm * 0.5);
  sea.shore[2] = base.shore[2] * (1 - calm * 0.72);
  sea.shore[3] = base.shore[3] * (1 - calm * 0.72);
  sea.strength[0] = base.strength[0] * (1 - calm * 0.3 + storm * 0.5 - basin * 0.2);
  sea.strength[1] = base.strength[1] * (0.85 + storm * 0.55 - basin * 0.2);
  sea.roll.height = base.roll.height * (1.02 - calm * 0.5 + storm * 0.85 - basin * 0.6);
  sea.chop.cover = 0.2 + storm * 0.26 - basin * 0.1;
  sea.rollers.cover = 0.12 + storm * 0.2 - basin * 0.1;
  sea.caps[0] = 2.3 - storm * 0.85 + basin * 0.5;
  wild = storm * (1 - basin * 0.6);
  sea.rain[0] = 0.1 + storm * 0.75;
  sea.rain[2] = 0.1 + storm * 0.3;
  sea.rain[3] = Math.max(0, storm - 0.12) * 0.62;
  sea.drawn.quay = 0.7 + wild * 0.6;
  sea.drawn.rain = sea.rain[0];
  return 1 - calm * 0.85;
}

function reflect(view, piece, y, i, [dx, dy]) {
  const { sea: water, time } = view, x = piece.x + dx, at = y + dy, way = x < 135 ? 1 : -1, key = piece.chunk + piece.y + ':' + i;
  if (at < 4 || at > 446) return;
  if (!edges.has(key)) {
    let out = 0;
    while (out < 90 && water.landAt(x + way * out, at)) out += 2;
    edges.set(key, out > 0 && out < 90 ? out : 0);
  }
  const out = edges.get(key);
  if (!out) return;
  if (view.fx.random() < view.dt * (0.6 + wild * 3))
    water.splat(x + way * (out + 3), at + view.fx.random(-34, 34), 5, 9, { foam: 0.3 + wild * 0.4, air: 0.25, up: 0.05 });
  view.light.add(x + way * (out + 12), at, 54, SODIUM, 0.26);
  if (water.state.drawn) {
    const far = piece.y > 3500, count = far ? (i % 3 ? 0 : 4) : 8;
    for (let k = 0; k < count; k++) {
      const sway = Math.round(Math.sin(time * 2.3 + k * 1.9 + at * 0.1));
      if (Math.sin(time * 1.7 + k * 4.3 + i * 2) < -0.75) continue;
      const tall = k < 3 ? 9 : k < 6 ? 7 : 5;
      water.column(x + way * (out + 1 + k * 7) - (way < 0 ? 7 : 0), at - (tall >> 1) + sway, 7, tall, k < 3 ? 3 : k < 6 ? 2 : 1);
    }
    return;
  }
  for (let k = 0; k < 9; k++) {
    const sway = Math.sin(time * 2.3 + k * 1.9 + at * 0.1), long = Math.round((9 - k) * 0.7 + sway * 2);
    if (long < 1 || Math.sin(time * 1.7 + k * 4.3 + i * 2) < -0.55) continue;
    water.glow.rect(
      Math.round(x + way * (out + 3 + k * 3.4) - long / 2),
      Math.round(at + ((k % 3) - 1) * (2 + k * 0.55) + sway),
      long,
      1,
      LAMP[Math.min(3, k >> 1)],
    );
  }
}

function storm(view) {
  const strike = view.reduced ? null : lightningAt(view.time, 2);
  if (strike && strike.flash > 0.1) view.sea.flare(strike.x * 270, 90, 330, strike.flash * (0.55 + wild * 0.6), '#8fa6bc', '#f2f8ff');
}

function oil(view) {
  const { sea: water, fx, scroll, dt } = view;
  for (const [x, at] of OIL) {
    const y = 450 + scroll - at;
    if (y > -30 && y < 480 && fx.random() < dt * 7)
      water.splat(x + fx.random(-13, 13), y + fx.random(-16, 16), fx.random(5, 11), fx.random(4, 8), { oil: 0.13 });
  }
}

function sweep(view, x, y) {
  const angle = view.time * 0.9, dx = Math.cos(angle), dy = Math.sin(angle);
  for (let k = 1; k < 8; k++) view.light.add(x + dx * k * 25, y + 9 + dy * k * 21, 28 + k * 9, '#ffe6b0', 0.3 - k * 0.02);
  view.light.add(x, y, 44, '#ffd890', 0.7);
}

function weld(view, x, y, i) {
  const { fx, light, low, time, dt } = view, beat = Math.sin(time * 0.9 + i * 2.3) + Math.sin(time * 2.7 + i * 4.1) * 0.6;
  if (beat < 0.35) return;
  const flare = 0.55 + 0.45 * Math.sin(time * 61 + i * 9) * Math.sin(time * 37 + i);
  light.add(x, y, 34, '#cfdcff', flare * 0.8);
  if (flare > 0.4) low.rect(x, y, 1, 1, 0xffffffff);
  if (fx.random() < dt * 14) fx.particle(x, y, fx.random(-16, 20), fx.random(-14, 6), fx.random(0.25, 0.6), SPARK, { fall: 60, sea: true });
}

function smoke(view, x, y) {
  const { fx, dt } = view;
  if (fx.random() < dt * 5)
    fx.particle(x + fx.random(-1, 2), y, fx.random(9, 17), fx.random(4, 9), fx.random(1.4, 2.6), SMOKE, {
      size: fx.random() < 0.5 ? 3 : 2,
      drag: 0.1,
      sea: true,
    });
}

function crane(view, e, x, y) {
  const { low, sea: water, time } = view;
  water.shadow(e.sprite, 0, x, y, e.lift);
  if (e.run) {
    const [near, far] = e.run, trip = Math.max(0, Math.min(1, 0.5 + Math.sin(time * 0.35 + e.y) * 0.8)),
      tx = x + e.turn * Math.round(near + (far - near) * trip);
    water.shadow(TROLLEY, 0, tx, y, e.lift);
    low.sprite(TROLLEY, 0, tx, y, LIT, DUSK);
  }
  low.sprite(e.sprite, 0, x, y, LIT, DUSK);
  if (e.sprite.glow && (time * 0.8 + e.y * 0.1) % 1 < 0.5) low.frame(e.sprite, e.sprite.glow[0], x, y);
}

sector(2, {
  sea,
  pace: 60,
  ambient,
  lightning: [0.5, 0.56, 0.7],
  draw(view) {
    split ||= { ground: { ...STAGE, life: STAGE.life.filter(e => e.layer !== 'tall') }, tall: STAGE.life.filter(e => e.layer === 'tall') };
    const surf = weather(view);
    storm(view);
    drawStage(split.ground, view);
    for (const { item, y } of along(STAGE.pieces, STAGE.loop, view.scroll, half)) {
      const spots = (list, act) => list?.forEach(([dx, dy], i) => act(view, item.x + dx, y + dy, i));
      item.lamps?.forEach((lamp, i) => {
        view.light.add(item.x + lamp[0], y + lamp[1], 62, SODIUM, lamp[2] * 0.72);
        reflect(view, item, y, i, lamp);
      });
      spots(item.beam, sweep);
      spots(item.weld, weld);
      spots(item.smoke, smoke);
      surge(view, item.sprite, item.x, y, item.chunk.startsWith('mole') ? 10 : 4 * surf);
    }
    oil(view);
    for (const { item, y } of along(split.tall, STAGE.loop, view.scroll, () => 90)) crane(view, item, item.x, y);
  },
});
