import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './support/steady.js';
function arena(stage = 3, phase = 2, ship = 'kestrel') {
  const g = new Game();
  g.selectShip(ship);
  g.startDrill(stage);
  const b = g.boss;
  g.player.shield = 0;
  b.phase = phase;
  b.age = phase === 1 ? 3 : phase === 2 ? 11 : 31;
  b.hp = b.maxHp * (phase === 1 ? 0.9 : phase === 2 ? 0.5 : 0.25);
  b.fireAt = 999;
  g._updateEnemies(0);
  g.events = [];
  g.player.invuln = 0;
  return g;
}
test('Crown alone introduces a tracking, locked, then firing lane with a safe warning', () => {
  for (const stage of [1, 2]) assert.equal(arena(stage).boss.lance, undefined);
  assert.equal(arena(3, 1).boss.lance, undefined);
  const g = arena(), b = g.boss, l = b.lance;
  g.player.x = 150;
  b.age = l.startsAt + 0.2;
  g._updateBossLance(b);
  assert.equal(l.x, 150);
  assert.equal(l.active, false);
  b.age = l.locksAt;
  g._updateBossLance(b);
  g.player.x = 400;
  b.age += 0.4;
  g._updateBossLance(b);
  assert.equal(l.x, 150, 'aim freezes at lock');
  assert.equal(l.active, false);
  assert.ok(l.firesAt - l.locksAt >= 1.04);
  b.age = l.firesAt;
  g._updateBossLance(b);
  assert.equal(l.active, true);
  g._updateBossLance(b);
  assert.equal(g.events.filter(e => e.type === 'lanceLock').length, 1);
  assert.equal(g.events.filter(e => e.type === 'lanceFire').length, 1);
  b.age = l.endsAt;
  g._updateBossLance(b);
  assert.equal(l.active, false);
  b.age = l.nextAt;
  g._updateBossLance(b);
  assert.notEqual(b.lance, l);
  assert.equal(b.lance.active, false);
  assert.equal(b.lance.x, 400);
});
test('lance collision is local to the firing lane and honors protection and expiry', () => {
  const g = arena(), b = g.boss, l = b.lance, p = g.player;
  p.x = l.x;
  p.y = 750;
  b.age = l.firesAt - 0.01;
  g._updateBossLance(b);
  g._collide();
  assert.equal(p.hp, 4);
  b.age = l.firesAt;
  g._updateBossLance(b);
  p.x = l.x + l.width / 2 + p.r;
  g._collide();
  assert.equal(p.hp, 4, 'outside edge remains safe');
  p.x = l.x;
  p.y = l.y - p.r;
  g._meetBeams();
  assert.equal(p.hp, 4, 'space above the vertical lance remains safe');
  p.y = 750;
  p.invuln = 0.2;
  g._collide();
  assert.equal(p.hp, 4);
  p.invuln = 0;
  g._collide();
  assert.equal(p.hp, 3);
  g._collide();
  assert.equal(p.hp, 3, 'contact does not repeat during ordinary hit protection');
  p.invuln = 0;
  b.age = l.endsAt;
  g._updateBossLance(b);
  g._collide();
  assert.equal(p.hp, 3);
});
test('pause freezes the lance and every aircraft special vents only its current charge', () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const g = arena(3, 2, ship), b = g.boss, l = b.lance;
    b.age = l.firesAt;
    g._updateBossLance(b);
    g.mode = 'paused';
    g.update(0.1, {});
    assert.equal(b.age, l.firesAt);
    assert.equal(l.active, true);
    g.mode = 'playing';
    const bombs = g.player.bombs;
    g._bomb();
    assert.equal(l.active, false);
    assert.equal(l.cancelled, true);
    assert.equal(g.player.bombs, bombs - 1);
    g.player.invuln = 0;
    g._updateBossLance(b);
    g._collide();
    assert.equal(g.player.hp, 4);
    b.age = l.nextAt;
    g._updateBossLance(b);
    assert.notEqual(b.lance, l);
    assert.equal(b.lance.cancelled, undefined);
  }
});
test('a focused lateral escape after lock can clear the lane before it fires', () => {
  const g = arena(), b = g.boss, l = b.lance;
  b.age = l.locksAt;
  g._updateBossLance(b);
  for (let i = 0; i < 67; i++) g.update(1 / 60, { right: i < 24 });
  assert.ok(g.player.x > l.x + l.width / 2 + g.player.r);
  assert.equal(g.stats.hitsTaken, 0);
  assert.equal(l.active, true);
});
test('destroying the source before hazard collision prevents a last-frame lance hit', () => {
  const g = arena(3, 3), b = g.boss, l = b.lance;
  b.age = l.firesAt;
  g._updateBossLance(b);
  b.hp = 1;
  b.learnShift = 99;
  g.player.x = l.x;
  g.player.hp = 1;
  g.player.lives = 1;
  g.shots = [{ x: b.x, y: b.y, r: 4, damage: 10, kind: 'shot' }];
  g._collide();
  assert.equal(g.boss, null);
  assert.equal(g.player.hp, 1);
  assert.equal(g.stats.hitsTaken, 0);
});
test("the Crown's aimed fan leaves every aircraft more than its own width between two shots", () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const g = arena(3, 3, ship), b = g.boss, p = g.player;
    Object.assign(p, { x: 270, y: 740 });
    Object.assign(b, { x: 270, y: 285 });
    g.bullets.length = 0;
    g._crownGuns(b, 2);
    g._crownFire(b, 2, 206, 0);
    const at = g.bullets.filter(q => q.kind === 'cyan').map(q => p.x + (q.vx * (p.y - q.y)) / q.vy).sort((x, y) => x - y);
    assert.equal(at.length, 7);
    for (let i = 1; i < 7; i++) assert.ok(at[i] - at[i - 1] - 2 * (4.5 + p.r) > 2 * p.r, ship + ' ' + i);
  }
});
test("the Crown's fan and slow ring never arrive while her lance is locked or burning, and none is dropped", () => {
  for (const ship of ['kestrel', 'manta', 'wraith']) {
    const g = arena(3, 3, ship), b = g.boss, p = g.player, lances = new Map(), met = [], fired = { cyan: 0, amber: 0 };
    let told = '', salvos = 0;
    b.fireAt = b.age + 1;
    const fire = g._crownFire;
    g._crownFire = function (e, ...rest) {
      const from = this.bullets.length;
      told = e.tell;
      fire.call(this, e, ...rest);
      const own = this.bullets.slice(from), fan = own.some(q => q.kind === 'cyan');
      assert.equal(told.includes('s'), fan, 'the warning names the brow gun exactly when it fires');
      salvos++;
      for (const kind of ['cyan', 'amber']) {
        const q = own.filter(o => o.kind === kind).sort((x, y) => Math.abs(x.vx) - Math.abs(y.vx))[0];
        if (!q) continue;
        fired[kind]++;
        met.push(e.age + (p.y - q.y) / Math.hypot(q.vx, q.vy));
      }
    };
    for (let i = 0; i < 60 * 30; i++) {
      Object.assign(p, { x: 270, y: 740, invuln: 9 });
      b.hp = b.maxHp * 0.25;
      g.update(1 / 60, {});
      if (b.lance) lances.set(b.lance.startsAt, b.lance);
    }
    for (const at of met) for (const l of lances.values()) assert.ok(at <= l.locksAt - 0.02 || at >= l.endsAt + 0.02, `${ship} ${at} meets ${l.locksAt}-${l.endsAt}`);
    for (const kind of ['cyan', 'amber']) assert.ok(fired[kind] >= Math.floor(salvos / 2) - 1, `${ship} ${kind} ${fired[kind]} of ${salvos}`);
  }
});
