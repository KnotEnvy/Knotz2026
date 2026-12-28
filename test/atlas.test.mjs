import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { Game } from '../src/game.js';
import { Flight } from '../src/flight.js';
import { ACT_PAGE } from '../src/gfx/transitions.js';
import { art, Atlas } from '../src/gfx/core/atlas.js';
import { Layer } from '../src/gfx/core/batch.js';
import { fieldArt, Renderer } from '../src/gfx/renderer.js';
import { states } from '../src/gfx/sea/states.js';

const data = JSON.parse(await readFile(new URL('../assets/atlas/atlas.json', import.meta.url), 'utf8'));
const Sprite = Object.getPrototypeOf(art('enemies/tell'));
const SHIPS = ['kestrel', 'manta', 'wraith'];

for (let stage = 1; stage <= 6; stage++)
  test('sector ' + stage + ' only draws pictures that are loaded for it and asks for no tag or point they lack', () => {
    new Atlas('file:///').read(data);
    const drawn = new Map(), lacking = new Set(), { frame } = Layer.prototype, { tag, point } = Sprite,
      renderer = Object.assign(new Renderer({}), { gpu: {}, atlas: { has: () => true, want() {} }, compose() {} }),
      game = new Game({ seed: 7 });
    Layer.prototype.frame = function (sprite, cut, ...rest) {
      if (cut) drawn.set(sprite.name, sprite.group);
      return frame.call(this, sprite, cut, ...rest);
    };
    Sprite.tag = function (name) {
      if (typeof name === 'string' && !this.tags[name]) lacking.add(this.name + ' ' + name);
      return tag.call(this, name);
    };
    Sprite.point = function (name, cut) {
      if (!this.points[name]) lacking.add(this.name + ' . ' + name);
      return point.call(this, name, cut);
    };
    renderer.sea.prepare(states);
    game.selectShip(SHIPS[stage % 3]);
    game.update(0, {});
    game.update(0, { start: true });
    Object.assign(game, { stage, stageTime: 0 });
    Object.assign(game.player, { level: 4 });
    try {
      for (let n = 0; n < 7200 && game.stage === stage && game.mode === 'playing'; n++) {
        const t = n / 60, sway = Math.sin(t * 1.3), pitch = Math.sin(t * 0.7);
        Object.assign(game.player, { invuln: 9, lives: 5, bombs: n % 600 ? game.player.bombs : 2 });
        if (game.boss && n % 600 === 0) game.boss.hp = Math.max(1, game.boss.hp * 0.6);
        game.update(1 / 60, {
          fire: true,
          left: sway < -0.4,
          right: sway > 0.4,
          up: pitch < -0.8,
          down: pitch > 0.8,
          bomb: n % 700 === 5,
          roll: n % 300 === 7,
        });
        if (n % 4 === 0 && game.stage === stage) renderer.draw(game, 1 / 15, {});
        game.events.length = 0;
      }
    } finally {
      Layer.prototype.frame = frame;
      Object.assign(Sprite, { tag, point });
    }
    assert.ok(drawn.size > 40);
    assert.deepEqual(
      [...drawn].filter(([, group]) => group && !fieldArt(stage).includes(group)),
      [],
    );
    assert.deepEqual([...lacking], []);
  });

test('groups that can be on screen together never share a texture unit', () => {
  const unit = name => data.groups[name].unit;
  for (const names of [
    ['base', 'title', 'route', 'play', 'sector1'],
    ['base', 'play', 'title', 'ending', 'sector6'],
    ...[1, 2, 3, 4, 5].map(n => ['base', 'play', 'route', 'act', 'sector' + n, 'sector' + (n + 1)]),
  ])
    assert.equal(new Set(names.map(unit)).size, names.length, names.join(' '));
});

