import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STAGE_BEATS } from './support/steady.js';
import { COURSES, courseAt } from '../src/sim/courses.js';
import { RINGS, ringAt } from '../src/sim/rings.js';
import { praiseOf } from '../src/sim/tally.js';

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
  for (const at of paths) {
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
  const heralded = new Set(['ambush', 'echoPair', 'echoWing', 'procession', 'hush', 'gate', 'cruiser', 'destroyer', 'foundry1', 'foundry2', 'satellite', 'satellites', 'giant']);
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
          if ((e.age > 0.2 && !e.course && !e.path) || e.wade) continue;
          assert.ok(e.x < 40 || e.x > 500 || e.y < 60 || e.y > 860, `sector ${stage} ${pattern} at ${t.toFixed(2)}: ${e.type} appears at ${e.x | 0}, ${e.y | 0}`);
        }
      });
      const left = wave.filter(e => game.enemies.includes(e) && !['mini', 'carrier', 'bomber', 'turret', 'periscope'].includes(e.type));
      assert.equal(left.length, 0, `sector ${stage} ${pattern}: ${left.map(e => e.type)}`);
    }
});

const shapes = { 1: ['lighthouse', 'light', 2.8], 3: ['maelstrom', 'whirl', 5] };
const fly = stage => {
  const [pattern, ring, formed] = shapes[stage], [at, , drops] = STAGE_BEATS[stage].find(b => b[1] === pattern), game = flying(stage, at);
  game._spawnStageBeat(pattern, drops);
  return { game, ring, formed, craft: game.enemies.filter(e => e.ring === ring) };
};
const jets = () => {
  const at = STAGE_BEATS[4].find(b => b[1] === 'eyewall')[0], game = flying(4, at);
  game._spawnStageBeat('eyewall');
  return { game, craft: game.enemies.filter(e => e.berth) };
};
const widest = craft => {
  const { x, y = 0 } = RINGS[craft[0].ring], around = craft.map(e => Math.atan2(e.y - y - (e.fall ? e.y0 + e.fall * e.age : 0), e.x - x)).sort((a, b) => a - b);
  return Math.max(...around.map((a, i) => (around[i + 1] ?? around[0] + 2 * Math.PI) - a));
};

test('the ribbon of sector 1 is round the lighthouse before it comes into view, and unwinds from it', () => {
  const { game, craft } = fly(1);
  assert.ok(craft.every(e => e.y <= 0));
  let ringed = 0;
  watch(game, 14, () => {
    const light = 120 * game.stageTime - 4103, round = craft.filter(e => e.ring);
    for (const e of round) if (e.age > 0.05) assert.ok(Math.abs(Math.hypot(e.x - 150, e.y - light) - RINGS.light.r) < 3);
    if (round.length === craft.length && light > RINGS.light.r) ringed += FRAME;
  });
  assert.ok(ringed > 2, 'whole and in view for ' + ringed.toFixed(2));
  assert.equal(craft.filter(e => game.enemies.includes(e)).length, 0);
});

test('a flock closes the gap when some of it is shot away', () => {
  for (const [stage, widestLeft] of [[1, 1], [3, 1.8]]) {
    const { game, craft, formed } = fly(stage);
    watch(game, formed, () => {});
    const flock = craft.filter(e => e.ring);
    flock.slice(2, 8).forEach(e => (e.dead = true));
    const left = flock.filter(e => !e.dead), torn = widest(left);
    watch(game, 0.9, () => {});
    const closed = widest(left);
    assert.ok(torn > closed * 1.4 && closed < widestLeft, `sector ${stage}: ${torn.toFixed(2)} to ${closed.toFixed(2)}`);
  }
});

const arms = craft => [0, 1].map(arm => craft.filter(e => e.ring && !e.dead && Math.floor(e.slot) === arm).sort((a, b) => a.slot - b.slot));

test('the maelstrom flies with open water between its craft, a leader of another make at the head of each arm', () => {
  const { game, craft } = fly(3);
  assert.equal(craft.length, 14);
  for (const arm of arms(craft)) assert.deepEqual(arm.map(e => e.type === 'ace' && e.leads), [true, ...Array(6).fill(false)]);
  watch(game, 5, () => {
    for (const a of craft) for (const b of craft) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 84, `${a.slot} and ${b.slot} at ${a.age}`);
  });
  const turned = craft.map(e => Math.atan2(e.y - e.y0 - e.fall * e.age, e.x - RINGS.whirl.x));
  watch(game, 0.2, () => {});
  craft.forEach((e, i) => assert.ok(Math.sin(Math.atan2(e.y - e.y0 - e.fall * e.age, e.x - RINGS.whirl.x) - turned[i]) > 0.2));
});

test('an arm of the maelstrom lights its guns together, and falls out, silent and soft, when its leader falls', () => {
  const { game, craft } = fly(3), [first, second] = arms(craft);
  for (const arm of [first, second]) assert.equal(new Set(arm.map(e => e.fireAt).filter(at => at < 90)).size, 1);
  assert.ok(first[0].fireAt !== second[0].fireAt);
  watch(game, 3, () => {});
  const [lead, ...rest] = first, tough = rest[0].hp;
  game._killEnemy(lead);
  assert.ok(rest.every(e => e.fireAt === Infinity && e.hp < tough / 5));
  watch(game, 1.2, () => {});
  assert.ok(rest.every(e => !e.ring), 'out of the ring');
  assert.ok(second.every(e => e.ring === 'whirl' && e.fireAt < Infinity), 'the other arm flies on');
  let last = 0;
  watch(game, 5, t => {
    if (rest.some(e => game.enemies.includes(e))) last = t;
    assert.ok(rest.every(e => e.fireAt === Infinity && e.y < 760), 'none dives at the player');
  });
  assert.ok(last < 3, 'gone after ' + last);
});

