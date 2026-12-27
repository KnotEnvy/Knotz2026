import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, CAMPAIGN_STAGES, STAGE_BEATS } from './support/steady.js';
import { readProgress, markEncounter, recordDrill } from '../src/progress.js';

const REFERENCE6 = { level: 62, escorts: 6, sidewinder: 24, signature: 22, shield: 3 };
const BARE = { level: 2, escorts: 0, sidewinder: 0, signature: 0, shield: 0 };
const sortie = (ship = 'kestrel') => {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(1 / 60, {});
  return game;
};
const kit = (game, loadout) => {
  Object.assign(game.player, loadout);
  if (loadout.shield != null) game.player.maxShield = Math.max(game.player.maxShield, loadout.shield);
  game._syncEscortSlots();
  game._syncOrbitals();
  game._syncArsenal();
};
const quiet6 = (ship = 'kestrel', loadout = REFERENCE6) => {
  const game = sortie(ship);
  game.stage = 6;
  game.stageTime = 0;
  game._beatIndex = 999;
  game._laneIndex = 999;
  game.stageGoal = [...game.stageGoal];
  game.stageGoal[6] = 1e9;
  kit(game, loadout);
  game.threat = game._threatTarget();
  game.player.invuln = 999;
  return game;
};
const step = (game, seconds, input = {}) => {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60) && game.mode === 'playing'; i++) {
    game.update(1 / 60, typeof input === 'function' ? input(game) : input);
    seen.push(...game.events);
  }
  return seen;
};
const count = (events, type) => events.filter(e => e.type === type).length;
const tracker = game => {
  const p = game.player;
  for (const i of game.pickups)
    if (!i.dead && i.y > 240 && Math.hypot(i.x - p.x, i.y - p.y) < 300) return { fire: true, pointerActive: true, pointerX: i.x, pointerY: i.y };
  let tx = game.boss ? game.boss.x : p.x;
  const esc = game.enemies.find(e => e.type === 'mirrorEscort' && !e.dead);
  if (esc) tx = esc.x;
  return { fire: true, pointerActive: true, pointerX: tx, pointerY: 720 };
};
const engaged = game => {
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

test('HALCYON hands over to sector 6 once it has gone down, with a full repair; THE SOVEREIGN ends Act II', () => {
  assert.equal(CAMPAIGN_STAGES, 6);
  const game = sortie('wraith');
  game.player.invuln = 999;
  game.stage = 5;
  game._spawnBoss();
  game.boss.y = 200;
  game.player.hp = 1;
  const bombs = (game.player.bombs = 1);
  game.events = [];
  game._killEnemy(game.boss);
  assert.equal(count(game.events, 'actTwo'), 0, 'no act card between sectors 5 and 6');
  assert.equal(game._transition, 6);
  assert.equal(game._transitionLength, 6);
  const climb = step(game, 6.2);
  assert.equal(game.stage, 6);
  assert.equal(game.mode, 'playing');
  assert.ok(climb.some(e => e.type === 'stage' && e.value === 6));
  assert.equal(game.player.hp, game.player.maxHp, 'clearing HALCYON repairs the hull');
  assert.equal(game.player.bombs, bombs + 1);
  assert.equal(game.stageGoal[6], 105);
  assert.equal(game.threat, 0, 'the sector opens on a power trip');
  game._spawnBoss();
  assert.equal(game.boss.name, 'THE SOVEREIGN');
  assert.ok(game.boss.sovereign);
  game.events = [];
  game._killEnemy(game.boss);
  assert.equal(game._transition, 9.5);
  const end = step(game, 10);
  assert.equal(game.mode, 'victory');
  assert.equal(game.summary.outcome, 'victory');
  assert.equal(game.summary.stage, 6);
  assert.equal(game.summary.act, 2);
  const done = end.findIndex(e => e.type === 'actTwoComplete'), win = end.findIndex(e => e.type === 'victory');
  assert.ok(done >= 0 && done < win, 'actTwoComplete comes with the victory');
  assert.equal(end[done].value, 2);
});

test('sector 6 has no lane sweeps and authors 105 s of beats before THE SOVEREIGN; peak bullets stay readable', () => {
  const game = sortie();
  game.stage = 6;
  game.stageTime = 0;
  game._beatIndex = 0;
  game._laneIndex = 0;
  kit(game, REFERENCE6);
  const events = [];
  let peak = 0;
  for (let f = 0; f < 60 * 106 && !game.boss; f++) {
    game.player.invuln = 99;
    game.update(1 / 60, engaged(game));
    events.push(...game.events);
    peak = Math.max(peak, game.bullets.length);
  }
  assert.ok(game.boss && game.boss.name === 'THE SOVEREIGN', 'THE SOVEREIGN arrives at 105 s');
  assert.equal(count(events, 'lane'), 0);
  assert.ok(count(events, 'echoSpawn') >= 7, 'echo pairs and wings');
  assert.ok(count(events, 'satelliteEnter') >= 4 && count(events, 'satelliteDown') >= 3);
  assert.ok(
    events.some(e => e.type === 'laserWarn' && e.rotating),
    'satellite lances sweep',
  );
  assert.ok(count(events, 'shardCurtain') >= 3 && count(events, 'shardBreak') > 20, 'the reference kit carves the curtains');
  assert.equal(count(events, 'stationEnter'), 1);
  assert.equal(count(events, 'stationTurretDown'), 6);
  assert.equal(count(events, 'stationDown'), 1);
  assert.ok(count(events, 'boxEnter') >= 1 && count(events, 'flakMark') >= 2 && count(events, 'skyAceDodge') >= 0, 'the remix gauntlet');
  assert.ok(peak < 200, 'peak bullets stay readable: ' + peak);
  assert.equal(STAGE_BEATS[6].at(-1)[0] < 105, true);
});

test('drill 6 starts THE SOVEREIGN with the sector-6 reference kit; career and drill records accept 6', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = new Game();
    game.selectShip(ship);
    game.startDrill(6);
    const p = game.player;
    assert.equal(game.stage, 6);
    assert.equal(game.practiceStage, 6);
    assert.deepEqual([p.level, p.escorts, p.sidewinder, p.signature, p.shield], [62, 6, 24, 22, 3]);
    assert.equal(game.boss.name, 'THE SOVEREIGN');
    assert.equal(game.boss.w, 200);
    assert.equal(game.boss.h, 80);
    assert.equal(game.boss.escorts.length, 6);
    assert.equal(game.boss.escortsAlive, 6);
    assert.equal(game.boss.style, p.weaponType);
    assert.equal(game.boss.rank, 1);
    assert.ok(game.threat > 0.86 && game.threat <= 0.88, 'the reference kit sits near threat 0.88: ' + game.threat);
    assert.equal(count(game.events, 'mirrorCopy'), 0, 'no copy while the hull is still off screen');
    const seen = step(game, 3.5, () => {
        game.player.invuln = 99;
        return {};
      }),
      copy = seen.find(e => e.type === 'mirrorCopy');
    assert.equal(count(seen, 'mirrorCopy'), 1, 'one copy moment');
    assert.deepEqual([copy.value, copy.escorts, copy.band, copy.ship], [p.weaponType, 6, 2, ship]);
    assert.ok(
      game.boss.age >= 3.4 && Math.abs(copy.y - 264) < 2 && Math.abs(copy.x - game.boss.x) < 3,
      'the copy fires on the settled hull: ' + copy.x + ',' + copy.y,
    );
    game.events = [];
    game._killEnemy(game.boss);
    const end = step(game, 10);
    assert.equal(game.mode, 'victory', 'a drill ends in victory');
    assert.equal(count(end, 'actTwoComplete'), 0, 'a drill is not the Act II ending');
  }
  const clamped = new Game();
  clamped.startDrill(99);
  assert.equal(clamped.stage, 6);
  const values = new Map(), storage = { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) };
  const progress = readProgress(storage);
  assert.ok(markEncounter(progress, 6));
  assert.equal(progress.bossSeen, 6);
  const clear = { shipId: 'kestrel', practiceStage: 6, outcome: 'victory', time: 88.4, hitsTaken: 1, livesLost: 0 };
  assert.deepEqual(recordDrill({}, clear, storage), { bestTime: 88.4, fewestHits: 1 });
  assert.equal(readProgress({ getItem: () => JSON.stringify({ bossSeen: 99 }) }).bossSeen, 6);
});

