import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STAGE_BEATS, ACT_TWO_STAGE, actOf } from './support/steady.js';

const sortie = (ship = 'kestrel') => {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(1 / 60, {});
  assert.equal(game.mode, 'playing');
  return game;
};
const quiet = (ship = 'kestrel', stage = 1) => {
  const game = sortie(ship);
  game.stage = stage;
  game._beatIndex = 999;
  game._laneIndex = 999;
  game.stageTime = -1e6;
  return game;
};
const kit = (game, loadout) => {
  Object.assign(game.player, { escorts: 0, sidewinder: 0, signature: 0, ...loadout });
  game._syncEscortSlots();
  game._syncOrbitals();
  game._syncArsenal();
};
const authored = stage => {
  const out = [];
  for (const [, , drops] of STAGE_BEATS[stage]) out.push(...[].concat(drops?.lead || [], drops?.heavy || []));
  return out;
};
const tally = list => list.reduce((m, t) => ((m[t] = (m[t] || 0) + 1), m), {});
const ARRIVAL = [
  null,
  { level: 8, escorts: 2, sidewinder: 1, signature: 1 },
  { level: 15, escorts: 4, sidewinder: 2, signature: 2 },
  { level: 20, escorts: 6, sidewinder: 3, signature: 3 },
  { level: 25, escorts: 6, sidewinder: 4, signature: 4 },
];

test('the authored drop schedule carries one escort pair, sidewinder and signature per sector (the ledger)', () => {
  const [one, two, three] = [1, 2, 3].map(s => tally(authored(s)));
  assert.deepEqual([one.escort, one.sidewinder, one.signature, one.shield], [1, 1, 1, 1], 'sector 1');
  assert.deepEqual([two.escort, two.sidewinder, two.signature, two.shield ?? 0], [1, 1, 1, 0], 'sector 2 (Vesper spoils bring its shield)');
  assert.deepEqual(
    [three.escort, three.sidewinder ?? 0, three.signature, three.shield, three.reflector],
    [1, 0, 1, 1, 1],
    'sector 3 (Aurelia spoils bring its sidewinder)',
  );
  const rescues = s => STAGE_BEATS[s].filter(([, , d]) => d?.rescue).length;
  assert.equal(one.power + rescues(1), 6, 'sector 1 authors P2 -> P8');
  assert.equal(two.power + rescues(2), 6, 'sector 2 authors P9 -> P15 (Vesper spoils included in P9)');
  assert.equal(three.power + rescues(3), 4, 'sector 3: four levels (its late rescue lead lapses once the rank passes 0.5)');
  assert.equal(three.bomb, 1, '... plus the closing bomb, a power level for a full bay');
  const wraith = stage =>
    tally(
      STAGE_BEATS[stage].flatMap(([, , d]) => {
        const w = d?.wraith ? { ...d, ...d.wraith } : d;
        return [].concat(w?.lead || [], w?.heavy || []);
      }),
    );
  for (const s of [1, 2, 3]) assert.deepEqual(wraith(s), tally(authored(s)), 'Wraith flies sector ' + s + ' on the same ledger');
  for (const s of [1, 2, 3]) {
    const beats = STAGE_BEATS[s], i = beats.findIndex(([, , d]) => [].concat(d?.heavy || [], d?.lead || []).includes('escort'));
    assert.ok(
      beats.slice(i + 1).some(([at, pattern]) => pattern === 'flank' && at < beats[i][0] + 10),
      'sector ' + s + ': the escort pair meets side entries within ten seconds',
    );
  }
});

test('Act I flagship spoils follow the ledger and the Crown carries the kit across the Act II gate', () => {
  const spoils = stage => {
    const game = quiet('kestrel', stage);
    game._spawnBoss();
    game.boss.y = 285;
    game.events = [];
    game._killEnemy(game.boss);
    return tally(game.events.filter(e => e.type === 'drop').map(e => e.value));
  };
  assert.deepEqual(spoils(1), { power: 1, shield: 1 });
  assert.deepEqual(spoils(2), { power: 1, sidewinder: 1 });
  assert.deepEqual(spoils(3), { power: 4, sidewinder: 1, signature: 1 });
  const leviathan = quiet('kestrel', 4);
  leviathan._spawnBoss();
  leviathan.boss.y = 285;
  for (const e of leviathan.enemies) if (e.type === 'hullTurret') e.dead = true;
  leviathan.events = [];
  leviathan._killEnemy(leviathan.boss);
  assert.equal(leviathan.events.filter(e => e.type === 'drop').length, 2, 'Act II keeps power plus a ladder item');
});

