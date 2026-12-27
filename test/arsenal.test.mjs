import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './support/steady.js';

const start = (ship = 'kestrel') => {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(1 / 60, { start: false });
  assert.equal(game.mode, 'playing');
  game._beatIndex = 999;
  game._laneIndex = 999;
  game.stageTime = -1e6;
  game.player.level = 1;
  game._syncArsenal();
  return game;
};
const step = (game, frames, input = {}) => {
  for (let i = 0; i < frames; i++) game.update(1 / 60, input);
};
const give = (game, type, extra = {}) => {
  const p = game.player;
  game.events = [];
  game.pickups.push({ x: p.x, y: p.y, r: 16, type, age: 0, vy: 0, ...extra });
  game._collide();
};
const kit = (game, loadout) => {
  Object.assign(game.player, loadout);
  game._syncEscortSlots();
  game._syncOrbitals();
  game._syncArsenal();
};
const types = game => game.events.map(e => e.type);

test('power is uncapped and keeps adding damage past the stream ceiling', () => {
  const shots = (level, ship = 'kestrel') => {
    const game = start(ship);
    kit(game, { level });
    game._fire();
    return game.shots.filter(s => s.kind === 'shot' || s.kind === 'pierce');
  };
  assert.equal(shots(1).length, 2);
  assert.deepEqual(
    [4, 8, 14, 25].map(level => shots(level).length),
    [5, 4, 3, 2],
    'past the ceiling Kestrel fires fewer, heavier bolts',
  );
  assert.ok(shots(20)[0].damage > shots(8)[0].damage * 1.7, 'each bolt hits harder');
  assert.ok(shots(20)[0].r > shots(8)[0].r, 'and slightly larger shots');
  assert.equal(shots(6, 'wraith').length, 3, 'Wraith reaches triple rails at the structural ceiling');
  assert.equal(shots(9, 'wraith').length, 3);
  assert.equal(shots(30, 'wraith').length, 2, 'heavy rails come in pairs');
  assert.deepEqual(
    [8, 14, 25].map(level => shots(level, 'manta').length),
    [4, 3, 2],
    'and so do heavy crescents',
  );
  for (const [level, few] of [[13, 14], [24, 25]]) {
    const rate = at => {
      const game = start();
      kit(game, { level: at });
      return shots(at).reduce((sum, s) => sum + s.damage, 0) / game._fireStretch() / (1 + (at - 8) * 0.06);
    };
    assert.ok(Math.abs(rate(level) - rate(few)) < 1e-9, 'fewer bolts carry the same damage a second');
  }
  const volley = (level, ship = 'wraith') => shots(level, ship).reduce((sum, s) => sum + s.damage, 0);
  assert.ok(volley(14) > volley(8), 'Wraith volley damage still grows with power');
  for (const level of [10, 13, 14, 20]) {
    const game = start('wraith');
    kit(game, { level });
    const base = (12 + 7 * 1.6) * (1 + (level - 8) * 0.06) * game._fireStretch();
    assert.ok(Math.abs(volley(level) - 3 * base) < 1e-9, 'level ' + level + ' pays back its slower cadence in damage');
  }
  const spread = shots(14, 'wraith').map(s => s.x - shots(14, 'wraith')[0].x);
  assert.deepEqual(spread.map(Math.round), [0, 24], 'two parallel rails');
  const game = start();
  for (let i = 0; i < 40; i++) give(game, 'power');
  assert.equal(game.player.level, 41);
});

test('the two smallest batteries fire faster and lighter for the same damage a second, focused or not', () => {
  for (const [ship, full] of [['kestrel', 4], ['manta', 5], ['wraith', 6]])
    for (const focus of [false, true]) {
      const run = level => {
        const game = start(ship), seen = { volleys: 0, damage: 0 }, fire = game._fire;
        kit(game, { level });
        game.player.focus = focus;
        game._fire = () => {
          const from = game.shots.length;
          fire.call(game);
          seen.volleys++;
          for (const s of game.shots.slice(from)) if (/shot|lance|pierce/.test(s.kind)) seen.damage += s.damage;
        };
        game._fireClock = 0;
        for (let i = 0; i < 1200; i++) game._pullTrigger(1 / 120, { fire: true }, true);
        return seen;
      };
      const light = run(full - 1), next = run(full);
      assert.ok(light.volleys > next.volleys * 1.4, `${ship}: ${light.volleys} volleys against ${next.volleys}`);
      const game = start(ship);
      kit(game, { level: full - 1 });
      game.player.focus = focus;
      const stretch = game._fireStretch();
      game._fire();
      const volley = game.shots.filter(s => /shot|lance|pierce/.test(s.kind)).reduce((sum, s) => sum + s.damage, 0);
      assert.ok(Math.abs(light.damage / ((volley / stretch) * next.volleys) - 1) < 0.015, `${ship}: the same damage a second`);
    }
});