const image = size => ({
  width: size,
  height: size,
  close() {
    this.closed = true;
  },
});
function fake(files) {
  const atlas = new Atlas('file:///'),
    asked = [],
    live = new Set(),
    images = [];
  atlas.gpu = {
    texture: (w, h) => {
      const t = { w, h };
      live.add(t);
      return t;
    },
    leaf() {},
    free: t => live.delete(t),
  };
  atlas.get = async file => {
    asked.push(file);
    return { file, text: async () => '{}' };
  };
  globalThis.createImageBitmap = async () => {
    const i = image(4);
    images.push(i);
    return i;
  };
  for (const [name, [unit, pages]] of Object.entries(files))
    atlas.groups.set(name, { name, unit, w: 4, h: 4, pages, files: pages, frames: [{ leaf: 0, page: -1 }], state: 'away' });
  atlas.rebuild();
  return {
    atlas,
    asked,
    live,
    images,
    settle: async () => {
      for (let i = 0; i < 20; i++) {
        await new Promise(setImmediate);
        atlas.step();
      }
    },
  };
}

test('a group is drawn only once all of it has arrived, and is freed when no longer wanted', async () => {
  const { atlas, asked, live, images, settle } = fake({ a: [0, ['1', '2']], b: [1, ['3']], c: [1, ['4']] }), spare = live.size,
    { frames } = atlas.groups.get('a');
  assert.equal(atlas.keep(['a'], ['b']), false);
  assert.equal(frames[0].page, -1);
  await settle();
  assert.ok(atlas.keep(['a'], ['b']));
  assert.equal(frames[0].page, 0);
  assert.equal(live.size, spare + 2);
  atlas.keep(['b'], [], ['c']);
  assert.equal(frames[0].page, -1);
  assert.equal(live.size, spare + 1);
  atlas.keep(['c']);
  await settle();
  assert.ok(atlas.has(['c']) && !atlas.has(['b']));
  atlas.keep(['a']);
  await settle();
  assert.deepEqual(asked, ['1', '2', '3', '4'], 'a file is asked for once');
  assert.ok(
    images.every(i => i.closed),
    'no decoded picture is left behind',
  );
});

test('a group dropped while it loads leaves nothing behind', async () => {
  const { atlas, live, images, settle } = fake({ a: [0, ['1']] }), spare = live.size;
  atlas.keep(['a']);
  await new Promise(setImmediate);
  atlas.keep([]);
  await settle();
  assert.equal(live.size, spare);
  assert.ok(images.every(i => i.closed));
  atlas.keep(['a']);
  await settle();
  assert.ok(atlas.has(['a']));
});

test('the pictures with a height in place of their alpha keep their colours on a phone that multiplies the two', async () => {
  const folder = new URL('../assets/atlas/', import.meta.url), files = (await readdir(folder)).filter(name => name.startsWith('relief-'));
  assert.ok(files.length > 5);
  for (const name of files) {
    const file = await readFile(new URL(name, folder)), parts = [];
    for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12)
      if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
    const pixels = inflateSync(Buffer.concat(parts)), row = file.readUInt32BE(16) * 4 + 1;
    let worst = 0;
    for (let start = 0; start < pixels.length; start += row) {
      assert.equal(pixels[start], 0, name + ': a filtered row');
      for (let at = start + 1; at < start + row; at += 4) {
        const alpha = pixels[at + 3];
        for (let k = at; k < at + 3; k++) worst = Math.max(worst, Math.abs((alpha && Math.round((Math.round((pixels[k] * alpha) / 255) * 255) / alpha)) - pixels[k]));
      }
    }
    assert.ok(worst <= 8, name + ' loses ' + worst + ' of 255');
  }
});