test('no craft of a flock jumps, and a flock is as tough as the guns it meets', () => {
  for (const stage of [1, 3, 4]) {
    const { game, craft } = stage === 4 ? jets() : fly(stage), last = new Map();
    watch(game, 8, () => {
      for (const e of craft) {
        const was = last.get(e);
        if (was && game.enemies.includes(e) && e.y > -20 && e.y < 920 && e.x > -20 && e.x < 560) assert.ok(Math.hypot(e.x - was[0], e.y - was[1]) < 16, `sector ${stage} at ${game.stageTime}`);
        last.set(e, [e.x, e.y]);
      }
    });
  }
  const game = flying(1), tough = (ship, level) => Object.assign(game.player, { level, weaponType: ship }) && game._mettle(5);
  assert.ok(tough('spread', 1) < tough('spread', 5) && tough('spread', 5) < tough('spread', 11));
  assert.ok(tough('pierce', 5) > tough('spread', 5));
  assert.deepEqual(ringAt('light', 0, 0), [RINGS.light.r, 0]);
});

const beat = (stage, name) => {
  const at = STAGE_BEATS[stage].find(b => b[1] === name)[0], game = flying(stage, at);
  game._spawnStageBeat(name);
  return { game, boats: game.enemies.filter(e => e.type === 'turret') };
};

test('gunboats lie behind land, out of reach, and come out into open water before they fire', () => {
  for (const stage of [1, 3]) {
    const { game, boats } = beat(stage, 'ambush'), out = new Set();
    assert.ok(boats.length >= 2);
    watch(game, 14, () => {
      for (const e of boats) {
        if (!e.lee) out.add(e);
        else assert.ok(e.fireAt === Infinity && (e.phasing || Math.abs(e.x - e.lee.to) < Math.abs(e.x - e.lee.from)));
      }
    });
    assert.equal(out.size, boats.length);
  }
});

test('one gunboat shot at the lock sets off every boat along its quay and none on the other', () => {
  const { game, boats } = beat(2, 'lock');
  watch(game, 5, () => {});
  const near = boats.filter(e => e.quay < 0), far = boats.filter(e => e.quay > 0);
  assert.equal(near.length, 4);
  assert.equal(far.length, 4);
  game._killEnemy(near[1]);
  watch(game, 1.2, () => {});
  assert.ok(near.every(e => e.dead));
  assert.ok(far.every(e => !e.dead));
});

test('the flood brings gunboats down the lock faster than the water about them', () => {
  const { game, boats } = beat(2, 'sluice');
  assert.equal(boats.length, 5);
  assert.ok(boats.every(e => e.surf && e.vy > 120 && e.y < 0));
  watch(game, 8, () => {});
  assert.ok(boats.every(e => !game.enemies.includes(e)));
});

test("the shades of sector 6's rests touch nothing, copy the player's moves, look back and are gone before the next beat", () => {
  for (const [name, count] of [['shade', 1], ['shades', 4]]) {
    const beats = STAGE_BEATS[6], n = beats.findIndex(b => b[1] === name), game = flying(6, beats[n][0]), p = game.player;
    watch(game, 0.1, () => {});
    game._spawnStageBeat(name, {});
    assert.equal(game.shades.length, count);
    const first = game.shades[0], hp = p.hp;
    let looked = false;
    for (let f = 0; f < (beats[n + 1][0] - beats[n][0]) * 60; f++) {
      p.invuln = 0;
      p.x = 270 + 60 * Math.sin(f / 30);
      game._reserveAt = Infinity;
      game.update(FRAME, { fire: true });
      if (f === 58) assert.ok(Math.abs(first.x - first.ox - 270) < 62 && first.y > 760);
      looked ||= first.whole && first.turn === 1 && first.y < p.y;
      assert.ok(!game._targets());
    }
    assert.ok(looked);
    assert.equal(p.hp, hp);
    assert.equal(game.shades.length, 0);
  }
});

