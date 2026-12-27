import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, STAGE_BEATS } from '../src/game.js';
import { BOSS_WARNING_LEAD, SCROLL_RATE } from '../src/sim/constants.js';
import { STOPS } from '../src/sim/tempo.js';

const FRAME = 1 / 60;
const flying = (ship = 'kestrel') => {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(FRAME, {});
  game.stageTime = 6;
  game._beatIndex = game._laneIndex = 99;
  game._reserveAt = 1e9;
  game.enemies.length = 0;
  game.player.invuln = 0;
  return game;
};
const frozen = game => {
  let n = 0;
  for (let was = game.time; n < 60; n++, was = game.time) {
    game.update(FRAME, {});
    if (game.time > was + 1e-9) break;
  }
  return n;
};
const down = (type, setup) => {
  const game = flying(), e = game._enemy(type, 270, 300, {});
  setup?.(game);
  game._killEnemy(e);
  return frozen(game);
};

test('a kill stops the world by its weight: small craft never, heavies two frames, capital ships five', () => {
  assert.equal(down('scout'), 0);
  assert.equal(down('interceptor'), 0);
  assert.ok(Math.abs(down('bomber') - STOPS.heavy) <= 1);
  assert.ok(Math.abs(down('mini') - STOPS.capital) <= 1);
  assert.equal(
    down('mini', game => {
      game.steady = true;
    }),
    0,
    'reduced effects never stop',
  );
});

test('heavies falling together share one stop', () => {
  const game = flying();
  let held = 0;
  for (let i = 0; i < 6; i++) {
    game._killEnemy(game._enemy('bomber', 270, 300, {}));
    held += frozen(game);
  }
  assert.ok(held <= STOPS.heavy + 1, 'held ' + held);
});

test('a stop never swallows a roll or a bomb', () => {
  const game = flying(), p = game.player;
  game._hold('life');
  game.update(FRAME, { roll: true });
  assert.ok(p.roll > 0 || game._rollWanted > 0);
  for (let i = 0; i < 4; i++) game.update(FRAME, {});
  assert.ok(game.stats.rolls === 1, 'the roll starts inside or right after the stop');
  const other = flying(), bombs = other.player.bombs;
  other._hold('life');
  other.update(FRAME, { bomb: true });
  assert.equal(other.player.bombs, bombs - 1);
});

test('a roll asked for just before the cooldown ends still comes out', () => {
  const game = flying();
  game.player.rollCooldown = 0.15;
  game.update(FRAME, { roll: true });
  assert.equal(game.stats.rolls, 0);
  for (let i = 0; i < 12; i++) game.update(FRAME, {});
  assert.equal(game.stats.rolls, 1);
});

test('a flagship kill slows time and returns to full speed within a second and a half', () => {
  const game = flying();
  game._spawnBoss();
  game._killEnemy(game.boss);
  const before = game.time;
  for (let i = 0; i < 45; i++) game.update(FRAME, {});
  assert.ok(game.time - before < 0.45, 'slowed: ' + (game.time - before).toFixed(2));
  for (let i = 0; i < 60; i++) game.update(FRAME, {});
  assert.equal(game.tempo, 1);
});

test('every sector starts its scroll at the first chart', () => {
  const game = flying();
  game.scroll = 9000;
  game._transition = 0.001;
  game.update(FRAME, {});
  assert.equal(game.stage, 2);
  assert.ok(game.scroll < SCROLL_RATE(2) * 0.1);
});

test('boats and submarines sail inside the water of sectors 1 to 4', () => {
  for (let stage = 1; stage <= 4; stage++)
    for (const [at, pattern] of STAGE_BEATS[stage]) {
      if (!/turret|flotilla|fireboat|convoy|periscope|wolfpack/.test(pattern)) continue;
      const game = flying();
      game.stage = stage;
      game.stageTime = at;
      game.scroll = at * SCROLL_RATE(stage);
      game._spawnStageBeat(pattern, {});
      const boats = game.enemies.filter(e => /turret|fireboat|periscope/.test(e.type));
      assert.ok(boats.length, stage + pattern);
      for (let f = 0; f < 60 * 12; f++) {
        game.player.invuln = 9;
        game.update(FRAME, {});
        game.enemies = game.enemies.filter(e => boats.includes(e));
        for (const e of boats)
          if (!e.dead && !e.phasing && e.y > 0 && e.y < 860) {
            const [left, right] = game._channel(
              (game.scroll * 60) / SCROLL_RATE(stage) + 450 - e.y / 2,
              (game.scroll * 60) / SCROLL_RATE(stage) + 450 - e.y / 2,
            );
            assert.ok(
              e.x / 2 > left - 1 && e.x / 2 < right + 1,
              `sector ${stage} ${pattern} at ${at}: ${(e.x / 2).toFixed(0)} outside ${left}-${right}`,
            );
          }
      }
    }
});

