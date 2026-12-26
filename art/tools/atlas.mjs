import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { arrange, choose, layoutNames } from '../../src/gfx/core/atlas.js';
import '../../src/gfx/renderer.js';
import '../../src/gfx/transitions.js';
import '../../src/gfx/backdrop.js';
import '../../src/gfx/ending.js';

const art = join(import.meta.dirname, '..');
const GROUPS = ['aircraft', 'enemies', 'bosses', 'world', 'fx', 'ui', 'title', 'dev'];

async function findSources() {
  const found = [], walk = async directory => {
    if (!existsSync(directory)) return;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (/\.aseprite$/.test(entry.name)) found.push({ path, name: relative(art, path).replaceAll('\\', '/').replace(/\.\w+$/, '') });
    }
  };
  for (const group of GROUPS) await walk(join(art, group));
  return found.sort((a, b) => (a.name < b.name ? -1 : 1));
}

async function readLayouts() {
  const layouts = [];
  for (const name of layoutNames()) {
    const path = join(art, name + '.json'), { pieces, life, loop, openings, soot, storms } = JSON.parse(await readFile(path, 'utf8')), plan = { loop, pieces, life, openings, soot, storms };
    arrange(name, plan);
    layouts.push({ name, path, plan });
  }
  return layouts;
}

export async function chooseSources() {
  const layouts = await readLayouts(), found = await findSources(), files = new Map(found.map(s => [s.name, s.path])), file = name => name.split('#')[0];
  const { used, missing, pending } = choose({ has: name => files.has(file(name)) }), touched = new Set([...used].map(file));
  const sources = [...used].sort().map(name => ({ name, path: files.get(file(name)), only: name.split('#')[1] }));
  return { layouts, sources, idle: found.filter(s => !touched.has(s.name) && !s.name.startsWith('dev/')), missing, pending };
}

export async function digest({ sources, layouts }) {
  const hash = createHash('sha1');
  for (const s of [...sources, ...layouts]) hash.update(s.name).update(await readFile(s.path));
  return hash.digest('hex');
}

export async function inspectAtlas() {
  const atlas = JSON.parse(await readFile(join(art, '../assets/atlas/atlas.json'), 'utf8')), chosen = await chooseSources();
  return { missing: chosen.missing, pending: chosen.pending, stale: atlas.sources !== await digest(chosen) };
}