test('shades keep clear of each other, of the player and of the bottom row, wherever the player stands', () => {
  for (const ship of ['kestrel', 'manta', 'wraith'])
    for (const at of [62, 110, 180, 270, 330, 420, 478])
      for (const name of ['shade', 'shades']) {
        const game = new Game();
        game.selectShip(ship);
        game.startDrill(6);
        game.boss = null;
        const p = game.player;
        const hold = () => Object.assign(p, { x: at, y: 820 });
        hold();
        watch(game, 0.5, hold);
        game._spawnStageBeat(name, {});
        for (let f = 0; f < 60 * 3.75; f++) {
          p.invuln = 99;
          hold();
          game._reserveAt = Infinity;
          game.update(FRAME, {});
          const seen = game.shades.filter(s => s.age > 0 && s.y < 930);
          for (const s of seen) {
            assert.ok(s.x >= 54 && s.x <= 486);
            if (s.age > 0.7) assert.ok(s.y <= 780, `${name} ${s.id} at ${s.y}`);
            for (const o of [...seen.filter(o => o !== s), p])
              assert.ok(Math.abs(o.x - s.x) >= 100 || Math.abs(o.y - s.y) >= 100, `${ship} at ${at}: ${name} ${s.id} over ${o.id ?? 'player'} ${f}: ${[s.x, s.y, o.x, o.y].map(Math.round)}`);
          }
        }
        assert.equal(game.shades.length, 0);
      }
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
  assert.ok(Math.abs(game.score - wide - wide * 4) <= 4, 'a close one pays four times a wide one');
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

test("the typhoon's jets come in flights of four that keep apart, pass at the player without ramming him, and leave", () => {
  const { game, craft } = jets(), flights = [0, 1, 2, 3, 4].map(k => craft.slice(k * 4, k * 4 + 4));
  assert.equal(craft.length, 20);
  const nearest = craft.map(() => 1e9), headings = craft.map(() => []), first = new Map();
  watch(game, 8.5, t => {
    for (const flight of flights) {
      const up = flight.filter(e => game.enemies.includes(e) && !e.hidden);
      if (up.length && !first.has(flight)) first.set(flight, t);
      for (const a of up) for (const b of up) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 40, 'apart at ' + t);
    }
    craft.forEach((e, i) => {
      if (e.hidden || !game.enemies.includes(e)) return;
      nearest[i] = Math.min(nearest[i], Math.hypot(e.x - 270, e.y - 800));
      headings[i].push(Math.atan2(e.vy, e.vx));
    });
  });
  assert.ok(nearest.every(d => d > 90), 'no nearer than ' + Math.min(...nearest));
  assert.ok(new Set([...first.values()].map(t => t.toFixed(1))).size >= 4, 'one flight after another');
  const turns = headings.map(h => Math.abs(h.reduce((sum, a, k) => (k ? sum + Math.atan2(Math.sin(a - h[k - 1]), Math.cos(a - h[k - 1])) : 0), 0)));
  assert.ok(turns.every(t => t > 1.5 && t < 5.6), 'a turn, never a whole circle: ' + turns.map(t => t.toFixed(1)));
  assert.ok(craft.every(e => !game.enemies.includes(e)), 'all gone');
});

test("the typhoon's jets fire a few at a time, and only on their pass", () => {
  for (const threat of [0.2, 0.8]) {
    const { game, craft } = jets(), born = [];
    let known = new Set();
    watch(game, 8, () => {
      game.threat = threat;
      const fresh = game.bullets.filter(b => !known.has(b));
      known = new Set(game.bullets);
      if (fresh.length) born.push(fresh.length);
      assert.ok(fresh.every(b => b.y > 44 && b.y < 680));
    });
    assert.ok(craft.filter(e => e.passAt < Infinity).length === 10 && born.length > 8, 'it does fire: ' + born.length);
    assert.ok(Math.max(...born) <= 7, 'at once: ' + Math.max(...born));
  }
});
test("no jet circles: sector 5's squadrons and HALCYON's hangar come in, turn, pass level above the player and leave", () => {
  for (const [name, longest] of [['stoop', 4.8], ['launch', 4.2]])
    for (const side of [-1, 1]) {
      const course = COURSES[name], start = courseAt(course, side, 0), low = [];
      let turned = 0, most = 0, last = null, gone = 0;
      for (let t = 0; t < 7 && !gone; t += FRAME) {
        const [x, y, vx, vy] = courseAt(course, side, t), heading = Math.atan2(vy, vx);
        if (last !== null) {
          const by = Math.atan2(Math.sin(heading - last), Math.cos(heading - last));
          turned = Math.sign(by) === Math.sign(turned) || !by ? turned + by : by;
          most = Math.max(most, Math.abs(turned));
        }
        last = heading;
        low.push([y, Math.abs(vy)]);
        if (t > 1 && (y < -20 || x < -20 || x > 560)) gone = t;
      }
      low.sort((a, b) => b[0] - a[0]);
      assert.ok(gone && gone < longest, `${name} leaves after ${gone}`);
      assert.ok(most < 1.5 * Math.PI, `${name} never turns through a circle: ${most}`);
      assert.ok(low[0][0] - start[1] > 250 && low[0][0] < 560 && low[0][1] < 60, `${name} passes level at y ${low[0][0]}`);
    }
});
test('THE ANGLER lies at his buoy, takes off away from the pilot, goes down one flank in view and climbs back where the arrow said', () => {
  for (const px of [80, 270, 470]) {
    const game = flying(1, 6.2), seen = [], shots = new Set();
    game.player.x = px;
    const [man] = game._moorAnglers(1);
    let marked = null, lifted = null, gone = 0;
    watch(game, 14, t => {
      if (man.state !== seen.at(-1)) seen.push(man.state);
      if (man.state === 'moored' || man.state === 'scramble') assert.ok(man.afloat && Math.abs(man.vx) < 1e-9, 'he lies with the ground');
      if (man.afloat) return;
      lifted ??= { x: man.x, y: man.y, px: game.player.x };
      marked ??= game.tells.find(m => m.dy < 0)?.x;
      if (!man.dead) assert.ok(man.x > 0 && man.x < 540 && man.y < 900, `in view at ${t.toFixed(2)}: ${man.x.toFixed(0)},${man.y.toFixed(0)}`);
      if (man.y > game.player.y - 100) assert.ok(Math.abs(man.x - game.player.x) > 60, 'he passes clear of the pilot: ' + (man.x - game.player.x).toFixed(0));
      if (man.state === 'pass' && man.y > 780) assert.ok(Math.abs(man.x - marked) < 12, `he climbs at the arrow: ${man.x.toFixed(0)} against ${marked}`);
      for (const b of game.bullets) shots.add(b);
      if (man.dead && !gone) gone = t;
    });
    assert.deepEqual(seen, ['moored', 'scramble', 'run', 'out', 'round', 'pass'], 'at ' + px);
    assert.ok(Math.sign(lifted.x - man.baseX) === Math.sign(man.baseX - px || 1), 'the run leaves the line of fire');
    assert.ok(lifted.y < 420, 'he is off the water well above the pilot: ' + lifted.y.toFixed(0));
    assert.equal(shots.size, 3, 'one burst of three');
    assert.ok(gone && gone < 9, 'gone over the top after ' + gone);
  }
});

test('THE ANGLER shot at wakes at once, cannot be flown into on the water, and sunk there never fires', () => {
  const game = flying(1, 6.2), [man] = game._moorAnglers(1);
  watch(game, 0.5, () => {});
  assert.equal(man.state, 'moored');
  game._damageEnemy(man, 10);
  watch(game, 0.1, () => {});
  assert.equal(man.state, 'scramble');
  Object.assign(game.player, { x: man.x, y: man.y, invuln: 0 });
  game._meetCraft();
  assert.equal(game.stats.hitsTaken, 0);
  game.player.y = 800;
  game._damageEnemy(man, 1e4);
  game._killEnemy(man);
  const fall = game.events.find(e => e.type === 'explode');
  assert.deepEqual([fall.value, fall.afloat, fall.state], ['angler', true, 'scramble']);
  watch(game, 6, () => assert.equal(game.bullets.length, 0));
});

test('THE TORCH-BEARER comes in at the arrow, runs for the beacon that rides the ground, never fires, and lights it as the garrison is due', () => {
  for (const [wave, all] of [['pincer', 6], ['colonnade', 10]]) {
    const game = flying(3, 46.85);
    game._spawnWave('torch');
    const man = game.enemies.find(e => e.type === 'torch'), mark = game.tells[0], seen = [];
    let entered = null, lit = null;
    assert.ok(mark.dx === -man.side && Math.abs(mark.x - 270) > 240, 'an arrow at the edge he comes over');
    watch(game, 2.8, t => {
      if (man.state !== seen.at(-1)) seen.push(man.state);
      if (man.state === 'run') entered ??= { t, y: man.y };
      if (man.state === 'away') lit ??= { t, far: Math.hypot(man.x - man.bx, man.y - man.by) };
      assert.equal(game.bullets.length, 0);
      assert.ok(Math.abs(man.by - (-30 + 120 * (t + FRAME))) < 1e-6, 'the beacon rides the ground');
    });
    assert.deepEqual(seen, ['wait', 'run', 'away']);
    assert.ok(Math.abs(entered.y - mark.y) < 12, `he enters at the arrow: ${entered.y.toFixed(0)} against ${mark.y}`);
    assert.ok(Math.abs(lit.t - 2.75) < 0.05 && lit.far < 30, `lit at ${lit.t.toFixed(2)} from ${lit.far.toFixed(0)} away`);
    assert.equal(game._garrison, 'lit');
    game._spawnWave(wave, { garrison: 1 });
    assert.equal(game.enemies.filter(e => !e.dead && e.type !== 'torch').length, all, wave + ' comes whole');
    watch(game, 2, () => {});
    assert.ok(!game.enemies.includes(man), 'and he is gone over the top');
  }
});

test('THE TORCH-BEARER caught: three medals, the brand goes out, and the garrison comes a third smaller with its leader and its squadron count right', () => {
  for (const [wave, left] of [['pincer', 4], ['colonnade', 7]]) {
    const game = flying(3, 46.85);
    game._spawnWave('torch');
    const man = game.enemies.find(e => e.type === 'torch');
    watch(game, 1.1, () => {});
    assert.ok(man.phasing, 'out of reach while he waits beyond the edge');
    watch(game, 0.9, () => {});
    game._damageEnemy(man, 1, 'shot', man.x, man.y);
    watch(game, 0.05, () => {});
    assert.ok(Number.isFinite(man.y) && Number.isFinite(man.by), 'a hit leaves him his way and his beacon its place');
    game._killEnemy(man);
    assert.deepEqual([game.medals.length, game._garrison], [3, 'doused']);
    assert.ok(game.events.some(e => e.type === 'torch' && e.value === 'doused' && e.bx === man.bx));
    watch(game, 0.8, () => {});
    const before = game._id;
    game._spawnWave(wave, { garrison: 1, rescue: 1 });
    const craft = game.enemies.filter(e => e.id > before && !e.dead);
    assert.equal(craft.length, left, wave);
    assert.ok(craft.some(e => e.rescue), 'the leader that carries the drop is kept');
    if (craft[0].squad) assert.equal(game._squads.get(craft[0].squad).total, left);
    game._spawnWave(wave, { garrison: 1 });
    assert.equal(game.enemies.filter(e => e.id > before + left + 3 && !e.dead).length > left, true, 'the next garrison is whole again');
  }
});

test('THE FIREBOAT swings her hose, holds the wall for three seconds and is dry by herself; she fires only while dry, and drinks shorter the next time', () => {
  const game = flying(2, 9.5), seen = [];
  game._spawnWave('fireboat', { rescue: 1, heavy: ['signature'] });
  const [boat] = game.enemies;
  assert.ok(boat.afloat && boat.rescue && boat.drop === 'signature');
  watch(game, 9, t => {
    if (boat.state !== seen.at(-1)?.[0]) seen.push([boat.state, t]);
    if (boat.state === 'hose' || boat.state === 'swing') assert.ok(!boat.burstLeft, 'no shot while the water stands');
    assert.equal(boat.phasing, boat.state === 'steam' || (boat.state === 'swing' && seen.length < 3), 'in reach once she has begun');
    if (!boat.dead) assert.ok(boat.x > 90 && boat.x < 450, 'open sea at both sides of her: ' + boat.x);
  });
  assert.deepEqual(seen.map(([s]) => s), ['steam', 'swing', 'hose', 'dry', 'swing', 'hose', 'dry']);
  const last = n => seen[n + 1][1] - seen[n][1];
  assert.ok(Math.abs(last(2) - 3) < 0.05 && Math.abs(last(5) - 1.4) < 0.05, `three seconds, then less: ${last(2)}, ${last(5)}`);
});

test('the fireboat fires one burst of three at the pilot, only when her tank is dry', () => {
  const game = flying(2, 9.5), boat = game._callFireboat(270, 100), shots = new Map();
  watch(game, 5, () => {
    for (const b of game.bullets) if (!shots.has(b)) shots.set(b, boat.state);
  });
  assert.deepEqual([...shots.values()], ['dry', 'dry', 'dry']);
});

test('an arrow for craft that come back from below goes out when none of them is left to come', () => {
  const [name] = Object.entries(COURSES).find(([, c]) => c.back), shown = left => {
    const game = flying(2), craft = game._courseFile('scout', name, 1, 3), arrow = game.tells.find(t => t.crew);
    assert.deepEqual(arrow.crew, craft.map(e => e.id));
    for (const e of craft.slice(left)) game._killEnemy(e);
    watch(game, 0.05, () => {});
    return game.tells.includes(arrow);
  };
  assert.deepEqual([3, 1, 0].map(shown), [true, true, false]);
});

test("the fireboat's wall stops ordinary shots and holds the chain; missiles, sidewinders, torpedoes and rails pass, and it is open at both sides and beneath", () => {
  const met = (dx, over = {}, lean = 0) => {
    const game = flying(2, 9.5), boat = game._callFireboat(270, 200);
    game.player.x = 270 + lean * 200;
    watch(game, 2, () => {});
    assert.equal(boat.state, 'hose');
    game.shots.length = 0;
    game._comboClock = 0.2;
    const shot = { x: 270 + dx, y: boat.y + 190, vx: 0, vy: -900, r: 3, damage: 1, kind: 'shot', age: 0, ...over }, hp = boat.hp;
    game.shots.push(shot);
    let hiss = 0;
    for (let i = 0; i < 50 && !hiss && !shot.dead; i++) {
      game.update(FRAME, {});
      hiss += game.events.filter(e => e.type === 'fireboat' && e.value === 'hiss').length;
      game.events.length = 0;
    }
    return { stopped: hiss > 0, hurt: boat.hp < hp, chain: game._comboClock };
  };
  for (const kind of ['shot', 'lance', 'escort', 'flak', 'orbital']) {
    const { stopped, hurt, chain } = met(4, { kind });
    assert.ok(stopped && !hurt && chain > 1, kind + ' is hosed out of the air');
  }
  assert.ok(met(-70).stopped && met(70).stopped);
  assert.ok(!met(-110).stopped && !met(110).stopped, 'a gap at both sides');
  assert.ok(met(130, {}, 1).stopped && !met(-60, {}, 1).stopped, 'the hose swings after the pilot and opens the other side');
  for (const kind of ['missile', 'sidewinder', 'torpedo', 'pierce']) {
    const { stopped, hurt } = met(4, { kind, hitIds: [], pierceRemaining: 2 });
    assert.ok(!stopped && hurt, kind + ' goes through');
  }
  assert.ok(!met(4, { kind: 'escort', style: 'rail', hitIds: [], pierceRemaining: 2 }).stopped);
});

test('the fireboat leads a convoy in her lee, and sunk she pays four medals', () => {
  const game = flying(2, 35.4);
  game._spawnWave('convoy', { rescue: 1 });
  const boat = game.enemies.find(e => e.type === 'fireboat'), lee = game.enemies.filter(e => e.type === 'turret');
  assert.equal(lee.length, 2);
  assert.ok(lee.every(e => e.y < boat.y && e.vy === boat.vy));
  watch(game, 2.5, () => {});
  game._killEnemy(boat);
  assert.equal(game.medals.length, 4);
});

const submarine = (px = 270, n = 1) => {
  const game = flying(4, 26);
  game.player.x = px;
  return { game, pack: game._hunt(n) };
};

test('THE PERISCOPE overtakes the pilot out of reach, comes up beside him, looses torpedoes and goes down again, three times and no more', () => {
  for (const px of [120, 270, 430]) {
    const { game, pack: [sub] } = submarine(px), seen = [], up = [];
    let loosed = 0;
    watch(game, 18, () => {
      if (sub.dead) return;
      loosed += game.events.filter(e => e.type === 'torpedoLaunch').length;
      for (const e of game.enemies) if (e.type === 'torpedoEnemy') e.dead = true;
      if (sub.state !== seen.at(-1)) {
        seen.push(sub.state);
        if (sub.state === 'breach') up.push(sub.x - px);
      }
      if (sub.state === 'stalk' || sub.state === 'leave') assert.ok(sub.phasing, 'nothing reaches or finds her under water');
      if (sub.state === 'lie' || sub.state === 'beat') assert.ok(!sub.phasing);
      assert.ok(sub.afloat && sub.x > 40 && sub.x < 500);
      if (sub.state !== 'stalk') assert.ok(sub.y < game.player.y - 150, 'she comes up well ahead: ' + sub.y.toFixed(0));
    });
    assert.deepEqual(seen, ['stalk', ...Array(3).fill(['breach', 'lie', 'dive', 'stalk']).flat().slice(0, -1), 'leave'], 'at ' + px);
    assert.ok(sub.dead, 'and she is gone');
    assert.equal(loosed, 6, 'two pairs of torpedoes a time');
    assert.ok(up.every(dx => Math.abs(dx) > 45 && Math.abs(dx) < 145), 'beside him, never over him: ' + up.map(Math.round));
    if (px === 270) assert.ok(up[0] * up[1] < 0 && up[1] * up[2] < 0, 'the other side each time');
  }
});

test('the periscope hit on the surface sounds the alarm, gives half a second and dives with her second pair unfired; what she took stays', () => {
  const { game, pack: [sub] } = submarine();
  let hit = null, under = null, loosed = 0;
  watch(game, 6, t => {
    loosed += under ? 0 : game.events.filter(e => e.type === 'torpedoLaunch').length;
    if (sub.state === 'lie' && hit === null) {
      game._damageEnemy(sub, 100);
      hit = t;
    }
    if (sub.state === 'dive') under ??= t;
  });
  assert.ok(Math.abs(under - hit - 0.5) < 0.06, 'a beat of half a second: ' + (under - hit).toFixed(2));
  assert.equal(loosed, 1);
  assert.equal(sub.maxHp - sub.hp, 100);
});

test("the periscope's torpedoes run deep at first, where no blast reaches them, one to each side, then come up and turn on the pilot; she holds his chain while she hunts", () => {
  const { game, pack: [sub] } = submarine(), out = new Map();
  game.combo = 4;
  watch(game, 5, () => {
    for (const e of game.enemies) {
      if (e.type !== 'torpedoEnemy') continue;
      if (!out.has(e)) game._blast(sub, { x: e.x, y: e.y, kind: 'missile', damage: 1e4 }, false);
      if (e.phasing) out.set(e, e.x - sub.x);
      else assert.ok(e.age >= e.deep);
    }
  });
  const [left, right] = [...out.values()];
  assert.ok(left < -35 && right > 35, 'one to each side: ' + [left, right].map(Math.round));
  assert.ok([...out.keys()].slice(0, 2).every(e => e.hp > 0 && !e.phasing), 'whole, and up');
  assert.ok(game.combo > 3.9, 'nothing to shoot, nothing lost: ' + game.combo.toFixed(2));
});

test('two periscopes never come up over each other or under a ship, wherever the pilot is', () => {
  for (const px of [70, 200, 270, 350, 470])
    for (const ship of [false, true]) {
      const { game, pack } = submarine(px, 2), hull = ship && game._spawnHull('cruiser', 270, [], null);
      let lain = 0;
      watch(game, 14, () => {
        const top = pack.filter(e => !e.dead && !e.phasing);
        lain += top.length;
        if (top.length === 2) assert.ok(Math.abs(top[0].x - top[1].x) > 70, `${px}: ${top.map(e => e.x | 0)}`);
        if (hull) for (const e of top) assert.ok(Math.abs(e.x - hull.x) > hull.w + 30, `${px}: ${e.x | 0} beside the ship`);
      });
      assert.ok(lain > 60);
    }
});

test('homing weapons lose the periscope under water, two of them come up in turn at either side, and sunk she pays three medals', () => {
  const { game, pack } = submarine(270, 2), first = pack.map(() => null);
  const seeker = { x: 270, y: 700, vx: 0, vy: -300, r: 4, damage: 1, kind: 'sidewinder', age: 0, targetId: null };
  game.shots.push(seeker);
  watch(game, 4.5, t => {
    if (pack[0].state === 'stalk') assert.equal(seeker.targetId, null);
    pack.forEach((e, i) => { if (e.state === 'breach') first[i] ??= t; });
  });
  assert.ok(first[1] - first[0] > 1, 'one after the other: ' + first);
  assert.ok((pack[0].x - 270) * (pack[1].x - 270) < 0);
  game._killEnemy(pack[1]);
  assert.equal(game.medals.length, 3);
});

test('the hermit sits in a piece of wreck that takes every blow for him; blown out, he bolts bare for the next piece, never the same kind twice, and with none left he runs off', () => {
  const game = flying(6, 20);
  game._spawnSectorSixBeat('hermit');
  const he = game.enemies.find(e => e.type === 'hermit'), kinds = [];
  assert.equal(game.enemies.length, 1);
  assert.equal(he.husks.length, 2);
  for (let home = 0; home < 3; home++) {
    watch(game, 0.8, () => {});
    assert.ok(he.shell && !kinds.includes(he.shell), 'a new kind of shell: ' + he.shell);
    kinds.push(he.shell);
    game._damageEnemy(he, 1e6);
    assert.deepEqual([he.dead, he.shell, he.state, he.phasing, he.hp > 0], [undefined, null, 'start', true, true]);
    assert.ok(game.events.some(e => e.type === 'hermit' && e.value === 'start' && e.shell === kinds[home]));
    game._damageEnemy(he, 1e6);
    assert.equal(he.hp, he.maxHp, 'nothing reaches him while he starts');
    let bare = 0;
    watch(game, 1.4, () => (bare += he.shell || he.dead ? 0 : FRAME));
    assert.ok(bare > 0.45 && bare < 1.3, 'bare for ' + bare.toFixed(2) + ' s');
  }
  assert.ok(he.dead && he.state === 'flee');
  assert.equal(game.stats.kills, 0);
});

test('caught bare the hermit pays his value and four medals, and the wreck he never reached drifts on', () => {
  const game = flying(6, 20);
  game._spawnSectorSixBeat('hermit');
  const he = game.enemies.find(e => e.type === 'hermit');
  watch(game, 0.8, () => {});
  game._damageEnemy(he, 1e6);
  watch(game, 0.4, () => {});
  assert.equal(he.state, 'run');
  const before = game.score;
  game._damageEnemy(he, he.hp);
  game._killEnemy(he);
  assert.ok(game.score - before >= he.value);
  assert.equal(game.medals.length, 4);
  const adrift = game.events.find(e => e.type === 'hermit' && e.value === 'adrift'), fall = game.events.find(e => e.type === 'explode');
  assert.equal(adrift.husks.length, 2);
  assert.deepEqual([fall.value, fall.state], ['hermit', 'run']);
});

test('the hermit looks out for 0.45 s before every volley, and two hermits never run for the same piece', () => {
  const game = flying(6, 20);
  game._spawnSectorSixBeat('hermits');
  const pair = game.enemies.filter(e => e.type === 'hermit');
  assert.equal(pair.length, 2);
  assert.equal(pair[0].husks, pair[1].husks);
  assert.notEqual(pair[0].shell, pair[1].shell);
  let shots = 0, peeked = 0, volleys = 0;
  watch(game, 5, () => {
    if (game.bullets.length > shots) {
      volleys++;
      assert.ok(peeked >= 0.44, 'a volley after ' + peeked.toFixed(2) + ' s of looking');
    }
    shots = game.bullets.length;
    peeked = pair.some(e => e.state === 'peek') ? peeked + FRAME : 0;
  });
  assert.ok(volleys >= 3);
  const again = flying(6, 20);
  again._spawnSectorSixBeat('hermits');
  const two = again.enemies.filter(e => e.type === 'hermit');
  watch(again, 1, () => {});
  for (const e of two) again._damageEnemy(e, 1e6);
  watch(again, 0.45, () => {});
  assert.ok(two[0].to && two[1].to && two[0].to !== two[1].to);
  assert.equal(two[0].husks.length, 1);
});

const puffer = (x, y) => {
  const game = flying(5, 20);
  game._spawnSectorFiveBeat('puffer', { at: [x] });
  const [he] = game.enemies;
  watch(game, 1.8, () => {});
  he.y = y;
  return { game, he };
};

test('the puffer swells one size at a time however hard he is hit, and left alone he sighs flat again', () => {
  const { game, he } = puffer(270, 300), sizes = [he.size];
  assert.deepEqual([he.state, he.size, he.dead], ['calm', 0, undefined]);
  watch(game, 0.9, () => {
    if (he.size < 3) game._damageEnemy(he, he.maxHp * 0.1);
    if (he.size !== sizes.at(-1)) sizes.push(he.size);
  });
  assert.deepEqual(sizes, [0, 1, 2, 3]);
  const wide = he.r;
  let sighing = 0;
  watch(game, 3, () => (sighing += he.state === 'sigh' ? FRAME : 0));
  assert.deepEqual([he.state, he.size, he.hp], ['calm', 0, he.maxHp]);
  assert.ok(sighing > 0.6 && he.r < wide * 0.7);
});

test('overfed he strains for 0.9 s, never toward the player, and nothing hurries him', () => {
  for (const above of [false, true]) {
    const { game, he } = puffer(270, 420);
    Object.assign(game.player, { x: 300, y: above ? 250 : 600 });
    game._damageEnemy(he, 1e6);
    assert.deepEqual([he.state, he.hp], ['strain', 1]);
    const far = () => Math.hypot(he.x - game.player.x, he.y - game.player.y);
    let last = far(), strained = 0;
    watch(game, 1.2, () => {
      if (he.dead) return;
      strained += FRAME;
      game._damageEnemy(he, 1e6 * (strained > 0.5 && strained < 0.52));
      assert.ok(far() >= last - 1e-6, 'drifts ' + (last - far()).toFixed(2) + ' closer');
      last = far();
    });
    assert.ok(he.dead && Math.abs(strained - 0.9) < 0.03, strained.toFixed(2));
    assert.equal(game.stats.kills, 1);
  }
});

test('his burst takes what flies inside the ring, turns the shots there to medals, and costs the player a hit only inside it', () => {
  for (const [away, hit] of [[110, 1], [130, 0]]) {
    const { game, he } = puffer(270, 420);
    game._damageEnemy(he, 1e6);
    while (he.age - he.since < 0.88) watch(game, FRAME, () => {});
    const near = game._enemy('interceptor', he.x + 90, he.y, { path: 'scissor', plain: true }), far = game._enemy('interceptor', he.x - 200, he.y, { path: 'scissor', plain: true });
    for (const e of [near, far]) e.hidden = false;
    game.bullets.length = 0;
    game._radial(he.x, he.y + 60, 8, 0, 0, 'amber', 4);
    game._radial(he.x, he.y + 200, 8, 0, 0, 'amber', 4);
    Object.assign(game.player, { x: he.x, y: he.y + away, invuln: 0 });
    const taken = game.stats.hitsTaken;
    game._killEnemy(he);
    assert.deepEqual([near.dead, !!far.dead], [true, false]);
    assert.deepEqual([game.bullets.length, game.medals.length], [8, 8]);
    assert.equal(game.stats.hitsTaken - taken, hit);
  }
});

test('one burst sets off the next puffer', () => {
  const game = flying(5, 20);
  game._spawnSectorFiveBeat('puffer', { at: [200, 300] });
  const [a, b] = game.enemies;
  watch(game, 2.4, () => {});
  game._damageEnemy(a, 1e6);
  watch(game, 1.1, () => {});
  assert.deepEqual([a.dead, b.dead, b.state], [true, undefined, 'strain']);
  watch(game, 0.9, () => {});
  assert.equal(b.dead, true);
});

test('craft from behind or low at the side are told by a sign at least 0.9 s before they show', () => {
  for (let stage = 1; stage <= 6; stage++)
    for (const [at, pattern, drops] of STAGE_BEATS[stage]) {
      const game = flying(stage, at), told = [], seen = new Set();
      watch(game, 0.02, () => {});
      game._spawnStageBeat(pattern, drops);
      const wave = game.enemies.filter(e => e.course || e.path);
      if (!wave.length) continue;
      watch(game, 8, t => {
        for (const mark of game.tells) if (mark.age >= 0 && !told.some(k => k.mark === mark)) told.push({ mark, t });
        for (const e of wave) {
          if (seen.has(e) || e.hidden || e.dead || !game.enemies.includes(e) || e.x < 0 || e.x > 540 || e.y < 0 || e.y > 900) continue;
          seen.add(e);
          if (e.y < 560) continue;
          const sign = told.find(({ mark }) => (mark.dy < 0 ? e.y > 780 && Math.abs(mark.x - e.x) < 130 : Math.abs(mark.y - e.y) < 130));
          assert.ok(sign && t - sign.t >= 0.88, `sector ${stage} ${pattern}: ${e.type} at ${e.x | 0}, ${e.y | 0} told ${sign ? (t - sign.t).toFixed(2) : 'never'}`);
        }
      });
    }
});

test('planes lift off the surf out of reach behind the spit, and can be hit once they are clear of it', () => {
  const at = STAGE_BEATS[1].find(b => b[1] === 'point')[0], game = flying(1, at);
  game._spawnStageBeat('point');
  const surf = game.enemies.filter(e => e.wade), out = new Set();
  assert.equal(surf.length, 6);
  watch(game, 6, () => {
    for (const e of surf) {
      if (e.hidden || e.dead) continue;
      assert.equal(e.phasing, e.age < e.wade.hidden);
      if (!e.phasing) out.add(e);
    }
  });
  assert.equal(out.size, surf.length);
});

const flight = (stage, kit = {}, drops) => {
  const game = flying(stage, 20), seen = [];
  Object.assign(game.player, kit);
  game.stageGoal = game.stageGoal.map(() => 1e9);
  game._spawnStageBeat('herons', drops);
  const craft = game.enemies.filter(e => e.type === 'heron');
  return { game, craft, seen, fly: seconds => watch(game, seconds, () => seen.push(...game.events)) };
};

test('the herons announce themselves, fly in one V, fire once between them and pay only for all five', () => {
  for (let stage = 1; stage <= 6; stage++) {
    const { game, craft, seen, fly } = flight(stage);
    assert.equal(craft.length, 5);
    assert.equal(craft.filter(e => e.fireAt < 90).length, 1);
    assert.deepEqual(game.events.filter(e => e.type === 'flightEnter').map(e => e.value), [5]);
    assert.ok(game.tells.some(t => t.kind === 'heron'));
    fly(1.2);
    assert.ok(craft.every(e => e.hidden));
    fly(1.4);
    assert.ok(craft.every(e => !e.hidden && game.enemies.includes(e)));
    const { player } = game, { x, y, invuln, lives, shield } = player;
    Object.assign(player, { x: craft[0].x, y: craft[0].y, invuln: 0 });
    game._meetCraft();
    assert.deepEqual([player.lives, player.shield, craft[0].hp], [lives, shield, craft[0].maxHp], 'they pass by without harm');
    Object.assign(player, { x, y, invuln });
    game._killEnemy(craft[1]);
    fly(16);
    assert.equal(craft.filter(e => game.enemies.includes(e)).length, 0, 'sector ' + stage + ': all away');
    assert.deepEqual(seen.filter(e => e.type.startsWith('flight') && e.type !== 'flightEnter').map(e => [e.type, e.value, e.downed]), [['flightEscaped', 4, 1]]);
  }
});

test("the herons' prize is a wingman, else a special, else a fall of medals", () => {
  const prize = (stage, kit, drops) => {
    const { game, craft, seen, fly } = flight(stage, kit, drops);
    fly(2);
    for (const e of craft) game._killEnemy(e);
    seen.push(...game.events);
    return seen.find(e => e.type === 'flightWiped').value;
  };
  assert.equal(prize(1, { escorts: 0, bombs: 2 }, { lead: 'escort' }), 'escort');
  assert.equal(prize(5, { escorts: 4, bombs: 2 }), 'escort');
  assert.equal(prize(5, { escorts: 6, bombs: 1 }), 'bomb');
  assert.equal(prize(5, { escorts: 6, bombs: 2 }), 'medals');
});

test('the tally counts every craft that came into view once, and praises a high share', () => {
  const game = flying(1, 10);
  game._spawnStageBeat('fold');
  const craft = [...game.enemies];
  assert.deepEqual(game.sector, { entered: 0, downed: 0, bonus: 0 });
  watch(game, 2.4, () => {});
  assert.equal(game.sector.entered, craft.length);
  game._killEnemy(craft[0]);
  game._killEnemy(craft[1]);
  watch(game, 12, () => {});
  assert.deepEqual([game.sector.entered, game.sector.downed], [craft.length, 2]);
  assert.deepEqual(praiseOf({ entered: 10, downed: 10 })[1], 'NOT ONE GOT HOME');
  assert.deepEqual(praiseOf({ entered: 10, downed: 2 }), [0, '', 0]);
  assert.deepEqual(praiseOf({ entered: 0, downed: 0 }), [0, '', 0]);
});
