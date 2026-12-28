import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { Game as Steady, count, quiet, step } from './support/steady.js';

const nearly = () => {
  const game = quiet();
  game.steady = false;
  game.player.level = 24;
  step(game, 0.1);
  return game;
};

test('the first full power of a flight slows time, then lightning burns the shots around the pilot and stuns what is near', () => {
  const game = nearly(), p = game.player, far = { x: 20, y: 20 };
  const craft = game._enemy('wing', p.x, 420, { vy: 0, fireAt: 0 });
  game._bullet(p.x, p.y - 200, 0, 0, 'red', 5);
  game._bullet(far.x, far.y, 0, 0, 'red', 5);
  p.invuln = 0;
  game._increasePower(1);
  const from = game.time, rise = step(game, 0.4);
  assert.deepEqual(rise.filter(e => e.type === 'fullPower').map(e => e.value), [2]);
  assert.equal(count(rise, 'fullStrike'), 0);
  assert.ok(game.time - from < 0.12, 'slowed: ' + (game.time - from));
  assert.ok(p.invuln > 0);
  const strike = step(game, 0.6);
  assert.equal(count(strike, 'fullStrike'), 1);
  assert.deepEqual(game.bullets.map(({ x, y }) => ({ x, y })), [far]);
  assert.ok(!craft.dead && craft.rattle > game.time);
  assert.equal(count(step(game, 1), 'fullPower'), 0);
  assert.equal(game.tempo, 1);
});

test('full power won back is a growl, not a second strike', () => {
  const game = nearly();
  game._increasePower(1);
  step(game, 2);
  game.player.level = 20;
  assert.equal(count(step(game, 0.1), 'powerFade'), 1);
  assert.equal(game.dread, null);
  game._increasePower(5);
  const again = step(game, 1);
  assert.deepEqual(again.filter(e => e.type === 'fullPower').map(e => e.value), [1]);
  assert.equal(count(again, 'fullStrike'), 0);
  game.reset();
  game._start();
  game.player.level = 30;
  assert.equal(step(game, 0.05).find(e => e.type === 'fullPower').value, 2, 'a new flight begins without it');
});

test('a drill that starts at full power has it from the first frame, without the strike', () => {
  for (const [stage, full] of [[3, false], [4, true], [6, true]]) {
    const game = new Steady();
    game.startDrill(stage);
    assert.equal(!!game.dread, full);
    assert.equal(count(step(game, 0.5), 'fullPower'), 0);
  }
  assert.equal(new Game().dread, null);
});
