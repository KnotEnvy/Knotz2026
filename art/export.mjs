import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { withSheets } from './tools/aseprite.mjs';
import { chooseSources, digest } from './tools/atlas.mjs';
import { outline, relief, shores, terrain } from './tools/derive.mjs';
import { grouping, UNITS } from './tools/groups.mjs';
import { trim } from './tools/images.mjs';
import { INTERFACE_ART } from './tools/interface.mjs';
import { Packer } from './tools/pack.mjs';
import { encodePng } from './tools/png.mjs';

const root = resolve(import.meta.dirname, '..'), out = join(root, 'assets/atlas');
const FOR_THE_TOOLS = new Set(['advance', 'body']);
const PLACED = ['frames', 'glow', 'waterline', 'terrain', 'bed'];

const { sources, layouts, idle, missing } = await chooseSources();
if (missing.length) throw new Error('The code asks for art that has no source: ' + missing.join(', '));

const groupOf = grouping(layouts), packers = new Map(Object.keys(UNITS).map(name => [name, new Packer(name)]));
const coasts = {}, reliefs = {}, sprites = {};

async function pointsOf(sheet) {
  const points = {};
  if (!sheet.sliced) return points;
  for (const { name, keys } of await sheet.slices()) {
    if (FOR_THE_TOOLS.has(name)) continue;
    const spot = ({ bounds: b, pivot: p }) => [Math.floor(b.x + (p ? p.x : b.w / 2)), Math.floor(b.y + (p ? p.y : b.h / 2))];
    const each = sheet.durations.map((_, frame) => spot(keys.filter(k => k.frame <= frame).at(-1) || keys[0]));
    const still = each.every(([x, y]) => x === each[0][0] && y === each[0][1]);
    points[name] = still ? [each[0]] : each;
  }
  return points;
}

function checkWaterline(name, color, mask) {
  let hull = 0, under = 0;
  for (let i = 3; i < mask.data.length; i += 4) {
    if (color.data[i]) hull++;
    if (mask.data[i]) under++;
  }
  if (under > hull * 0.7) throw new Error(name + ': waterline covers most of the hull; it should be only the part at or under the sea');
}

async function gather(sheet) {
  const { name, w, h, durations, layers } = sheet, group = groupOf(name), packer = packers.get(group),
    has = layer => layers.includes(layer);
  if (has('height')) (reliefs[group] ||= []).push({ name, image: relief(await sheet.read(0), await sheet.read(0, 'height')) });
  const { pivot: [pivot] = [[w >> 1, h >> 1]], ...points } = await pointsOf(sheet), frames = [], channels = {};
  let wake = null, ground = null;
  const place = (list, image) => {
    const cut = trim(image);
    list.push(cut ? { item: packer.add(cut), ox: cut.ox, oy: cut.oy } : null);
    return cut;
  };
  for (let f = 0; f < durations.length && !has('height'); f++) {
    const color = await sheet.read(f);
    place(frames, color);
    if (has('glow')) place((channels.glow ||= []), await sheet.read(f, 'glow'));
    if (has('waterline')) {
      const mask = await sheet.read(f, 'waterline'), cut = place((channels.waterline ||= []), mask);
      if (!f && cut) wake = outline(cut, pivot);
      checkWaterline(name, color, mask);
    }
    if (has('seabed')) place((channels.bed ||= []), await sheet.read(f, 'seabed'));
    if (has('depth') || has('chart')) {
      const cut = place((channels.terrain ||= []), has('depth') ? terrain(color, await sheet.read(f, 'depth')) : await sheet.read(f, 'chart'));
      if (!f) ground = cut;
    }
  }
  const coast = ground && shores(ground, pivot);
  if (coast) (coasts[group] ||= {})[name] = coast;
  sprites[name] = {
    group,
    w,
    h,
    pivot,
    ms: durations,
    frames,
    ...channels,
    ...(wake && { outline: wake }),
    ...(sheet.tags.length && { tags: Object.fromEntries(sheet.tags.map(t => [t.name, [t.from, t.to]])) }),
    ...(Object.keys(points).length && { points }),
  };
}

const files = [], groups = {}, report = [];
let pageNumber = 0, total = 0;
function keep(name, body) {
  files.push([name, body]);
  return name;
}

function pack(name) {
  const packer = packers.get(name), { w, h, pages } = packer.known.size ? packer.pack() : { w: 1, h: 1, pages: [] };
  const group = (groups[name] = { unit: UNITS[name], w, h, pages: pages.map(page => keep('page-' + pageNumber++ + '.png', encodePng(w, h, page))) });
  if (reliefs[name])
    group.reliefs = Object.fromEntries(
      reliefs[name].map(({ name: sprite, image }) => [
        sprite,
        keep('relief-' + sprite.split('/')[1] + '.png', encodePng(image.w, image.h, image.data, { raw: true })),
      ]),
    );
  if (coasts[name]) group.coast = keep('coast-' + name + '.json', JSON.stringify(coasts[name]) + '\n');
  const pixels = w * h * pages.length + (reliefs[name] || []).reduce((n, { image }) => n + image.w * image.h, 0),
    size = (pixels * 4) / 1048576;
  total += size;
  report.push(`${name} ${pages.length} x ${h} (${size.toFixed(1)} MB)`);
}

async function describe() {
  const flat = list => list.map(f => (f ? [f.item.page, f.item.x, f.item.y, f.item.image.w, f.item.image.h, f.ox, f.oy] : 0));
  for (const sprite of Object.values(sprites)) for (const key of PLACED) if (sprite[key]) sprite[key] = flat(sprite[key]);
  const plans = Object.fromEntries(layouts.map(l => [l.name, l.plan]));
  const lines = Object.entries(sprites).map(([name, sprite]) => '  ' + JSON.stringify(name) + ': ' + JSON.stringify(sprite));
  return `{
"sources": ${JSON.stringify(await digest({ sources, layouts }))},
"layouts": ${JSON.stringify(plans)},
"groups": ${JSON.stringify(groups)},
"sprites": {
${lines.join(',\n')}
}
}
`;
}

await withSheets(sources, async sheets => {
  for (const sheet of sheets) await gather(sheet);
});
Object.keys(UNITS).forEach(pack);
const atlas = await describe();
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const [name, body] of files) await writeFile(join(out, name), body);
await writeFile(join(out, 'atlas.json'), atlas);

console.log(
  `Packed ${Object.keys(sprites).length} sprites into ${files.length} files, ${total.toFixed(1)} MB unpacked, in ${relative(root, out)}:\n  ${report.join(', ')}`,
);
const interfaceArt = new Set(INTERFACE_ART.map(name => name.split('#')[0])),
  unused = idle.map(s => s.name).filter(name => !interfaceArt.has(name));
if (unused.length) console.log('Drawn but not asked for by any module: ' + unused.join(', '));
