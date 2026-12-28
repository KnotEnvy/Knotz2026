import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGE_BEATS, quietSector } from './support/steady.js';
import { CRANE, POSTMAN, SLEEPERS } from '../src/sim/cast-one.js';
import { BALLOONIST, COPYCAT, TUG } from '../src/sim/cast-two.js';

const FRAME = 1 / 60, BEATS = { postman: 1, crane: 2, sleepers: 3, tug: 4, balloonist: 5, copycat: 6 };

function meet(name, ship = 'kestrel') {
  const stage = BEATS[name], game = quietSector(stage, ship);
  game.stageTime = STAGE_BEATS[stage].find(b => b[1] === name)[0];
  game.player.invuln = 999;
  game._spawnStageBeat(name);
  return game;
}
function watch(game, seconds, look = () => {}, input = {}) {
  const told = [];
  for (let t = 0; t < seconds; t += FRAME) {
    game.update(FRAME, typeof input === 'function' ? input(t) : input);
    look(t);
    told.push(...game.events);
  }
  return told;
}
const one = (game, type) => game.enemies.find(e => e.type === type), all = (game, type) => game.enemies.filter(e => e.type === type && !e.dead);
const said = (events, type) => events.filter(e => e.type === type).map(e => e.value);
const strike = (game, e, amount) => {
  game._damageEnemy(e, amount, 'shot', e.x, e.y);
  if (e.hp <= 0 && !e.dead) game._killEnemy(e);
};
const until = (game, seconds, done) => {
  for (let t = 0; t < seconds && !done(); t += FRAME) game.update(FRAME, {});
  assert.ok(done(), 'in time');
};

test('each of the six appears once, in its own sector, and never while another turn is on', () => {
  const turns = new Set(['angler', 'giant', 'herons', 'mini', 'fireboat', 'torch', 'periscope', 'puffer', 'hermit', 'hermits']);
  for (const [name, home] of Object.entries(BEATS))
    for (let stage = 1; stage <= 6; stage++) {
      const beats = STAGE_BEATS[stage], mine = beats.filter(b => b[1] === name);
      assert.equal(mine.length, stage === home ? 1 : 0, `${name} in sector ${stage}`);
      if (!mine.length) continue;
      const [at] = mine[0], near = beats.filter(b => turns.has(b[1]) && Math.abs(b[0] - at) < 8);
      assert.deepEqual(near, [], name);
    }
});

test('THE POSTMAN loses three sacks of seven letters, one a second at most, and leaves unhurt over the top', () => {
  const game = meet('postman'), man = one(game, 'postman'), states = [man.state];
  watch(game, 1.4, () => strike(game, man, 999));
  assert.equal(man.sacks, 3, 'nobody robs him before he has been seen');
  const told = watch(game, 6, () => {
    if (!man.dead) strike(game, man, 999);
    if (states.at(-1) !== man.state) states.push(man.state);
    assert.equal(game.bullets.length, 0);
  });
  assert.deepEqual(said(told, 'postman'), ['sack', 'sack', 'away']);
  assert.deepEqual([...new Set(states)], ['round', 'aghast', 'hurry', 'away']);
  assert.equal(said(told, 'explode').length, 0);
  assert.ok(man.dead && man.y < 0, 'he is gone, not down');
});

test('his letters flutter down, pay a route when all seven are caught, and come by themselves when the warning is due', () => {
  const game = meet('postman'), man = one(game, 'postman');
  watch(game, 2);
  strike(game, man, 999);
  const letters = game.medals.filter(m => m.flutter);
  assert.equal(letters.length, POSTMAN.letters);
  const told = watch(game, 9, () => {}, () => {
    const low = game.medals.filter(m => m.laid).sort((a, b) => b.y - a.y)[0] ?? game.player;
    return { pointerActive: true, pointerX: low.x, pointerY: Math.max(300, low.y + 10) };
  });
  assert.equal(said(told, 'medal').length, POSTMAN.letters);
  assert.equal(said(told, 'routeBonus').length, 1);
  const late = meet('postman');
  watch(late, 2);
  strike(late, one(late, 'postman'), 999);
  late.stageGoal = late.stageGoal.with(1, late.stageTime + 1);
  watch(late, 0.1);
  assert.ok(late.medals.length && late.medals.every(m => !m.laid));
});

