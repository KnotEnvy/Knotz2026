import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const [stage, folder, ...rest] = process.argv.slice(2), option = (name, fallback) => { const i = rest.indexOf('--' + name); return i < 0 ? fallback : Number(rest[i + 1]); };
if (!folder) throw new Error('node art/tools/stage.mjs <sector> <output folder> [--from px] [--to px] [--step px] [--strike 1] [--craft 1]');
const from = option('from', 0), to = option('to', 5000), step = option('step', 450);
const port = await new Promise(done => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)); }); });
const root = resolve(import.meta.dirname, '../..'), out = resolve(folder);
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(ready => server.stdout.once('data', ready));
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 900 } });
  page.on('pageerror', e => console.error(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.error(m.text()); });
  await page.route('**/blank', route => route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas id="c" width="540" height="900" style="width:540px;height:900px"></canvas>' }));
  await page.goto(`http://127.0.0.1:${port}/blank`);
  await page.evaluate(async ({ stage, craft }) => {
    const [{ Renderer }, { Game }] = await Promise.all([import('/src/gfx/renderer.js'), import('/src/game.js')]);
    const renderer = await new Renderer(document.getElementById('c')).load(), game = new Game();
    if (!craft) renderer.layers.hud.put = () => {};
    game.start?.();
    Object.assign(game, { stage, mode: craft ? 'playing' : 'gameover', time: 20, enemies: [], shots: [], bullets: [], hazards: [], pickups: [], events: [], boss: null, flash: 0, shake: 0 });
    let last = -1;
    window.shoot = (at, strike) => {
      const speed = 112 + stage * 25, run = 46;
      for (let i = run; i >= 0; i--) {
        renderer.draw(Object.assign(game, { scroll: Math.max(0, at - i * renderer.sector?.pace / 30 || 0) * speed / (renderer.sector?.pace || 60), time: game.time + 1 / 30, events: [] }), 1 / 30);
        if (last < 0) renderer.enter(game);
        last = at;
      }
      while (!strike && window.bolt(game.time, stage)) renderer.draw(Object.assign(game, { time: game.time + 1 / 30, events: [] }), 1 / 30);
      if (strike) { while (!window.bolt(game.time, stage)) game.time += 1 / 60; game.time += strike; renderer.draw(Object.assign(game, { events: [] }), 0); }
      const cut = document.createElement('canvas'), gl = renderer.gpu.gl, w = 270, h = 450, m = (renderer.scene.w - w) / 2, pixels = new Uint8Array(w * h * 4);
      cut.width = w; cut.height = h;
      renderer.gpu.into(renderer.scene);
      gl.readPixels(m, m, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      cut.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer).map((v, i) => i % 4 === 3 ? 255 : v), w, h), 0, 0);
      return cut.toDataURL('image/png').slice(22);
    };
    window.bolt = (await import('/src/timeline.js')).lightningAt;
  }, { stage: Number(stage), craft: option('craft', 0) });
  for (let y = from; y <= to; y += step) {
    const data = await page.evaluate(([y, s]) => window.shoot(y, s), [y, option('strike', 0)]);
    await writeFile(join(out, `s${stage}-${String(y).padStart(4, '0')}.png`), Buffer.from(data, 'base64'));
  }
} finally {
  await browser.close();
  server.kill();
}
