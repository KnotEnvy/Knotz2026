import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { SMOKE, SPARK } from '../fx/effects.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';

const STAGE = layout('world/sector2');
const TROLLEY = art('world/trolley');
const DUSK = color('#a9a6b8');
const SODIUM = '#ff9a3c';
const half = piece => (piece.sprite.h >> 1) + 60;
const sea = states.harbour, open = { shore: [...sea.shore], strength: [...sea.strength] };
let split = null;

function shelter(scroll) {
  const calm = Math.max(0, Math.min(1, (scroll - 430) / 560));
  sea.shore[0] = open.shore[0] * (1 - calm * .5);
  sea.shore[2] = open.shore[2] * (1 - calm * .72);
  sea.shore[3] = open.shore[3] * (1 - calm * .72);
  sea.strength[0] = open.strength[0] * (1 - calm * .22);
  return 1 - calm * .85;
}

function sweep(view, x, y) {
  const angle = view.time * .9, dx = Math.cos(angle), dy = Math.sin(angle);
  for (let k = 1; k < 8; k++) view.light.add(x + dx * k * 25, y + 26 + dy * k * 21, 28 + k * 9, '#ffe6b0', .3 - k * .02);
  view.light.add(x, y, 44, '#ffd890', .7);
}

function weld(view, x, y, i) {
  const { fx, light, low, time, dt } = view, beat = Math.sin(time * .9 + i * 2.3) + Math.sin(time * 2.7 + i * 4.1) * .6;
  if (beat < .35) return;
  const flare = .55 + .45 * Math.sin(time * 61 + i * 9) * Math.sin(time * 37 + i);
  light.add(x, y, 34, '#cfdcff', flare * .8);
  if (flare > .4) low.rect(x, y, 1, 1, 0xffffffff);
  if (fx.random() < dt * 14) fx.particle(x, y, fx.random(-16, 20), fx.random(-14, 6), fx.random(.25, .6), SPARK, { fall: 60, sea: true });
}

function smoke(view, x, y) {
  const { fx, dt } = view;
  if (fx.random() < dt * 5) fx.particle(x + fx.random(-1, 2), y, fx.random(9, 17), fx.random(4, 9), fx.random(1.4, 2.6), SMOKE, { size: fx.random() < .5 ? 3 : 2, drag: .1, sea: true });
}

function crane(view, e, x, y) {
  const { low, sea: water, time } = view;
  water.shadow(e.sprite, 0, x, y, e.lift);
  if (e.run) {
    const [near, far] = e.run, trip = Math.max(0, Math.min(1, .5 + Math.sin(time * .35 + e.y) * .8)), tx = x + e.turn * Math.round(near + (far - near) * trip);
    water.shadow(TROLLEY, 0, tx, y, e.lift);
    low.sprite(TROLLEY, 0, tx, y, LIT, DUSK);
  }
  low.sprite(e.sprite, 0, x, y, LIT, DUSK);
  if (e.sprite.glow && (time * .8 + e.y * .1) % 1 < .5) low.frame(e.sprite, e.sprite.glow[0], x, y);
}

sector(2, {
  sea, pace: 60, ambient: [.5, .56, .76], lightning: [.5, .56, .7],
  draw(view) {
    split ||= { ground: { ...STAGE, life: STAGE.life.filter(e => e.layer !== 'tall') }, tall: STAGE.life.filter(e => e.layer === 'tall') };
    const surf = shelter(view.scroll);
    drawStage(split.ground, view);
    for (const { item, y } of along(STAGE.pieces, STAGE.loop, view.scroll, half)) {
      const spots = (list, act) => list?.forEach(([dx, dy], i) => act(view, item.x + dx, y + dy, i));
      item.lamps?.forEach(([dx, dy, power]) => view.light.add(item.x + dx, y + dy, 62, SODIUM, power * .72));
      spots(item.beam, sweep);
      spots(item.weld, weld);
      spots(item.smoke, smoke);
      surge(view, item.sprite, item.x, y, item.chunk.startsWith('mole') ? 10 : 4 * surf);
    }
    for (const { item, y } of along(split.tall, STAGE.loop, view.scroll, () => 90)) crane(view, item, item.x, y);
  },
});
