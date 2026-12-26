import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { CAMPAIGN_STAGES } from '../src/game.js';
const origin = process.env.GAME_URL || 'http://127.0.0.1:4173/';
const out = new URL(process.env.QA_OUTPUT || '../artifacts/current/', import.meta.url);
await mkdir(out, { recursive: true });
const browserType = process.env.QA_BROWSER === 'firefox' ? firefox : chromium;
const browser = await browserType.launch({
  headless: true,
  executablePath: process.env.BROWSER_EXECUTABLE || process.env.CHROMIUM_EXECUTABLE || undefined,
  args: browserType === chromium ? ['--no-sandbox'] : [],
});
const report = { origin, browser: browserType.name(), errors: [], checks: {}, stagedCaptures: [] };
async function fresh(options = {}, adaptLayout = false) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  p.on('pageerror', e => report.errors.push(e.message));
  p.on('response', r => {
    if (r.status() >= 400) report.errors.push(`${r.status()} ${r.url()}`);
  });
  if (adaptLayout)
    await p.route('**/src/main.js', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()) + '\nwindow.__qaLayoutGame=game;window.__qaLayoutRenderer=renderer;' });
    });
  await p.goto(origin);
  await p.locator('#enterHangarButton').waitFor();
  return p;
}
async function takeOff(p, press = 'click') {
  await p.locator('#launchButton')[press]();
  if (await p.locator('#playScreen[data-page]').count()) {
    await p.waitForTimeout(250);
    if (press === 'tap') await p.locator('#game').tap();
    else await p.keyboard.press('Enter');
  }
  await p.locator('#playScreen:not([data-page])').waitFor({ state: 'attached' });
}
async function options(p, opener, tab = 'sound') {
  await p.locator(opener).click();
  await p.locator('#tab-' + tab).click();
}
const parts = {
  async desktop() {
    const p = await fresh({}, true);
    await p.screenshot({ path: new URL('title.png', out).pathname });
    await p.locator('#enterHangarButton').click();
    await p.screenshot({ path: new URL('hangar.png', out).pathname });
    for (const id of ['kestrel', 'manta', 'wraith']) {
      await p.locator(`[data-ship="${id}"]`).click();
      await takeOff(p, 'click');
      await p.keyboard.down('Space');
      await p.waitForTimeout(180);
      await p.keyboard.up('Space');
      assert.equal(await p.locator('#app').getAttribute('data-screen'), 'play');
      await p.locator('#pauseButton').click();
      await p.locator('#changeShipPauseButton').click();
    }
    report.checks.aircraft = true;
    await takeOff(p, 'click');
    await p.keyboard.down('Space');
    await p.waitForTimeout(1700);
    await p.keyboard.up('Space');
    await p.locator('#pauseButton').click();
    await p.locator('#pauseManualButton').click();
    const before = await p.evaluate(() => __qaLayoutRenderer.stats.frames);
    await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => __qaLayoutRenderer.stats.frames), before, 'manual must freeze frame');
    await p.locator('#manualDoneButton').click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'pauseManualButton');
    await p.locator('#resumeButton').click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'game');
    const xBefore = await p.evaluate(() => window.__game?.player.x);
    await p.keyboard.down('ArrowLeft');
    await p.waitForTimeout(200);
    await p.keyboard.up('ArrowLeft');
    if (xBefore !== undefined) {
      assert.ok((await p.evaluate(() => __game.player.x)) < xBefore);
      report.checks.movedAfterManual = true;
    }
    report.checks.manualFocusAndFreeze = true;
    const muted = () => p.evaluate(() => localStorage.getItem('2026-muted'));
    await p.keyboard.press('KeyM');
    assert.equal(await muted(), '1');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'game');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#app').getAttribute('data-screen'), 'pause');
    await p.locator('#resumeButton').click();
    await p.locator('#game').click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'game');
    report.checks.soundAndCanvasFocus = true;
    await p.keyboard.press('Escape');
    await options(p, '#pauseOptionsButton');
    assert.ok(!(await p.locator('#setting-sound').isChecked()));
    await p.locator('#setting-sound').check();
    assert.equal(await muted(), '0');
    await p.locator('#tab-flying').click();
    await p.locator('#setting-autoFire').check();
    await p.locator('#setting-hitbox').check();
    await p.locator('#tab-display').click();
    await p.locator('#setting-reducedEffects').check();
    await p.locator('#tab-sound').click();
    await p.locator('#setting-music').fill('35');
    await p.locator('#setting-music').dispatchEvent('input');
    await p.locator('#setting-ambience').fill('65');
    await p.locator('#setting-ambience').dispatchEvent('input');
    await p.locator('#optionsDoneButton').click();
    await p.reload();
    await options(p, '#optionsButton');
    assert.equal(await p.locator('#setting-music').inputValue(), '35');
    assert.ok(await p.locator('#setting-autoFire').isChecked());
    assert.ok(await p.locator('#setting-hitbox').isChecked());
    assert.ok(await p.locator('#setting-reducedEffects').isChecked());
    assert.equal(await p.locator('#setting-ambience').inputValue(), '65');
    await p.locator('#tab-flying').click();
    await p.locator('#setting-autoFire').uncheck();
    await p.locator('#setting-hitbox').uncheck();
    await p.locator('#tab-display').click();
    await p.locator('#setting-reducedEffects').uncheck();
    await p.locator('#optionsDoneButton').click();
    report.checks.preferencesPersist = true;
    await p.locator('#enterHangarButton').click();
    await takeOff(p, 'click');
    const hooks = await p.evaluate(() => !!window.__game);
    if (hooks) {
      await p.evaluate(() => {
        window.__game.player.invuln = 999;
      });
      await p.keyboard.down('Space');
      await p.waitForTimeout(8000);
      await p.keyboard.up('Space');
      await p.screenshot({ path: new URL('combat-live.png', out).pathname });
      for (let stage = 1; stage <= CAMPAIGN_STAGES; stage++) {
        await p.evaluate(stage => {
          const g = __game;
          g.reset();
          g._start();
          g.stage = stage;
          g.stageTime = 30;
          g.scroll = 3500;
          g._beatIndex = 99;
          g._laneIndex = 99;
          g.player.invuln = 999;
          g._spawnBoss();
          g.boss.age = 24;
          g.boss.phase = 3;
          g.boss.hp = g.boss.maxHp * 0.3;
          g.boss.fireAt = 24;
          g.player.level = 3;
          g.player.power = 3;
        }, stage);
        await p.keyboard.down('Space');
        await p.waitForTimeout(2300);
        await p.keyboard.up('Space');
        await p.locator('#game').screenshot({ path: new URL(`boss-${stage}-staged.png`, out).pathname });
        report.stagedCaptures.push(await p.evaluate(() => ({ stage: __game.stage, bullets: __game.bullets.length, mode: __game.mode })));
      }
      await p.locator('#pauseButton').click();
      await p.locator('#retryPauseButton').click();
      await p.evaluate(final => {
        localStorage.removeItem('2026-high-score');
        __game.stage = final;
        __game._advanceStage();
      }, CAMPAIGN_STAGES);
      await p.waitForTimeout(300);
      const scores = await p.evaluate(() => ({ actual: __game.score, saved: Number(localStorage.getItem('2026-high-score')) }));
      assert.equal(scores.actual, scores.saved);
      report.checks.endScoreFlush = scores;
    } else report.checks.noPublicHooks = true;
    await p.close();
  },
  async touch() {
    const mobile = await fresh({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await mobile.locator('#enterHangarButton').tap();
    await takeOff(mobile, 'tap');
    await mobile.waitForTimeout(300);
    const layout = await mobile.evaluate(() => ({
      width: innerWidth,
      content: document.documentElement.scrollWidth,
      canvas: document.getElementById('gameFrame').getBoundingClientRect().toJSON(),
      buttons: [...document.querySelectorAll('.touch-controls button')].map(e => e.getBoundingClientRect().height),
    }));
    assert.equal(layout.width, layout.content);
    assert.ok(layout.buttons.every(h => h >= 44));
    await mobile.screenshot({ path: new URL('mobile.png', out).pathname });
    await mobile.locator('#touchPause').tap();
    assert.equal(await mobile.locator('#app').getAttribute('data-screen'), 'pause');
    report.checks.mobile = layout;
    await mobile.close();
    for (const viewport of [{ width: 320, height: 568 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) {
      const device = await fresh({ viewport, hasTouch: true, isMobile: true }, true);
      await device.locator('#enterHangarButton').tap();
      await takeOff(device, 'tap');
      const bounds = await device.locator('#gameFrame').boundingBox();
      assert.ok(bounds.y + bounds.height <= viewport.height, 'playfield must fit viewport');
      for (const id of ['touchFocus', 'touchBomb', 'touchRoll', 'touchPause']) assert.ok(await device.locator('#' + id).isVisible());
      await device.screenshot({ path: new URL(`touch-${viewport.width}x${viewport.height}.png`, out).pathname });
      const cases = [];
      for (const ship of ['kestrel', 'manta', 'wraith']) {
        await device.evaluate(ship => {
          const g = __qaLayoutGame;
          g.shipId = ship;
          g._start();
          g.stage = 3;
          g._spawnBoss();
          g.player.y = 230;
          g.player.hp = 1;
          g.player.shield = g.player.maxShield;
          g.player.invuln = 0;
          g.score = 99999999;
          g.combo = 8;
          g.boss.age = 3;
          g.boss.phase = 3;
          g.boss.y = 285;
          g.update = () => {
            g.events = [];
          };
        }, ship);
        await device.waitForFunction(() => __qaLayoutRenderer.atlas.has(['play', 'sector3']));
        const drawn = await device.evaluate(() => __qaLayoutRenderer.stats.frames);
        await device.waitForFunction(n => __qaLayoutRenderer.stats.frames > n + 2, drawn);
        await device.waitForTimeout(100);
        const hud = await device.evaluate(() => __qaLayoutRenderer.words.map(w => ({ ...w })));
        const radius = ship === 'manta' ? 9 : ship === 'wraith' ? 7 : 8, top = hud.filter(w => w.y < 100),
          hudBottom = Math.max(...top.map(w => w.y + 9)), coreTop = (230 - radius) / 2;
        assert.ok(
          top.some(w => w.text === 'THE CROWN'),
          'boss name must be on the field',
        );
        assert.ok(hudBottom < coreTop - 2, `${ship} boss HUD must clear the entire highest legal collision core`);
        assert.ok(
          hud.every(w => w.x >= 0 && w.x + w.w <= 270),
          'HUD text must stay inside the field',
        );
        cases.push({ ship, hudBottom, coreTop, clearance: coreTop - hudBottom });
        await device.screenshot({ path: new URL(`touch-${viewport.width}x${viewport.height}-${ship}-boss-staged.png`, out).pathname });
      }
      await device.locator('#touchPause').tap();
      assert.equal(await device.locator('#app').getAttribute('data-screen'), 'pause');
      await device.locator('.pause-board').evaluate(el =>
        Promise.all(
          el
            .getAnimations({ subtree: true })
            .filter(a => a.effect?.getTiming().iterations !== Infinity)
            .map(a => a.finished),
        ),
      );
      const modal = await device.locator('.pause-board').boundingBox();
      assert.ok(modal.y >= 0 && modal.y + modal.height <= viewport.height, 'pause panel must fit viewport');
      const resumeBox = await device.locator('#resumeButton').boundingBox();
      assert.ok(resumeBox.y >= 0 && resumeBox.y + resumeBox.height <= viewport.height, 'resume must be visible without scrolling');
      report.checks['touch-' + viewport.width + 'x' + viewport.height] = { ...bounds, stagedHudCases: cases, modal };
      await device.close();
    }
  },
  async short() {
    for (const viewport of [{ width: 844, height: 390 }, { width: 1280, height: 540 }]) {
      const short = await fresh({ viewport });
      await short.locator('#enterHangarButton').click();
      await takeOff(short, 'click');
      const bounds = await short.locator('#gameFrame').boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, 'fine-pointer short window must show the entire field on launch');
      assert.ok(await short.locator('#pauseButton').isVisible());
      await short.keyboard.press('Escape');
      assert.ok(await short.locator('#pauseScreen').isVisible());
      await short.locator('#resumeButton').click();
      await short.setViewportSize({ width: 1280, height: 900 });
      await short.waitForFunction(() => document.getElementById('gameFrame').getBoundingClientRect().height > 540);
      await short.setViewportSize(viewport);
      await short.waitForFunction(height => document.getElementById('gameFrame').getBoundingClientRect().bottom <= height, viewport.height);
      const resized = await short.locator('#gameFrame').boundingBox();
      assert.ok(resized.y + resized.height <= viewport.height);
      report.checks['short-desktop-' + viewport.width + 'x' + viewport.height] = { initial: bounds, resized };
      await short.screenshot({ path: new URL(`short-desktop-${viewport.width}x${viewport.height}.png`, out).pathname });
      await short.close();
    }
  },
  async terminal() {
    report.checks.terminalFlows = [];
    for (const outcome of ['defeat', 'victory']) {
      const terminal = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const terminalErrors = [];
      terminal.on('pageerror', e => terminalErrors.push(e.message));
      await terminal.route('**/src/main.js', async route => {
        const response = await route.fetch(), body = await response.text();
        await route.fulfill({ response, body: body + '\nwindow.__qaTerminalGame=game;window.__qaTerminalAudio=audio;' });
      });
      await terminal.goto(origin);
      await terminal.locator('#enterHangarButton').click();
      await takeOff(terminal, 'click');
      let terminalAudioReady = true;
      try {
        await terminal.waitForFunction(() => window.__qaTerminalAudio.ready, null, { timeout: 3000 });
      } catch (error) {
        const context = await terminal.evaluate(() => ({ state: __qaTerminalAudio.ctx?.state, time: __qaTerminalAudio.ctx?.currentTime }));
        if (browserType !== firefox || context.state !== 'suspended' || context.time !== 0) throw error;
        terminalAudioReady = false;
        report.audioLimitation =
          'This host also leaves a bare Firefox AudioContext.resume pending at time0. Terminal music is verified in Chromium; Firefox flow checks continue without an audio-output claim.';
      }
      await terminal.evaluate(
        ([outcome, final]) => {
          const g = window.__qaTerminalGame;
          window.__qaTerminalCues = { dispatches: 0 };
          const { sounds } = __qaTerminalAudio, dispatch = sounds.dispatch.bind(sounds);
          sounds.dispatch = (batch, ...rest) => {
            __qaTerminalCues.dispatches += batch.filter(event => ['victory', 'gameover'].includes(event.type)).length;
            return dispatch(batch, ...rest);
          };
          if (outcome === 'victory') {
            g.stage = final;
            g.boss = null;
            g.enemies = [];
            g._transition = 0.001;
          } else {
            g.player.hp = 1;
            g.player.lives = 1;
            g.player.invuln = 0;
            g.bullets.push({ x: g.player.x, y: g.player.y, vx: 0, vy: 0, r: 5, kind: 'red' });
          }
        },
        [outcome, CAMPAIGN_STAGES],
      );
      await terminal.waitForFunction(() => __qaTerminalGame.summary);
      await terminal.waitForTimeout(650);
      await terminal.keyboard.press('Enter');
      await terminal.locator('#endScreen').waitFor({ state: 'visible', timeout: 1000 });
      if (outcome === 'victory') {
        assert.equal(await terminal.locator('#retryButton').isVisible(), false, 'the landfall comes before the results');
        await terminal.waitForTimeout(1300);
        await terminal.keyboard.press('Enter');
        if ((await terminal.locator('#endScreen').getAttribute('data-phase')) !== 'results') {
          assert.equal(await terminal.locator('#retryButton').isVisible(), false, 'one press must not skip the ending');
          await terminal.keyboard.press('Enter');
        }
      }
      assert.ok(await terminal.locator('#retryButton').isVisible());
      if (terminalAudioReady)
        await terminal.waitForFunction(outcome => __qaTerminalAudio.score.ended === outcome, outcome === 'victory' ? 'victory' : 'gameover', {
          timeout: 8000,
        });
      const record = await terminal.evaluate(() => ({
        score: __qaTerminalGame.score,
        saved: Number(localStorage.getItem('2026-high-score')),
        mode: __qaTerminalGame.mode,
      }));
      const cues = await terminal.evaluate(() => ({ ...__qaTerminalCues, music: __qaTerminalAudio.score?.ended }));
      if (terminalAudioReady) {
        assert.equal(cues.dispatches, 1);
        record.audio = { verified: true, ...cues };
      } else record.audio = { verified: false, reason: report.audioLimitation };
      assert.ok(record.saved >= record.score);
      await terminal.locator('#retryButton').click();
      assert.equal(await terminal.locator('#app').getAttribute('data-screen'), 'play');
      assert.deepEqual(terminalErrors, []);
      report.checks.terminalFlows.push({ outcome, ...record, errors: terminalErrors });
      await terminal.close();
    }
  },
  async rewards() {
    const reward = await fresh({}, true);
    await reward.locator('#enterHangarButton').click();
    await reward.locator('[data-ship="wraith"]').click();
    await takeOff(reward, 'click');
    report.checks.rewardLabels = [];
    for (const position of [{ x: 62, y: 250 }, { x: 270, y: 750 }, { x: 478, y: 750 }]) {
      await reward.evaluate(position => {
        __qaLayoutRenderer.reset();
        const g = __qaLayoutGame;
        g._start();
        Object.assign(g.player, position);
        const opening = g.events, pick = value => ({ type: 'pickup', value, ...position });
        let frame = 0;
        g.update = dt => {
          g.events = [opening, [pick('escort')], [pick('escort')]][frame++] || [];
          g.time += dt;
          g.staged = frame;
        };
        g.staged = 0;
      }, position);
      await reward.waitForFunction(() => __qaLayoutGame.staged > 5);
      const labels = await reward.evaluate(() => __qaLayoutRenderer.words.filter(w => w.text === 'ESCORTS').map(w => ({ ...w })));
      assert.equal(labels.length, 1, 'a pickup is named once, the first time');
      for (const label of labels) assert.ok(label.x >= 0 && label.x + label.w <= 270 && label.y < 450, 'reward labels must stay inside the field');
      report.checks.rewardLabels.push({ position, labels });
      await reward.locator('#game').screenshot({ path: new URL(`rewards-${position.x}-${position.y}-staged.png`, out).pathname });
    }
    await reward.close();
  },
  async motion() {
    report.checks.systemReducedMotion = [];
    for (const failure of ['denied', 'malformed']) {
      const motion = await browser.newPage({ reducedMotion: 'reduce' });
      motion.on('pageerror', e => report.errors.push(e.message));
      await motion.addInitScript(failure => {
        if (failure === 'denied')
          Storage.prototype.getItem = () => {
            throw new DOMException('Denied', 'SecurityError');
          };
        else localStorage.setItem('2026-settings', '{broken');
      }, failure);
      await motion.goto(origin);
      await options(motion, '#optionsButton', 'display');
      assert.ok(await motion.locator('#setting-reducedEffects').isChecked());
      report.checks.systemReducedMotion.push({ failure, reducedEffects: true });
      await motion.close();
    }
  },
};
const chosen = process.argv.slice(2);
try {
  for (const [name, run] of Object.entries(parts)) if (!chosen.length || chosen.includes(name)) await run();
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(new URL(['qa', ...chosen].join('-') + '.json', out), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