test('ramming him knocks a sack out and costs the pilot nothing', () => {
  const game = meet('postman'), man = one(game, 'postman');
  watch(game, 2);
  Object.assign(game.player, { x: man.x, y: man.y, invuln: 0, shield: 0 });
  const told = watch(game, FRAME);
  assert.deepEqual(said(told, 'postman'), ['bump', 'sack']);
  assert.equal(said(told, 'playerHit').length, 0);
});

test('THE CRANE-MAN swings his box over the pilot and holds it there; it stops shots and rides with the ground', () => {
  const game = meet('crane'), crane = one(game, 'crane'), states = [];
  let by = crane.by;
  const told = watch(game, 5, () => {
    if (states.at(-1) !== crane.state) states.push(crane.state);
    assert.ok(Math.abs(crane.by - by - 2) < 1e-6);
    by = crane.by;
  }, { pointerActive: true, pointerX: 300, pointerY: 700 });
  assert.deepEqual(states, ['doze', 'heave', 'swing', 'hold']);
  assert.deepEqual(said(told, 'crane'), ['heave', 'swing']);
  assert.ok(Math.abs(crane.tip[0] - 300) < 4, 'over his line of fire');
  const shots = watch(game, 0.8, () => {}, { fire: true, pointerActive: true, pointerX: crane.x, pointerY: 700 });
  assert.ok(crane.hp < crane.maxHp && shots.length, 'the box takes the fire');
});

test('box or cable, either brings it down: it crushes what is under it, washes shots into medals, and the man is unhurt', () => {
  for (const way of ['box', 'cable']) {
    const game = meet('crane'), crane = one(game, 'crane');
    until(game, 6, () => crane.state === 'hold');
    const under = game._enemy('ace', crane.x, crane.y + 40, { fireAt: 99 }), aside = game._enemy('ace', crane.x < 270 ? 500 : 40, 200, { fireAt: 99 });
    if (way === 'box') strike(game, crane, 9999);
    else {
      crane.wire = 1;
      const [x, y] = crane.tip;
      game.shots.push({ x: (x + crane.x) / 2, y: (y + crane.y - CRANE.crate[1]) / 2, vx: 0, vy: 0, r: 4, damage: 5, kind: 'shot', age: 0, life: 9 });
      game._fray(crane);
    }
    assert.equal(crane.state, 'drop', way);
    for (const e of [under, aside]) Object.assign(e, { vx: 0, vy: 0 });
    for (let i = 0; i < 6; i++) game._bullet(crane.x + i * 12, crane.y + 90, Math.PI / 2, 1, 'amber', 4);
    const told = watch(game, 1.6, () => under.dead || Object.assign(under, { x: crane.x, y: crane.y + 30 }));
    assert.equal(said(told, 'crane').at(-1), 'splash');
    assert.equal(told.find(e => e.value === 'splash').crushed, 1);
    assert.ok(under.dead && !aside.dead && !crane.dead);
    assert.equal(game.bullets.filter(b => b.kind === 'amber').length, 0, 'the wave takes the shots');
    assert.equal(crane.state, 'empty');
  }
});

