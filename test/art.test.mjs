import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { chooseSources } from '../art/tools/atlas.mjs';
import { INTERFACE_ART } from '../art/tools/interface.mjs';
import { FACES } from '../src/gfx/core/faces.js';
import { states } from '../src/gfx/sea/states.js';

const folder = new URL('../art/palettes/', import.meta.url), ramps = [];
for (const file of (await readdir(folder)).filter(name => name.endsWith('.gpl')).sort()) {
  const own = new Map();
  for (const line of (await readFile(new URL(file, folder), 'utf8')).split('\n')) {
    const [, r, g, b, name, step] = line.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\t(.+) (\d+)$/) || [];
    if (!name) continue;
    if (!own.has(name)) own.set(name, []);
    assert.equal(Number(step), own.get(name).length, file + ': ' + name + ' ' + step + ' is out of order');
    own.get(name).push('#' + [r, g, b].map(v => Number(v).toString(16).padStart(2, '0')).join(''));
  }
  for (const [name, colours] of own) ramps.push({ file, name, colours });
}

test('a colour ramp has one name and one meaning in every palette', () => {
  assert.ok(ramps.length > 60);
  for (const { file, name } of ramps)
    assert.deepEqual(ramps.filter(r => r.name === name).map(r => r.file), [file], 'the ramp "' + name + '" is in two palettes');
});

test('the drawn seas keep to the palettes', () => {
  const known = new Set(ramps.flatMap(r => r.colours));
  for (const [name, { drawn, ramp }] of Object.entries(states)) if (drawn) for (const colour of ramp) assert.ok(known.has(colour), name + ' ' + colour);
});

test('the game asks for every Aseprite source, and every picture it asks for has one', async () => {
  const { idle, missing } = await chooseSources(), shown = new Set(INTERFACE_ART.map(name => name.split('#')[0]));
  assert.deepEqual(missing, []);
  assert.deepEqual(idle.map(s => s.name).filter(name => !shown.has(name)), []);
  const sources = new Set((await readdir(new URL('..', folder), { recursive: true })).map(f => f.replaceAll('\\', '/')));
  for (const name of shown) assert.ok(sources.has(name + '.aseprite'), name);
});

test('the measures of a face are those of its drawing', async () => {
  const char = glyph => String.fromCharCode(parseInt(glyph.slice(1), 16));
  const measures = JSON.parse(await readFile(new URL('../art/ui/fonts.json', import.meta.url), 'utf8'));
  const drawn = (await readdir(new URL('../art/ui/', import.meta.url))).filter(name => /^font_\w+\.aseprite$/.test(name)).map(name => name.slice(5, -9));
  assert.deepEqual(drawn.sort(), Object.keys(measures).sort());
  for (const [name, { cell, advance }] of Object.entries(measures)) {
    const file = await readFile(new URL('../art/ui/font_' + name + '.aseprite', import.meta.url));
    assert.deepEqual([file.readUInt16LE(8), file.readUInt16LE(10)], cell, name + ': cell');
    assert.equal(file.readUInt16LE(6), Object.keys(advance).length, name + ': glyphs');
    assert.deepEqual(
      Object.fromEntries(Object.entries(advance).filter(([glyph]) => char(glyph) in FACES[name].advance).map(([glyph, width]) => [char(glyph), width])),
      { ...FACES[name].advance },
      name + ': the widths in the game',
    );
  }
});
