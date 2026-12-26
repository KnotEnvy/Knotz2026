import { art, layout } from '../core/atlas.js';
import { SILHOUETTE, rgba } from '../core/batch.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { lightningAt } from '../../timeline.js';
import { surge } from './place.js';
import { along, drawStage } from './stage.js';

const STAGE = layout('world/sector3');
const FIRE = art('world/beacon_fire');
const HULLS = [art('world/wreck_bow'), art('world/wreck_stern')];
const JELLIES = [art('world/jelly_small'), art('world/jelly'), art('world/jelly_large'), art('world/jelly_small'), art('world/jelly')];
const NIGHT = rgba(7, 5, 15, 255);
const TAU = Math.PI * 2;
const half = piece => (piece.sprite.h >> 1) + 60;
const HOLD = [150, 350], CRAWL = 1.5;
const eye = states.maelstrom.eye;
let split = null;

function beacon(view, x, y, i) {
  const { sea, light, time } = view, flicker = .82 + .1 * Math.sin(time * 13 + i) + .08 * Math.sin(time * 29 + i * 3);
  sea.glow.frame(FIRE, FIRE.glow[FIRE.at(time + i * .3)], x, y);
  light.add(x, y - 4, 84, '#ff8a34', flicker * .55);
  light.add(x, y - 2, 34, '#ffc26a', flicker * .4);
}

function ember(view, x, y, i) {
  view.light.add(x, y, 46, '#7d4cff', .42 + .12 * Math.sin(view.time * 1.7 + i * 2 + x));
}

function swarm(view, e, x, y) {
  for (let i = 0; i < e.count; i++) {
    const a = i * 2.4, r = 9 * Math.sqrt(i + .4), sprite = JELLIES[i % JELLIES.length], t = view.time + i * .37;
    const jx = Math.round(x + Math.cos(a) * r * 1.3 + Math.sin(t * .5 + i) * 3), jy = Math.round(y + Math.sin(a) * r * 1.6 + Math.sin(t * .37 + i * 2) * 3);
    if (view.sea.landAt(jx, jy)) continue;
    view.sea.glow.frame(sprite, sprite.glow[sprite.at(t)], jx, jy);
  }
}

function whirl(view, e, x, y) {
  const { sea, time } = view, { boss } = view.game;
  if (e.hulls && boss && !boss.dead && y > HOLD[0] && y < HOLD[1]) view.steer(CRAWL, 0);
  eye.x = x;
  eye.y = y;
  eye.radius = e.radius;
  for (let i = 0; i < e.hulls; i++) {
    const r = e.radius * (.82 + (i % 3) * .2), w = .62 * (e.radius / r) ** 1.5, a = time * w + i * TAU / e.hulls, sprite = HULLS[i % 2];
    const hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r * .85;
    sea.vessel(sprite, sprite.dir(a + Math.PI), Math.round(hx), Math.round(hy), { vx: -Math.sin(a) * r * w, vy: Math.cos(a) * r * w, wash: 1, wake: .7, reach: .6 });
  }
}

const OWN = { swarm, eye: whirl };

sector(3, {
  sea: states.maelstrom, pace: 60, ambient: [.5, .48, .76], lightning: [.7, .68, .95],
  draw(view) {
    split ||= { ground: { ...STAGE, life: STAGE.life.filter(e => !OWN[e.layer]) }, own: STAGE.life.filter(e => OWN[e.layer]) };
    eye.y = 2000;
    drawStage(split.ground, view);
    for (const { item, y } of along(split.own, STAGE.loop, view.scroll, e => (e.radius || 40) * 2 + 40)) {
      const seen = Math.max(0, y + 60) / 60;
      OWN[item.layer](view, item, Math.round(item.x + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen));
    }
    const strike = view.reduced ? null : lightningAt(view.time, 3), dark = strike && strike.age >= .12 && strike.age < .155;
    for (const { item, y } of along(STAGE.pieces, STAGE.loop, view.scroll, half)) {
      item.fire?.forEach(([dx, dy], i) => beacon(view, item.x + dx, y + dy, i));
      item.violet?.forEach(([dx, dy], i) => ember(view, item.x + dx, y + dy, i));
      surge(view, item.sprite, item.x, y, 5);
      if (dark) view.sea.surface.sprite(item.sprite, 0, item.x, y, SILHOUETTE, NIGHT);
    }
  },
});
