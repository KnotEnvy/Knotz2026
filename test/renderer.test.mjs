import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Game } from '../src/game.js';
import { actorFor, allSectors, sectorFor } from '../src/gfx/registry.js';
import { Batch } from '../src/gfx/core/batch.js';
import { Screen } from '../src/gfx/core/screen.js';
import { Sea } from '../src/gfx/sea/sea.js';
import { Atlas } from '../src/gfx/core/atlas.js';
import { FramePacer } from '../src/gfx/pacer.js';
import { Quality } from '../src/gfx/quality.js';
import { Renderer } from '../src/gfx/renderer.js';
import { states } from '../src/gfx/sea/states.js';
import { hot } from '../src/gfx/actors/common.js';
import { muster } from '../src/gfx/actors/bosses/common.js';
import { along } from '../src/gfx/sectors/stage.js';
import { inspectAtlas } from '../art/tools/atlas.mjs';
import { runtimeFiles } from '../scripts/runtime.mjs';

const ENEMIES = [
  'scout', 'wing', 'ace', 'bomber', 'carrier', 'turret', 'mini', 'interceptor', 'fireboat', 'periscope', 'hull', 'hullTurret', 'scavenger', 'mine', 'torpedoEnemy',
  'boxBomber', 'tailGunner', 'skyAce', 'foundry', 'foundryBay', 'drone', 'echo', 'mirrorEscort', 'satellite', 'station', 'stationTurret', 'tether',
];

test('every sprite the code asks for is in the atlas, and the atlas matches its sources', async () => {
  const { missing, stale } = await inspectAtlas();
  assert.deepEqual(missing, []);
  assert.equal(stale, false, 'run npm run art');
});

test('a sprite without art stops the game from loading', () => {
  assert.throws(() => new Atlas('file:///').read({ groups: {}, sprites: {} }), /Missing sprites: .*world\/trolley/);
});

test('every enemy, boss and sector has a drawing', () => {
  for (const type of ENEMIES) assert.equal(typeof actorFor(type), 'function', type);
  for (const layer of ['player', 'shots', 'bullets', 'hazards', 'pickups']) assert.equal(typeof actorFor(layer), 'function', layer);
  for (let stage = 1; stage <= 6; stage++) {
    const game = new Game({ seed: 5 });
    game.startDrill(stage);
    assert.equal(typeof actorFor('boss:' + game.boss.name), 'function', game.boss.name);
    const sector = sectorFor(stage);
    assert.ok(sector.sea || typeof sector.render === 'function', 'sector ' + stage);
    assert.equal(sector.pace % 60, 0, 'the world must move whole pixels at 60 Hz');
  }
});

test('shaders read lists at fixed places only: an index worked out while drawing stops the graphics of an iPhone 12', () => {
  const programs = new Map(), nothing = new Proxy(() => {}, { get: () => nothing, apply: () => nothing });
  const gpu = new Proxy({}, { get: (_, key) => (key === 'program' ? (name, ...sources) => programs.set(name, sources.slice(0, 2).join('\n')) : nothing) });
  new Batch(gpu, nothing);
  new Screen({ width: 1, height: 1 }).build(gpu);
  new Sea().build(gpu, nothing, 286, 466);
  for (const sector of allSectors()) sector.build?.(gpu, nothing, 286, 466);
  for (const name of ['sprite', 'splat', 'ripple', 'foam', 'sea', 'drawn', 'clouds', 'orbit']) assert.ok(programs.has(name), name);
  for (const [name, source] of programs) {
    const lists = [...source.matchAll(/\b(\w+)\[\d+\](?=[,;=])/g)].map(m => m[1]), body = source.replace(/^\s*uniform [^;]*;/gm, '');
    for (const list of new Set(lists)) assert.doesNotMatch(body, new RegExp('\\b' + list + '\\[(?!\\d+\\])'), name);
    assert.doesNotMatch(body, /\w\[\d+\]\s*=/, name);
  }
});

