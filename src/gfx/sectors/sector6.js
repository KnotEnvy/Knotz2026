import { art, layout } from '../core/atlas.js';
import { LIT, color } from '../core/batch.js';
import { between, ease } from '../core/math.js';
import { sector } from '../registry.js';
import { Orbit } from '../sky/orbit.js';
import { folk } from './folk.js';

const STAGE = layout('world/sector6');
const TILES = [art('world/night_earth'), art('world/orbit_weather'), art('world/orbit_aurora'), art('world/orbit_limb')];
const WRECKAGE = [
  { sprite: art('world/debris_far'), count: 14, pace: 0.5, spin: 3, tint: '#98a4c4' },
  { sprite: art('world/debris_mid'), count: 6, pace: 0.8, spin: 4, tint: '#a2acc4' },
  { sprite: art('world/debris_near'), count: 3, pace: 1.5, spin: 3, tint: '#b0bace' },
];
const HOURS = [
  { at: 0, top: -300, radius: 420, thin: 0, aurora: 0, dawn: 0, litter: 0 },
  { at: 1300, top: -300, radius: 420, thin: 0, aurora: 0, dawn: 0, litter: 0 },
  { at: 2100, top: -30, radius: 410, thin: 0, aurora: 0.6, dawn: 0, litter: 0.1 },
  { at: 2800, top: 78, radius: 396, thin: 0, aurora: 1, dawn: 0, litter: 0.3 },
  { at: 3700, top: 112, radius: 380, thin: 0, aurora: 1, dawn: 0.05, litter: 0.8 },
  { at: 4700, top: 142, radius: 356, thin: 0.2, aurora: 0.6, dawn: 0.36, litter: 1 },
  { at: 5400, top: 176, radius: 332, thin: 0.45, aurora: 0.45, dawn: 0.42, litter: 0.3 },
  { at: 6300, top: 232, radius: 300, thin: 0.97, aurora: 0.4, dawn: 0.46, litter: 0.06 },
  { at: 7600, top: 234, radius: 298, thin: 0.97, aurora: 0, dawn: 0.58, litter: 0.06 },
  { at: 10500, top: 240, radius: 290, thin: 0.97, aurora: 0, dawn: 1, litter: 0.06 },
];
const KEYS = Object.keys(HOURS[0]).slice(1);
const LIGHT = [{ at: 4000 }, { at: 4700 }, { at: 6300, lift: [-7, -3] }, { at: 7700, lift: [-3, 0] }, { at: 9300, lift: [0, 3] }, { at: 10500 }];
const NIGHT = [0.86, 0.9, 1], DAY = [1, 0.95, 0.9], ambient = [...NIGHT];
const SHADE = color('#a0a8c4');

function hour({ scroll, game }, now) {
  const { a, b, k } = between(HOURS, scroll), eased = ease(k);
  for (const key of KEYS) now[key] = a[key] + (b[key] - a[key]) * eased;
  const won = game._transition > 0 && scroll > LIGHT[2].at, last = LIGHT.length - 1;
  now.light = won ? last : Math.min(last, LIGHT.filter(l => scroll >= l.at).length);
  const { at, lift } = LIGHT[now.light - 1] || {}, until = LIGHT[now.light]?.at;
  now.lift = !lift ? -30 : won ? lift[1] : Math.floor(lift[0] + (lift[1] - lift[0]) * Math.min(1, (scroll - at) / (until - at)));
  for (let i = 0; i < 3; i++) ambient[i] = NIGHT[i] + (DAY[i] - NIGHT[i]) * now.dawn;
}

const orbit = new Orbit(TILES, WRECKAGE, {
  middle: 168,
  west: 67,
  sunward: -96,
  pace: [[0.26, 0.03, 6300], [0.29, 0.02, 6300]],
  ambient: [1, 1, 1],
  plan: STAGE,
  hour,
  stars: ['#56628c', '#7f8fbc', '#b8c8ee', '#ffe2b8'],
  curtain: ['#221a4e', '#302a76', '#2e468c', '#28688c', '#288c86', '#38b28c', '#60d8a4'],
  veil: 264,
  city: ['#6b4436', '#b07a4c', '#ecd29a'],
  space: '#04050d',
});

function dead(view, e) {
  const { low, scroll, time } = view, [from, to] = STAGE.loop, span = to - from, reach = (e.sprite.h >> 1) + 20;
  const lap = e.y >= from ? Math.max(0, Math.round((scroll + 225 - e.y) / span)) : 0,
    y = Math.round(225 + (scroll + 225 - e.y - lap * span) * e.pace);
  if (y < -reach || y > 450 + reach) return;
  const frame = e.sprite.length > 1 ? e.sprite.at(time + (e.roll || 0) * 0.7) : 0;
  const x = Math.round(e.x - orbit.lean * e.pace * 5);
  low.sprite(e.sprite, frame, x, y, LIT, SHADE);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y);
  folk(view, e, x, y, low, low, LIT, SHADE);
}

sector(6, {
  pace: 60,
  ambient,
  layers: orbit.layers,
  hard: 0.55,
  airless: true,
  still: true,
  gloss: 0.8,
  build: (...rest) => orbit.build(...rest),
  mirror: () => orbit.mirror,
  dawn: () => orbit.lit,
  warm(scene, light) {
    const view = { game: { player: { x: 270 } }, scroll: 0, time: 0, dt: 0 };
    orbit.draw(view);
    orbit.batch.upload(orbit.layers);
    orbit.render(scene, light, view);
  },
  draw(view) {
    orbit.draw(view);
    for (const e of STAGE.life) dead(view, e);
  },
  render: (scene, light, view, reuse) => orbit.render(scene, light, view, reuse),
});
