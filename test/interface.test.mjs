import test from 'node:test';
import assert from 'node:assert/strict';
import { compose, leaf } from '../src/ui/layout.js';
import { commendations } from '../src/commendations.js';
import { Readout } from '../src/readout.js';
import { FACES } from '../src/gfx/core/faces.js';
import { SECTORS, STAGES } from '../src/campaign.js';
import { Game } from '../src/game.js';
import { Controls } from '../src/controls.js';

const windows = [
  [1920, 1080, 1], [1920, 950, 1], [1366, 768, 1], [1440, 900, 2], [1024, 768, 1], [2560, 1440, 1], [844, 390, 3, true], [390, 844, 3, true],
  [390, 664, 3, true], [320, 568, 2, true], [360, 740, 3, true], [768, 1024, 2, true], [844, 390, 1], [1280, 540, 1], [600, 340, 1],
];

test('the whole field fits every window on one pixel grid', () => {
  for (const [width, height, ratio, coarse] of windows) {
    const box = compose({ width, height, ratio, coarse }), name = width + 'x' + height;
    assert.ok(box.x >= 0 && box.y >= 0, name);
    assert.ok((box.x + 270) * box.scale <= width * ratio + 1 && (box.y + 450) * box.scale <= height * ratio + 1, name);
    assert.ok(Math.abs(box.x * 2 + 270 - box.w) <= 1, name + ' centred');
  }
});

test('whole pixels are automatic where they cost at most a fifth of the height, and can be forced or refused', () => {
  const at = (width, height, more) => compose({ width, height, ...more }).scale;
  for (const [width, height, whole] of [[1920, 1080, 2], [2560, 1440, 3], [3840, 2160, 4], [2560, 1080, 2]]) {
    assert.equal(at(width, height), whole, `${width}x${height}`);
    assert.equal(at(width, height, { pixels: 'always' }), whole);
    assert.equal(at(width, height, { pixels: 'never' }), height / 450, 'filled when refused');
  }
  for (const [width, height, more] of [[1280, 720, {}], [1366, 768, {}], [844, 390, { ratio: 3, coarse: true }]]) {
    assert.ok(!Number.isInteger(at(width, height, more)), `${width}x${height} is filled`);
    assert.ok(Number.isInteger(at(width, height, { ...more, pixels: 'always' })));
  }
});

test('common windows get whole pixels, or the scale that fills the height', () => {
  assert.equal(compose({ width: 1920, height: 1080 }).scale, 2);
  assert.equal(compose({ width: 1920, height: 960 }).scale, 2);
  assert.equal(compose({ width: 390, height: 844, ratio: 3, coarse: true }).scale, 4);
  for (const [width, height] of [[1440, 1000], [1500, 1000]]) {
    const box = compose({ width, height });
    assert.ok(box.wide, `${width}x${height} keeps the desktop layout`);
    assert.ok(450 * box.scale >= height * 0.88);
  }
  assert.ok(450 * compose({ width: 1024, height: 768 }).scale > 750, 'a 4:3 window still fills its height');
  const laptop = compose({ width: 1366, height: 768 });
  assert.deepEqual([laptop.w, laptop.h], [800, 450]);
});

test('upright touch screens keep a sill that thumbs can use, and notches push the field in', () => {
  for (const [width, height, ratio] of windows.filter(w => w[3] && w[0] < w[1])) {
    const box = compose({ width, height, ratio, coarse: true });
    assert.ok(box.sill && box.below * box.css >= 44, width + 'x' + height);
  }
  const notched = compose({ width: 390, height: 844, ratio: 3, coarse: true, inset: { top: 47, right: 0, bottom: 34, left: 0 } });
  assert.ok(notched.y * notched.css >= 47 && notched.below - notched.bottom >= 40);
});