test('an echo replays the recorded path 2.5 s late, mirrored and up-field, and the replay is deterministic', () => {
  const fly = () => {
    const game = quiet6('kestrel');
    const p = game.player;
    const trace = [];
    const input = f => ({ pointerActive: true, pointerX: 270 + Math.sin(f / 40) * 170, pointerY: 720 + Math.cos(f / 55) * 60 });
    let f = 0;
    for (; f < 200; f++) game.update(1 / 60, input(f));
    game.events = [];
    const [e1, e2] = game._spawnEchoes([[-1, 0, 410], [1, 30, 470]], null, false, 0);
    assert.equal(count(game.events, 'echoSpawn'), 1);
    assert.equal(game.events[0].value, 'spread');
    assert.equal(game.events[0].count, 2);
    assert.ok(e1.phasing && e2.phasing, 'echoes materialise as ghosts');
    for (; f < 200 + 3 * 60; f++) {
      game.update(1 / 60, input(f));
      if (e1.age > 0.85 && e1.age < 6) {
        const P = game.path, i = e1.trail;
        assert.equal(i, (((P.head - 1 - 300) % P.size) + P.size) % P.size, 'replays the sample 300 ticks (2.5 s) old');
        assert.ok(Math.abs(e1.x - Math.max(36, Math.min(504, 540 - P.x[i]))) < 1e-9, 'mirrored about the centre line');
        assert.ok(Math.abs(e1.y - Math.max(70, P.y[i] - 410)) < 1e-9, '410 px up-field');
        assert.ok(Math.abs(e2.x - Math.max(36, Math.min(504, P.x[e2.trail] + 30))) < 1e-9, 'a straight copy, shifted');
        assert.equal(e1.phasing, false);
      }
      trace.push([e1.x, e1.y, e2.x, e2.y, game.bullets.length, game._seed].join(','));
    }
    assert.ok(Math.abs(p.x - 270) < 200);
    return trace;
  };
  assert.deepEqual(fly(), fly());
});

test('echoes are ghosts while they materialise, then die to a volley and fire a weak copy of the player gun', () => {
  for (const [ship, style] of [['kestrel', 'spread'], ['manta', 'missile'], ['wraith', 'pierce']]) {
    const game = quiet6(ship);
    const p = game.player;
    p.x = 300;
    p.y = 720;
    for (let i = 0; i < 400; i++) game._recordPath();
    const [e] = game._spawnEchoes([[1, 0, 410]], null, false, 0);
    assert.equal(e.style, style);
    assert.equal(e.ship, ship, 'an echo names the ship it copies (its sprite)');
    assert.ok(e.maxHp < 200, 'popcorn: ' + e.maxHp);
    step(game, 0.3);
    game.shots.push({ x: e.x, y: e.y + 20, vx: 0, vy: -900, r: 4, damage: 1000, kind: 'shot', age: 0 });
    game._updateShots(1 / 120);
    game._collide();
    assert.ok(!e.dead, 'shots pass through a materialising echo');
    game.shots.length = 0;
    game.bullets.length = 0;
    game.hazards.length = 0;
    const fired = step(game, 1.2);
    assert.ok(
      fired.some(ev => ev.type === 'echoFire' && ev.value === style),
      ship + ' echo fires its copy',
    );
    if (style === 'pierce')
      assert.ok(
        game.hazards.some(h => h.kind === 'laser' && h.mirror && h.ownerId === e.id) || fired.some(ev => ev.type === 'laserWarn' && ev.mirror),
        'a Wraith echo fires a mirror rail',
      );
    else
      assert.ok(
        game.bullets.some(b => b.kind === 'mirror' && b.fragile),
        'mirror rounds, fragile',
      );
    if (style === 'missile') assert.ok(game.bullets.some(b => b.style === 'missile' && b.homing > 0));
    game._damageEnemy(e, e.hp + 1);
    game._killEnemy(e);
    assert.ok(e.dead);
    assert.ok(!game.hazards.some(h => h.ownerId === e.id), 'its rail goes with it');
  }
});

