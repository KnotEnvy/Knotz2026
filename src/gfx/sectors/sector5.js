import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { sector } from '../registry.js';
import { Clouds, rising } from '../sky/clouds.js';
import { along } from './stage.js';

const STAGE = layout('world/sector5');
const TILES = [art('world/cloud_deck'), art('world/storm_deck'), art('world/far_sea'), art('world/cloud_wisps')];
const SHIP = art('world/far_ship');
const SLAG = art('world/slag');
const FLARE = art('world/gas_flare');
const FURNACE = '#e0642c', LANTERN = '#c8803c';
const FLEET = [[60, 40], [78, 62], [52, 88], [190, 190], [206, 214], [96, 330], [120, 352], [104, 380], [232, 440], [30, 520], [48, 548], [170, 600]];
const HOURS = [
  { at: 0, light: [.94, .9, 1], gaps: .3, storm: .42 },
  { at: 700, light: [1, .97, .98], gaps: .16, storm: .36 },
  { at: 1700, light: [1.02, .97, .94], gaps: .05, storm: .3 },
  { at: 2500, light: [1, .93, .94], gaps: .08, storm: .5 },
  { at: 2900, light: [.93, .86, .97], gaps: .06, storm: .86 },
  { at: 3500, light: [.95, .85, .9], gaps: .06, storm: .4 },
  { at: 4500, light: [.84, .74, .86], gaps: .07, storm: .34 },
  { at: 5500, light: [.8, .67, .84], gaps: .05, storm: .4 },
];
const ambient = [1, 1, 1], now = { gaps: 0, storm: 0 };

function hour(scroll) {
  const next = HOURS.findIndex(h => h.at > scroll), b = HOURS[next < 0 ? HOURS.length - 1 : next], a = next > 0 ? HOURS[next - 1] : b;
  const k = b === a ? 0 : (scroll - a.at) / (b.at - a.at), mix = (p, q) => p + (q - p) * k;
  for (let i = 0; i < 3; i++) ambient[i] = mix(a.light[i], b.light[i]);
  now.gaps = mix(a.gaps, b.gaps);
  now.storm = mix(a.storm, b.storm);
}

const DEPTH = {
  foundry: e => rising(e.age, 3.2, .8, .13) + Math.sin(e.age * .7) * .04,
  boxBomber: e => e.climb ? rising(e.age, 1.5, .7, 0) : 0,
  HALCYON: e => rising(e.age ?? e.t ?? 9, 4.5, .85, .1) + Math.sin((e.age ?? 0) * .5) * .04,
};

const sky = new Clouds(TILES, {
  pace: [1, .5, .16, 1.75], plan: STAGE,
  cover: () => [now.gaps, .5, now.storm, .7],
  depth: e => DEPTH[e.type === 'boss' ? e.name : e.type]?.(e) || 0,
  wall: ['#5a3c6e', '#3a2a58', '#231c46'], stormWall: ['#12142c', '#0b0f22'],
  fire: ['#a8443c', '#e2703a', '#ffb050', '#ffe9b0'],
  shade: '#7670aa', rim: '#a883a8', gild: ['#7c4c76', '#a66272', '#d88c6c', '#f8c684'], dim: '#0d0f24', bolt: '#cdbcff', haze: '#4a3560', soot: '#4a3e4c',
});

function tone() {
  const [r, g, b] = ambient.map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0'));
  return color('#' + r + g + b);
}

function stand(view, e, x, y, tint) {
  const { low, light, time } = view;
  sky.shadow(e.sprite, 0, x, y, 30);
  sky.shadow(e.sprite, 0, x, y, 62);
  low.sprite(e.sprite, 0, x, y, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y);
  if (!e.burn) return;
  low.frame(FLARE, FLARE.glow[FLARE.at(time + e.y * .13)], x - 6, y - 87);
  light.add(x + 6, y - 98, 84, FURNACE, .46 + .1 * Math.sin(time * 13 + e.y) + .06 * Math.sin(time * 31));
}

