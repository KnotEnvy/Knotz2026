import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { inspectAtlas } from '../art/tools/atlas.mjs';
import { runtimeFiles, listFiles } from './runtime.mjs';

const projectRoot = resolve(import.meta.dirname, '..');
const distRoot = resolve(projectRoot, 'dist');
if (dirname(distRoot) !== projectRoot || distRoot === projectRoot) {
  throw new Error('Refusing to build outside the project dist directory.');
}

const sources = await runtimeFiles();
const { pending, stale, missing } = await inspectAtlas();
if (missing.length) throw new Error('Missing sprites: ' + missing.join(', ') + '. Draw them and run npm run art.');
if (stale) throw new Error('assets/atlas does not match the .aseprite sources. Run npm run art.');
if (pending.length) console.warn(pending.length + ' sprites still use stand-ins or placeholders: ' + pending.join(', '));

function stripMarkedBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0 || source.indexOf(startMarker, start + startMarker.length) >= 0) {
    throw new Error('Expected one complete ' + label + ' block.');
  }
  return source.slice(0, start) + source.slice(end + endMarker.length);
}

const main = stripMarkedBlock(sources.get('src/main.js'), '// DEV REVIEW HOOKS BEGIN', '// DEV REVIEW HOOKS END', 'review hooks');
if (/__\w+|DEV REVIEW HOOKS/.test(main)) throw new Error('Development hooks remain in the public entry.');
sources.set('src/main.js', main);

await rm(distRoot, { recursive: true, force: true });
for (const [file, contents] of sources) {
  const destination = join(distRoot, file);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, contents);
}
const actual = await listFiles(distRoot);
const expected = [...sources.keys()].sort();
if (actual.length !== expected.length || actual.some((file, index) => file !== expected[index])) {
  throw new Error('Unexpected files in dist: ' + actual.join(', '));
}
console.log('Built ' + actual.length + ' runtime files in ' + relative(projectRoot, distRoot) + '.');