const crossing = (h, y, angle) => h.pivotX + ((y - h.pivotY) * Math.cos(angle)) / Math.sin(angle);
test('every satellite sweep leaves a reachable gap of 110 px or more at the ship altitude (80 px 60 px above or below)', () => {
  let sweeps = 0;
  for (const [ship, edge] of [['kestrel', 46], ['manta', 52], ['wraith', 62]]) {
    const game = quiet6(ship), lo0 = edge, hi0 = 540 - edge;
    for (const threat of [0.5, 0.7, 0.88])
      for (let sx = 70; sx <= 470; sx += 40)
        for (let px = 52; px <= 488; px += 24)
          for (const py of [560, 700, 820]) {
            game.hazards.length = 0;
            game.threat = threat;
            const sat = game._enemy('satellite', sx, 240, { dir: 1 });
            sat.baseY = 240;
            game.player.x = Math.max(lo0, Math.min(hi0, px));
            game.player.y = py;
            game._satelliteSweep(sat, game.player);
            sweeps++;
            const h = game.hazards.at(-1);
            const cornered = Math.abs(crossing(h, py, h.angle0) - game.player.x) < 70;
            assert.ok(h.rotating && Math.abs(h.warn - (cornered ? 1.6 : 1.15)) < 1e-9 && h.state === 'warn');
            for (const y of [py - 60, py, py + 60].filter(y => y >= 230 && y <= 820)) {
              const a = crossing(h, y, h.angle0), b = crossing(h, y, h.angle1), lo = Math.min(a, b) - h.width - 9,
                hi = Math.max(a, b) + h.width + 9;
              const gap = Math.max(lo - lo0, hi0 - hi);
              assert.ok(gap >= (y === py ? 110 : 80) - 1e-6, `gap ${gap.toFixed(0)} px at y ${y} (sat ${sx}, ship ${px},${py}, threat ${threat})`);
              if (y === py) {
                const near = Math.min(Math.abs(px - Math.max(lo0, Math.min(lo, hi0))), Math.abs(px - Math.min(hi0, Math.max(hi, lo0))));
                const reach = (h.warn + Math.abs(Math.atan2(py - h.pivotY, px - h.pivotX) - h.angle0) / Math.abs(h.sweep)) * 325;
                assert.ok(lo < lo0 || hi > hi0 || near <= reach, `reachable: ${near.toFixed(0)} px vs ${reach.toFixed(0)}`);
              }
            }
            sat.dead = true;
          }
  }
  assert.ok(sweeps > 900);
});

test('a satellite lance warns 1.15 s, then turns across its span; it hurts only while live and never while rolling; the satellite owns it', () => {
  const game = quiet6('wraith');
  const p = game.player;
  p.x = 300;
  p.y = 700;
  const sat = game._spawnSatellite(1, 240, null, 0);
  sat.x = 280;
  sat.age = 1;
  sat.fireAt = 0;
  game.events = [];
  game.update(1 / 60, {});
  const warn = game.events.find(e => e.type === 'laserWarn' && e.rotating);
  assert.ok(warn, 'it sweeps once over the field');
  assert.ok(sat.anchored && sat.laserId);
  const h = game.hazards.find(x => x.id === sat.laserId);
  assert.deepEqual([warn.pivotX, warn.pivotY, warn.angle, warn.sweep, warn.orient], [h.pivotX, h.pivotY, h.angle0, h.sweep, 'r']);
  p.invuln = 0;
  p.shield = 3;
  const onLine = () => {
    p.x = h.pivotX + Math.cos(h.angle) * 400;
    p.y = h.pivotY + Math.sin(h.angle) * 400;
  };
  onLine();
  game.events = [];
  game._collide();
  assert.equal(count(game.events, 'shieldHit'), 0);
  const fire = step(game, 1.2, () => {
    p.invuln = 99;
    return {};
  });
  assert.equal(h.state, 'fire');
  assert.ok(fire.some(e => e.type === 'laserFire' && e.rotating));
  const a0 = h.angle;
  step(game, 0.2, () => {
    p.invuln = 99;
    return {};
  });
  assert.ok(Math.abs(h.angle - a0) > 0.05, 'the beam turns');
  onLine();
  p.invuln = 0;
  p.roll = 0.2;
  game.events = [];
  game._collide();
  assert.equal(count(game.events, 'shieldHit'), 0, 'a roll passes');
  p.roll = 0;
  game.events = [];
  game._collide();
  assert.equal(count(game.events, 'shieldHit'), 1, 'a live beam hurts');
  p.invuln = 99;
  game.events = [];
  game._killEnemy(sat);
  assert.equal(count(game.events, 'satelliteDown'), 1);
  assert.ok(!game.hazards.includes(h), 'its laser ends with it');
});

test('a shard breaks on any player shot (spent unless it pierces); void studs do not; reflector and flak treat shards as ordinary', () => {
  const game = quiet6('kestrel');
  const p = game.player;
  game.bullets.length = 0;
  game.shots.length = 0;
  const s1 = game._shard(200, 400, Math.PI / 2, 0), v = game._bullet(300, 400, Math.PI / 2, 0, 'void', 5);
  game.shots.push({ x: 200, y: 409, vx: 0, vy: -870, r: 4, damage: 7, kind: 'shot', age: 0 });
  game.shots.push({ x: 300, y: 409, vx: 0, vy: -870, r: 4, damage: 7, kind: 'shot', age: 0 });
  game.events = [];
  game._collide();
  assert.ok(s1.dead && game.shots[0].dead, 'shard and shot both spent');
  assert.ok(!v.dead, 'void is never shootable');
  assert.ok(game.events.some(e => e.type === 'shardBreak' && e.value === 1));
  const s2 = game._shard(200, 300, Math.PI / 2, 0);
  const rail = { x: 200, y: 309, vx: 0, vy: -1000, r: 4, damage: 12, kind: 'pierce', age: 0, pierceRemaining: 3, hitIds: [] };
  game.shots.push(rail);
  game._collide();
  assert.ok(s2.dead && !rail.dead, 'a rail carves on through');
  assert.equal(game._shard(0, 0, 0, 0).kind, 'shard');
  assert.equal(game.bullets.at(-1).fragile, true);
  game.bullets.length = 0;
  game.shots.length = 0;
  p.reflector = 3;
  p.invuln = 0;
  const s3 = game._shard(p.x + 20, p.y, 0, 0);
  game.events = [];
  game._collide();
  assert.ok(s3.dead && count(game.events, 'reflect') === 1, 'the reflector turns shards back');
  p.reflector = 0;
  p.invuln = 99;
  game.bullets.length = 0;
  const s4 = game._shard(p.x + 40, p.y - 60, 0, 0);
  game.shots.push({ x: p.x + 40, y: p.y - 60, vx: 0, vy: 0, r: 3.2, damage: 6, kind: 'flak', age: 0.05 });
  game.events = [];
  game._flakScreen();
  assert.ok(s4.dead && count(game.events, 'flakEat') === 1);
});