test('THE SLEEPERS wake one after the other from the one that was hit, and bump into each other', () => {
  const game = meet('sleepers'), row = all(game, 'sleeper'), woke = new Map();
  assert.equal(row.length, SLEEPERS.count);
  assert.ok(row.every(e => e.asleep) && row.filter(e => e.snores).length === 1);
  until(game, 3, () => row[0].y > SLEEPERS.shows);
  strike(game, row[3], 50);
  assert.equal(row[3].hp, row[3].maxHp, 'the hit that wakes it does not hurt it');
  const told = watch(game, 5, t => row.forEach(e => e.asleep || woke.has(e.slot) || woke.set(e.slot, t)));
  assert.equal(woke.size, 7);
  for (const way of [-1, 1]) for (let k = 1; k <= 2; k++) assert.ok(woke.get(3 + way * (k + 1)) > woke.get(3 + way * k) + 0.2, 'down the row, one by one');
  assert.ok(said(told, 'sleeper').includes('bump'));
});

test('the first sleeper brought down while it yawns: the row sleeps on, for medals', () => {
  const game = meet('sleepers'), row = all(game, 'sleeper');
  until(game, 3, () => row[0].y > SLEEPERS.shows);
  strike(game, row[3], 1);
  watch(game, 0.3);
  game.events = [];
  strike(game, row[3], 9999);
  assert.deepEqual(said(game.events, 'sleeper'), ['lull']);
  assert.equal(game.medals.length, 6 * SLEEPERS.medals);
  watch(game, 6, () => assert.equal(game.bullets.length, 0));
  assert.ok(row.filter(e => e !== row[3]).every(e => e.asleep), 'they sleep off the screen');
  const { entered } = game._tally ?? { entered: 0 };
  assert.ok(entered <= 1, 'and are not counted as craft that got away');
});

test('THE TUG shot down casts off and runs, and her ducklings drift apart and go off by themselves', () => {
  const game = meet('tug'), tug = one(game, 'tug');
  watch(game, 3);
  assert.equal(all(game, 'duckling').length, TUG.young);
  strike(game, tug, 9999);
  assert.ok(!tug.dead && tug.phasing && tug.state === 'toot');
  assert.ok(all(game, 'duckling').every(e => e.state === 'lost'));
  let shots = 0;
  const told = watch(game, 7, () => (shots = Math.max(shots, game.bullets.length)));
  assert.deepEqual(said(told, 'tug'), ['run']);
  assert.equal(said(told, 'mineBurst').length, TUG.young);
  assert.ok(shots >= TUG.shards && !one(game, 'tug') && !one(game, 'duckling'));
});

