import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STAGE_BEATS } from './support/steady.js';
import { COURSES, courseAt, eyeAt } from '../src/sim/courses.js';

const FRAME = 1 / 60;
const flying = (stage, at = -1e6) => {
  const game = new Game();
  game.update(0, { start: true });
  Object.assign(game, { stage, stageTime: at, scroll: Math.max(0, at) * (112 + stage * 25), _beatIndex: 999, _laneIndex: 999 });
  Object.assign(game.player, { x: 270, y: 800 });
  return game;
};
const watch = (game, seconds, look) => {
  for (let f = 0; f < seconds * 60; f++) {
    game.player.invuln = 9;
    game._reserveAt = Infinity;
    game.update(FRAME, {});
    look(f * FRAME);
  }
};

test('courses mirror from side to side and never jump', () => {
  const paths = Object.values(COURSES).map(c => (side, t) => courseAt(c, side, t));
  for (const at of [...paths, eyeAt]) {
    let last = at(1, 0);
    for (let t = 0; t < 9; t += 1 / 120) {
      const [x, y] = at(1, t);
      assert.ok(Math.hypot(x - last[0], y - last[1]) < 4, 'step at ' + t);
      last = [x, y];
    }
  }
  for (const at of paths) assert.ok(Math.abs(at(1, 1.7)[0] + at(-1, 1.7)[0] - 540) < 1e-9);
});

test('every craft of a beat comes in over an edge of the field, and all of a wave leaves again', () => {
  const heralded = new Set(['echoPair', 'echoWing', 'procession', 'hush', 'gate', 'cruiser', 'destroyer', 'foundry1', 'foundry2', 'satellite', 'satellites']);
  for (let stage = 1; stage <= 6; stage++)
    for (const [at, pattern, drops] of STAGE_BEATS[stage]) {
      if (heralded.has(pattern)) continue;
      const game = flying(stage, at), seen = new Set();
      game._spawnStageBeat(pattern, drops);
      const wave = [...game.enemies];
      game.stageGoal = game.stageGoal.map(() => 1e9);
      watch(game, 16, t => {
        for (const e of wave) {
          if (seen.has(e) || e.hidden || e.dead || e.y < -20) continue;
          seen.add(e);
          if (e.age > 0.2 && !e.course && !e.path) continue;
          assert.ok(e.x < 40 || e.x > 500 || e.y < 60 || e.y > 860, `sector ${stage} ${pattern} at ${t.toFixed(2)}: ${e.type} appears at ${e.x | 0}, ${e.y | 0}`);
        }
      });
      const left = wave.filter(e => game.enemies.includes(e) && !['mini', 'carrier', 'bomber', 'turret', 'gunboat'].includes(e.type));
      assert.equal(left.length, 0, `sector ${stage} ${pattern}: ${left.map(e => e.type)}`);
    }
});

test('the ribbon of sector 1 flies one ring about the lighthouse as it drifts by', () => {
  const [at] = STAGE_BEATS[1].find(b => b[1] === 'lighthouse'), game = flying(1, at);
  game._spawnStageBeat('lighthouse', {});
  const ribbon = [...game.enemies], ring = new Map(ribbon.map(e => [e, 0]));
  watch(game, 5, () => {
    const light = 120 * game.stageTime - 4103;
    for (const e of ribbon) if (!e.hidden && Math.abs(Math.hypot(e.x - 150, e.y - light) - 95) < 14) ring.set(e, ring.get(e) + FRAME);
  });
  for (const time of ring.values()) assert.ok(time > 1.9, 'round the light for ' + time.toFixed(2));
});

test('a rest keeps the reserves on the ground', () => {
  for (let stage = 1; stage <= 6; stage++)
    for (const [at, pattern, drops] of STAGE_BEATS[stage]) {
      if (pattern !== 'hush') continue;
      const game = flying(stage, at), calls = [];
      game._spawnPattern = game._spawnSquadron = () => calls.push(game.stageTime);
      game._spawnStageBeat('hush', drops);
      while (game.stageTime < at + drops.lasts + 1) {
        game.stageTime += FRAME;
        game._callReserves(FRAME, []);
      }
      assert.ok(calls.length && calls[0] >= at + drops.lasts, `sector ${stage} at ${at}: ${calls[0]}`);
    }
});

test("the flagship's emblem in medals is down before the flagship is", () => {
  for (let stage = 1; stage <= 6; stage++) {
    const [at] = STAGE_BEATS[stage].find(b => b[1] === 'herald'), game = flying(stage, at);
    game._spawnStageBeat('herald');
    assert.ok(game.medals.length >= 9 && game.medals.every(m => m.x > 40 && m.x < 500));
    game.player.x = 30;
    while (game.stageTime < game.stageGoal[stage] + 0.5) {
      game.player.invuln = 9;
      game.enemies.length = 0;
      game.update(FRAME, {});
    }
    assert.ok(game.medals.every(m => m.y > 640), `sector ${stage}: ${Math.min(...game.medals.map(m => m.y)) | 0}`);
  }
});

test('the chain runs down faster the higher it stands, and a graze fills it', () => {
  const lasts = combo => {
    const game = flying(1);
    game._enemy('carrier', 270, 200, { vy: 0, fireAt: 1e9 });
    Object.assign(game, { combo, _comboClock: 4 });
    let t = 0;
    while (game._comboClock > 0) {
      game.player.invuln = 9;
      game.update(FRAME, {});
      t += FRAME;
    }
    return t;
  };
  const low = lasts(1.2), high = lasts(8);
  assert.ok(low > 3.8 && high > 2 && high < 2.4, low + ' ' + high);
  const game = flying(1);
  Object.assign(game, { combo: 8, _comboClock: 0.2 });
  game._brush({ x: 270, y: 800 }, 0);
  const wide = game.score;
  game._brush({ x: 270, y: 800 }, 1);
  assert.equal(game._comboClock, 4);
  assert.equal(game.score - wide, wide * 4, 'a close one pays four times a wide one');
});

test('sector 5 aces end only every third burst in a void round against WRAITH', () => {
  for (const [ship, share] of [['wraith', 1 / 3], ['kestrel', 1]]) {
    const game = flying(5), ace = { bursts: 0 };
    game.player.shipId = ship;
    game.player.reflector = 1;
    let voids = 0;
    for (ace.bursts = 1; ace.bursts <= 12; ace.bursts++) voids += game._aceVoid(ace);
    assert.equal(voids, 12 * share, ship);
  }
});