test('flight atlas stock never overlaps adjacent sectors and never evicts active sector across Act II page or pause', async () => {
  const game = new Game({ seed: 11 });
  game.selectShip('kestrel');
  game.update(0, {});
  game.update(0, { start: true });
  game.takeOff();
  const shell = { game, layout: { field: {}, leaf: {} }, settings: {}, career: { ships: {}, bossSeen: 0 } };
  const flight = new Flight(shell);

  for (let stage = 1; stage <= 6; stage++) {
    for (const transition of [0, 3]) {
      for (const paused of [false, true]) {
        for (const paged of [false, true]) {
          game.stage = stage;
          game._transition = transition;
          game.practiceStage = 0;
          flight.card = null;
          flight.paged = paged;
          const [now, soon, later] = flight.stock(paused);
          const resident = new Set(['base', ...now, ...soon]);
          for (const group of fieldArt(stage)) assert.ok(resident.has(group), `stage ${stage} missing ${group}`);
          const sectors = [...resident].filter(name => name.startsWith('sector'));
          assert.deepEqual(sectors, ['sector' + stage], `stage ${stage} resident sectors overlap: ${sectors}`);
          if (stage < 6) assert.ok(later.includes('sector' + (stage + 1)), `stage ${stage} should prefetch next sector`);
        }
      }
    }
  }

  // Simulate Sector 3 actBreak -> actPage -> pause/resume -> Sector 4 card -> Sector 4 airborne with fake Atlas
  const groups = Object.fromEntries(
    ['base', 'play', 'route', 'act', 'title', 'sector3', 'sector4', 'sector5'].map((name, i) => [name, [i, [name + '.png']]]),
  );
  const { atlas, settle } = fake(groups);
  const pages = [];
  let drawn = 0;
  const renderer = {
    atlas,
    ready: names => atlas.has(names),
    page: (_fn, need = ['base']) => {
      pages.push(need);
      return atlas.has(need);
    },
    draw: () => {
      drawn++;
      return true;
    },
  };
  const controls = {
    tapped: () => false,
    read: () => ({}),
    clear() {},
    shots: new Set(),
  };
  const fullShell = {
    game,
    renderer,
    controls,
    audio: { update() {}, stamped() {} },
    settings: { autoFire: false, reducedEffects: false },
    career: { ships: {}, bossSeen: 0, farthestStage: 3 },
    layout: { field: { coarse: false }, leaf: { left: 0, right: 0, top: 0 } },
    hand: 'keys',
    sweep() {},
  };
  const live = new Flight(fullShell);
  const sync = paused => {
    const [now, soon, later] = live.stock(paused);
    atlas.keep(['base', ...now], soon, later);
  };

  game.stage = 3;
  game.boss = null;
  game.enemies = [];
  game._transition = ACT_PAGE - 0.1;
  sync(false);
  await settle();
  assert.ok(atlas.has(['base', 'play', 'sector3', 'route', 'act']));
  assert.ok(!atlas.has(['sector4']), 'sector4 must not upload while sector3 is resident');

  // Step on actPage, then pause and resume while on actPage
  live.frame(1 / 60, 1 / 60);
  assert.equal(live.paged, true);
  assert.equal(live.card, null, 'must not fall back to hold/card on actPage');
  sync(true);
  await settle();
  assert.ok(atlas.has(fieldArt(3)), 'pausing on actPage must keep sector3 loaded');
  sync(false);
  await settle();
  live.frame(1 / 60, 1 / 60);
  assert.equal(live.card, null, 'resuming on actPage must not softlock');

  // Cross into Sector 4 -> route card -> release sector3 & act before landing sector4 -> airborne Sector 4
  game._transition = 1 / 120;
  live.frame(1 / 60, 1 / 60);
  assert.equal(game.stage, 4);
  assert.equal(live.paged, false);
  assert.equal(live.card?.stage, 4);
  sync(false);
  assert.ok(!atlas.has(['sector3']) && !atlas.has(['act']), 'sector3 and act must release on Sector 4 card');
  await settle();
  assert.ok(atlas.has(fieldArt(4)), 'sector4 must finish loading during route card');
  live.card.age = 10;
  live.frame(1 / 60, 1 / 60);
  assert.equal(live.card, null);
  sync(false);
  const before = drawn;
  live.frame(1 / 60, 1 / 60);
  assert.ok(drawn > before, 'Sector 4 must draw airborne frames without stalling');
});
