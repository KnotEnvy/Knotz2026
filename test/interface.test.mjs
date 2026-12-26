import test from 'node:test';
import assert from 'node:assert/strict';
import { compose } from '../src/ui/layout.js';
import { commendations } from '../src/commendations.js';
import { Readout } from '../src/readout.js';
import { SECTORS, STAGES } from '../src/campaign.js';
import { Game } from '../src/game.js';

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

test('common windows get whole pixels, or the scale that fills the height', () => {
  assert.equal(compose({ width: 1920, height: 1080 }).scale, 2.4);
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
});