test('the readout follows one sector: name, tally, best score', () => {
  const game = new Game(), readout = new Readout();
  game.update(0, {});
  game.update(0, { start: true });
  readout.update(game, 0);
  assert.deepEqual([readout.beat.stage, readout.signal], [1, SECTORS[1].name]);
  game.score = 5000;
  game.stageTime = 30;
  game._spawnBoss();
  game.events = [{ type: 'bossDown', value: 1 }];
  game._transition = 3;
  game.boss = null;
  readout.update(game, 1 / 60);
  assert.deepEqual(readout.slip.rows[0], ['SCORE', 5000]);
  assert.equal(readout.best, 5000);
});

test('each counter is named once, the first time it changes, after the sector has been announced', () => {
  const game = new Game(), readout = new Readout();
  game.update(0, {});
  game.update(0, { start: true });
  const p = game.player;
  readout.update(game, 0);
  p.level += 1;
  readout.update(game, 1 / 60);
  assert.equal(readout.strip, null);
  game.events = [];
  readout.update(game, 2);
  readout.update(game, 1 / 60);
  assert.equal(readout.strip.text, 'POWER');
  readout.update(game, 3);
  p.level += 1;
  readout.update(game, 1 / 60);
  assert.equal(readout.strip, null);
});

test('the roll is marked once at the moment it is charged, and the mark goes when the roll is spent', () => {
  const game = new Game(), readout = new Readout();
  game.update(0, {});
  game.update(0, { start: true });
  readout.update(game, 0);
  assert.equal(readout.charged, -1);
  game.player.wake = 0.6;
  readout.update(game, 1 / 60);
  assert.equal(readout.charged, 0);
  readout.update(game, 1);
  assert.equal(readout.charged, -1);
  game.player.wake = 0.9;
  readout.update(game, 1 / 60);
  assert.equal(readout.charged, -1);
  game.player.wake = 0.4;
  readout.update(game, 1 / 60);
  game.player.wake = 0.5;
  readout.update(game, 1 / 60);
  assert.equal(readout.charged, 0);
  game.player.wake = 0;
  readout.update(game, 1 / 60);
  assert.equal(readout.charged, -1);
});

test('every sector names a flagship with three phases, and medals stay honest', () => {
  for (const n of STAGES) assert.ok(SECTORS[n].phases.length === 3 && SECTORS[n].advice && SECTORS[n].flagship);
  const base = {
    outcome: 'victory',
    practiceStage: 0,
    stage: 6,
    hitsTaken: 2,
    livesLost: 1,
    grazes: 10,
    accuracy: 0.5,
    shotsFired: 900,
    conversions: 1,
    reactorsBroken: 0,
    kills: 100,
  };
  assert.deepEqual(
    commendations(base).map(m => m.name),
    ['Fleet breaker'],
  );
  assert.equal(commendations({ ...base, hitsTaken: 0 })[0].name, 'Untouched');
  assert.deepEqual(commendations({ ...base, outcome: 'gameover', stage: 1 }), []);
  const names = more => commendations({ ...base, shipId: 'kestrel', ...more }).map(m => m.name);
  assert.deepEqual(names({ grazes: 140, kills: 1450, accuracy: 0.36, conversions: 25 }), ['Fleet breaker'], 'an ordinary clear earns no medal for skill');
  assert.deepEqual(names({ grazes: 210, accuracy: 0.41, conversions: 70 }), ['Fleet breaker', 'Graze master', 'Sharpshooter', 'Wake rider']);
});

const HAND = [
  [844, 390, 3], [844, 340, 3], [932, 430, 3], [740, 360, 3], [667, 375, 2], [568, 320, 2],
];