test('every pickup type applies its contract effect and event', () => {
  const game = start(), p = game.player;
  give(game, 'power', { value: 3 });
  assert.equal(p.level, 4);
  assert.ok(game.events.some(e => e.type === 'powerUp' && e.value === 4));
  give(game, 'escort');
  assert.equal(p.escorts, 2);
  assert.equal(p.escortSlots.length, 2);
  assert.ok(game.events.some(e => e.type === 'escortJoin' && e.value === 2));
  give(game, 'sidewinder');
  assert.equal(p.sidewinder, 1);
  give(game, 'shield');
  assert.equal(p.shield, 1, 'non-Manta ships now take shield charges');
  assert.equal(p.maxShield, 1);
  assert.ok(game.events.some(e => e.type === 'shieldUp' && e.value === 1));
  give(game, 'reflector');
  assert.equal(p.reflector, 6);
  assert.ok(types(game).includes('reflectorUp'));
  give(game, 'reflector');
  assert.equal(p.reflector, 12);
  assert.ok(!types(game).includes('reflectorUp'), 'reflectorUp fires only on activation');
  give(game, 'signature');
  assert.equal(p.signature, 1);
  assert.ok(game.events.some(e => e.type === 'signatureUp' && e.value === 1));
  const bombs = p.bombs;
  give(game, 'bomb');
  assert.equal(p.bombs, bombs + 1);
  assert.equal(p.arsenal, 3 + 2 + 1.5 + 1.5 + 1);
  assert.equal(game.stats.pickups, 8);

  const manta = start('manta');
  assert.equal(manta.player.shield, 1);
  give(manta, 'shield');
  assert.equal(manta.player.shield, 3, 'Manta gains two charges per pickup, up to the cap');
  assert.equal(manta.player.maxShield, 3);
});

test('escort pickups past six convert into one power level and are never wasted', () => {
  const game = start(), p = game.player;
  for (let i = 0; i < 3; i++) give(game, 'escort');
  assert.equal(p.escorts, 6);
  assert.equal(p.escortSlots.length, 6);
  assert.deepEqual(
    p.escortSlots.map(s => [s.side, s.rank]),
    [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, 2], [1, 2]],
  );
  give(game, 'escort');
  assert.equal(p.escorts, 6);
  assert.equal(p.level, 2, 'round 3: a surplus pair is +1 power (was +2)');
  assert.ok(!types(game).includes('escortJoin'));
  assert.ok(game.events.some(e => e.type === 'powerUp' && e.value === 2));
});

test('escorts trail with a spring lag, spread wide unfocused and collapse forward on focus', () => {
  const game = start(), p = game.player;
  give(game, 'escort');
  give(game, 'escort');
  step(game, 90);
  const wide = p.escortSlots.map(s => Math.abs(s.x - p.x));
  assert.ok(
    p.escortSlots.every(s => s.y > p.y),
    'unfocused escorts fly just behind the wing line',
  );
  step(game, 6, { right: true });
  assert.ok(p.escortSlots[0].x - p.x < -42, 'escorts lag behind sudden movement');
  step(game, 90, { focus: true });
  assert.ok(
    p.escortSlots.every(s => s.y < p.y),
    'focus pulls escorts forward',
  );
  assert.ok(
    p.escortSlots.every((s, i) => Math.abs(s.x - p.x) < wide[i]),
    'and tightens the formation',
  );
  game.shots.length = 0;
  game._fire();
  assert.equal(
    game.shots.filter(s => s.kind === 'escort' && s.style === 'cannon').length,
    4,
    'each Kestrel escort fires one shell',
  );
  game.shots.length = 0;
  game._fire();
  assert.ok(!game.shots.some(s => s.kind === 'escort'), 'and sits out every second volley');
  for (const [ship, style] of [['manta', 'rocket'], ['wraith', 'rail']]) {
    const other = start(ship);
    give(other, 'escort');
    other.shots.length = 0;
    other._fire();
    assert.equal(other.shots.filter(s => s.kind === 'escort' && s.style === style).length, 2);
  }
});