test('threat runs in Act I on the Act II curve, resets on each new sector, and drills start at the kit rank', () => {
  const game = sortie();
  assert.equal(game.threat, 0);
  kit(game, { level: 14, escorts: 4, sidewinder: 2, signature: 2, shield: 2 });
  const target = game._threatTarget();
  assert.ok(target > 0.35 && target < 0.45, 'Aurelia ledger rank ~0.4: ' + target);
  game._beatIndex = 999;
  game._laneIndex = 999;
  for (let i = 0; i < 60; i++) {
    game.player.invuln = 99;
    game.update(1 / 60, {});
  }
  assert.ok(Math.abs(game.threat - 0.15) < 0.02, 'rises at 0.15/s in sector 1: ' + game.threat);
  for (let i = 0; i < 240; i++) {
    game.player.invuln = 99;
    game.update(1 / 60, {});
  }
  assert.ok(Math.abs(game.threat - target) < 1e-9, 'settles on the kit rank');
  game.stageTime = game.stageGoal[1];
  game.update(1 / 60, {});
  game._killEnemy(game.boss);
  for (let i = 0; i < 360 && game.stage === 1; i++) {
    game.player.invuln = 99;
    game.update(1 / 60, {});
  }
  assert.equal(game.stage, 2);
  assert.ok(game.threat < 0.02, 'a new sector opens on a short power trip: ' + game.threat);
  for (const stage of [1, 2, 3, 4]) {
    const drill = new Game();
    drill.startDrill(stage);
    assert.ok(Math.abs(drill.threat - drill._threatTarget()) < 1e-9 && drill.threat > 0, 'drill ' + stage + ' starts at its kit rank');
  }
});

test('Act I fire reads the rank: slower and smaller for a stripped ship, bigger and faster for a kit', () => {
  const volley = (type, threat) => {
    const game = quiet('kestrel', 3);
    game.threat = threat;
    const e = game._enemy(type, 270, 200, { fireAt: 0, vy: 0 });
    e.fireAt = e.age = e.arrive || 0;
    game.bullets.length = 0;
    game._updateEnemies(1 / 120);
    return { n: game.bullets.length, speed: Math.hypot(game.bullets[0].vx, game.bullets[0].vy), cool: e.fireAt - e.age };
  };
  const bare = volley('wing', 0), mid = volley('wing', 0.3), full = volley('wing', 0.6);
  assert.deepEqual([bare.n, mid.n, full.n], [3, 5, 7], 'wing spreads 3 / 5 / 7 across the gates');
  assert.ok(bare.cool > mid.cool && mid.cool > full.cool, 'cadence quickens with the rank');
  assert.ok(Math.abs(bare.cool / full.cool - (1 + 1.3 * 0.6)) < 1e-6, 'pace 1.45/(1+1.3t)');
  assert.ok(full.speed > bare.speed && full.speed / bare.speed < 1.1, 'bullets +7% at 0.6');
  assert.deepEqual(
    ['bomber', 'turret', 'carrier', 'mini'].map(t => volley(t, 0).n < volley(t, 0.6).n),
    [true, true, true, true],
  );
  const act2 = quiet('kestrel', 4);
  act2.threat = 0.8;
  const w = act2._enemy('wing', 270, 200, { fireAt: 0, vy: 0, fireRate: 2 });
  act2.bullets.length = 0;
  act2._updateEnemies(1 / 120);
  assert.equal(act2.bullets.length, 5);
  assert.ok(Math.abs(w.fireAt - w.age - 2 * (1 - 3 * 0.08)) < 1e-9, 'the old stage factor, no rank');
});