test('sea states share one shape', () => {
  const [first, ...rest] = Object.entries(states);
  const needed = Object.keys(first[1]);
  for (const [name, state] of rest) for (const key of needed) assert.ok(key in state, name + ' lacks ' + key);
  for (const [name, state] of Object.entries(states)) {
    assert.ok(state.ramp.length <= (state.drawn ? 24 : 12), name);
    assert.equal(state.swell.length, 4, name);
    assert.equal(state.foam.length, 3, name);
  }
});

test('gunboats keep to the clear water of the sector 1 stage', async () => {
  const { lanes, loop, speed } = JSON.parse(await readFile(new URL('../art/world/sector1.json', import.meta.url), 'utf8'));
  assert.equal(speed, sectorFor(1).pace);
  const game = new Game({ seed: 5 }), pace = sectorFor(1).pace, seen = new Set();
  game._start();
  while (game.stage === 1 && !game.boss) {
    game.player.invuln = 9;
    game.update(1 / 60, {});
    for (const e of game.enemies) {
      const row = e.y / 2;
      if (e.type !== 'turret' || e.lee || row < -40 || row > 490) continue;
      seen.add(e.id);
      const at = (game.scroll * pace) / 137 + 450 - row, lane = lanes.find(l => at >= l.from && at < l.to);
      assert.ok(
        at < loop[1] && lane?.x && e.x / 2 >= lane.x[0] && e.x / 2 <= lane.x[1],
        'gunboat at ' + Math.round(e.x / 2) + ' meets land ' + Math.round(at) + ' up the stage',
      );
    }
  }
  assert.ok(seen.size >= 3);
});

test('a stage repeats its loop without gaps once the boss is on', () => {
  const list = [{ y: 100 }, { y: 1100 }, { y: 1500 }, { y: 1900 }];
  for (let scroll = 0; scroll < 9000; scroll += 61) {
    const rows = [...along(list, [1000, 2000], scroll, () => 60)].map(({ item, y }) => item.y + ':' + y);
    assert.equal(new Set(rows).size, rows.length);
    const near = scroll > 1600 ? 1 : 0;
    assert.ok(rows.length >= near, 'empty at ' + scroll);
  }
});

test('the frame pacer turns jittery 60 Hz callbacks into even steps and keeps real time', () => {
  const pacer = new FramePacer();
  let total = 0, real = 0;
  const steps = [];
  for (let i = 0; i < 600; i++) {
    const gap = 1000 / 60 + ((i % 3) - 1) * 1.4;
    real += gap / 1000;
    const dt = pacer.step(gap, true);
    total += dt;
    if (i > 120) steps.push(dt);
  }
  assert.ok(Math.abs(total - real) < 0.05);
  assert.ok(Math.max(...steps) - Math.min(...steps) < 0.0012);
});

const feed = (quality, gap, seconds) => {
  for (let t = 0; t < seconds * 1000; t += gap(quality.level)) quality.step(gap(quality.level));
  return quality.level;
};

test('quality steps down when frames run long, stays put when they do not, and climbs back', () => {
  const quality = new Quality();
  assert.equal(
    feed(quality, () => 16.7, 30),
    0,
  );
  assert.equal(
    feed(quality, level => (level ? 17 : 34), 6),
    1,
    'one step is enough here',
  );
  assert.equal(
    feed(quality, () => 16.7, 27),
    0,
    'back up after a calm spell',
  );
  assert.equal(
    feed(quality, () => 50, 8),
    2,
  );
  quality.step(5000);
  assert.equal(quality.level, 2, 'a hidden tab says nothing about speed');
});

test('a display that only refreshes slowly keeps full quality', () => {
  assert.equal(
    feed(new Quality(), () => 33.3, 40),
    0,
  );
});

