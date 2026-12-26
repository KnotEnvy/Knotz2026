import assert from 'node:assert/strict';
import { engine, origin, session } from './session.mjs';

const { report, file, open, run } = await session('reactor', {
  details: {
    method:
      'Assisted access and phase-two arrangement. Subsequent aiming, projectiles, reactor damage, timing and cover use actual browser controls and normal simulation. Layout-only freezes are labeled separately.',
  },
});
const page = await open(
  { viewport: { width: 1440, height: 1000 } },
  'window.reactorGame=game;window.reactorRenderer=renderer;window.reactorAudio=audio;',
);
await page.addInitScript(() => {
  localStorage.setItem('2026-career', JSON.stringify({ bossSeen: 2 }));
  localStorage.setItem('2026-settings', JSON.stringify({ music: 0, effects: 80, ambience: 60 }));
});
async function reactors() {
  await page.goto(origin);
  await page.locator('#enterHangarButton').click();
  await page.locator('[data-ship="manta"]').click();
  await page.locator('[data-drill="2"]').click();
  await page.evaluate(() => {
    const g = reactorGame, b = g.boss;
    b.age = 11;
    b.hp = 2350;
    b.phase = 2;
    b.fireAt = 12.15;
    g.bullets = [];
  });
  await page.waitForTimeout(100);
  await page.locator('#game').screenshot({ path: file(engine + '-opening-assisted.png') });
  const box = await page.locator('#gameFrame').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + (box.height * 750) / 900);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  let previous = null, broken = null;
  for (let i = 0; i < 70; i++) {
    const state = await page.evaluate(() => {
      const g = reactorGame;
      return {
        mode: g.mode,
        time: g.time,
        bossAge: g.boss?.age,
        reactor: g.boss?.reactor,
        cover: g.boss?.cover,
        score: g.score,
        hits: g.stats.hitsTaken,
        reactors: g.stats.reactorsBroken,
        best: g.best,
      };
    });
    if (state.reactor?.broken) {
      broken = state;
      break;
    }
    assert.equal(state.mode, 'playing');
    assert.equal(state.reactor?.phase, 2, 'reactor should be available before a phase change');
    const r = state.reactor;
    if (r) {
      const velocity = previous ? (r.x - previous.x) / Math.max(0.01, state.time - previous.time) : 0;
      const target = Math.max(52, Math.min(488, r.x + velocity * 0.45));
      await page.mouse.move(box.x + (box.width * target) / 540, box.y + (box.height * 750) / 900);
      previous = { x: r.x, time: state.time };
    }
    await page.waitForTimeout(100);
  }
  await page.mouse.up();
  await page.keyboard.up('Shift');
  assert.ok(broken, 'ordinary aimed shots must be able to break the separate reactor');
  assert.equal(broken.reactors, 1);
  assert.equal(broken.best, 0);
  report.checks.aimedReactorBreak = broken;
  await page.locator('#game').screenshot({ path: file(engine + '-cover-aimed-input.png') });
  await page.keyboard.press('Escape');
  const frozen = await page.evaluate(() => reactorGame.boss.age);
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => reactorGame.boss.age), frozen);
  await page.locator('#resumeButton').click();
  report.checks.pauseFreezesCover = true;
  await page.waitForFunction(() => reactorGame.boss.age >= reactorGame.boss.cover.until, null, { timeout: 20000 });
  assert.ok(await page.evaluate(() => reactorGame.boss.age < reactorGame.boss.cover.until + 1), 'cover ends on its own clock');
  report.checks.coverExpires = true;
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, viewport);
    await page.waitForTimeout(80);
    for (const side of [-1, 1]) {
      await page.evaluate(side => {
        const g = reactorGame, b = g.boss;
        g.update = () => {
          g.events = [];
        };
        b.x = side < 0 ? 184 : 356;
        b.y = 285;
        b.age = 19;
        b.phase = side < 0 ? 2 : 3;
        b.angle = 0;
        b.reactor = { id: -99, phase: b.phase, side, hp: 80, maxHp: 160, r: 22, opensAt: 18, x: side < 0 ? 108 : 432, y: 343 };
        b.cover = null;
      }, side);
      await page.waitForTimeout(100);
      await page.locator('#game').screenshot({ path: file(`${engine}-${viewport.width}-${side < 0 ? 'left' : 'right'}-layout-assisted.png`) });
    }
    await page.evaluate(() => {
      const g = reactorGame, b = g.boss;
      g.player.hp = 1;
      g.player.shield = 0;
      b.reactor.broken = true;
      b.cover = { x: 432, y: 343, width: 88, until: b.age + 0.15 };
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: file(`${engine}-${viewport.width}-critical-expiry-assisted.png`) });
  }
  const stores = await page.evaluate(() => ({
    career: JSON.parse(localStorage.getItem('2026-career')),
    high: localStorage.getItem('2026-high-score'),
  }));
  assert.deepEqual(stores.career, { bossSeen: 2 });
  assert.equal(stores.high, null);
  report.checks.unrankedIsolation = stores;
}
await run({ reactors });