test('rescue leads drop power below RESCUE_THREAT (0.5) in Act I, and nothing generated otherwise', () => {
  const drops = threat => {
    const game = quiet('kestrel', 2);
    game.threat = threat;
    game._spawnStageBeat('vee', { rescue: 1 });
    const lead = game.enemies.find(e => e.rescue);
    assert.ok(lead, 'the drift centre scout is the rescue lead');
    game.events = [];
    game._killEnemy(lead);
    return game.events.filter(e => e.type === 'drop' && !e.recovery).map(e => e.value);
  };
  assert.deepEqual(drops(0), ['power'], 'a stripped ship rebuilds');
  assert.deepEqual(drops(0.45), ['power']);
  assert.deepEqual(drops(0.55), [], 'a kit above the rank gate gets no rescue power');
  const game = quiet('kestrel', 1);
  game._spawnWave('vee');
  game._spawnWave('bomber');
  assert.ok(game.enemies.every(e => !e.drop && !e.rescue));
});

test('Act I generated drops are flavour: no escort, sidewinder, signature or shield from rolls or wipes', () => {
  const game = quiet('kestrel', 2), seen = new Set();
  for (let i = 0; i < 400; i++) {
    const e = game._enemy('bomber', 270, 300, { vy: 0, fireAt: 99 });
    game.events = [];
    game._killEnemy(e);
    for (const d of game.events.filter(ev => ev.type === 'drop')) seen.add(d.value);
  }
  assert.ok(seen.size > 0 && [...seen].every(t => t === 'power' || t === 'reflector'), [...seen].join());
  let items = 0, wipes = 0;
  const wipeTypes = new Set();
  for (let i = 0; i < 60; i++) {
    const g = quiet('kestrel', 1);
    g._seed = 1000 + i;
    g._spawnStageBeat('vee');
    const before = g.score;
    g.events = [];
    for (const e of [...g.enemies]) g._killEnemy(e);
    const bonus = g.events.find(e => e.type === 'squadronBonus');
    assert.ok(bonus && bonus.value === 5 && (bonus.drops === 0 || bonus.drops === 1));
    assert.equal(bonus.points, 750, 'a wipe always pays 150 per craft');
    assert.ok(g.score - before >= 750);
    wipes++;
    items += bonus.drops;
    for (const d of g.events.filter(e => e.type === 'drop')) wipeTypes.add(d.value);
  }
  assert.deepEqual([...wipeTypes], ['reflector'], 'a wipe item is a reflector');
  assert.ok(items / wipes > 0.15 && items / wipes < 0.5, 'about a third of wipes drop it: ' + items + '/' + wipes);
});

const HULLS = [0, 6800, 19000, 23000, 145000];
const braced = (stage, loadout) => {
  const g = quiet('kestrel', stage);
  kit(g, loadout);
  return g._brace();
};

test('Act I HP replaces the flat curve; sector 4 keeps it for its borrowed curtain craft', () => {
  const hp = (type, stage) => {
    const g = quiet('kestrel', stage);
    return g._enemy(type, 0, 0).maxHp;
  };
  for (const type of ['scout', 'wing', 'ace', 'bomber', 'turret', 'carrier', 'mini'])
    assert.ok(hp(type, 1) < hp(type, 2) && hp(type, 2) < hp(type, 3), type + ' grows across Act I');
  assert.ok(hp('scout', 1) <= 21, 'a power-2 Kestrel volley (3 x 7) deletes a sector-1 scout');
  assert.ok(hp('mini', 3) / hp('scout', 3) > 40, 'heavies take sustained fire');
  assert.ok(Math.abs(hp('wing', 4) - 30 * 1.66) < 1e-9 && Math.abs(hp('turret', 4) - 90 * 1.66) < 1e-9, 'sector 4 curtain unchanged');
  assert.deepEqual(
    [1, 2, 3, 4].map(s => {
      const g = quiet('kestrel', s);
      kit(g, ARRIVAL[s]);
      g._spawnBoss();
      return g.boss.maxHp;
    }),
    [1, 2, 3, 4].map(s => HULLS[s] * braced(s, ARRIVAL[s])),
    'a flagship meets an arrival-ledger kit with its authored HP, braced for what the kit carries',
  );
});

