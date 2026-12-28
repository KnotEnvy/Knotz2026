import test from 'node:test';
import assert from 'node:assert/strict';
import { HUNTER } from '../src/sim/hunters.js';
import { count, quietSector, step } from './support/steady.js';

const FULL = { level: 40, escorts: 0 };
const hunted = (stage = 5, loadout = FULL) => {
  const game = quietSector(stage, 'kestrel', loadout);
  game.stageTime = HUNTER.early;
  return game;
};
const pair = game => game.enemies.filter(e => e.type === 'hunter');
const calls = events => events.filter(e => e.type === 'hunters').map(e => e.value);

test('some seconds into full power two hunters are called, told of at the lower edge before they can be touched', () => {
  const game = hunted();
  assert.deepEqual(calls(step(game, HUNTER.first - 0.2)), []);
  assert.deepEqual(calls(step(game, 0.4)), ['call']);
  assert.equal(pair(game).length, 2);
  assert.equal(game.tells.length, 2);
  assert.ok(pair(game).every(e => e.phasing && e.y > 900));
  step(game, HUNTER.warn + HUNTER.rise + 0.3);
  assert.ok(pair(game).every(e => !e.phasing && e.state === 'circle' && e.y < 300));
  assert.ok(Math.sign(pair(game)[0].x - 270) !== Math.sign(pair(game)[1].x - 270));
});

test('they come only for full power, from sector 4 on, into an open sky', () => {
  assert.equal(count(step(hunted(5, { level: 20, escorts: 0 }), HUNTER.first + 3), 'hunters'), 0);
  assert.equal(count(step(hunted(3), HUNTER.first + 3), 'hunters'), 0);
  const busy = hunted();
  const crowd = Array.from({ length: HUNTER.crowd + 1 }, (_, i) => busy._enemy('interceptor', 40 + i * 50, 300, { vy: 0, fireAt: 999 }));
  assert.equal(count(step(busy, 0.1), 'hunters'), 0);
  busy.dread.hunt = 0;
  assert.equal(count(step(busy, 0.1), 'hunters'), 0, 'not with ' + crowd.length + ' others about');
  const late = hunted();
  late.stageGoal = late.stageGoal.with(5, late.stageTime + HUNTER.clear - 1);
  late.dread.hunt = 0;
  assert.equal(count(step(late, 0.5), 'hunters'), 0, 'not so near the flagship');
});

test('they fire in turn, the last one alone fires faster, and both down pay medals and a shield', () => {
  const game = hunted();
  game.dread.hunt = 0;
  step(game, HUNTER.warn + HUNTER.rise + 0.3);
  const [first, second] = pair(game);
  assert.ok(first.fireAt < second.fireAt);
  step(game, 1.4);
  assert.ok(game.bullets.length > 0);
  game._killEnemy(first);
  assert.equal(second.drop, 'shield');
  assert.ok(game.medals.length >= HUNTER.medals);
  const at = second.fireAt;
  step(game, Math.max(0, at - second.age) + 0.05);
  assert.ok(second.fireAt - at < HUNTER.every * HUNTER.alone + 0.1);
  game.events = [];
  game._killEnemy(second);
  assert.deepEqual(calls(game.events), ['down']);
  assert.ok(game.pickups.some(item => item.type === 'shield'));
});

test('they go home when their time is up, or when full power is lost', () => {
  for (const lose of [false, true]) {
    const game = hunted();
    game.dread.hunt = 0;
    step(game, HUNTER.warn + HUNTER.rise + 0.3);
    if (lose) Object.assign(game.player, { level: 10 });
    const seen = step(game, lose ? 3 : HUNTER.stays + 3);
    assert.deepEqual(calls(seen), ['home']);
    assert.equal(pair(game).length, 0);
  }
});
