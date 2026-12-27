import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import * as playwright from 'playwright';

export const origin = process.env.GAME_URL || 'http://127.0.0.1:4173/';
export const engine = process.env.QA_BROWSER || 'chromium';

export const airborne = page => page.locator('#playScreen:not([data-page])').waitFor({ state: 'attached' });
export async function takeOff(page, press = 'click') {
  await page.locator('#launchButton')[press]();
  if (await page.locator('#playScreen[data-page]').count()) {
    await page.waitForTimeout(250);
    if (press === 'tap') await page.locator('#game').tap();
    else await page.keyboard.press('Enter');
  }
  await airborne(page);
}

export async function session(folder, { flags = [], details = {}, ...launch } = {}) {
  const out = new URL(process.env.QA_OUTPUT || `../artifacts/${folder}/`, import.meta.url);
  await mkdir(out, { recursive: true });
  const browser = await playwright[engine].launch({
    executablePath: process.env.BROWSER_EXECUTABLE || undefined,
    args: engine === 'chromium' ? ['--no-sandbox', ...flags] : [],
    ...launch,
  });
  const report = { origin, browser: engine, errors: [], checks: {}, ...details };
  const file = name => new URL(name, out).pathname;

  async function open(options, hooks) {
    const page = await browser.newPage(options);
    page.on('pageerror', e => report.errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) report.errors.push(`${r.status()} ${r.url()}`);
    });
    if (hooks)
      await page.route('**/src/main.js', async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()) + '\n' + hooks });
      });
    return page;
  }

  async function run(parts) {
    const chosen = process.argv.slice(2);
    try {
      for (const [name, part] of Object.entries(parts)) if (!chosen.length || chosen.includes(name)) await part();
      assert.deepEqual(report.errors, []);
    } finally {
      await browser.close();
      await writeFile(file([engine, ...chosen, 'report'].join('-') + '.json'), JSON.stringify(report, null, 2));
    }
    const { samples, ...shown } = report;
    console.log(JSON.stringify(shown, null, 2));
  }

  return { browser, report, file, open, run };
}