test('the first formation arrives within two seconds and fires nothing in the first second', () => {
  for (let stage = 2; stage <= 4; stage++) {
    assert.ok(STAGE_BEATS[stage][0][0] >= 1 && STAGE_BEATS[stage][0][0] <= 2, 'sector ' + stage + ' opens at ' + STAGE_BEATS[stage][0][0]);
    const game = sortie();
    game.stage = stage;
    game.player.invuln = 99;
    for (let i = 0; i < 60; i++) game.update(1 / 60, {});
    assert.equal(game.enemies.length, 0);
    assert.ok(!game.bullets.length);
  }
});

test('the first craft of the game is seen, hit and pays its prize in open water, for every aircraft', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = sortie(ship), first = {};
    let seen = 0;
    for (let i = 0; i < 180; i++) {
      game.update(1 / 60, { fire: true });
      if (!seen && game.enemies.some(e => !e.hidden && e.x > 10 && e.x < 530)) seen = game.time;
      for (const e of game.events) first[e.type] ??= { ...e, at: game.time };
    }
    const { hit, enemyDown, drop } = first;
    for (const e of [hit, enemyDown, drop]) assert.ok(e.y > 380 && e.y < 560 && e.x > 60 && e.x < 480, `${ship} ${e.type} at ${e.x | 0}, ${e.y | 0}`);
    assert.ok(hit.at - seen > 0.5, `${ship} sees it for ${(hit.at - seen).toFixed(2)} s`);
    assert.ok(enemyDown.at < 1.7 && drop.at < 1.7, `${ship} down at ${enemyDown.at}, prize at ${drop.at}`);
    assert.equal(game.player.hp, game.player.maxHp);
  }
});

test('drills start on the ledger arrival rows; Manta brings its +2 shield (cap 3)', () => {
  const rows = [null, [8, 2, 1, 1, 1], [14, 4, 2, 2, 2], [20, 6, 3, 3, 3], [25, 6, 4, 4, 3]];
  for (const ship of ['kestrel', 'manta', 'wraith'])
    for (const stage of [1, 2, 3, 4]) {
      const game = new Game();
      game.selectShip(ship);
      game.startDrill(stage);
      const p = game.player, row = [...rows[stage]];
      if (ship === 'manta') row[4] = 3;
      assert.deepEqual([p.level, p.escorts, p.sidewinder, p.signature, p.shield], row, ship + ' drill ' + stage);
      assert.equal(p.orbitals.length, ship === 'wraith' ? p.signature : 0);
    }
});

test('act fields: game.act, actOf and summary.act', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(actOf), [1, 1, 1, 2, 2]);
  const game = sortie();
  assert.equal(game.act, 1);
  game.stage = ACT_TWO_STAGE;
  assert.equal(game.act, 2);
  const lost = sortie();
  lost.player.lives = 1;
  lost.player.hp = 1;
  lost.player.shield = 0;
  lost._hurtPlayer(270, 750);
  assert.equal(lost.mode, 'gameover');
  assert.equal(lost.summary.act, 1);
  const deep = sortie();
  deep.stage = 4;
  deep.player.lives = 1;
  deep.player.hp = 1;
  deep._hurtPlayer(270, 750);
  assert.equal(deep.summary.act, 2);
});

test('entering Act II opens the bonus ladder on its equipment cycle', () => {
  const game = sortie();
  game.player.invuln = 999;
  game.stage = 3;
  game._spawnBoss();
  game.boss.y = 285;
  game._killEnemy(game.boss);
  for (let i = 0; i < 60 * 9 && game.stage === 3; i++) game.update(1 / 60, {});
  assert.equal(game.stage, 4);
  assert.ok(game._bonusIndex >= 6, 'starter rungs (and their power) belonged to the old sector 1');
  assert.equal(game.threat < 0.05, true, 'sector 4 still opens at threat ~0, as before');
});