function hang(view, e, x, y, tint) {
  const { low, light, time } = view, bob = Math.round(Math.sin(time * .6 + e.y) * 1.5);
  sky.shadow(e.sprite, 0, x, y, e.lift);
  if (e.pour) low.frame(SLAG, SLAG.glow[SLAG.at(time + e.y)], x - 48, y + bob + 1);
  low.sprite(e.sprite, 0, x, y + bob, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y + bob);
  if (e.lamps) for (const [dx, dy, size, power] of e.lamps) light.add(x + dx, y + bob + dy, size, LANTERN, power);
  if (e.storm) flicker(view, e, x, y);
  if (e.torn) wound(view, e, x, y + bob);
  if (!e.pour) return;
  light.add(x - 2, y - 20, 100, FURNACE, .36 + .08 * Math.sin(time * 7 + e.y));
  light.add(x - 46, y + 46, 60, FURNACE, .42 + .12 * Math.sin(time * 11 + e.y));
}

function wound(view, e, x, y) {
  const { low, light, time } = view;
  e.torn.forEach(([dx, dy], i) => {
    if (i < 2) low.frame(SLAG, SLAG.glow[SLAG.at(time + i * .3)], x + dx - 1, y + dy + 4);
    low.frame(FLARE, FLARE.glow[FLARE.at(time + i * .21)], x + dx, y + dy + 1);
  });
  light.add(x, y - 24, 110, FURNACE, .5 + .1 * Math.sin(time * 13) + .06 * Math.sin(time * 29));
  light.add(x, y + 50, 80, FURNACE, .4 + .1 * Math.sin(time * 9));
}

function flicker({ light, time, reduced }, e, x, y) {
  e.storm.forEach(([dx, dy], i) => {
    const age = (time + i * .83) % (2.3 + i * .57);
    if (age < .34) light.add(x + dx, y + dy, 84, '#cdbcff', (age < .06 ? 1 : age < .12 ? .2 : 1.1 - age * 3) * (reduced ? .25 : .8));
  });
}

function skein(view, e, x, y) {
  const { low, time } = view;
  for (let i = 0; i < e.count; i++) {
    const row = i + 1 >> 1, side = i % 2 ? 1 : -1, sway = Math.sin(time * .7 + i * 1.7) * 1.6;
    const bx = Math.round(x + side * row * 14 + sway), by = Math.round(y + row * 11 + (side > 0 ? row * 2 : 0) + Math.sin(time * .9 + i) * 1.6), frame = e.sprite.at(time + row * .13 + (side > 0 ? .07 : 0));
    sky.shadow(e.sprite, frame, bx, by, 38);
    low.sprite(e.sprite, frame, bx, by, LIT);
  }
}

const WAYS = { stand, hang, flock: skein }, LAYERS = Object.keys(WAYS);

sector(5, {
  pace: 60, ambient, sky, layers: sky.layers,
  build: (...rest) => sky.build(...rest),
  warm(scene, light) { hour(0); sky.begin({ time: 0, dt: 0, slide: 0, drift: 0, scroll: 0 }); sky.render(scene, light, { scroll: 0, across: 0 }, ambient); },
  enter() { sky.reset(); },
  draw(view) {
    hour(view.scroll);
    const tint = tone();
    FLEET.forEach(([x, y], i) => {
      const at = (y + Math.floor(view.scroll * .16 - view.time * 1.6)) % 700;
      sky.deep.sprite(SHIP, SHIP.at(view.time + i * .3), x, (at + 700) % 700 - 60);
    });
    for (const layer of LAYERS) for (const { item, y } of along(STAGE.life, STAGE.loop, view.scroll, e => e.sprite.h + 130)) {
      if (item.layer !== layer) continue;
      const seen = Math.max(0, y + 60) / 60;
      WAYS[layer](view, item, Math.round(item.x + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen), tint);
    }
  },
  render(scene, light, view, reuse) { sky.render(scene, light, view, ambient, reuse); },
  veil(scene, light) { sky.veil(scene, light, ambient); },
});
