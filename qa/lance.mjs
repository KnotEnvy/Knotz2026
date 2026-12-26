import assert from 'node:assert/strict';
import { engine, origin, session } from './session.mjs';

const { report, file, open, run } = await session('lance', {
  details: {
    method:
      'Assisted bossSeen3 access only for ordinary Manta Crown drill. Actual pointer/fire/Shift controls, normal timing/damage/resources/collision. Read-only telemetry guides lane escape; this is not human validation. Separate stopped-clock critical layout fixtures are labeled.',
    samples: [],
  },
});
async function drill(options) {
  const page = await open(options, 'window.lanceGame=game;window.lanceAtlas=renderer.atlas;');
  await page.addInitScript(() => {
    localStorage.setItem('2026-career', JSON.stringify({ bossSeen: 3 }));
    localStorage.setItem('2026-settings', JSON.stringify({ music: 0, effects: 80, ambience: 60 }));
  });
  await page.goto(origin);
  await page.locator('#enterHangarButton').click();
  await page.locator('[data-ship="manta"]').click();
  await page.locator('[data-drill="3"]').click();
  return page;
}
const parts = {
  async fight() {
    const page = await drill({ viewport: { width: 1440, height: 1000 } });
    const box = await page.locator('#gameFrame').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + (box.height * 750) / 900);
    await page.mouse.down();
    await page.keyboard.down('Shift');
    let locked = false, fired = false, paused = false, finish = null;
    for (let i = 0; i < 600; i++) {
      const s = await page.evaluate(() => ({
        time: lanceGame.time,
        mode: lanceGame.mode,
        player: { x: lanceGame.player.x, y: lanceGame.player.y, hp: lanceGame.player.hp, lives: lanceGame.player.lives },
        boss: lanceGame.boss ? { x: lanceGame.boss.x, age: lanceGame.boss.age, phase: lanceGame.boss.phase, lance: lanceGame.boss.lance } : null,
        stats: { ...lanceGame.stats },
        summary: lanceGame.summary,
      }));
      report.samples.push(s);
      if (s.mode !== 'playing') {
        finish = s;
        break;
      }
      const l = s.boss?.lance, age = s.boss?.age;
      let x = s.boss?.x || 270;
      if (l && !l.cancelled && age >= l.startsAt && age < l.endsAt) {
        if (!l.locked) x = s.player.x;
        else if (Math.abs(x - l.x) < 75) x = Math.max(52, Math.min(488, l.x + (s.player.x < l.x ? -105 : 105)));
        if (l.locked && !locked) {
          locked = true;
          await page.locator('#game').screenshot({ path: file(engine + '-locked-ordinary-input.png') });
        }
        if (l.active && !fired) {
          fired = true;
          await page.locator('#game').screenshot({ path: file(engine + '-firing-ordinary-input.png') });
        }
        if (l.locked && !paused) {
          await page.mouse.up();
          await page.keyboard.up('Shift');
          await page.keyboard.press('Escape');
          const ageBefore = await page.evaluate(() => lanceGame.boss.age);
          await page.waitForTimeout(250);
          assert.equal(await page.evaluate(() => lanceGame.boss.age), ageBefore);
          await page.locator('#resumeButton').click();
          paused = true;
          await page.mouse.move(box.x + (box.width * s.player.x) / 540, box.y + (box.height * 750) / 900);
          await page.mouse.down();
          await page.keyboard.down('Shift');
        }
      }
      await page.mouse.move(box.x + (box.width * x) / 540, box.y + (box.height * 750) / 900);
      await page.waitForTimeout(100);
    }
    await page.mouse.up();
    await page.keyboard.up('Shift');
    assert.ok(finish);
    assert.equal(finish.mode, 'victory', 'ordinary aimed lane escapes retain a complete Crown route');
    assert.ok(locked && fired && paused);
    report.checks.normalCrown = finish;
    report.checks.lockFirePause = true;
    const stores = await page.evaluate(() => ({
      career: JSON.parse(localStorage.getItem('2026-career')),
      high: localStorage.getItem('2026-high-score'),
    }));
    assert.deepEqual(stores.career, { bossSeen: 3 });
    assert.equal(stores.high, null);
    report.checks.unrankedIsolation = stores;
    await page.locator('#endScreen').waitFor({ state: 'visible' });
    await page.locator('#changeShipButton').click();
    await page.locator('[data-drill="3"]').click();
    assert.equal(await page.locator('#app').getAttribute('data-screen'), 'play');
    await page.close();
  },
  async critical() {
    const page = await drill({ viewport: { width: 320, height: 568 }, hasTouch: true, ...(engine === 'chromium' ? { isMobile: true } : {}) });
    for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(viewport);
      await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, viewport);
      await page.waitForTimeout(80);
      if (viewport.width > viewport.height) {
        assert.equal(await page.locator('#app').getAttribute('data-screen'), 'pause', 'turning the phone in a fight must pause it');
        await page.locator('#resumeButton').tap();
      }
      await page.waitForFunction(() => lanceAtlas.has(['play', 'sector3']) && !document.getElementById('playScreen').hasAttribute('data-page'));
      await page.evaluate(() => {
        const g = lanceGame;
        g.startDrill(3);
        const b = g.boss;
        b.phase = 2;
        b.age = 12;
        b.hp = b.maxHp * 0.5;
        b.fireAt = 999;
        g._updateEnemies(0);
        b.age = b.lance.locksAt;
        g._updateBossLance(b);
        g.player.hp = 1;
        g.player.invuln = 999;
        g.update = () => {
          g.events = [];
        };
      });
      await page.waitForTimeout(100);
      const layout = await page.evaluate(() => ({
        signal: document.getElementById('flightSignal').textContent,
        canvas: document.getElementById('gameFrame').getBoundingClientRect().toJSON(),
        buttons: [...document.querySelectorAll('.touch-controls button')].map(b => b.getBoundingClientRect().toJSON()),
        width: document.documentElement.scrollWidth,
      }));
      assert.match(layout.signal, /CRITICAL.*LANCE LOCKED/);
      assert.equal(layout.width, viewport.width);
      assert.ok(layout.canvas.bottom <= viewport.height);
      assert.ok(layout.buttons.length === 4 && layout.buttons.every(b => b.height >= 44 && b.bottom <= viewport.height));
      report.checks['criticalLocked-' + viewport.width] = layout;
      await page.screenshot({ path: file(`${engine}-${viewport.width}-critical-locked-assisted.png`) });
      await page.evaluate(() => {
        const b = lanceGame.boss;
        b.age = b.lance.firesAt;
        lanceGame._updateBossLance(b);
      });
      await page.waitForTimeout(80);
      assert.match(await page.locator('#flightSignal').textContent(), /LANCE FIRING/);
      await page.screenshot({ path: file(`${engine}-${viewport.width}-critical-firing-assisted.png`) });
    }
  },
};
await run(parts);