const pilot = game => {
  const p = game.player;
  let tx = p.x, ty = 700, pick = null, best = 1e9;
  for (const i of game.pickups) {
    if (i.dead || i.y < 160 || i.y > 860) continue;
    const d = Math.hypot(i.x - p.x, i.y - p.y);
    if (d < 300 && d < best) {
      best = d;
      pick = i;
    }
  }
  if (pick) {
    tx = pick.x;
    ty = Math.max(230, Math.min(820, pick.y + 10));
  } else {
    let low = null;
    for (const e of game.enemies) if (!e.dead && e.y > -10 && e.y < 640 && (!low || e.y > low.y)) low = e;
    if (low) tx = low.x;
  }
  return { fire: true, pointerActive: true, pointerX: tx, pointerY: ty };
};
const SHOWS = {
  1: { escort: 28.4, sidewinder: 49.4, signature: 55.4, shield: 24.2 },
  2: { signature: 20.5, escort: 33.5, sidewinder: 51 },
  3: { shield: 22, signature: 32, escort: 46 },
};
const WRAITH_SHOWS = { 1: { sidewinder: 55.4, signature: 49.4 } };

test('key drops are in hand before the attack that shows them off (measured at collection); the closing bomb drops before the Crown', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = sortie(ship), first = {}, bombs = [];
    let recovery = 0;
    for (let f = 0; f < 60 * 400 && game.mode === 'playing' && game.stage < 4; f++) {
      game.player.invuln = 99;
      game.update(1 / 60, pilot(game));
      for (const e of game.events) {
        if (e.type === 'drop' && e.recovery) recovery++;
        if (e.type === 'drop' && e.value === 'bomb' && game.stage === 3) bombs.push(game.boss ? 'boss' : game.stageTime);
        if (e.type === 'pickup' && !game.boss && game._transition <= 0) (first[game.stage] ||= {})[e.value] ??= game.stageTime;
      }
    }
    assert.equal(game.stage, 4);
    for (const stage of [1, 2, 3])
      for (const [item, at] of Object.entries({ ...SHOWS[stage], ...(ship === 'wraith' ? WRAITH_SHOWS[stage] : {}) })) {
        const got = first[stage]?.[item];
        assert.ok(
          got != null && at - got >= 0.75,
          `${ship} sector ${stage}: ${item} collected at ${got?.toFixed(1)} s, the attack it prepares for comes at ${at} s`,
        );
      }
    assert.ok(first[1].escort >= 25, ship + ': the first escort pair waits until 25 s or later: ' + first[1].escort.toFixed(1));
    assert.equal(bombs.length, 1, ship + ': the closing bomb drops once in sector 3');
    assert.ok(bombs[0] !== 'boss' && bombs[0] < game.stageGoal[3], ship + ': ... before the Crown arrives');
    assert.equal(recovery, 0, ship + ': a clean collector never sees a recovery token');
  }
});