test('a phone on its side gets menus on a grid of their own, never smaller than the field', () => {
  for (const [width, height, ratio] of HAND) {
    const view = { width, height, ratio, coarse: true }, field = compose(view), page = leaf(view), name = width + 'x' + height;
    assert.ok(page.low && !page.wide && !page.sill, name);
    assert.ok(page.scale > field.scale && page.css >= 1, name + ' reads');
    assert.ok(page.w >= 505 && page.h >= 291, `${name} holds a page: ${page.w}x${page.h}`);
    assert.ok(page.thumb * page.css >= 44, name);
    assert.ok(450 * field.scale >= height * ratio * 0.92, name + ' field fills the height');
  }
  const notched = leaf({ width: 844, height: 390, ratio: 3, coarse: true, inset: { top: 0, right: 47, bottom: 21, left: 47 } });
  assert.ok(notched.w - notched.left - notched.right >= 505 && notched.left * notched.css >= 47);
});

test('every other window has one grid for menus and field', () => {
  for (const [width, height, ratio, coarse] of windows.filter(w => w[1] >= 450 || w[0] < w[1])) {
    const view = { width, height, ratio, coarse };
    assert.deepEqual(leaf(view), compose(view), width + 'x' + height);
  }
});

test('a tablet on its side has the full desk beside the field', () => {
  for (const [width, height] of [[1024, 768], [1180, 820], [1133, 744], [1366, 1024]]) {
    const box = compose({ width, height, ratio: 2, coarse: true });
    assert.ok(box.wide && !box.upright, width + 'x' + height);
    assert.ok(450 * box.css >= height * 0.8, width + 'x' + height);
  }
  assert.ok(compose({ width: 768, height: 1024, ratio: 2, coarse: true }).upright);
});

test('a finger that is down when the window changes goes on from where the aircraft is', () => {
  const heard = {}, canvas = { addEventListener: (type, hear) => (heard[type] = hear), setPointerCapture() {}, focus() {} }, player = { x: 300, y: 700 };
  let zoom = 1;
  const controls = new Controls(canvas, (x, y) => ({ x: x * zoom, y: y * zoom }));
  Object.assign(controls, { live: () => true, player: () => player });
  const finger = (x, y) => ({ pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, preventDefault() {} });
  heard.pointerdown(finger(100, 100));
  heard.pointermove(finger(110, 90));
  assert.deepEqual(controls.aim, { x: 310, y: 690 });
  Object.assign(player, controls.aim);
  zoom = 2;
  controls.anchor();
  assert.deepEqual(controls.aim, { x: 310, y: 690 });
  heard.pointermove(finger(115, 90));
  assert.deepEqual(controls.aim, { x: 320, y: 690 });
  controls.clear();
  controls.anchor();
  assert.equal(controls.pointer, null);
});

const inLarge = text => {
  const { advance, kern, space } = FACES.display;
  return [...text.toUpperCase()].reduce((w, ch, i, all) => w + (kern[all[i - 1] + ch] || 0) + (advance[ch] || space), 0);
};

test('every message fits the field in the large face of a phone on its side', () => {
  const readout = new Readout(), said = [], game = new Game();
  readout.say = (text, _, { note } = {}) => said.push(text, note);
  for (const key of ['level', 'escorts', 'sidewinder', 'signature', 'shield', 'reflector', 'bombs', 'lives']) {
    readout.unnamed = [key];
    readout.watchStores(game.player, 0);
  }
  game.boss = { plate: { left: 1 } };
  for (const event of [
    { type: 'bossEnter' }, { type: 'bossGuard' }, { type: 'reactorOpen', value: -1 }, { type: 'reactorOpen', value: 1 }, { type: 'extend' },
    { type: 'arsenalScatter' }, { type: 'escortDown', value: 5 }, { type: 'lifeLost' },
  ])
    readout.hear(event, Object.assign(game, { practiceStage: 1 }));
  assert.ok(said.length >= 28, 'all of them were said');
  for (const text of said.filter(Boolean)) assert.ok(inLarge(text) <= 256, `${text} is ${inLarge(text)} wide`);
});

test('medals write their thousands as the flight record does', () => {
  const [, , grazes] = commendations({ outcome: 'victory', stage: 6, shipId: 'manta', hitsTaken: 0, livesLost: 0, grazes: 1270, accuracy: 0, kills: 0 });
  assert.equal(grazes.note, '1,270 grazes');
});