test('shard curtains have no natural gap: a craft lays every row in shards with void studs, and the ship carves its own lane', () => {
  const game = quiet6('wraith', BARE);
  game.threat = 0;
  game.bullets.length = 0;
  game.events = [];
  game._spawnShardCurtain(5);
  assert.equal(game.events.find(e => e.type === 'shardCurtain').value, 5);
  const p = game.player, rows = new Map();
  p.y = 820;
  for (let f = 0; f < 60 * 5; f++) {
    p.invuln = 99;
    const had = new Set(game.bullets);
    game.update(1 / 60, {});
    for (const b of game.bullets) {
      if (had.has(b)) continue;
      const craft = game.enemies.find(e => e.lays && Math.abs(e.x - b.x) < 26 && Math.abs(e.y - b.y) < 24);
      if (craft) rows.set(craft.id, [...(rows.get(craft.id) || []), { x: b.x, kind: b.kind }]);
    }
  }
  assert.equal(rows.size, 5);
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i - 1].x <= 27.01, 'no gap of its own');
    assert.ok(row.some(b => b.kind === 'void') && row.filter(b => b.kind === 'shard').length > row.length * 0.7);
  }
  game.bullets.length = 0;
  const target = game._shard(p.x, 260, 0, 0);
  p.y = 760;
  step(game, 0.6, { fire: true });
  assert.ok(target.dead, 'carved');
});

test('the Meridian Gate: armored while turrets live, holds, then leaves; turrets fire shard, void and mix rounds and die with it; no contact', () => {
  const game = quiet6('manta');
  const p = game.player;
  game.events = [];
  const st = game._spawnStation({ heavy: ['power'], turrets: ['power', 'signature', 'power', 'shield', 'power', 'sidewinder'] });
  assert.equal(count(game.events, 'stationEnter'), 1);
  assert.deepEqual([st.w, st.h, st.turrets.length, st.turretsAlive, st.state], [176, 74, 6, 6, 'enter']);
  const turrets = game.enemies.filter(e => e.type === 'stationTurret');
  assert.deepEqual(
    turrets.map(t => t.gun),
    ['mix', 'shard', 'void', 'shard', 'mix', 'void'],
  );
  assert.deepEqual(
    turrets.map(t => t.drop),
    ['power', 'signature', 'power', 'shield', 'power', 'sidewinder'],
  );
  const hp = st.hp;
  game._damageEnemy(st, 100);
  assert.ok(Math.abs(hp - st.hp - 35) < 1e-9, 'x0.35 while turrets live');
  const kinds = new Set();
  let held = false;
  for (let f = 0; f < 60 * 12; f++) {
    p.invuln = 99;
    game.update(1 / 60, {});
    for (const b of game.bullets) kinds.add(b.kind);
    if (st.state === 'hold') held = true;
  }
  assert.ok(held && Math.abs(st.y - 205) < 1, 'holds at y 205');
  assert.ok(kinds.has('shard') && kinds.has('void'), [...kinds].join());
  for (const t of turrets) {
    assert.equal(t.x, st.x + t.ox);
    assert.equal(t.y, st.y + t.oy);
  }
  p.invuln = 0;
  p.shield = 3;
  st.x = p.x;
  st.y = p.y;
  game.bullets.length = 0;
  game.events = [];
  game._collide();
  assert.equal(count(game.events, 'shieldHit') + count(game.events, 'playerHit'), 0, 'it flies above the ship');
  p.invuln = 99;
  game.events = [];
  game._killEnemy(turrets[1]);
  assert.equal(game.events.find(e => e.type === 'stationTurretDown').value, 'shard');
  assert.equal(st.turretsAlive, 5);
  game.events = [];
  game._killEnemy(st);
  assert.ok(turrets.every(t => t.dead));
  assert.equal(count(game.events, 'stationDown'), 1);
  assert.equal(count(game.events, 'stationTurretDown'), 0);
  const leave = quiet6();
  const s2 = leave._spawnStation(null);
  s2.state = 'hold';
  s2.holdUntil = 0;
  s2.y = 205;
  const fired = leave.bullets.length;
  step(leave, 4);
  assert.equal(s2.state, 'leave');
  assert.ok(s2.y < 205 - 100, 'then it climbs back out');
  assert.equal(leave.bullets.length, fired, 'its guns fall silent once it departs');
});