test('squadrons pay in medals that fly home and grow with the chain', () => {
  const pay = combo => {
    const game = flying(), squad = game._newSquad();
    for (let i = 0; i < 5; i++) game._enemy('scout', 200 + i * 20, 300, { squad });
    game.combo = combo;
    for (const e of game.enemies) game._killEnemy(e);
    const medals = game.medals.length, tiers = [];
    let f = 0;
    while (game.medals.length && f++ < 240) {
      game.player.invuln = 9;
      game.update(FRAME, {});
      for (const e of game.events) if (e.type === 'medal') tiers.push(e.value);
    }
    assert.equal(tiers.length, medals);
    assert.ok(f < 120, 'home within two seconds');
    return [medals, tiers[0]];
  };
  assert.deepEqual(pay(1), [5, 1]);
  assert.deepEqual(pay(6.5), [5, 4]);
});

test('the channels boats keep to are the ones measured from the world art', () => {
  for (let stage = 1; stage <= 4; stage++) {
    const { lanes } = JSON.parse(readFileSync(new URL(`../art/world/sector${stage}.json`, import.meta.url)));
    const game = flying();
    game.stage = stage;
    for (const { from, to, x } of lanes) assert.deepEqual(game._channel(from + 1, to - 1), x, `sector ${stage} at ${from}`);
  }
});

test('a medal route drifts down to be flown: each hoop pays, the whole of it pays again, and one missed forfeits that', () => {
  for (const [pattern, laid] of [['route', 14], ['fork', 18]])
    for (const chase of [true, false]) {
      const game = flying();
      game.stage = 3;
      game._spawnStageBeat(pattern);
      assert.equal(game.medals.length, laid);
      assert.equal(game.enemies.length, 0);
      const seen = [], first = game.medals[0].route;
      for (let f = 0; f < 60 * 14 && game.medals.length; f++) {
        const next = game.medals.filter(m => m.laid && m.route === first).sort((a, b) => b.y - a.y)[0];
        if (next) {
          game.player.x = chase ? next.x : 530 - (next.x > 270) * 520;
          game.player.y = 720;
        }
        game.player.invuln = 9;
        game.enemies.length = game.bullets.length = 0;
        game.update(FRAME, {});
        seen.push(...game.events.filter(e => e.type === 'routeBonus'));
      }
      assert.equal(game.medals.length, 0, 'what is missed leaves by the bottom');
      assert.equal(seen.length, chase ? 1 : 0, pattern);
      if (chase) assert.equal(seen[0].value, first.total);
    }
});

test('the wheel turns about its carrier and scatters when the carrier goes', () => {
  const game = flying();
  game.stage = 3;
  game.player.x = 30;
  game._spawnStageBeat('wheel');
  const hub = game.enemies.find(e => e.type === 'carrier'), ring = game.enemies.filter(e => e.wheel);
  assert.equal(ring.length, 9);
  for (let f = 0; f < 150; f++) {
    game.player.invuln = 9;
    game.shots.length = 0;
    game.update(FRAME, {});
  }
  for (const e of ring) assert.ok(Math.abs(Math.hypot(e.x - hub.x, e.y - hub.y) - 104) < 3);
  hub.hp = 0;
  game._killEnemy(hub);
  const from = ring.map(e => [e.x, e.y]);
  while (ring[0].wheel) game.update(FRAME, {});
  ring.forEach((e, i) => {
    assert.equal(e.wheel, null);
    assert.ok(Math.hypot(e.x - from[i][0], e.y - from[i][1]) < 8, 'no jump on release');
  });
  for (let f = 0; f < 60 * 8; f++) {
    game.player.invuln = 9;
    game.shots.length = 0;
    game.update(FRAME, {});
  }
  assert.ok(!game.enemies.some(e => ring.includes(e)), 'and all of it leaves');
});

