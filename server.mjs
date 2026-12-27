import { createServer } from 'node:http';
import { access, readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, process.argv[2] || '.');
const port = Number(process.env.PORT || 4173);
const base = process.env.BASE_PATH || '/';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
};

if (!base.startsWith('/') || !base.endsWith('/')) throw new Error('BASE_PATH must be a directory path, such as /Knotz2026/.');
await access(join(root, 'index.html')).catch(() => {
  throw new Error('No index.html in ' + root + '. Run npm run build first.');
});

createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!pathname.startsWith(base)) throw new Error('Outside BASE_PATH');
    const path = resolve(root, pathname.slice(base.length) || 'index.html');
    if (!path.startsWith(root + sep)) throw new Error('Outside the served folder');
    const body = await readFile(path);
    res.writeHead(200, {
      'content-type': types[extname(path)] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Serving ' + root + ' at http://127.0.0.1:' + port + base));