test('reflection: THE SOVEREIGN copies the weapon family and the escort count; mirror escorts armor the core and pay drops', () => {
  const game = new Game();
  game.selectShip('manta');
  game.startDrill(6);
  const boss = game.boss;
  const hp = boss.hp;
  game._damageEnemy(boss, 400);
  assert.equal(hp - boss.hp, 100, 'core x0.25 behind a full court');
  const escorts = game.enemies.filter(e => e.type === 'mirrorEscort');
  assert.equal(escorts.length, 6);
  assert.deepEqual(
    escorts.map(e => e.slot),
    [0, 1, 2, 3, 4, 5],
  );
  assert.ok(escorts.every(e => e.style === 'manta' && e.parentId === boss.id));
  assert.deepEqual(
    escorts.map(e => e.ox),
    [-178, 178, -184, 184, -184, 184],
  );
  step(game, 4, () => {
    game.player.invuln = 99;
    return {};
  });
  const e0 = escorts[0], ehp = e0.hp;
  game.shots.length = 0;
  game.shots.push({ x: e0.x, y: e0.y + 30, vx: 0, vy: -900, r: 4, damage: 10, kind: 'shot', age: 0 });
  for (let i = 0; i < 12 && game.shots.length; i++) {
    game._updateShots(1 / 120);
    game._collide();
    game._cleanup();
  }
  assert.ok(e0.hp < ehp, 'the escort took the shot');
  game.events = [];
  game.pickups.length = 0;
  const before = boss.hp;
  game._killEnemy(e0);
  assert.equal(count(game.events, 'mirrorEscortDown'), 1);
  assert.equal(boss.escortsAlive, 5);
  assert.equal(before - boss.hp, boss.maxHp * 0.03, 'an escort lost is taken out of her bar');
  const left = boss.hp;
  game._damageEnemy(boss, 400);
  assert.equal(left - boss.hp, 150, 'and leaves her easier to hurt');
  assert.ok(game.pickups.length >= 2 && game.pickups.some(i => i.type === 'power'), 'power plus a ladder item');
  game.bullets.length = 0;
  game._sovereignMirror(boss);
  assert.equal(
    game.bullets.filter(b => b.kind === 'mirror' && b.style === 'missile' && b.fragile).length,
    5,
    'Manta at band 2: five mirror missiles',
  );
  game.player.level = 10;
  game.bullets.length = 0;
  game._sovereignMirror(boss);
  assert.equal(game.bullets.length, 2, 'band 0: two');
  const bare = new Game();
  bare.selectShip('kestrel');
  bare.startDrill(6);
  kit(bare, BARE);
  bare.threat = 0;
  bare._spawnBoss();
  assert.equal(bare.boss.escortsAlive, 0);
  assert.equal(bare.boss.rank, 0);
  const k = new Game();
  k.selectShip('kestrel');
  k.startDrill(6);
  k._sovereignMirror(k.boss);
  assert.ok(k.bullets.length === 9 && k.bullets.every(b => b.kind === 'mirror' && b.fragile), 'Kestrel: a nine-round glass fan');
  const w = new Game();
  w.selectShip('wraith');
  w.startDrill(6);
  w.hazards.length = 0;
  const volley = () => {
    w.hazards.length = 0;
    w._sovereignMirror(w.boss);
    return w.hazards
      .filter(h => h.kind === 'laser' && h.mirror)
      .map(h => h.pos)
      .sort((a, b) => a - b);
  };
  const lessons = [volley(), volley(), volley()].map(v => v.length), rails = volley();
  assert.deepEqual([...lessons, rails.length], [1, 2, 3, 4], 'Wraith: one mirror rail, then a pair, then the full rack of four');
  for (let i = 1; i < rails.length; i++) assert.ok(rails[i] - rails[i - 1] - 12 >= 100, 'rail gaps ' + rails.join(','));
});

test('reflection: the more she is hurt the further the mirror shows the journey, each sector with its own volley', () => {
  const game = new Game();
  game.startDrill(6);
  const boss = game.boss, shown = [], kinds = [];
  boss.age = 5;
  boss.hp = boss.maxHp * 0.67;
  for (let f = 0; f < 60 * 18; f++) {
    game.player.invuln = 99;
    game.events = [];
    boss.age += 1 / 60;
    boss.mirrorAt = boss.echoAt = 999;
    const was = boss.recalls;
    game.bullets.length = 0;
    game._sovereignFire(boss, 1 / 60);
    for (const e of game.events) if (e.type === 'mirrorMemory') shown.push(e.value);
    if (boss.recalls > was && was === 0) kinds.push(game.bullets[0].kind);
  }
  assert.deepEqual(shown, [1, 2, 3, 4, 5]);
  assert.deepEqual(kinds, ['amber', 'cyan', 'magenta', 'rose', 'amber']);
});

test('heavy bolts plough through glass; light ones break on it', () => {
  const left = level => {
    const game = quiet6('kestrel', { ...REFERENCE6, level, escorts: 0, sidewinder: 0, signature: 0 });
    game.shots.length = 0;
    game._fire();
    const [bolt] = game.shots;
    game.shots = [bolt];
    game._shard(bolt.x, bolt.y, Math.PI / 2, 0);
    game._breakFragile();
    assert.ok(game.bullets.every(b => b.dead));
    return !bolt.dead;
  };
  assert.ok(left(25) && left(14) && !left(8));
});

const theftAt = (ship = 'kestrel') => {
  const game = new Game();
  game.selectShip(ship);
  game.startDrill(6);
  const boss = game.boss;
  for (const e of game.enemies.filter(e => e.type === 'mirrorEscort')) game._killEnemy(e, false, true);
  boss.age = 40;
  boss.phase = 2;
  boss.phaseStart = 40;
  boss.hp = boss.maxHp * 0.6;
  game._sovereignEnterPhase(boss);
  game.pickups.length = 0;
  game.bullets.length = 0;
  const p = game.player;
  p.shield = 0;
  p.invuln = 0;
  p.reflector = 0;
  return game;
};
test('theft: a phase-2 hit sends the salvage up slow tethers instead of letting it float; one per type', () => {
  const game = theftAt();
  const p = game.player;
  game.events = [];
  game._hurtPlayer(p.x, p.y);
  const launches = game.events.filter(e => e.type === 'tetherLaunch');
  assert.deepEqual(launches.map(e => e.value).sort(), ['escort', 'power', 'sidewinder', 'signature']);
  assert.ok(launches.every(e => e.time === 2.9 && e.amount > 0));
  assert.equal(game.pickups.length, 0, 'nothing floats');
  const tethers = game.enemies.filter(e => e.type === 'tether');
  assert.equal(tethers.length, 4);
  assert.ok(tethers.every(t => t.progress === 0 && t.carrying && t.hp === 60));
  assert.equal(tethers.find(t => t.carrying.type === 'power').carrying.value, launches.find(e => e.value === 'power').amount);
  step(game, 1.45, () => {
    p.invuln = 99;
    return {};
  });
  for (const t of tethers) assert.ok(Math.abs(t.progress - 0.5) < 0.02);
  const p1 = new Game();
  p1.selectShip('kestrel');
  p1.startDrill(6);
  p1.player.shield = 0;
  p1.player.invuln = 0;
  p1.pickups.length = 0;
  p1.events = [];
  p1._hurtPlayer(270, 700);
  assert.equal(count(p1.events, 'tetherLaunch'), 0);
  assert.ok(p1.pickups.some(i => i.salvage));
});