test('sector 4 helix: two crossed files come down, climb out again and never reach the lower field', () => {
  const game = flying();
  game.stage = 4;
  game.player.x = 30;
  game._spawnStageBeat('helix');
  const craft = game.enemies.filter(e => e.path === 'helix');
  assert.equal(craft.length, 14);
  let low = 0;
  for (let f = 0; f < 60 * 9; f++) {
    game.player.invuln = 9;
    game.shots.length = 0;
    game.update(FRAME, {});
    for (const e of craft) if (!e.hidden) low = Math.max(low, e.y);
  }
  assert.ok(low > 380 && low < 500, String(low));
  assert.ok(!game.enemies.some(e => craft.includes(e)));
});

test('reserves never fly into the breath before a boss', () => {
  for (let stage = 1; stage <= 6; stage++) {
    const game = flying(), called = [];
    game.stage = stage;
    game.stageTime = game.stageGoal[stage] - 20;
    game._reserveAt = 0;
    game._spawnPattern = game._spawnSquadron = () => {
      called.push(game.stageTime);
    };
    for (let f = 0; f < 60 * 19; f++) {
      game.stageTime += 1 / 60;
      game.enemies.length = game.bullets.length = 0;
      game._callReserves(1 / 60, []);
    }
    assert.ok(called.length > 0, `sector ${stage} fills an empty field`);
    assert.ok(
      called.every(t => t <= game.stageGoal[stage] - 7.5),
      `sector ${stage} rests from ${game.stageGoal[stage] - 7.5}: ${called.at(-1)}`,
    );
  }
});

test('the last shots turn to medals and reach the pilot before the warning ribbon goes up, and none is fired under it', () => {
  for (let stage = 1; stage <= 6; stage++)
    for (const guns of [false, true]) {
      const game = flying(), beats = STAGE_BEATS[stage], ribbon = game.stageGoal[stage] - BOSS_WARNING_LEAD, where = `sector ${stage}${guns ? ', firing' : ''}`;
      game.stage = stage;
      game.stageTime = game.stageGoal[stage] - 14;
      game._beatIndex = beats.findIndex(([at]) => at >= game.stageTime);
      game._laneIndex = 999;
      let turned = 0, last = 0;
      while (!game.boss) {
        game.player.invuln = 9;
        game.update(FRAME, { fire: guns });
        const calls = game.events.filter(e => e.type === 'ceasefire');
        for (const e of calls) turned += e.shots.length;
        if (calls.length) last = game.stageTime;
        if (game.boss || game.stageTime < ribbon) continue;
        assert.equal(game.bullets.length + game.hazards.length, 0, `${where} at ${(game.stageTime - ribbon).toFixed(2)}`);
        assert.ok(!game.medals.some(m => m.laid && m.y < 430), `${where}: her outline is through before the ribbon`);
        if (game.stageTime > ribbon + 0.25) assert.ok(!game.medals.some(m => !m.laid && m.age > 1.3), `${where}: a medal is late`);
      }
      assert.ok(last < ribbon - 0.9, `${where} at rest from ${last}`);
      if (stage < 5 && !guns) assert.ok(turned > 5, `${where} turns ${turned}`);
    }
});

test('the chain waits while there is nothing to shoot, and the guns rest under the warning', () => {
  const game = flying();
  game.stageTime = game.stageGoal[1] - 3;
  game.combo = 6;
  game._comboClock = 0.1;
  game.shots.length = 0;
  for (let f = 0; f < 60 * 3 && !game._targets(); f++) {
    game.update(FRAME, { fire: true });
    assert.equal(game.combo, 6);
    assert.equal(game.shots.length, 0);
  }
  while (!game._targets()) game.update(FRAME, { fire: true });
  assert.ok(game.boss, 'the flagship opens the guns again');
  for (let f = 0; f < 60; f++) {
    game.player.invuln = 9;
    game.update(FRAME, { fire: true });
  }
  assert.ok(game.shots.length > 0 && game.combo < 6);
  const calm = flying();
  calm.combo = 5;
  calm._comboClock = 0;
  calm._transition = 2;
  for (let f = 0; f < 60; f++) calm.update(FRAME, {});
  assert.equal(calm.combo, 5, 'nor does it run down between sectors');
});

