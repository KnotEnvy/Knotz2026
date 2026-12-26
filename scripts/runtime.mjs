import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';

export const root = join(import.meta.dirname, '..');
const TEXT = /\.(html|js|css|json|svg)$/;

function resolveRef(ref, from) {
  const cleaned = decodeURIComponent(ref.split(/[?#]/, 1)[0]);
  if (cleaned.startsWith('/') || cleaned.includes('\\') || /^[a-z][a-z0-9+.-]*:/i.test(cleaned))
    throw new Error('Runtime references must be relative for GitHub Pages: ' + from + ' -> ' + ref);
  const path = posix.normalize(posix.join(posix.dirname(from), cleaned));
  if (path === '..' || path.startsWith('../')) throw new Error('Runtime reference leaves the project: ' + from + ' -> ' + ref);
  return path;
}

function references(file, text) {
  const found = [],
    add = (pattern, group = 1) => {
      for (const m of text.matchAll(pattern)) found.push(resolveRef(m[group], file));
    };
  if (file.endsWith('.html')) {
    for (const m of text.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi))
      if (!/^(?:data:|#|https?:)/i.test(m[1])) found.push(resolveRef(m[1], file));
    for (const m of text.matchAll(/content="https?:\/\/[^"]*?\/(assets\/[^"]+)"/g)) found.push(m[1]);
  }
  if (file.endsWith('.css'))
    for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) if (!/^(?:data:|#)/i.test(m[1])) found.push(resolveRef(m[1].trim(), file));
  if (file.endsWith('.js')) {
    if (/\bimport\s*\(/.test(text)) throw new Error('Dynamic imports are not followed by the build: ' + file);
    for (const m of text.matchAll(/^\s*(?:import|export)\b[^'"\n]*?(?:from\s*)?['"]([^'"\n]+)['"]\s*;?/gm)) {
      if (!/^\s*import|from\s*['"]/.test(m[0])) continue;
      if (!m[1].startsWith('.')) throw new Error('Non-local runtime import in ' + file + ': ' + m[1]);
      found.push(resolveRef(m[1], file));
    }
    add(/new URL\(\s*['"`]([^'"`$]+)['"`]\s*,\s*import\.meta\.url/g);
    for (const m of text.matchAll(/['"`](?:\.{1,2}\/)*(assets\/[\w./-]+\.\w+)['"`]/g)) found.push(m[1]);
  }
  if (file.endsWith('audio/manifest.js'))
    for (const name of Object.keys(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).files))
      found.push('assets/audio/' + name + '.mp3');
  if (file.endsWith('atlas.json'))
    for (const { pages, reliefs, coast } of Object.values(JSON.parse(text).groups))
      for (const name of [...pages, ...Object.values(reliefs || {}), ...(coast ? [coast] : [])]) found.push(resolveRef(name, file));
  return found;
}

export async function runtimeFiles(entry = 'index.html') {
  const files = new Map(), queue = [entry];
  while (queue.length) {
    let file = queue.pop();
    if (file.endsWith('/')) file += 'atlas.json';
    if (files.has(file)) continue;
    const contents = await readFile(join(root, file), TEXT.test(file) ? 'utf8' : undefined).catch(() => {
      throw new Error('Missing runtime file: ' + file);
    });
    files.set(file, contents);
    if (typeof contents === 'string') queue.push(...references(file, contents));
  }
  return new Map([...files].sort(([a], [b]) => (a < b ? -1 : 1)));
}

export async function listFiles(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isDirectory()) result.push(...(await listFiles(join(directory, entry.name), path)));
    else if (entry.isFile()) result.push(path);
    else throw new Error('Unexpected non-file: ' + path);
  }
  return result.sort();
}
