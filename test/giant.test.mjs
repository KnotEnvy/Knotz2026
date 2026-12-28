import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STAGE_BEATS } from './support/steady.js';
import { GIANT, GIANT_RIG, WRECK, WRECK_TIME } from '../src/sim/giant.js';

const FRAME = 1 / 60, BEAT = STAGE_BEATS[1].find(b => b[1] === 'giant'), GOES = BEAT[0] + GIANT.lead + GIANT.pass + GIANT.holds;
const meet = (x = 90, y = 800) => {
  const game = new Game();
  game.update(0, { start: true });
  Object.assign(game, { stage: 1, stageTime: BEAT[0], scroll: BEAT[0] * 137, _beatIndex: 999, _laneIndex: 999 });
  Object.assign(game.player, { x, y });
  game._spawnStageBeat('giant', BEAT[2]);
  const giant = game.enemies.find(e => e.type === 'giant'), parts = game.enemies.filter(e => e.type === 'giantPart'), log = [...game.events];
  const fly = (seconds, look, safe = true) => {
    for (let t = 0; t < seconds; t += FRAME) {
      if (safe) game.player.invuln = 9;
      game._reserveAt = Infinity;
      game.update(FRAME, {});
      log.push(...game.events);
      look?.(t + FRAME);
    }
  };
  const down = list => {
    game.events = [];
    for (const e of list) game._killEnemy(e);
    log.push(...game.events);
  };
  return { game, giant, parts, log, fly, down, hangs: () => fly(GIANT.lead + GIANT.pass + 0.1), of: kind => parts.filter(e => e.kind === kind) };
};
const said = (log, type) => log.filter(e => e.type === type);

test('the giant tells of herself, then comes up from below on her own side and leaves room on the other', () => {
  const { game, giant, parts, log, fly } = meet();
  assert.deepEqual([parts.length, parts.filter(e => e.kind === 'engine').length], [GIANT_RIG.length, 6]);
  assert.deepEqual(said(log, 'giantShadow').map(e => e.value), [1]);
  assert.ok(game.tells.some(t => t.y > 860 && t.spread && t.life >= GIANT.lead));
  let first = null, room = Infinity;
  fly(GIANT.lead + GIANT.pass, t => {
    for (let x = 46; x <= 494; x += 8)
      for (let y = 230; y <= 820; y += 10) {
        Object.assign(game.player, { x, y });
        if (giant.phasing || !game._craftTouches(giant)) continue;
        first ??= t;
        room = Math.min(room, x);
      }
    Object.assign(game.player, { x: 90, y: 800 });
  });
  assert.ok(first >= 1.6, 'nothing of her can touch anyone for ' + first);
  assert.ok(room > 180, 'free air up to ' + room);
  assert.equal(giant.state, 'hang');
});

test('her body costs one hit and pushes the pilot out into the open', () => {
  const { game, fly, giant } = meet(380, 780), { player } = game;
  player.invuln = 0;
  fly(GIANT.lead + GIANT.pass, () => (game.bullets.length = 0), false);
  assert.equal(game.stats.hitsTaken, 1);
  assert.ok(player.x < 380 && !giant.dead);
});

test('guns follow the pilot, never fire point-blank or while they are below them, and each one lost is a pattern less', () => {
  const { game, fly, hangs, parts, down } = meet(200, 780);
  const was = game._bullet, shots = [];
  game._bullet = function (x, y, ...rest) {
    shots.push([Math.hypot(x - this.player.x, y - this.player.y), y < this.player.y, rest[2]]);
    return was.call(this, x, y, ...rest);
  };
  hangs();
  fly(6);
  assert.ok(shots.every(([d, above]) => above && d >= 150));
  assert.deepEqual([...new Set(shots.map(s => s[2]))].sort(), ['amber', 'magenta', 'red', 'rose']);
  down(parts.filter(e => ['tail', 'back', 'waist'].includes(e.kind)));
  shots.length = 0;
  fly(5);
  assert.deepEqual([...new Set(shots.map(s => s[2]))], ['rose']);
});

test('with every gun gone her open bay fires on, in slow fans with room between the shots', () => {
  const { giant, fly, hangs, parts, down, log } = meet(200, 780), bays = () => said(log, 'giantFire').filter(e => e.value === 'bay').length;
  hangs();
  down(parts.filter(e => e.kind !== 'engine').slice(1));
  fly(2);
  assert.equal(bays(), 0);
  down(parts.filter(e => e.kind !== 'engine'));
  fly(GIANT.bay.first + GIANT.bay.every * 1.5);
  assert.ok(!giant.dead && bays() === 2, bays() + ' fans');
  assert.ok(Math.sin(GIANT.bay.step) * 300 > 60);
});

test('her engines carry her: lost on one side she leans and slides, and without the last one she falls', () => {
  const { giant, fly, hangs, down, of, log } = meet();
  hangs();
  fly(3);
  const { x, y } = giant, near = of('engine').filter(e => e.ox < 0);
  down(near.slice(0, 2));
  fly(4);
  assert.ok(giant.lean < -0.8 && giant.x < x - 15 && giant.y > y + 8);
  assert.deepEqual(said(log, 'giantHurt').map(e => [e.value, e.left]), [['engine', 9], ['engine', 8]]);
  down(of('engine'));
  assert.ok(giant.dead);
});

test('the hull shrugs off fire until four parts are gone, and no single blow takes a part', () => {
  const { game, giant, parts, hangs, down, log } = meet();
  hangs();
  const strike = () => {
    const before = giant.hp;
    game._damageEnemy(giant, 100);
    return before - giant.hp;
  };
  assert.ok(strike() < 15);
  game._damageEnemy(parts[0], 1e6);
  assert.ok(parts[0].hp > 0);
  down(parts.slice(6));
  assert.equal(strike(), 100);
  assert.ok(said(log, 'giantHurt').some(e => e.value === 'hull'));
});

test('her fall lasts five to seven seconds, harms nobody, runs through its phases in order and pays', () => {
  const { game, giant, fly, hangs, down, log } = meet(270, 500), states = [];
  hangs();
  down([giant]);
  assert.ok(WRECK_TIME >= 5 && WRECK_TIME <= 7);
  fly(WRECK_TIME - 0.1, () => {
    const wreck = game.enemies.find(e => e.type === 'giantWreck');
    if (states.at(-1) !== wreck.state) states.push(wreck.state);
    const { player } = game, { x, y } = player;
    Object.assign(player, { x: wreck.x, y: wreck.y, invuln: 0 });
    game._meetCraft();
    Object.assign(player, { x, y });
  });
  assert.deepEqual(states, WRECK.map(([name]) => name));
  assert.equal(game.stats.hitsTaken, 0);
  fly(0.3);
  assert.equal(game.enemies.length, 0);
  assert.deepEqual(said(log, 'drop').filter(e => !e.recovery).map(e => e.value).sort(), ['escort', 'power', 'shield']);
  assert.deepEqual([said(log, 'giantDown').length, said(log, 'giantGone').length], [1, 0]);
});

test('left alone she flies off, pays nothing and is gone long before the flagship is announced', () => {
  const { game, fly, log } = meet();
  fly(GOES - BEAT[0] + 5);
  assert.equal(game.enemies.length, 0);
  assert.deepEqual([said(log, 'giantGone').length, said(log, 'drop').length, game.sector.downed, game.sector.entered], [1, 0, 0, 1]);
  assert.ok(game.stageTime + WRECK_TIME < game.stageGoal[1] - 15);
});