test('sidewinder volleys home on targets with a level-scaled size and cadence', () => {
  const game = start();
  kit(game, { sidewinder: 2 });
  const target = game._enemy('bomber', 420, 400, { vy: 0, fireAt: 99 });
  game.update(1 / 60, { fire: true });
  const volley = game.shots.filter(s => s.kind === 'sidewinder');
  assert.equal(volley.length, 4);
  assert.equal(game.events.filter(e => e.type === 'sidewinderLaunch').length, 1);
  assert.ok(game.events.some(e => e.type === 'sidewinderLaunch' && e.value === 4));
  step(game, 20, { fire: true });
  assert.ok(volley.every(s => s.targetId === target.id));
  const rack = start();
  kit(rack, { sidewinder: 9 });
  rack.update(1 / 60, { fire: true });
  assert.equal(rack.shots.filter(s => s.kind === 'sidewinder').length, 4, 'two pairs is the widest volley');
  assert.ok(Math.abs(rack._sidewinderClock - 0.35) < 0.02, 'cadence floors at 0.35 s');
  assert.ok(rack.shots.find(s => s.kind === 'sidewinder').damage > volley[0].damage, 'damage grows past level 3');
});

test('signature systems: Kestrel flak covers the rear, Manta torpedoes pierce small craft and burst on big ones, Wraith orbitals fire rails', () => {
  const kestrel = start();
  kit(kestrel, { signature: 2 });
  kestrel.update(1 / 60, { fire: true });
  const flak = kestrel.shots.filter(s => s.kind === 'flak');
  assert.equal(flak.length, 4);
  assert.ok(
    flak.some(s => s.vy > 0),
    'rear guns fire backward',
  );
  assert.ok(
    flak.some(s => s.vy < 0 && Math.abs(s.vx) > 200),
    'wing flak angles outward',
  );

  const manta = start('manta');
  kit(manta, { signature: 1 });
  manta.update(1 / 60, { fire: true });
  const torpedo = manta.shots.find(s => s.kind === 'torpedo');
  assert.ok(torpedo);
  manta.shots = [torpedo];
  const scout = manta._enemy('scout', torpedo.x, torpedo.y, { fireAt: 99, vy: 0 });
  scout.hp = 999;
  manta._collide();
  assert.ok(scout.hp < 999);
  assert.equal(torpedo.dead, undefined, 'torpedo pierces small craft');
  scout.dead = true;
  const bomber = manta._enemy('bomber', torpedo.x, torpedo.y, { fireAt: 99, vy: 0 });
  bomber.hp = 999;
  const near = manta._enemy('wing', torpedo.x + 40, torpedo.y, { fireAt: 99, vy: 0 });
  near.hp = 999;
  manta._collide();
  assert.equal(torpedo.dead, true, 'torpedo bursts on big targets');
  assert.ok(near.hp < 999, 'the burst splashes nearby craft');
  assert.ok(manta.events.some(e => e.type === 'missileHit' && e.torpedo));

  const wraith = start('wraith');
  kit(wraith, { signature: 8 });
  assert.equal(wraith.player.orbitals.length, 6, 'orbital count shows up to six');
  wraith.update(1 / 60, { fire: true });
  const orbitalShots = wraith.shots.filter(s => s.kind === 'orbital');
  assert.equal(orbitalShots.length, 6, 'each orbital fires one rail');
  assert.ok(orbitalShots.every(s => Math.abs(s.damage - 12) < 1e-9));
  for (const o of wraith.player.orbitals) {
    const d = Math.hypot(o.x - wraith.player.x, (o.y - wraith.player.y) / 0.82);
    assert.ok(Math.abs(d - 46) < 1);
  }
  assert.equal(start('kestrel').player.orbitals.length, 0);
});