test('theft: a tether cut inside 2.9 s drops the salvage back; a tether that lands is lost and THE SOVEREIGN grows a weapon', () => {
  const game = theftAt('wraith');
  const p = game.player;
  game._hurtPlayer(p.x, p.y);
  const tethers = game.enemies.filter(e => e.type === 'tether');
  const power = tethers.find(t => t.carrying.type === 'power'), value = power.carrying.value;
  step(game, 1, () => {
    p.invuln = 99;
    return {};
  });
  game.events = [];
  game._damageEnemy(power, 1000);
  game._killEnemy(power);
  const cut = game.events.find(e => e.type === 'tetherCut');
  assert.deepEqual([cut.value, cut.amount, cut.quiet], ['power', value, false]);
  const back = game.pickups.find(i => i.salvage && i.type === 'power');
  assert.ok(back && back.value === value, 'the salvage drops back (salvage: true)');
  const seen = step(game, 2.2, () => {
    p.invuln = 99;
    return {};
  });
  assert.equal(count(seen, 'tetherLost'), 3);
  assert.equal(count(seen, 'sovereignGrow'), 3);
  assert.equal(game.boss.weapons.length, 3);
  assert.equal(game.boss.grown, 3);
  assert.deepEqual(
    game.boss.weapons.map(w => [w.ox, w.oy]),
    [[-44, 132], [44, 132], [-100, 132]],
  );
  assert.ok(
    seen
      .filter(e => e.type === 'sovereignGrow')
      .map(e => e.count)
      .join() === '1,2,3',
  );
  game.bullets.length = 0;
  for (const w of game.boss.weapons) w.fireAt = 0;
  game._sovereignGrown(game.boss, 1);
  assert.ok(game.bullets.length > 0);
  for (let i = 0; i < 3; i++) game._sovereignGrow(game.boss, 'power');
  assert.equal(game.boss.weapons.length, 4);
  assert.equal(game.boss.grown, 6);
});

test('theft: volleys come unevenly, and the mirror shows each gap of its answer before the row that has it, the second one reversed', () => {
  const game = theftAt(), boss = game.boss, seen = [], rows = [], volleys = [];
  let was = 0;
  for (let f = 0; f < 60 * 12; f++) {
    game.player.invuln = 99;
    const told = boss.answer?.gap;
    game.bullets.length = 0;
    game._sovereignFire(boss, 1 / 60);
    boss.age += 1 / 60;
    if (boss.volley2 > was) volleys.push(boss.age);
    was = boss.volley2;
    if (boss.answer && boss.answer.gap !== seen.at(-1)) seen.push(boss.answer.gap);
    const row = game.bullets.filter(b => b.kind === 'mirror' && b.y > boss.y + 130 && b.vx < 1 && b.vx > -1).map(b => b.x);
    if (row.length > 12) rows.push({ told, open: Math.min(...row.map(x => Math.abs(x - told))) });
  }
  assert.ok(rows.length >= 2 && rows.length % 2 === 0, rows.length + ' rows');
  assert.ok(rows.every(r => r.open >= 42 && r.open <= 54), 'every row is open where the mirror showed it');
  for (let i = 0; i < rows.length; i += 2) assert.equal(rows[i].told + rows[i + 1].told, 540, 'the second gap is the first in the mirror');
  assert.ok(seen.every(g => Math.abs(g - 270) >= 70), 'and never straight ahead');
  const rests = volleys.slice(1).map((at, i) => at - volleys[i]);
  assert.ok(Math.max(...rests) > Math.min(...rests) * 3, 'no even beat: ' + rests.map(r => r.toFixed(1)));
});

test('the ballet: void rings, shard rows and the copied gun in phase 3, then the desperation curtain on the guard floor', () => {
  const game = new Game();
  game.selectShip('kestrel');
  game.startDrill(6);
  const boss = game.boss;
  for (const e of game.enemies.filter(e => e.type === 'mirrorEscort')) game._killEnemy(e, false, true);
  boss.age = 70;
  boss.phase = 3;
  boss.phaseStart = 70;
  boss.hp = boss.maxHp * 0.3;
  game._sovereignEnterPhase(boss);
  const kinds = new Set();
  for (let f = 0; f < 60 * 6; f++) {
    game.player.invuln = 99;
    game.update(1 / 60, {});
    for (const b of game.bullets) kinds.add(b.kind);
  }
  assert.ok(kinds.has('void') && kinds.has('shard') && kinds.has('mirror'), [...kinds].join());
  assert.ok(boss.ballet > 0);
  boss.guard = true;
  boss.curtainAt = 0;
  game.bullets.length = 0;
  game._sovereignFire(boss, 1 / 120);
  const row = game.bullets
    .filter(b => b.kind === 'shard')
    .map(b => b.x)
    .sort((a, b) => a - b);
  let gaps = 0;
  for (let i = 1; i < row.length; i++) if (row[i] - row[i - 1] > 80) gaps++;
  assert.ok(row.length > 10 && gaps >= 1 && game.bullets.every(b => b.kind === 'shard'), 'the desperation curtain: ' + gaps + ' gaps');
});

test('THE SOVEREIGN: the reference kit kills it in 70-100 s, no phase much longer than another', () => {
  for (const ship of ['kestrel', 'wraith']) {
    const game = new Game();
    game.selectShip(ship);
    game.startDrill(6);
    const boss = game.boss, phases = [];
    const starts = [0];
    let lastEscort = 0;
    for (let f = 0; f < 60 * 130 && game.mode === 'playing'; f++) {
      game.player.invuln = 99;
      game.update(1 / 60, tracker(game));
      for (const e of game.events) {
        if (e.type === 'bossPhase') {
          phases.push(e.value);
          starts.push(boss.age);
        }
        if (e.type === 'mirrorEscortDown') lastEscort = boss.age;
      }
    }
    assert.equal(game.mode, 'victory');
    assert.deepEqual(phases, [2, 3]);
    assert.ok(boss.age >= 70 && boss.age <= 100, `${ship} reference kill 70-100 s: ${boss.age.toFixed(1)}`);
    const spans = [...starts.slice(1), boss.age].map((at, i) => at - starts[i]);
    assert.ok(Math.max(...spans) - Math.min(...spans) < 12, `${ship} phases: ${spans.map(Math.round)}`);
    assert.ok(lastEscort >= 6 && lastEscort <= 20, `${ship} the escorts hold a while: ${lastEscort.toFixed(1)}`);
  }
});

