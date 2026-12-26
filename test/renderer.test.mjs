import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { actorFor, sectorFor } from '../src/gfx/registry.js';
import { choose } from '../src/gfx/core/atlas.js';
import { FramePacer } from '../src/gfx/pacer.js';
import { states } from '../src/gfx/sea/states.js';
import { placed } from '../src/gfx/sectors/place.js';
import { inspectAtlas } from '../art/tools/atlas.mjs';
import { runtimeFiles } from '../scripts/runtime.mjs';

const ENEMIES = ['scout', 'wing', 'ace', 'bomber', 'carrier', 'turret', 'mini', 'interceptor', 'gunboat', 'hull', 'hullTurret', 'scavenger', 'mine', 'torpedoEnemy',
  'boxBomber', 'tailGunner', 'skyAce', 'foundry', 'foundryBay', 'drone', 'echo', 'mirrorEscort', 'satellite', 'station', 'stationTurret', 'tether'];

test('every sprite the code asks for is in the atlas or has a stand-in, and the atlas matches its sources', async () => {
  const { missing, stale } = await inspectAtlas();
  assert.deepEqual(missing, []);
  assert.equal(stale, false, 'run npm run art');
});

test('a sprite with neither art nor a stand-in is reported as missing', () => {
  assert.ok(choose(new Set()).missing.includes('world/quay'));
  assert.ok(!choose(new Set()).missing.includes('bosses/vesper'), 'a size is enough for a placeholder');
});

test('every enemy, boss and sector has a drawing', () => {
  for (const type of ENEMIES) assert.equal(typeof actorFor(type), 'function', type);
  for (const layer of ['player', 'shots', 'bullets', 'hazards', 'pickups', 'unknown']) assert.equal(typeof actorFor(layer), 'function', layer);
  for (let stage = 1; stage <= 6; stage++) {
    const game = new Game({ seed: 5 });
    game.startDrill(stage);
    assert.equal(typeof actorFor('boss:' + game.boss.name), 'function', game.boss.name);
    const sector = sectorFor(stage);
    assert.ok(sector.sea || typeof sector.render === 'function', 'sector ' + stage);
    assert.equal(sector.pace % 60, 0, 'the world must move whole pixels at 60 Hz');
  }
});

test('sea states share one shape', () => {
  const [first, ...rest] = Object.entries(states);
  const needed = Object.keys(first[1]);
  for (const [name, state] of rest) for (const key of needed) assert.ok(key in state, name + ' lacks ' + key);
  for (const [name, state] of Object.entries(states)) { assert.ok(state.ramp.length <= 12, name); assert.equal(state.swell.length, 4, name); assert.equal(state.foam.length, 3, name); }
});

test('scenery repeats without gaps and moves with the scroll', () => {
  const pieces = [{ x: 1, y: 100 }, { x: 2, y: 700 }];
  for (let scroll = 0; scroll < 4000; scroll += 137) {
    const now = [...placed(pieces, 1000, scroll)], next = [...placed(pieces, 1000, scroll + 1)];
    for (const a of now) {
      const b = next.find(o => o.piece === a.piece && o.lap === a.lap);
      if (b) assert.equal(b.y - a.y, 1);
    }
    assert.ok(now.length >= 1);
  }
});

test('the frame pacer turns jittery 60 Hz callbacks into even steps and keeps real time', () => {
  const pacer = new FramePacer();
  let total = 0, real = 0;
  const steps = [];
  for (let i = 0; i < 600; i++) {
    const gap = 1000 / 60 + (i % 3 - 1) * 1.4;
    real += gap / 1000;
    const dt = pacer.step(gap, true);
    total += dt;
    if (i > 120) steps.push(dt);
  }
  assert.ok(Math.abs(total - real) < .05);
  assert.ok(Math.max(...steps) - Math.min(...steps) < .0012);
});

test('the public file list follows the code', async () => {
  const files = [...(await runtimeFiles()).keys()];
  for (const file of ['index.html', 'src/main.js', 'src/gfx/renderer.js', 'src/gfx/sectors/sector6.js', 'assets/atlas/atlas.json', 'assets/atlas/page-0.png', 'css/play.css', 'assets/brand/og-image.png']) assert.ok(files.includes(file), file);
  assert.ok(files.every(file => !/^(art|test|qa|scripts)\//.test(file)));
});