test('a shield charge absorbs a hit before any scatter or hull loss', () => {
  const game = start(), p = game.player;
  kit(game, { level: 6, escorts: 2, shield: 1 });
  game._hurtPlayer(p.x, p.y);
  assert.equal(p.shield, 0);
  assert.equal(p.level, 6);
  assert.equal(p.escorts, 2);
  assert.equal(p.hp, 4);
  assert.equal(game.pickups.length, 0);
  assert.ok(types(game).includes('shieldHit') && types(game).includes('shieldBreak'));
  assert.ok(!types(game).includes('arsenalScatter'));
  p.invuln = 0;
  game.events = [];
  game._hurtPlayer(p.x, p.y);
  assert.equal(p.hp, 3);
  assert.equal(p.level, 1);
  assert.ok(types(game).includes('arsenalScatter'));
  assert.ok(Math.abs(p.invuln - 2) < 1e-9, 'scatter hits give a shorter 2.0 s invuln');
});

test('a scatter bundles the arsenal into at most five tokens and burns about 20% of the power', () => {
  const game = start(), p = game.player;
  kit(game, { level: 11, escorts: 6, sidewinder: 3, signature: 4, reflector: 4 });
  game._hurtPlayer(300, 600);
  const tokens = game.pickups.filter(i => i.salvage);
  assert.equal(tokens.length, 5);
  const sum = type => tokens.filter(t => t.type === type).reduce((s, t) => s + t.value, 0);
  assert.equal(sum('power'), 8, 'ten levels above bare: two burn, eight drop');
  assert.ok(
    tokens.filter(t => t.type === 'power').every(t => t.value > 1),
    'power drops as multi-level tokens',
  );
  assert.equal(sum('escort'), 3, 'escort tokens carry pairs');
  assert.equal(sum('sidewinder'), 3);
  assert.equal(sum('signature'), 4);
  const scatter = game.events.find(e => e.type === 'arsenalScatter');
  assert.equal(scatter.value, 18);
  assert.equal(scatter.tokens, tokens.length);
  assert.equal(scatter.burned, 2);
  assert.ok(types(game).includes('reflectorDown'), 'reflector time is lost');
  assert.deepEqual([p.level, p.escorts, p.escortSlots.length, p.sidewinder, p.signature, p.reflector], [1, 0, 0, 0, 0, 0]);
  for (const t of tokens) {
    assert.equal(t.life, 9);
    assert.equal(t.salvage, true);
  }

  const small = start();
  kit(small, { level: 6, sidewinder: 2 });
  small._hurtPlayer(270, 600);
  const parts = small.pickups.map(t => [t.type, t.value]).sort();
  assert.deepEqual(
    parts,
    [['power', 2], ['power', 2], ['sidewinder', 2]],
    'one token for each piece of equipment',
  );
  const bare = start();
  bare._hurtPlayer(270, 600);
  assert.equal(bare.pickups.length, 0);
  assert.ok(!types(bare).includes('arsenalScatter'));
});

test('salvage is thrown clear of the aircraft in groups, and never over the place of return', () => {
  for (const [x, y, hp] of [[270, 750, 4], [60, 700, 4], [480, 240, 4], [330, 520, 4], [270, 750, 1], [250, 480, 1], [90, 800, 1], [470, 300, 1]]) {
    const game = start(), p = game.player;
    kit(game, { level: 11, escorts: 6, sidewinder: 3, signature: 4 });
    Object.assign(p, { x, y, hp });
    game._hurtPlayer(x, y);
    const tokens = [...game.pickups], from = { x: p.x, y: p.y }, where = `hit at ${x}, ${y} with ${hp}`;
    if (hp === 1) assert.deepEqual(from, { x: 270, y: 750 });
    for (let t = 0; t < 1080; t++) {
      Object.assign(p, { x: -2000, y: -2000 });
      game._updatePickups(1 / 120);
      for (const item of tokens) assert.ok(item.dead || Math.hypot(item.x - from.x, item.y - from.y) > 50, `${where}: ${item.type} covers the core at ${t / 120}`);
      if (t !== 120) continue;
      for (const item of tokens) {
        const far = Math.hypot(item.x - from.x, item.y - from.y);
        assert.ok(far > 105 && far < 300, `${where}: ${item.type} lies ${far | 0} away`);
        assert.ok(tokens.some(o => o !== item && Math.hypot(o.x - item.x, o.y - item.y) < 62), `${where}: ${item.type} lies alone`);
        for (const o of tokens) if (o !== item) assert.ok(Math.hypot(o.x - item.x, o.y - item.y) > 34, `${where}: ${item.type} on ${o.type}`);
      }
    }
  }
});

