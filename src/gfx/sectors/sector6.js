import { art } from '../core/atlas.js';
import { sector } from '../registry.js';
import { Orbit } from '../sky/orbit.js';

const TILES = [art('world/night_earth', 'dev/night_earth'), art('world/orbit_weather', 'dev/orbit_weather')];
const WRECKAGE = [
  { sprite: art('world/debris_far', 'dev/debris_far'), count: 11, pace: .5, spin: 3, tint: '#7480a0' },
  { sprite: art('world/debris_mid', 'dev/debris_mid'), count: 5, pace: .9, spin: 4, tint: '#a4b0c8' },
  { sprite: art('world/debris_near', 'dev/debris_near'), count: 2, pace: 1.6, spin: 3, tint: '#c4cede' },
];
const orbit = new Orbit(TILES, WRECKAGE, {
  radius: 390, middle: 178, pace: [.22, .3], ambient: [1, 1, 1],
  top: view => 58 + Math.min(1, view.scroll / 5400) * 84,
  stars: ['#56628c', '#7f8fbc', '#b8c8ee', '#ffe2b8'],
  curtain: ['#7dffc0', '#38d6b0', '#3a8ad0', '#4a48b0', '#3a2c80'],
  air: ['#fff6e0', '#8fd4ff', '#3f82d6', '#234a92', '#152a5c'],
  city: ['#a8603c', '#f0a85c', '#fff0c0'], sun: ['#54609c', '#c88a78', '#ffe6bc'],
  space: '#05060f',
});

sector(6, {
  pace: 60, ambient: [.86, .9, 1], layers: orbit.layers, hard: .55, still: true, gloss: .8,
  build: (...rest) => orbit.build(...rest),
  mirror: () => orbit.mirror,
  warm(scene, light) { const view = { game: { player: { x: 270 } }, scroll: 0, time: 0, dt: 0 }; orbit.draw(view); orbit.batch.upload(orbit.layers); orbit.render(scene, light, view); },
  draw: view => orbit.draw(view),
  render: (scene, light, view, reuse) => orbit.render(scene, light, view, reuse),
});
