import test from 'node:test';
import assert from 'node:assert/strict';
import { count, give, kit, quiet, step, types } from './support/steady.js';

const wing = (escorts, ship) => {
  const game = quiet(ship), p = game.player;
  kit(game, { escorts, shield: 0 });
  game._flyEscorts(1 / 60);
  for (const slot of p.escortSlots) {
    [slot.x, slot.y] = game._escortBerth(slot);
    slot.guard = 0;
  }
  p.invuln = 0;
  game.events = [];
  return game;
};
const shot = (game, { x, y }, r = 5) => game._bullet(x, y, Math.PI / 2, 0, 'red', r);
const meet = game => {
  game.events = [];
  game._collide();
  return game.events.filter(e => e.type.startsWith('escort'));
};
const ready = game => {
  for (const slot of game.player.escortSlots) slot.guard = 0;
};
const places = game => game.player.escortSlots.map(s => [s.side, s.rank]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);

test('a wingman takes three direct hits, each costs the enemy its bullet, and the third brings it down', () => {
  const game = wing(6), p = game.player, target = p.escortSlots[2], told = [];
  for (let i = 0; i < 3; i++) {
    const b = shot(game, target);
    told.push(...meet(game));
    assert.ok(b.dead, 'the bullet is spent');
    ready(game);
  }
  assert.deepEqual(told.map(e => [e.type, e.value, e.slot]), [['escortHit', 2, 2], ['escortHit', 1, 2], ['escortDown', 5, 2]]);
  assert.equal(told[2].side, -1);
  assert.equal(p.escorts, 5);
  assert.equal(p.escortSlots.length, 5);
  assert.ok(!p.escortSlots.includes(target));
  assert.deepEqual([p.hp, game.combo, p.level], [4, 1, 2], 'and costs nothing but its gun');
});

test('one spread cannot take two points, near misses and rolls take none', () => {
  const game = wing(2), [a, b] = game.player.escortSlots;
  for (let i = 0; i < 5; i++) shot(game, a);
  const late = shot(game, b);
  assert.equal(meet(game).length, 1);
  assert.equal(game.bullets.filter(o => !o.dead).length, 5, 'the rest fly on');
  assert.ok(!late.dead, 'its mates are covered for a moment too');
  const calm = wing(2), [c] = calm.player.escortSlots;
  shot(calm, { x: c.x - 13, y: c.y });
  assert.equal(meet(calm).length, 0, 'wings may brush past');
  calm.bullets.length = 0;
  shot(calm, c);
  calm.player.roll = 0.2;
  assert.equal(meet(calm).length, 0, 'the barrel roll covers them');
  calm.player.roll = 0;
  calm.player.invuln = 1;
  assert.equal(meet(calm).length, 0, 'and so does grace after a hit');
});

test('a craft that rams a wingman hurts it and is hurt', () => {
  const game = wing(2), slot = game.player.escortSlots[1], e = game._enemy('bomber', slot.x + 20, slot.y, { fireAt: 99 }), hp = e.hp;
  assert.equal(meet(game)[0]?.type, 'escortHit');
  assert.equal(e.hp, hp - 40);
  assert.equal(game.player.hp, 4);
});

test('the crew closes up evenly whoever is lost: pairs abreast and an odd one astern', () => {
  for (let lost = 0; lost < 6; lost++) {
    const game = wing(6), p = game.player;
    p.escortSlots[lost].hp = 0;
    game._loseEscorts();
    assert.deepEqual(places(game), [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]]);
    step(game, 1);
    const off = p.escortSlots.reduce((sum, s) => sum + s.x - p.x, 0);
    assert.ok(Math.abs(off) < 3, 'balanced within a second: ' + off);
    p.escortSlots[(lost * 2) % 5].hp = 0;
    game._loseEscorts();
    assert.deepEqual(places(game), [[-1, 0], [1, 0], [-1, 1], [1, 1]]);
  }
});

test('a pickup brings two: empty berths first, then the worst hurt, then power', () => {
  const game = wing(5), p = game.player;
  Object.assign(p.escortSlots[1], { hp: 2 });
  Object.assign(p.escortSlots[3], { hp: 1 });
  give(game, 'escort');
  assert.equal(p.escorts, 6);
  assert.deepEqual(p.escortSlots.map(s => s.hp).sort(), [2, 3, 3, 3, 3, 3], 'the one in flames is whole again');
  assert.ok(game._canHold('escort'), 'a hurt wing still has use for one');
  give(game, 'escort');
  assert.equal(p.level, 2, 'mending uses it up');
  assert.ok(!game._canHold('escort'));
  give(game, 'escort');
  assert.equal(p.level, 3);
});

test('hurt wingmen mend in quiet air and between sectors', () => {
  const game = wing(2), slot = game.player.escortSlots[0];
  slot.hp = 1;
  step(game, 10);
  assert.equal(slot.hp, 1);
  step(game, 5);
  assert.equal(slot.hp, 2);
  slot.hp = 1;
  game._advanceStage();
  assert.equal(slot.hp, 3);
});

test('an odd crew scatters and comes back whole', () => {
  const game = wing(5), p = game.player;
  game._hurtPlayer(p.x, p.y);
  assert.equal(p.escorts, 0);
  const token = game.pickups.find(i => i.type === 'escort');
  assert.equal(token.value, 5);
  give(game, 'escort', { salvage: true, value: token.value, life: 5, age: 2 });
  assert.equal(p.escorts, 5);
  assert.deepEqual(places(game), [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]]);
});

test('Act I sends a new pair for a whole pair lost, not for a single wingman', () => {
  const game = quiet();
  Object.assign(game, { stage: 2, _beatIndex: 0 });
  const pending = escorts => {
    kit(game, { level: 30, escorts, sidewinder: 9, signature: 9 });
    return game._actOneRecovery([]).map(t => t.type);
  };
  assert.deepEqual([pending(2), pending(1), pending(0)], [[], [], ['escort']]);
});

test('the crew makes way for a beam it was warned of, and burns once if it cannot', () => {
  const game = wing(6), p = game.player;
  for (const side of [-54, 54]) game._laserBar(1, 'v', p.x + side, 0, 900);
  const seen = [];
  for (let i = 0; i < 120; i++) {
    game.update(1 / 60, {});
    seen.push(...game.events);
  }
  assert.equal(count(seen, 'escortHit'), 0, 'six craft fit in the lane behind their leader');
  const late = wing(2), slot = late.player.escortSlots[0], bar = late._laserBar(1, 'v', slot.x, 0, 900);
  bar.state = 'fire';
  assert.equal(meet(late).length, 1);
  assert.equal(meet(late).length, 0);
});

test('a wingman slips aside from a shot that is coming straight at it', () => {
  const game = wing(2), slot = game.player.escortSlots[0];
  game._bullet(slot.x, slot.y - 150, Math.PI / 2, 240, 'red', 5);
  const seen = step(game, 1.2);
  assert.equal(count(seen, 'escortHit'), 0);
  assert.ok(!types(game).includes('escortDown'));
});