test('salvage drifts and bounces inside the field, can be recovered, and expires after nine seconds', () => {
  const game = start(), p = game.player;
  kit(game, { level: 9, escorts: 2, signature: 1 });
  game._hurtPlayer(60, 120);
  const tokens = [...game.pickups];
  p.x = -2000;
  p.y = -2000;
  for (let i = 0; i < 360; i++) {
    game._updatePickups(1 / 120);
    for (const t of tokens) assert.ok(t.x >= 24 && t.x <= 516 && t.y >= 70 && t.y <= 860);
  }
  assert.ok(
    tokens.every(t => Math.hypot(t.vx, t.vy - 24) < 40),
    'the burst damps into a slow sinking drift',
  );
  const token = tokens.find(t => t.type === 'power');
  p.x = token.x;
  p.y = token.y;
  game.events = [];
  game._collide();
  assert.equal(token.dead, true);
  assert.equal(p.level, 1 + token.value);
  assert.ok(game.events.some(e => e.type === 'salvageRecover' && e.value === 'power' && e.amount === token.value));
  assert.ok(!types(game).includes('pickup'), 'salvage reports salvageRecover only, never pickup as well');
  assert.ok(
    game.events.some(e => e.type === 'powerUp' && e.value === p.level),
    'follow-on powerUp still fires',
  );
  p.x = -2000;
  p.y = -2000;
  game.events = [];
  const left = game.pickups.filter(t => !t.dead);
  const expired = [];
  for (let i = 0; i < 6.1 * 120; i++) {
    game._updatePickups(1 / 120);
    expired.push(...game.events.filter(e => e.type === 'salvageExpire'));
    game.events = [];
  }
  assert.ok(
    left.every(t => t.dead),
    'unrecovered salvage expires',
  );
  assert.equal(expired.length, left.length);
});

test('losing a life scatters too, and the respawned ship is bare while the salvage keeps floating', () => {
  const game = start('manta'), p = game.player;
  kit(game, { level: 7, escorts: 4, shield: 0, hp: 1 });
  game._hurtPlayer(p.x, p.y);
  assert.equal(p.lives, 2);
  assert.equal(p.hp, 4);
  assert.equal(p.level, 1);
  assert.equal(p.escorts, 0);
  assert.equal(p.shield, 1, 'Manta starts each life with one charge');
  assert.ok(game.pickups.length > 0 && game.pickups.every(t => t.salvage));
  assert.equal(game.events.filter(e => e.type === 'arsenalScatter').length, 1);
});

test('salvage on screen during a sector-clear interlude homes in and is collected automatically', () => {
  const game = start(), p = game.player;
  kit(game, { level: 9, escorts: 2, sidewinder: 1 });
  game._spawnBoss();
  game.boss.y = 280;
  p.invuln = 0;
  game._hurtPlayer(80, 300);
  for (const t of game.pickups) t.life = 1;
  game._killEnemy(game.boss);
  const recovered = [];
  let expired = 0;
  for (let i = 0; i < 360 && game.stage === 1; i++) {
    p.invuln = 99;
    game.update(1 / 60, {});
    recovered.push(...game.events.filter(e => e.type === 'salvageRecover'));
    expired += game.events.filter(e => e.type === 'salvageExpire').length;
  }
  assert.equal(game.stage, 2);
  assert.equal(game.pickups.length, 0);
  assert.equal(expired, 0);
  assert.ok(recovered.length >= 4);
  assert.equal(p.escorts, 2, 'the scattered escort pair comes back');
  assert.equal(p.sidewinder, 1);
  assert.equal(p.shield, 1, "Vesper's Act I spoils carry a shield");
  assert.equal(p.level, 1 + 7 + 1, 'kept power plus the flagship power spoil');
});