test('a recovery lead replaces a missing ledger item once, and only when nothing matching is still in play', () => {
  const at = (ship = 'kestrel') => {
    const game = quiet(ship, 2), beats = STAGE_BEATS[2];
    game._beatIndex = beats.findIndex(([, name]) => name === 'bomber') + 1;
    game.threat = 0.6;
    kit(game, { level: 14, escorts: 2, sidewinder: 1, signature: 2 });
    return game;
  };
  const tokens = game => {
    game._spawnStageBeat('vee', { recover: 1 });
    const lead = game.enemies.find(e => e.recover);
    game.events = [];
    game._killEnemy(lead);
    return game.events.filter(e => e.type === 'drop' && e.recovery).map(e => e.value);
  };
  assert.deepEqual(tokens(at()), ['escort'], 'the escaped pair is reassigned to the next recovery lead');
  const live = at();
  live.pickups.push({ x: 270, y: 400, r: 16, type: 'escort', age: 0, vy: 95 });
  assert.deepEqual(tokens(live), [], 'a live escort pickup still counts');
  const riding = at();
  riding._enemy('bomber', 100, 100, { drop: 'escort', fireAt: 99 });
  assert.deepEqual(tokens(riding), [], 'a carrier still flying with it counts');
  const salvage = at();
  salvage.pickups.push({ x: 270, y: 400, r: 18, type: 'escort', age: 2, vy: 0, salvage: true, value: 1, life: 5 });
  assert.deepEqual(tokens(salvage), [], 'floating salvage counts');
  const clean = at();
  kit(clean, { level: 14, escorts: 4, sidewinder: 1, signature: 2 });
  assert.deepEqual(tokens(clean), [], 'a kit on its entitlement gets nothing');
  const bare = at();
  kit(bare, { level: 14, escorts: 0, sidewinder: 0, signature: 0 });
  assert.deepEqual(tokens(bare), ['escort']);
  const ghost = at('wraith');
  kit(ghost, { level: 14, escorts: 0, sidewinder: 0, signature: 0 });
  assert.deepEqual(tokens(ghost), ['signature']);
  const power = level => {
    const game = at();
    kit(game, { level, escorts: 4, sidewinder: 1, signature: 2 });
    game._spawnStageBeat('vee', { recover: 1 });
    const lead = game.enemies.find(e => e.recover);
    const owed = game._actOneOwed().power;
    game.events = [];
    game._killEnemy(lead);
    return [owed - level, game.events.filter(e => e.type === 'drop' && e.recovery).reduce((sum, e) => sum + e.amount, 0)];
  };
  const owed = power(14)[0] + 14;
  assert.deepEqual(
    [3, 4, 5, 6, 7, 12].map(short => power(owed - short)[1]),
    [0, 1, 1, 2, 2, 4],
  );
  const drill = new Game();
  drill.startDrill(2);
  assert.deepEqual(drill._actOneRecovery({ recover: true }, []), []);
});

test('Act I mercy: a short kit meets softer craft and flagships; a ledger kit, drills and Act II never do', () => {
  const wing = (stage, loadout) => {
    const game = quiet('kestrel', stage);
    if (loadout) kit(game, loadout);
    game._spawnStageBeat('wing');
    return game.enemies.find(e => e.type === 'wing').maxHp;
  };
  for (const stage of [1, 2, 3]) {
    const full = wing(stage, ARRIVAL[stage]), bare = wing(stage, { level: 2 });
    assert.equal(full, [0, 26, 50, 84][stage], 'sector ' + stage + ': the authored HP for a kit on its entitlement');
    assert.ok(bare < full && bare >= full * 0.4 - 1e-9, `sector ${stage}: softer for a bare ship, floor 40%: ${bare}`);
  }
  assert.ok(Math.abs(wing(2, { ...ARRIVAL[2], level: 13 }) - 50 * (1 - 0.045 * 2)) < 1e-9);
  assert.equal(quiet('kestrel', 3)._enemy('wing', 0, 0).maxHp, 84);
  const boss = (stage, loadout) => {
    const g = quiet('kestrel', stage);
    kit(g, loadout);
    g._spawnBoss();
    return g.boss.maxHp;
  };
  assert.equal(boss(2, ARRIVAL[2]), 19000 * braced(2, ARRIVAL[2]));
  assert.ok(boss(2, { level: 10 }) < 19000);
  assert.equal(boss(4, { level: 2 }), 145000, 'LEVIATHAN never softens');
  const drill = new Game();
  drill.startDrill(3);
  kit(drill, { level: 2 });
  drill._spawnBoss();
  assert.equal(drill.boss.maxHp, 23000, 'drills fly the authored flagship');
});

test('an Act I flagship phase break is a recovery opportunity for a short kit only', () => {
  const brk = loadout => {
    const game = quiet('kestrel', 2);
    kit(game, loadout);
    game._spawnBoss();
    const b = game.boss;
    b.age = 30;
    b.learnShift = 99;
    b.hp = b.maxHp * 0.6;
    game.events = [];
    game._updateEnemies(1 / 120);
    assert.equal(b.phase, 2);
    return game.events.filter(e => e.type === 'drop' && e.recovery).map(e => e.value);
  };
  assert.deepEqual(brk(ARRIVAL[2]), [], 'a ledger kit gets nothing');
  assert.deepEqual(brk({ ...ARRIVAL[2], level: 8, escorts: 2 }), ['escort', 'power']);
});

