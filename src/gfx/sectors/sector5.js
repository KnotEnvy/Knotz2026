import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { between } from '../core/math.js';
import { sector } from '../registry.js';
import { Clouds, rising } from '../sky/clouds.js';
import { along } from './stage.js';

const STAGE = layout('world/sector5');
const TILES = [art('world/cloudscape'), art('world/storm_deck'), art('world/far_sea')];
const SHIP = art('world/far_ship');
const SLAG = art('world/slag');
const FLARE = art('world/gas_flare');
const FURNACE = '#e0642c', LANTERN = '#c8803c';
const FLEET = [[70, 60], [112, 118], [58, 170], [206, 300], [176, 356], [90, 470], [132, 540], [214, 610]];
const HOURS = [
  { at: 0, light: [1, 0.96, 0.98] },
  { at: 2500, light: [1, 0.95, 0.98] },
  { at: 3900, light: [0.98, 0.94, 0.98] },
  { at: 4500, light: [1, 0.95, 0.94] },
  { at: 5500, light: [0.92, 0.92, 1] },
];
const ambient = [1, 1, 1];

function hour(scroll) {
  const { a, b, k } = between(HOURS, scroll);
  for (let i = 0; i < 3; i++) ambient[i] = a.light[i] + (b.light[i] - a.light[i]) * k;
}

const DEPTH = {
  foundry: e => rising(e.age, 3.2, 0.8, 0.13) + Math.sin(e.age * 0.7) * 0.04,
  boxBomber: e => (e.climb ? rising(e.age, 1.5, 0.7, 0) : 0),
  HALCYON: e => rising(e.age ?? e.t ?? 9, 4.5, 0.85, 0.1) + Math.sin((e.age ?? 0) * 0.5) * 0.04,
};

const sky = new Clouds(TILES, {
  pace: [0.5, 0.16],
  plan: STAGE,
  depth: e => DEPTH[e.type === 'boss' ? e.name : e.type]?.(e) || 0,
  wall: ['#5a3c6e', '#3a2a58', '#231c46'],
  fire: ['#a8443c', '#e2703a', '#ffb050', '#ffe9b0'],
  shade: '#7670aa',
  rim: '#a883a8',
  bolt: '#cdbcff',
  haze: '#4a3560',
});

function tone() {
  const [r, g, b] = ambient.map(v =>
    Math.round(Math.min(1, v) * 255)
      .toString(16)
      .padStart(2, '0'),
  );
  return color('#' + r + g + b);
}

function stand(view, e, x, y, tint) {
  const { low, light, time } = view;
  sky.shadow(e.sprite, 0, x, y, 30);
  sky.shadow(e.sprite, 0, x, y, 62);
  low.sprite(e.sprite, e.look, x, y, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y);
  if (!e.burn) return;
  low.frame(FLARE, FLARE.glow[FLARE.at(time + e.y * 0.13)], x - 6, y - 87);
  light.add(x + 6, y - 98, 84, FURNACE, 0.46 + 0.1 * Math.sin(time * 13 + e.y) + 0.06 * Math.sin(time * 31));
}

function hang(view, e, x, y, tint) {
  const { low, light, time } = view, bob = Math.round(Math.sin(time * 0.6 + e.y) * 1.5);
  sky.shadow(e.sprite, 0, x, y, e.lift);
  if (e.pour) low.frame(SLAG, SLAG.glow[SLAG.at(time + e.y)], x - 48, y + bob + 1);
  low.sprite(e.sprite, 0, x, y + bob, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y + bob);
  if (e.lamps) for (const [dx, dy, size, power] of e.lamps) light.add(x + dx, y + bob + dy, size, LANTERN, power);
  if (e.torn) wound(view, e, x, y + bob);
  if (!e.pour) return;
  light.add(x - 2, y - 20, 100, FURNACE, 0.36 + 0.08 * Math.sin(time * 7 + e.y));
  light.add(x - 46, y + 46, 60, FURNACE, 0.42 + 0.12 * Math.sin(time * 11 + e.y));
}

function wound(view, e, x, y) {
  const { low, light, time } = view;
  e.torn.forEach(([dx, dy], i) => {
    if (i < 2) low.frame(SLAG, SLAG.glow[SLAG.at(time + i * 0.3)], x + dx - 1, y + dy + 4);
    low.frame(FLARE, FLARE.glow[FLARE.at(time + i * 0.21)], x + dx, y + dy + 1);
  });
  light.add(x, y - 24, 110, FURNACE, 0.5 + 0.1 * Math.sin(time * 13) + 0.06 * Math.sin(time * 29));
  light.add(x, y + 50, 80, FURNACE, 0.4 + 0.1 * Math.sin(time * 9));
}

const SPARKS = [[-44, -30], [12, -48], [-20, 14], [38, 6], [2, -12]];

function flicker({ light, time, reduced }, { x, size }, y) {
  SPARKS.forEach(([dx, dy], i) => {
    const age = (time + i * 0.83 + size) % (2.3 + i * 0.57);
    if (age < 0.34) light.add(x + dx * size, y + dy * size, 40 + 50 * size, '#cdbcff', (age < 0.06 ? 1 : age < 0.12 ? 0.2 : 1.1 - age * 3) * (reduced ? 0.25 : 0.8));
  });
}

function skein(view, e, x, y) {
  const { low, time } = view;
  for (let i = 0; i < e.count; i++) {
    const row = (i + 1) >> 1, side = i % 2 ? 1 : -1, sway = Math.sin(time * 0.7 + i * 1.7) * 1.6;
    const bx = Math.round(x + side * row * 14 + sway),
      by = Math.round(y + row * 11 + (side > 0 ? row * 2 : 0) + Math.sin(time * 0.9 + i) * 1.6),
      frame = e.sprite.at(time + row * 0.13 + (side > 0 ? 0.07 : 0));
    sky.shadow(e.sprite, frame, bx, by, 38);
    low.sprite(e.sprite, frame, bx, by, LIT);
  }
}

const WAYS = { stand, hang, flock: skein }, LAYERS = Object.keys(WAYS);

sector(5, {
  pace: 60,
  ambient,
  sky,
  layers: sky.layers,
  build: (...rest) => sky.build(...rest),
  warm(scene, light) {
    hour(0);
    sky.begin({ time: 0, dt: 0, slide: 0, drift: 0, scroll: 0 });
    sky.render(scene, light, { scroll: 0, across: 0 }, ambient);
  },
  enter() {
    sky.reset();
  },
  draw(view) {
    hour(view.scroll);
    const tint = tone();
    FLEET.forEach(([x, y], i) => {
      const at = (y + Math.floor(view.scroll * 0.16 - view.time * 1.6)) % 700;
      sky.deep.sprite(SHIP, SHIP.at(view.time + i * 0.3), x, ((at + 700) % 700) - 60);
    });
    for (const { item, y } of along(STAGE.storms, STAGE.loop, view.scroll, () => 90)) flicker(view, item, y);
    for (const layer of LAYERS)
      for (const { item, y } of along(STAGE.life, STAGE.loop, view.scroll, e => e.sprite.h + 130)) {
        if (item.layer !== layer) continue;
        const seen = Math.max(0, y + 60) / 60;
        WAYS[layer](view, item, Math.round(item.x + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen), tint);
      }
  },
  render(scene, light, view, reuse) {
    sky.render(scene, light, view, ambient, reuse);
  },
  veil(scene, light) {
    sky.veil(scene, light, ambient);
  },
});
