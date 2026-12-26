import { art } from '../core/atlas.js';
import { sector } from '../registry.js';
import { Clouds, rising } from '../sky/clouds.js';

const TILES = [art('world/cloud_deck', 'dev/cloud_deck'), art('world/storm_deck', 'dev/storm_deck'), art('world/far_sea', 'dev/far_sea'), art('world/cloud_wisps', 'dev/cloud_wisps')];
const AMBIENT = [.86, .82, .86];

const DEPTH = {
  foundry: e => rising(e.age, 3.4, .82, .3) + Math.sin(e.age * .7) * .04,
  boxBomber: e => e.climb ? rising(e.age, 1.5, .7, 0) : 0,
  HALCYON: e => rising(e.age ?? e.t ?? 9, 4.5, .85, .2) + Math.sin((e.age ?? 0) * .5) * .04,
};

const sky = new Clouds(TILES, {
  pace: [1, .5, .16, 1.75],
  cover: view => [.42 + Math.sin(view.scroll / 330) * .12, .8, .3, .7],
  depth: e => DEPTH[e.type === 'boss' ? e.name : e.type]?.(e) || 0,
  wall: ['#8c4d6a', '#5f3a64', '#3c2a52'], stormWall: ['#1f1c3a', '#151430'],
  fire: ['#a8443c', '#e2703a', '#ffb050', '#ffe9b0'],
  shade: '#8c80a8', rim: '#f0b684', dim: '#14142c', bolt: '#cdbcff', haze: '#7a4a6c',
});

sector(5, {
  pace: 60, ambient: [1, .94, .92], sky, layers: sky.layers,
  build: (...rest) => sky.build(...rest),
  warm(scene, light) { sky.begin({ time: 0, dt: 0, slide: 0, drift: 0, scroll: 0 }); sky.render(scene, light, { scroll: 0, across: 0 }, AMBIENT); },
  enter() { sky.reset(); },
  draw() {},
  render(scene, light, view, reuse) { sky.render(scene, light, view, AMBIENT, reuse); },
  veil(scene, light) { sky.veil(scene, light, AMBIENT); },
});