test('a sector can swing the flow sideways and it eases back when released', () => {
  const renderer = Object.create(Renderer.prototype), sector = { pace: 60 }, view = { scroll: 0, across: 0 };
  const flow = { ahead: 60, across: 0, wantAhead: 60, wantAcross: 0, x: 0, y: 0 };
  Object.assign(renderer, { sector, view, flow, lastRun: 0 });
  const game = { stage: 4, scroll: 0, _acc: 0 },
    run = (seconds, steer) => {
      let most = 0;
      for (let i = 0; i < seconds * 60; i++) {
        if (steer) Object.assign(flow, { wantAhead: 0, wantAcross: 60 });
        game.scroll += (112 + 100) / 60;
        renderer.travel(game);
        most = Math.max(most, Math.abs(view.slide), Math.abs(view.drift));
      }
      return most;
    };
  run(2);
  assert.ok(Math.abs(view.scroll - 120) <= 1 && view.across === 0);
  assert.ok(run(6, true) <= 1, 'never jumps more than a pixel a frame');
  assert.deepEqual([flow.ahead, flow.across, view.slide, view.drift], [0, 60, 0, -1]);
  run(6);
  assert.deepEqual([flow.ahead, flow.across, view.slide, view.drift], [60, 0, 1, 0]);
});

test('a big target under steady fire shows its painting; a phase change still flashes it whole', () => {
  const boss = { w: 98, h: 55, r: 70, age: 0, flash: 0, phaseStart: 0 }, alpha = () => hot(boss) >>> 24;
  let lit = 0;
  for (let i = 0; i < 600; i++) {
    boss.age += 1 / 60;
    boss.flash = 0.5;
    if (alpha() > 0) lit++;
  }
  assert.ok(lit / 600 < 0.12, 'washed out for ' + lit + ' of 600 frames');
  boss.phaseStart = boss.age;
  boss.age += 1 / 60;
  assert.ok(alpha() > 200);
});

test('the public file list follows the code', async () => {
  const files = [...(await runtimeFiles()).keys()];
  for (const file of [
    'index.html', 'src/main.js', 'src/gfx/renderer.js', 'src/gfx/sectors/sector6.js', 'assets/atlas/atlas.json', 'assets/atlas/page-0.png',
    'css/screens.css', 'assets/ui/kit.png', 'assets/fonts/text.woff2', 'assets/brand/og-image.png',
  ])
    assert.ok(files.includes(file), file);
  assert.ok(files.every(file => !/^(art|test|qa|scripts)\//.test(file)));
});

test('a boss met again in a new drill starts with nothing broken', () => {
  const first = { id: 1 }, again = { id: 1 }, whole = () => ({ pots: ['home', 'home'] });
  muster(first, whole).pots[0] = 'gone';
  assert.equal(muster(first, whole).pots[0], 'gone');
  assert.deepEqual(muster(again, whole).pots, ['home', 'home']);
});

test('beams left behind in a drill do not follow the player into the next sector', async () => {
  new Atlas('file:///').read(JSON.parse(await readFile(new URL('../assets/atlas/atlas.json', import.meta.url), 'utf8')));
  const nothing = new Proxy(() => {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing });
  const leaving = [], air = { whole: (...craft) => leaving.push(craft) };
  const view = sky => ({ game: { tells: [], enemies: [] }, mounts: new Map(), fx: { random: () => 1 }, bullets: nothing, light: nothing, air, sky, time: 1, dt: 1 / 60, drift: 0, slide: 0 });
  const beam = { id: 1, kind: 'laser', orient: 'v', pos: 200, from: 100, to: 900, warn: 1, on: 1, age: 0.5, state: 'warn' };
  const drawing = actorFor('hazards'), list = [beam];
  drawing(list, view(nothing));
  assert.equal(leaving.length, 1, 'the emitter stands at its post');
  drawing([], view(null));
  assert.equal(leaving.length, 1, 'and is not there in a new run');
  drawing(list, view(nothing));
  list.length = 0;
  drawing(list, view(nothing));
  assert.equal(leaving.length, 3, 'in its own run it flies off');
});