test('THE SOVEREIGN holds a bare ship about twice as long as the reference kit, and hands back a kit on the way (drill, no mercy)', () => {
  const game = new Game();
  game.selectShip('manta');
  game.startDrill(6);
  kit(game, BARE);
  game.threat = 0;
  game._spawnBoss();
  for (let f = 0; f < 60 * 400 && game.mode === 'playing'; f++) {
    game.player.invuln = 99;
    game.update(1 / 60, tracker(game));
  }
  assert.equal(game.mode, 'victory');
  assert.ok(game.time >= 120 && game.time <= 200, 'bare kill time ' + game.time.toFixed(1));
  assert.ok(game.player.arsenal >= 40, 'kit at the end ' + game.player.arsenal);
});

test('THE SOVEREIGN pays a stripped pilot at every memory and phase, what is missing most first, and a kitted one nothing', () => {
  const paid = loadout => {
    const game = new Game();
    game.selectShip('wraith');
    game.startDrill(6);
    kit(game, loadout);
    game.pickups.length = 0;
    game._sovereignKeepsake(game.boss);
    return game.pickups.map(i => [i.type, i.value || 1]);
  };
  assert.deepEqual(paid(BARE), [['power', 5], ['signature', 1]]);
  assert.deepEqual(paid({ ...BARE, level: 30, signature: 3 }), [['power', 3], ['escort', 1]]);
  assert.deepEqual(paid(REFERENCE6), []);
});

test('a pilot stripped bare in the second phase of THE SOVEREIGN is paid again and again until a kit stands', () => {
  const game = new Game();
  game.selectShip('wraith');
  game.startDrill(6);
  kit(game, REFERENCE6);
  game._spawnBoss();
  const boss = game.boss, bot = tracker(game);
  while (boss.phase < 2) {
    boss.hp = Math.min(boss.hp, boss.maxHp * 0.7);
    game.player.invuln = 99;
    game.update(1 / 60, bot);
  }
  kit(game, BARE);
  for (let f = 0; f < 60 * 30; f++) {
    game.player.invuln = 99;
    game.update(1 / 60, tracker(game));
  }
  assert.ok(game.player.arsenal >= 22, 'kit after 30 s ' + game.player.arsenal);
  assert.ok(game.player.escorts && game.player.signature && game.player.sidewinder);
});

test('ready ghosts take a copied rail for WRAITH and are spent by it; the next one hurts', () => {
  const game = quiet6('wraith'), p = game.player;
  p.shield = 0;
  const rail = () => {
    p.invuln = 0;
    game.hazards.length = 0;
    game._mirrorRail(p.x, 200, 0, 0.2);
    game.hazards[0].state = 'fire';
    game._meetBeams();
  };
  const hits = game.stats.hitsTaken;
  rail();
  assert.equal(game.stats.hitsTaken, hits);
  assert.ok(p.orbitals.length && p.orbitals.every(o => o.cool > 1));
  rail();
  assert.equal(game.stats.hitsTaken, hits + 1);
});

test('satellites rest after a sweep and its return: at high threat no beam is up for at least 2 s', () => {
  const game = quiet6();
  game.threat = 0.88;
  for (const [dir, x] of [[1, 200], [-1, 340]]) Object.assign(game._enemy('satellite', x, 240, { dir, fireAt: 0.1 }), { baseY: 240, hp: 1e9 });
  let quiet = 0;
  const rests = [];
  for (let i = 0; i < 60 * 16; i++) {
    game.threat = 0.88;
    game.player.invuln = 9;
    game._updateHazards(1 / 60);
    game._updateEnemies(1 / 60);
    if (!game.hazards.some(h => h.rotating)) quiet += 1 / 60;
    else {
      if (quiet) rests.push(quiet);
      quiet = 0;
    }
  }
  assert.ok(rests.length >= 2 && rests.slice(1).every(r => r > 1.9), 'rests ' + rests.map(r => r.toFixed(2)));
});

test('THE SOVEREIGN fades with a pilot stripped in the duel, and recovers with the kit, from the first phase on', () => {
  const game = sortie('kestrel');
  game.stage = 6;
  game._beatIndex = 999;
  kit(game, REFERENCE6);
  game.threat = game._threatTarget();
  game._spawnBoss();
  const boss = game.boss,
    settle = seconds => {
      for (let i = 0; i < seconds * 60; i++) {
        game.threat = game._threatTarget();
        boss.age += 1 / 60;
        game._sovereignFire(boss, 1 / 60);
      }
    };
  const bite = () => {
    const hp = boss.hp;
    game._damageEnemy(boss, 100);
    return hp - boss.hp;
  };
  boss.age = 4;
  boss.escortsAlive = 0;
  kit(game, BARE);
  const before = bite();
  settle(10);
  assert.equal(boss.rank, 0);
  assert.ok(bite() > before * 4, 'the glass gives way to what is left of the kit');
  kit(game, REFERENCE6);
  settle(10);
  assert.equal(boss.rank, 1);
  assert.equal(boss.brittle, 1);
});

test('THE SOVEREIGN meets a short campaign kit with less HP (never in drills) and a full arrival with rank-scaled HP', () => {
  const at = loadout => {
    const g = sortie('kestrel');
    g.stage = 6;
    kit(g, loadout);
    g.threat = g._threatTarget();
    g._spawnBoss();
    return g.boss;
  };
  const full = at(REFERENCE6), p25 = at({ level: 25, escorts: 6, sidewinder: 4, signature: 4, shield: 3 }), bare = at(BARE);
  assert.equal(full.rank, 1);
  assert.equal(full.maxHp, 300000 * 1.3, 'a reference arrival (arsenal 139) meets full, rank-scaled HP');
  assert.ok(p25.maxHp < full.maxHp * 0.75 && p25.rank > 0 && p25.rank < 1, 'a P25 kit meets less: ' + p25.maxHp);
  assert.equal(bare.maxHp, 300000 * 0.62);
  assert.equal(bare.rank, 0);
  const drill = new Game();
  drill.startDrill(6);
  assert.equal(drill.boss.maxHp, 300000 * 1.3, 'drills: authored HP (rank-scaled), no mercy');
});