test('one duckling shot: the blast runs along the line both ways, the captain jumps, and she goes up last', () => {
  const game = meet('tug');
  watch(game, 3);
  const brood = all(game, 'duckling');
  strike(game, brood[3], 9999);
  const told = [...game.events, ...watch(game, 2)], pops = told.filter(e => e.type === 'duckling' && e.value === 'pop').map(e => e.rank);
  assert.equal(pops[0], 4);
  assert.deepEqual([...pops].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual(pops.filter(r => r < 4), [3, 2, 1]);
  const boat = told.filter(e => e.type === 'tug' || (e.type === 'explode' && e.value === 'tug')).map(e => e.value);
  assert.deepEqual(boat, ['panic', 'jump', 'tug']);
});

test('whichever duckling is shot first, the captain is off the tug half a second before she goes up, and leaps once', () => {
  for (let rank = 1; rank <= TUG.young; rank++) {
    const game = meet('tug'), at = {};
    watch(game, 3);
    let leaps = 0;
    const note = () => {
      for (const e of game.events) {
        if (e.type === 'tug' && e.value === 'jump') {
          leaps++;
          at.leap = game.time;
        }
        if (e.type === 'explode' && e.value === 'tug') at.gone = game.time;
      }
    };
    strike(game, all(game, 'duckling').find(d => d.rank === rank), 9999);
    note();
    watch(game, 3, note);
    assert.equal(leaps, 1, 'duckling ' + rank);
    assert.ok(at.gone - at.leap > 0.5, 'duckling ' + rank + ': ' + (at.gone - at.leap).toFixed(2) + ' s');
  }
});

test('THE BALLOONIST throws out his stock in order, one thing a hit, and floats down when there is nothing left', () => {
  const game = meet('balloonist'), man = one(game, 'balloonist'), thrown = [];
  watch(game, 2.4);
  let high = man.y;
  const told = watch(game, 9, () => {
    if (!man.dead) strike(game, man, 200);
    for (const b of game.bullets) if (b.kind === 'junk' && !thrown.includes(b)) thrown.push(b);
    if (!man.dead) high = Math.min(high, man.y);
  });
  assert.deepEqual(said(told, 'balloonist').filter(v => v !== 'point'), [...BALLOONIST.stock, 'down']);
  assert.deepEqual(thrown.map(b => b.item), BALLOONIST.stock);
  assert.ok(man.dead && high < BALLOONIST.row - 60, 'every thing out lifts him');
});

test('he calls fire only while he has his telescope, and leaves when nobody troubles him', () => {
  const game = meet('balloonist'), man = one(game, 'balloonist'), told = watch(game, 12);
  assert.ok(said(told, 'balloonist').filter(v => v === 'point').length >= 2 && said(told, 'flakMark').length >= 2);
  Object.assign(man, { thrown: 3 });
  assert.ok(!said(watch(game, 1.9), 'balloonist').includes('point'));
  watch(game, 5);
  assert.ok(!all(game, 'balloonist').length);
});

test('THE COPYCAT mirrors every move, fires when the pilot fires and never otherwise', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = meet('copycat', ship), cat = one(game, 'copycat'), weave = t => ({ pointerActive: true, pointerX: 270 + 150 * Math.sin(t * 1.2), pointerY: 720 });
    let gap = 0;
    const calm = watch(game, 6, t => t > 2.4 && (gap = Math.max(gap, Math.abs(cat.x - (540 - game.player.x)))), weave);
    assert.ok(gap < 60, `${ship}: ${gap.toFixed(0)} off the mirror`);
    assert.equal(said(calm, 'copycat').filter(v => v === 'fire').length, 0);
    cat.fireAt = 0;
    const loud = watch(game, 2, () => {}, t => ({ ...weave(t + 6), fire: true }));
    assert.ok(said(loud, 'copycat').includes('fire') && game.bullets.length, ship);
  }
});

test('its chrome turns small shots; a roll makes it roll, one time more each time, and dizzy it is open', () => {
  const game = meet('copycat'), cat = one(game, 'copycat');
  watch(game, 2.5);
  cat.blow = 'shot';
  game._damageEnemy(cat, 100, 'shot', cat.x, cat.y);
  assert.equal(cat.hp, cat.maxHp);
  game._damageEnemy(cat, 100, 'missile', cat.x, cat.y);
  assert.ok(Math.abs(cat.maxHp - cat.hp - 100 * COPYCAT.chrome) < 1e-6);
  const spins = [];
  for (let turn = 1; turn <= 2; turn++) {
    let spun = 0;
    game.player.rollCooldown = 0;
    const told = watch(game, 1.6, () => (spun += cat.state === 'try' ? FRAME : 0), t => ({ roll: t < 0.05, pointerActive: true, pointerX: 270, pointerY: 700 }));
    assert.deepEqual(said(told, 'copycat').filter(v => v !== 'fire'), ['try', 'dizzy'], `roll ${turn}`);
    spins.push(spun);
    const before = cat.hp;
    game._damageEnemy(cat, 100, 'shot', cat.x, cat.y);
    assert.equal(before - cat.hp, 100, 'wide open');
    watch(game, 3);
    assert.equal(cat.state, 'copy');
  }
  assert.ok(spins[1] > spins[0] * 1.8, 'it learns: ' + spins);
  game.player.rollCooldown = 0;
  watch(game, 2, () => {}, t => ({ roll: t < 0.05 }));
  game.events = [];
  strike(game, cat, 99999);
  assert.ok(said(game.events, 'copycat').includes('unmask'));
});