test('an Act I flagship leaves a shield charge at a phase break for a ship that has none', () => {
  for (const [shield, drops] of [[0, ['shield']], [1, []]]) {
    const game = quiet('kestrel', 2);
    kit(game, ARRIVAL[2]);
    game.player.shield = shield;
    game._spawnBoss();
    Object.assign(game.boss, { age: 30, learnShift: 99, hp: game.boss.maxHp * 0.6 });
    game.pickups.length = 0;
    game._updateEnemies(1 / 120);
    assert.deepEqual(
      game.pickups.map(i => i.type),
      drops,
    );
  }
});

test('Act I comeback: a pilot stripped four times with its salvage lost still reaches sector 4 on the full equipment row', () => {
  const HITS = [[1, 45], [2, 35], [2, 58], [3, 30]];
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = sortie(ship), softened = [];
    let next = 0, tokens = 0;
    for (let f = 0; f < 60 * 400 && game.mode === 'playing' && game.stage < 4; f++) {
      game.player.invuln = 99;
      if (next < HITS.length && game.stage === HITS[next][0] && game.stageTime >= HITS[next][1] && !game.boss) {
        game._scatterArsenal(game.player.x, game.player.y);
        for (const item of game.pickups) if (item.salvage) item.dead = true;
        next++;
      }
      const hadBoss = !!game.boss;
      game.update(1 / 60, pilot(game));
      if (game.boss && !hadBoss) softened.push(game.boss.maxHp < [0, 5900, 15800, 19100][game.stage]);
      tokens += game.events.filter(e => e.type === 'drop' && e.recovery).length;
    }
    const p = game.player;
    assert.equal(game.stage, 4);
    assert.deepEqual([p.escorts, p.sidewinder, p.signature], [6, 4, 4], ship + ' rebuilds the full equipment row');
    assert.ok(p.level >= 20 && p.level <= 27, ship + ' rebuilds most of its power (clean collector: 24-27): ' + p.level);
    assert.ok(tokens >= 20, ship + ' recovery tokens: ' + tokens);
    assert.ok(softened.includes(true), ship + ' meets at least one softened flagship');
  }
});

test("the Crown's final phase fires its amber counter-fan on alternate salvos (peak density about 150)", () => {
  const game = quiet('kestrel', 3);
  kit(game, ARRIVAL[3]);
  game._spawnBoss();
  const boss = game.boss;
  boss.phase = 3;
  boss.age = 30;
  const waves = [0, 1, 2, 3].map(() => {
    const before = game.bullets.length;
    game._crownGuns(boss, (boss.salvo || 0) + 1);
    game._bossFire(boss);
    return game.bullets.slice(before);
  });
  assert.deepEqual(
    waves.map(w => w.filter(b => b.kind === 'magenta').length),
    [16, 16, 16, 16],
  );
  assert.deepEqual(
    waves.map(w => w.filter(b => b.kind === 'amber').length),
    [0, 16, 0, 16],
  );
});

test('a part shot off a mid-boss leaves nothing behind to hit or to fly into', () => {
  const reach = [[1, -78, 26], [2, -63, -76], [3, -40, 20]];
  for (const [stage, x, y] of reach) {
    const g = quiet('kestrel', stage), e = g._enemy('mini', 270, 185, { hold: [185, 60] });
    const touched = () => {
      Object.assign(g.player, { x: e.x + x, y: e.y + y });
      return [g._shotTouches(e, { x: e.x + x, y: e.y + y, r: 4 }), g._craftTouches(e)];
    };
    e.age = 3;
    g._midBossStep(e, 0);
    assert.deepEqual(touched(), [true, true], 'whole, sector ' + stage);
    e.hp = e.maxHp * 0.6;
    g._midBossStep(e, 0);
    assert.equal(e.hurt, 1);
    assert.deepEqual(touched(), [false, false], 'left part gone, sector ' + stage);
    assert.ok(g._shotTouches(e, { x: e.x, y: e.y - 60, r: 4 }), 'the body still takes fire');
  }
});