test('THE SOVEREIGN death: bossDown carries the last pose, mirrorShatter fires, tethers drop their salvage, hazards and children go', () => {
  const game = theftAt('kestrel');
  const p = game.player;
  const boss = game.boss;
  game._hurtPlayer(p.x, p.y);
  p.invuln = 99;
  game._sovereignGrow(boss, 'signature');
  const esc = game._enemy('mirrorEscort', boss.x + 118, boss.y + 26, { parent: boss, slot: 1, side: 1, rank: 0, ox: 118, oy: 26, style: 'kestrel' });
  game._mirrorRail(200, 300, 0.75, 0.3, boss.id);
  boss.angle = 0.01;
  boss.x = 280;
  boss.y = 200;
  game.pickups.length = 0;
  game.events = [];
  game._killEnemy(boss);
  const down = game.events.find(e => e.type === 'bossDown'), shatter = game.events.find(e => e.type === 'mirrorShatter');
  assert.deepEqual([down.x, down.y, down.value, down.w, down.h, down.angle, down.style], [280, 200, 6, 200, 80, 0.01, 'spread']);
  assert.deepEqual(down.escorts, [{ ox: 118, oy: 26, slot: 1 }]);
  assert.deepEqual(down.weapons, [{ type: 'signature', ox: -44, oy: 132 }]);
  assert.deepEqual([shatter.value, shatter.w, shatter.h, shatter.angle], [6, 200, 80, 0.01]);
  assert.ok(game.events.indexOf(shatter) > game.events.indexOf(down));
  assert.equal(game.boss, null);
  assert.equal(game.hazards.length, 0);
  assert.ok(esc.dead);
  assert.ok(
    game.events.filter(e => e.type === 'tetherCut').every(e => e.quiet) && count(game.events, 'tetherCut') === 4,
    'stolen salvage falls back',
  );
  assert.ok(game.pickups.filter(i => i.salvage).length >= 4);
  const hal = new Game();
  hal.startDrill(5);
  hal.events = [];
  hal._killEnemy(hal.boss);
  assert.equal(count(hal.events, 'mirrorShatter'), 0);
});

test("sector 6 pays rescue power below threat 0.65; THE SOVEREIGN's rescue echo is a close shadow", () => {
  const pays = (stage, threat) => {
    const g = sortie('kestrel');
    g.stage = stage;
    g.threat = threat;
    const e = g._enemy('interceptor', 270, 300, { rescue: true });
    g.pickups.length = 0;
    g._killEnemy(e);
    return g.pickups.filter(i => i.type === 'power').length;
  };
  assert.equal(pays(6, 0.62), 1);
  assert.equal(pays(6, 0.66), 0);
  assert.equal(pays(5, 0.62), 0);
  const game = new Game();
  game.selectShip('kestrel');
  game.startDrill(6);
  kit(game, BARE);
  game.threat = 0;
  game._spawnBoss();
  const boss = game.boss;
  boss.age = 5;
  boss.echoAt = 0;
  game.events = [];
  game._sovereignFire(boss, 1 / 120);
  const echoes = game.enemies.filter(e => e.type === 'echo');
  assert.equal(echoes.length, 2);
  assert.ok(echoes[0].rescue && echoes[0].mirror === 1 && echoes[0].lag === 0.5 && echoes[0].ox === 0);
  assert.ok(!echoes[0].squad, 'no squadron bonus');
  assert.ok(boss.echoAt - boss.age < 6, 'a stripped ship meets them often');
});

test('identical seeded runs through sector 6 and THE SOVEREIGN stay identical', () => {
  const run = () => {
    const game = sortie('manta');
    game.stage = 6;
    game.stageTime = 0;
    game._beatIndex = 0;
    game._laneIndex = 0;
    kit(game, REFERENCE6);
    game._seed = 77;
    const trace = [];
    for (let f = 0; f < 60 * 150; f++) {
      const t = f / 60;
      game.player.invuln = f > 60 * 110 && f % 900 < 30 ? 0 : 99;
      game.update(1 / 60, {
        fire: true,
        pointerActive: true,
        pointerX: 270 + Math.sin(t * 0.7) * 180,
        pointerY: 700 + Math.cos(t * 1.3) * 60,
        roll: f % 300 === 0,
      });
      if (f % 120 === 0)
        trace.push(
          [
            game.score,
            game.enemies.length,
            game.bullets.length,
            game.hazards.length,
            game.player.level,
            Math.round(game.threat * 1000),
            game._seed,
            game.boss?.hp,
            game.boss?.weapons?.length,
            game.path.head,
          ].join(','),
        );
    }
    return trace;
  };
  assert.deepEqual(run(), run());
});

test('key drops are collected 2 s or more before the attack they answer (engaged collector, every ship)', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const game = sortie(ship);
    game.stage = 6;
    game.stageTime = 0;
    game._beatIndex = 0;
    game._laneIndex = 0;
    kit(game, REFERENCE6);
    game.threat = 0;
    const got = {}, first = {};
    const mark = k => {
      first[k] ??= game.stageTime;
    };
    const echo = game._echoFire.bind(game), turret = game._stationTurretFire.bind(game);
    game._echoFire = (e, p) => {
      mark('echo@' + Math.floor(game.stageTime - e.age));
      return echo(e, p);
    };
    game._stationTurretFire = (e, p) => {
      mark('gate');
      return turret(e, p);
    };
    for (let f = 0; f < 60 * 92 && !game.boss; f++) {
      game.player.invuln = 99;
      game.update(1 / 60, engaged(game));
      for (const e of game.events) {
        if (e.type === 'pickup' && e.tag) got[e.tag] ??= game.stageTime;
        if (e.type === 'laserFire' && e.rotating) mark('lance');
        if (e.type === 'shardCurtain') first.curtain ??= game.stageTime + 520 / e.speed;
      }
      if (game.stageTime > 84 && game.bullets.some(b => b.kind === 'cyan')) mark('remixAces');
    }
    const check = (tag, attack, label) =>
      assert.ok(
        got[tag] != null && got[tag] <= (first[attack] ?? Infinity) - 2,
        `${ship} ${tag} collected at ${got[tag]?.toFixed(1)}, ${label} fires at ${first[attack]?.toFixed(1)}`,
      );
    check('5.0:sidewinder', 'echo@14', 'the first echo pair');
    check('15.5:shield', 'lance', 'the first satellite lance');
    check('29.0:power', 'curtain', 'the first shard curtain');
    check('38.0:signature', 'echo@48', 'the echo wing');
    check('53.0:shield', 'gate', 'the Meridian Gate');
    check('78.5:reflector', 'remixAces', "the remix gauntlet's ace pair");
  }
});
