import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { sector } from '../registry.js';
import { Orbit } from '../sky/orbit.js';

const STAGE = layout('world/sector6');
const TILES = [art('world/night_earth'), art('world/orbit_weather')];
const WRECKAGE = [
  { sprite: art('world/debris_far'), count: 14, pace: .5, spin: 3, tint: '#98a4c4' },
  { sprite: art('world/debris_mid'), count: 6, pace: .8, spin: 4, tint: '#c0cadc' },
  { sprite: art('world/debris_near'), count: 3, pace: 1.5, spin: 3, tint: '#dce4ee' },
];
const HOURS = [
  { at: 0, top: -74, radius: 400, air: 1.25, thin: 0, aurora: 0, dawn: 0, litter: 0 },
  { at: 1500, top: -68, radius: 400, air: 1.25, thin: 0, aurora: .15, dawn: 0, litter: 0 },
  { at: 2300, top: 14, radius: 396, air: 1.2, thin: 0, aurora: .6, dawn: 0, litter: .1 },
  { at: 2900, top: 78, radius: 390, air: 1.1, thin: 0, aurora: 1, dawn: 0, litter: .3 },
  { at: 3900, top: 112, radius: 378, air: 1, thin: .1, aurora: 1, dawn: .02, litter: .8 },
  { at: 4700, top: 142, radius: 356, air: .9, thin: .25, aurora: .6, dawn: .24, litter: 1 },
  { at: 5400, top: 176, radius: 332, air: .75, thin: .45, aurora: .3, dawn: .4, litter: .5 },
  { at: 6300, top: 232, radius: 300, air: .6, thin: .97, aurora: .1, dawn: .46, litter: .2 },
  { at: 10500, top: 240, radius: 290, air: .55, thin: .97, aurora: .05, dawn: 1, litter: .2 },
];
const KEYS = Object.keys(HOURS[0]).slice(1);
const NIGHT = [.86, .9, 1], DAY = [1, .95, .9], ambient = [...NIGHT];
const SHADE = color('#c4cae0');

function hour({ scroll }, now) {
  const next = HOURS.findIndex(h => h.at > scroll), b = HOURS[next < 0 ? HOURS.length - 1 : next], a = next > 0 ? HOURS[next - 1] : b;
  const k = b === a ? 0 : (scroll - a.at) / (b.at - a.at), ease = k * k * (3 - 2 * k);
  for (const key of KEYS) now[key] = a[key] + (b[key] - a[key]) * ease;
  for (let i = 0; i < 3; i++) ambient[i] = NIGHT[i] + (DAY[i] - NIGHT[i]) * now.dawn;
}

const orbit = new Orbit(TILES, WRECKAGE, {
  middle: 168, sunward: -96, pace: [[.26, .03, 6300], [.29, .02, 6300]], ambient: [1, 1, 1], plan: STAGE, hour,
  stars: ['#56628c', '#7f8fbc', '#b8c8ee', '#ffe2b8'],
  curtain: ['#6ae8b0', '#30b898', '#3074b0', '#40409c', '#32266c'],
  air: ['#fff6e0', '#8fd4ff', '#3f82d6', '#234a92', '#152a5c'],
  city: ['#6b4436', '#b07a4c', '#ecd29a'], sun: ['#6a4a78', '#d08868', '#ffe6bc'],
  space: '#04050d',
});

function dead(view, e) {
  const { low, scroll, time } = view, [from, to] = STAGE.loop, span = to - from, reach = (e.sprite.h >> 1) + 20;
  const lap = e.y >= from ? Math.max(0, Math.round((scroll + 225 - e.y) / span)) : 0, y = Math.round(225 + (scroll + 225 - e.y - lap * span) * e.pace);
  if (y < -reach || y > 450 + reach) return;
  const frame = e.sprite.length > 1 ? e.sprite.at(time + (e.roll || 0) * .7) : 0;
  const x = Math.round(e.x - orbit.lean * e.pace * 5);
  low.sprite(e.sprite, frame, x, y, LIT, SHADE);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y);
}

sector(6, {
  pace: 60, ambient, layers: orbit.layers, hard: .55, airless: true, still: true, gloss: .8,
  build: (...rest) => orbit.build(...rest),
  mirror: () => orbit.mirror,
  warm(scene, light) { const view = { game: { player: { x: 270 } }, scroll: 0, time: 0, dt: 0 }; orbit.draw(view); orbit.batch.upload(orbit.layers); orbit.render(scene, light, view); },
  draw(view) {
    orbit.draw(view);
    for (const e of STAGE.life) dead(view, e);
  },
  render: (scene, light, view, reuse) => orbit.render(scene, light, view, reuse),
});
