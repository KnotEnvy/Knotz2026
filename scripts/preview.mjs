import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const distRoot = resolve(import.meta.dirname, '..', 'dist');
const port = Number(process.env.PORT || 4173);
const basePath = process.env.BASE_PATH || '/';
if (!/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(basePath) || basePath.includes('/../') || basePath.includes('/./')) {
  throw new Error('BASE_PATH must be an absolute directory path, such as /Knotz2026/.');
}
const publicFiles = new Set([
  'index.html',
  'style.css',
  'src/main.js',
  'src/game.js',
  'src/sim/constants.js',
  'src/sim/core.js',
  'src/sim/player.js',
  'src/sim/arsenal.js',
  'src/sim/pickups.js',
  'src/sim/projectiles.js',
  'src/sim/hazards.js',
  'src/sim/collisions.js',
  'src/sim/kills.js',
  'src/sim/enemies.js',
  'src/sim/threat.js',
  'src/sim/stages.js',
  'src/sim/act-one.js',
  'src/sim/sector4.js',
  'src/sim/sector5.js',
  'src/sim/sector6.js',
  'src/sim/bosses/frame.js',
  'src/sim/bosses/vesper.js',
  'src/sim/bosses/aurelia.js',
  'src/sim/bosses/crown.js',
  'src/sim/bosses/leviathan.js',
  'src/sim/bosses/halcyon.js',
  'src/sim/bosses/sovereign.js',
  'src/render.js',
  'src/ui.js',
  'src/audio.js',
  'src/background.js',
  'src/art.js',
  'src/settings.js',
  'src/progress.js',
  'src/ships.js',
  'src/timeline.js',
  'src/frontend.js',
  'src/pause.js',
  'src/sequences.js',
  'src/cinema.js',
  'src/ambience.js',
  'src/audio/manifest.js',
  'src/audio/bank.js',
  'src/audio/mixer.js',
  'src/audio/cues.js',
  'src/audio/voices.js',
  'src/audio/events.js',
  'src/audio/score.js',
  'src/audio/scape.js',
  'assets/audio/music-title-air.mp3',
  'assets/audio/music-title-pulse.mp3',
  'assets/audio/music-sector1-base.mp3',
  'assets/audio/music-sector1-drive.mp3',
  'assets/audio/music-sector1-lead.mp3',
  'assets/audio/music-vesper.mp3',
  'assets/audio/music-warning.mp3',
  'assets/audio/music-clear.mp3',
  'assets/audio/music-victory.mp3',
  'assets/audio/music-gameover.mp3',
  'assets/audio/music-phase.mp3',
  'assets/audio/sfx-ui.mp3',
  'assets/audio/sfx-ui-wide.mp3',
  'assets/audio/sfx-combat.mp3',
  'assets/audio/sfx-wide.mp3',
  'assets/audio/amb-reef.mp3',
  'assets/audio/amb-engine.mp3',
  'css/ambience.css',
  'css/title.css',
  'css/pause.css',
  'css/end.css',
  'assets/aircraft-atlas.webp',
  'assets/pacific-coast.webp',
  'assets/storm-harbor.webp',
  'assets/crown-abyss.webp',
  'assets/enemy-atlas.webp',
  'assets/act2-s4-fleet.webp',
  'assets/act2-leviathan.webp',
  'assets/act2-s5-skyforge.webp',
  'assets/act2-halcyon.webp',
  'assets/act2-s6-meridian.webp',
  'assets/act2-sovereign.webp',
  'assets/brand/icon.svg',
  'assets/brand/icon-192.png',
  'assets/brand/apple-touch-icon.png',
  'assets/brand/og-image.png',
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
};

await access(join(distRoot, 'index.html')).catch(() => {
  throw new Error('dist/index.html is missing. Run npm run build first.');
});

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    if (basePath !== '/' && pathname === basePath.slice(0, -1)) {
      res.writeHead(301, { location: basePath + url.search });
      res.end();
      return;
    }
    if (!pathname.startsWith(basePath)) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const requested = pathname.slice(basePath.length) || 'index.html';
    if (requested.includes('\\') || requested.includes('\0') || !publicFiles.has(requested)) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const body = await readFile(join(distRoot, requested));
    res.writeHead(200, {
      'content-type': types[extname(requested)] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Static build preview at http://127.0.0.1:' + port + basePath));