test('the reflector bounces bullets at the nearest enemy and drains 0.06 s per reflection', () => {
  const game = start(), p = game.player;
  give(game, 'reflector');
  p.reflector = 1;
  const enemy = game._enemy('bomber', 470, 300, { vy: 0, fireAt: 99 });
  for (let i = 0; i < 5; i++) game.bullets.push({ x: p.x - 20 + i * 10, y: p.y - 30, vx: 0, vy: 100, r: 5, kind: 'red' });
  game.events = [];
  game._collide();
  assert.equal(p.hp, 4);
  const reflected = game.shots.filter(s => s.kind === 'reflect');
  assert.equal(reflected.length, 5);
  assert.ok(
    reflected.every(s => s.vx > 0 && s.vy < 0),
    'reflections aim at the nearest enemy',
  );
  assert.ok(Math.abs(p.reflector - (1 - 5 * 0.06)) < 1e-9);
  assert.deepEqual(
    game.events.filter(e => e.type === 'reflect').map(e => e.value),
    [5],
    'reflect events coalesce per tick',
  );
  assert.equal(game.stats.reflected, 5);
  enemy.dead = true;
  game._cleanup();
  p.reflector = 0.1;
  game.events = [];
  for (let i = 0; i < 3; i++) game.bullets.push({ x: p.x, y: p.y - 40, vx: 0, vy: 0, r: 5, kind: 'amber' });
  game._collide();
  assert.equal(p.reflector, 0);
  assert.ok(types(game).includes('reflectorDown'));
  const timed = start();
  give(timed, 'reflector');
  timed.events = [];
  const downs = [];
  for (let i = 0; i < 6.2 * 60; i++) {
    timed.update(1 / 60, {});
    downs.push(...timed.events.filter(e => e.type === 'reflectorDown'));
  }
  assert.equal(timed.player.reflector, 0);
  assert.equal(downs.length, 1);
});

test('void rounds ignore the reflector and ghost orbitals', () => {
  const game = start('wraith'), p = game.player;
  kit(game, { level: 4, signature: 3, reflector: 5 });
  game._updateArsenal(0, false);
  const o = p.orbitals[0];
  game.bullets.push({ x: o.x, y: o.y, vx: 0, vy: 0, r: 5, kind: 'void' }, { x: p.x, y: p.y, vx: 0, vy: 0, r: 5, kind: 'void' });
  game._collide();
  assert.equal(o.cool, 0, 'an orbital cannot eat a void round');
  assert.equal(game.shots.filter(s => s.kind === 'reflect').length, 0);
  assert.equal(p.hp, 3, 'the void round reaches the hurtbox');
  assert.ok(types(game).includes('arsenalScatter'));
  const cap = new Game();
  cap._bullet(10, 10, 0, 100, 'void', 5);
  assert.equal(cap.bullets[0].kind, 'void');
});

test('ghost orbitals eat enemy bullets, then cool down for 0.6 s', () => {
  const game = start('wraith'), p = game.player;
  kit(game, { signature: 2 });
  game._updateArsenal(0, false);
  const [a, b] = p.orbitals;
  game.bullets.push({ x: a.x, y: a.y, vx: 0, vy: 0, r: 4, kind: 'red' }, { x: b.x, y: b.y, vx: 0, vy: 0, r: 4, kind: 'red' });
  game.events = [];
  game._collide();
  assert.equal(game.bullets.filter(x => x.dead).length, 2);
  assert.equal(a.cool, 0.6);
  assert.equal(b.cool, 0.6);
  assert.deepEqual(
    game.events.filter(e => e.type === 'orbitalEat').map(e => e.value),
    [2],
  );
  game._cleanup();
  const late = { x: a.x, y: a.y, vx: 0, vy: 0, r: 4, kind: 'red' };
  game.bullets.push(late);
  game._collide();
  assert.equal(late.dead, undefined, 'a cooling orbital lets bullets through');
  game._updateArsenal(0.61, false);
  late.x = a.x;
  late.y = a.y;
  game._collide();
  assert.equal(late.dead, true, 'the orbital eats again after its cooldown');
  const fast = start('wraith');
  kit(fast, { signature: 10 });
  fast._updateArsenal(0, false);
  const fo = fast.player.orbitals[0];
  fo.cool = 0.6;
  fast._updateArsenal(0.3, false);
  assert.ok(fo.cool < 0.6 - 0.3 * 1.5, 'levels past six speed up the cooldown');
});