test('hits on a flagship hold the chain and pay by the damage done; armour holds it too, silence lets it run', () => {
  const game = new Game();
  game.startDrill(1);
  const boss = game.boss;
  Object.assign(game, { combo: 5, _comboClock: 0.1, practiceStage: 0 });
  boss.age = 5;
  const before = game.score;
  for (let i = 0; i < 10; i++) game._damageEnemy(boss, boss.maxHp * 0.01);
  assert.ok(Math.abs(game.score - before - 750) <= 75, 'ten hundredths at x5: ' + (game.score - before));
  assert.equal(game._comboClock, 1.5);
  boss.hp = boss.maxHp * 0.7201;
  game._damageEnemy(boss, boss.maxHp * 0.02);
  assert.ok(boss.guard);
  game._comboClock = 0;
  game._damageEnemy(boss, 1);
  assert.equal(game._comboClock, 1.5);
});

test('the chain climbs ever slower and tops out at 9.9', () => {
  const game = new Game(), kills = to => {
    let n = 0;
    while (game.combo < to && n < 999) {
      game._growChain(0.13);
      n++;
    }
    return n;
  };
  game.combo = 1;
  const low = kills(4), high = kills(7);
  assert.ok(high > low * 1.8, low + ' ' + high);
  kills(99);
  assert.equal(game.combo, 9.9);
});

test('no craft fires amber while a medal route is out', () => {
  const game = new Game();
  game.update(0, { start: true });
  Object.assign(game, { _beatIndex: 999, _laneIndex: 999, stageTime: 20 });
  const wing = game._enemy('wing', 120, 200, { vy: 0, fireAt: 0.1 });
  const run = seconds => {
    for (let i = 0; i < seconds * 60; i++) {
      game._reserveAt = Infinity;
      game.update(1 / 60, {});
    }
  };
  game._layRoute('fork');
  run(1);
  assert.equal(game.bullets.length, 0);
  game.medals.length = 0;
  run(0.1);
  assert.ok(game.bullets.length > 0 && !wing.dead && game.bullets.every(b => b.kind === 'amber'));
});

test("a craft felled by a rail that has gone through another before it builds the chain faster", () => {
  const after = (kind, before) => {
    const game = flying('wraith'), e = game._enemy('scout', 270, 300, {});
    game.combo = 3;
    e.hp = 1;
    game._strike(e, { x: 270, y: 300, damage: 9, kind, pierceRemaining: 3, hitIds: before });
    assert.ok(e.dead);
    return game.combo - 3;
  };
  assert.ok(after('pierce', [901]) > 2 * after('pierce', []));
  assert.equal(after('escort', [901]), after('pierce', []));
});

test("rounds stopped by KESTREL's flak and WRAITH's ghosts build the chain, MANTA's torpedoes fill the wake instead", () => {
  const stop = (ship, setup) => {
    const game = flying(ship);
    Object.assign(game, { combo: 3, _comboClock: 1 });
    game.player.wake = 0;
    game._bullet(200, 400, 0, 0, 'red', 5);
    setup(game);
    game._flakScreen();
    game._torpedoBow();
    game._meetBullets();
    assert.ok(game.bullets[0].dead, ship);
    return [game.combo > 3, game.player.wake > 0];
  };
  assert.deepEqual(stop('kestrel', g => g._shot({ x: 200, y: 400, vx: 0, vy: 0, r: 3, kind: 'flak', eats: 2, age: 0 })), [true, false]);
  assert.deepEqual(stop('wraith', g => (g.player.orbitals = [{ x: 200, y: 400, cool: 0 }])), [true, false]);
  assert.deepEqual(stop('manta', g => g._shot({ x: 200, y: 400, vx: 0, vy: 0, r: 6, kind: 'torpedo', age: 0, hitIds: [] })), [false, true]);
});

test('a hit costs the same share of the chain on the shield and on the hull, a life all of it', () => {
  const game = new Game();
  game.update(0, { start: true });
  const p = game.player, struck = (shield, hp = 4) => {
    Object.assign(p, { shield, hp, invuln: 0 });
    game.combo = 6;
    game._hurtPlayer(p.x, p.y);
    return game.combo;
  };
  assert.equal(struck(1), 3);
  assert.equal(struck(0), 3);
  assert.equal(struck(0, 1), 1);
});