test('live player shots stay within the 650 budget, dropping the oldest small shots first', () => {
  const game = start();
  for (let i = 0; i < 40; i++) game.shots.push({ x: 100, y: 400, vx: 0, vy: 0, r: 6, damage: 30, kind: 'missile', age: 0, id: 'm' + i });
  for (let i = 0; i < 700; i++) game.shots.push({ x: 100, y: 400, vx: 0, vy: 0, r: 3, damage: 7, kind: 'shot', age: 0, id: 's' + i });
  game._enforceShotBudget();
  assert.equal(game.shots.length, 650);
  assert.equal(game.shots.filter(s => s.kind === 'missile').length, 40);
  assert.equal(game.shots.find(s => s.kind === 'shot').id, 's90', 'the oldest small shots go first');
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const stress = start(ship);
    kit(stress, { level: 60, escorts: 6, sidewinder: 12, signature: 12 });
    let peak = 0;
    for (let i = 0; i < 300; i++) {
      stress.player.invuln = 99;
      stress.update(1 / 60, { fire: true });
      peak = Math.max(peak, stress.shots.length);
    }
    assert.ok(peak <= 650, ship + ' never exceeds the shot budget');
  }
});

test('sector drills start with a loadout matching the sector', () => {
  const expected = [null, [8, 2, 1, 1, 1], [14, 4, 2, 2, 2], [20, 6, 3, 3, 3]];
  for (const stage of [1, 2, 3])
    for (const ship of ['kestrel', 'wraith']) {
      const game = new Game();
      game.selectShip(ship);
      game.startDrill(stage);
      const p = game.player;
      assert.deepEqual([p.level, p.escorts, p.sidewinder, p.signature, p.shield], expected[stage]);
      assert.equal(p.escortSlots.length, p.escorts);
      assert.equal(p.orbitals.length, ship === 'wraith' ? p.signature : 0);
      assert.equal(game.stats.powerPeak, p.level);
    }
});

test('two identical seeded runs with fire, hits, scatter and salvage produce identical state', () => {
  const realRandom = Math.random;
  Math.random = () => {
    throw new Error('simulation must not use Math.random');
  };
  try {
    const run = ship => {
      const game = new Game();
      game.selectShip(ship);
      game.update(0, { start: true });
      game.update(1 / 60, {});
      kit(game, { level: 9, escorts: 4, sidewinder: 2, signature: 3, reflector: 3 });
      const log = [];
      for (let i = 0; i < 2400 && game.mode === 'playing'; i++) {
        const input = { fire: i % 300 < 260, left: i % 240 < 50, right: i % 240 >= 120 && i % 240 < 170, focus: i % 180 < 40, up: i % 400 < 30 };
        game.update(1 / 60, input);
        for (const e of game.events)
          if (['arsenalScatter', 'salvageRecover', 'salvageExpire', 'reflect', 'orbitalEat', 'sidewinderLaunch', 'pickup', 'drop'].includes(e.type))
            log.push([i, e.type, e.value]);
      }
      const p = game.player;
      return {
        log,
        mode: game.mode,
        score: game.score,
        stage: game.stage,
        player: [p.x, p.y, p.hp, p.lives, p.level, p.escorts, p.sidewinder, p.signature, p.shield, p.reflector, p.arsenal],
        slots: p.escortSlots.map(s => [s.x, s.y]),
        orbitals: p.orbitals.map(o => [o.x, o.y, o.cool]),
        pickups: game.pickups.map(t => [t.type, t.x, t.y, t.value, t.life]),
        shots: game.shots.map(s => [s.kind, s.x, s.y]),
        bullets: game.bullets.map(b => [b.x, b.y]),
        enemies: game.enemies.map(e => [e.type, e.x, e.y, e.hp]),
        stats: { ...game.stats },
      };
    };
    for (const ship of ['kestrel', 'manta', 'wraith']) {
      const first = run(ship), second = run(ship);
      assert.deepEqual(first, second);
      assert.ok(first.log.length > 0);
    }
  } finally {
    Math.random = realRandom;
  }
});
