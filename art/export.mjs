import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative as within, resolve } from 'node:path';
import { chooseSources, digest } from './tools/atlas.mjs';
import { outline, relief, shores } from './tools/derive.mjs';
import { grouping, UNITS } from './tools/groups.mjs';
import { Packer } from './tools/pack.mjs';
import { encodePng } from './tools/png.mjs';

const root = resolve(import.meta.dirname, '..');
const art = join(root, 'art');
const out = join(root, 'assets/atlas');
const SHORE_RANGE = 48;
const aseprite = process.env.ASEPRITE || 'aseprite';

function trim(image) {
  const { w, h, data } = image;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!data[(y * w + x) * 4 + 3]) continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  const tw = x1 - x0 + 1, th = y1 - y0 + 1, cut = Buffer.alloc(tw * th * 4);
  for (let y = 0; y < th; y++) data.copy(cut, y * tw * 4, ((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + tw) * 4);
  return { w: tw, h: th, data: cut, ox: x0 - image.padX, oy: y0 - image.padY };
}

function distances(solid, w, h) {
  const far = 1e6, column = new Float64Array(w * h), result = new Float32Array(w * h);
  for (let x = 0; x < w; x++) {
    let d = far;
    for (let y = 0; y < h; y++) column[y * w + x] = d = solid[y * w + x] ? 0 : d + 1;
    d = far;
    for (let y = h - 1; y >= 0; y--) { d = solid[y * w + x] ? 0 : d + 1; if (d < column[y * w + x]) column[y * w + x] = d; }
  }
  const reach = SHORE_RANGE + 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = far;
    for (let k = Math.max(0, x - reach); k <= Math.min(w - 1, x + reach); k++) {
      const v = column[y * w + k];
      best = Math.min(best, v * v + (k - x) * (k - x));
    }
    result[y * w + x] = Math.sqrt(best);
  }
  return result;
}

function terrain(land, depth) {
  const { w, h } = land, solid = new Uint8Array(w * h), data = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) solid[i] = land.data[i * 4 + 3] > 127 && (!depth.data[i * 4 + 3] || depth.data[i * 4] >= 250) ? 1 : 0;
  const shore = distances(solid, w, h);
  for (let i = 0; i < w * h; i++) {
    const range = Math.min(255, Math.round(shore[i] / SHORE_RANGE * 255));
    const deep = solid[i] ? 0 : depth.data[i * 4 + 3] ? 255 - depth.data[i * 4] : 255;
    if (deep < 255 || range < 255) data.set([deep, range, 255, 255], i * 4);
  }
  return { w, h, data, padX: 0, padY: 0 };
}

async function readSlices(path, info, scratch) {
  const data = join(scratch, 'slices.json');
  execFileSync(aseprite, ['--batch', '--list-slices', '--format', 'json-array', '--data', data, path], { stdio: ['ignore', 'ignore', 'inherit'] });
  const points = {};
  for (const { name, keys } of JSON.parse(await readFile(data, 'utf8')).meta.slices) {
    const spot = ({ bounds: b, pivot: p }) => [Math.floor(b.x + (p ? p.x : b.w / 2)), Math.floor(b.y + (p ? p.y : b.h / 2))];
    const each = info.durations.map((_, f) => spot(keys.filter(k => k.frame <= f).at(-1) || keys[0]));
    points[name] = each.every(q => q[0] === each[0][0] && q[1] === each[0][1]) ? [each[0]] : each;
  }
  return points;
}

const { sources, layouts, idle, missing } = await chooseSources();
if (missing.length) throw new Error('The code asks for art that has no source: ' + missing.join(', '));
const scratch = await mkdtemp(join(tmpdir(), 'storm-atlas-export-'));
try {
  await writeFile(join(scratch, 'job.json'), JSON.stringify({ out: scratch, sources }));
  execFileSync(aseprite, ['--batch', '--script-param', 'job=' + join(scratch, 'job.json'), '--script', join(art, 'tools/dump.lua')], { stdio: 'inherit' });
  if (!existsSync(join(scratch, 'result.json'))) throw new Error('Aseprite wrote no result; run it by hand to see why');
  const results = JSON.parse(await readFile(join(scratch, 'result.json'), 'utf8'));
  const packers = new Map(), groupOf = grouping(layouts), coasts = {}, reliefs = {}, sprites = {}, problems = [];
  for (const [index, info] of results.entries()) {
    if (info.error) { problems.push(info.name + ': ' + info.error); continue; }
    const read = async (layer, frame) => ({ w: info.w, h: info.h, padX: 0, padY: 0,
      data: await readFile(join(scratch, index + '-' + layer + '-' + frame + '.raw')) });
    const extra = Object.values(info.layers || {}), points = info.sliced ? await readSlices(sources[index].path, info, scratch) : {}, frames = [], channels = {};
    const group = groupOf(info.name), packer = packers.get(group) || packers.set(group, new Packer(group)).get(group), pivot = points.pivot?.[0] || [info.w >> 1, info.h >> 1];
    let wake = null, first = null;
    const place = (list, frame, image) => {
      const cut = image && trim(image);
      list[frame] = cut ? { item: packer.add(cut), ox: cut.ox, oy: cut.oy } : null;
      return cut;
    };
    for (let f = 0; f < info.durations.length; f++) {
      const color = await read('color', f);
      if (extra.includes('height')) { if (!f) (reliefs[group] ||= []).push({ name: info.name, image: relief(color, await read('height', 0)) }); continue; }
      place(frames, f, color);
      if (extra.includes('glow')) place(channels.glow ||= [], f, await read('glow', f));
      if (extra.includes('waterline')) {
        const mask = await read('waterline', f), cut = place(channels.waterline ||= [], f, mask);
        if (!f && cut) wake = outline(cut, pivot);
        let hull = 0, under = 0;
        for (let i = 3; i < mask.data.length; i += 4) { if (color.data[i]) hull++; if (mask.data[i]) under++; }
        if (under > hull * .7) problems.push(info.name + ': waterline covers most of the hull; it should be only the part at or under the sea');
      }
      if (extra.includes('seabed')) place(channels.bed ||= [], f, await read('seabed', f));
      if (extra.includes('depth')) { const cut = place(channels.terrain ||= [], f, terrain(color, await read('depth', f))); if (!f) first = cut; }
      if (extra.includes('chart')) { const cut = place(channels.terrain ||= [], f, await read('chart', f)); if (!f) first = cut; }
    }
    const coast = first && shores(first, pivot);
    if (coast) (coasts[group] ||= {})[info.name] = coast;
    sprites[info.name] = { group, w: info.w, h: info.h, pivot, ms: info.durations, frames, ...channels, ...(wake && { outline: wake }) };
    const tags = Object.values(info.tags || {});
    if (tags.length) sprites[info.name].tags = Object.fromEntries(tags.map(t => [t.name, [t.from, t.to]]));
    delete points.pivot;
    if (Object.keys(points).length) sprites[info.name].points = points;
  }
  if (problems.length) throw new Error('Art problems:\n  ' + problems.join('\n  '));
  const groups = {}, files = [], keep = (name, body) => { files.push([name, body]); return name; }, line = [];
  let number = 0, size = 0;
  for (const [name, unit] of Object.entries(UNITS)) {
    const packer = packers.get(name), { w, h, pages } = packer?.known.size ? packer.pack() : { w: 1, h: 1, pages: [] };
    groups[name] = { unit, w, h, pages: pages.map(page => keep('page-' + number++ + '.png', encodePng(w, h, page))) };
    if (reliefs[name]) groups[name].reliefs = Object.fromEntries(reliefs[name].map(({ name: sprite, image }) => [sprite, keep('relief-' + sprite.split('/')[1] + '.png', encodePng(image.w, image.h, image.data))]));
    if (coasts[name]) groups[name].coast = keep('coast-' + name + '.json', JSON.stringify(coasts[name]) + '\n');
    const area = (w * h * pages.length + (reliefs[name] || []).reduce((n, r) => n + r.image.w * r.image.h, 0)) * 4 / 1048576;
    size += area;
    line.push(name + ' ' + pages.length + ' x ' + h + ' (' + area.toFixed(1) + ' MB)');
  }
  const flat = list => list.map(f => f ? [f.item.page, f.item.x, f.item.y, f.item.image.w, f.item.image.h, f.ox, f.oy] : 0);
  for (const s of Object.values(sprites)) for (const key of ['frames', 'glow', 'waterline', 'terrain', 'bed']) if (s[key]) s[key] = flat(s[key]);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const [name, body] of files) await writeFile(join(out, name), body);
  const body = Object.entries(sprites).map(([name, s]) => '  ' + JSON.stringify(name) + ': ' + JSON.stringify(s)).join(',\n');
  await writeFile(join(out, 'atlas.json'), '{\n"sources": ' + JSON.stringify(await digest({ sources, layouts })) + ',\n"layouts": ' + JSON.stringify(Object.fromEntries(layouts.map(l => [l.name, l.plan]))) + ',\n"groups": ' + JSON.stringify(groups) + ',\n"sprites": {\n' + body + '\n}\n}\n');
  console.log('Packed ' + Object.keys(sprites).length + ' sprites into ' + files.length + ' files, ' + size.toFixed(1) + ' MB unpacked, in ' + within(root, out) + ':\n  ' + line.join(', '));
  if (idle.length) console.log('Drawn but not asked for by any module: ' + idle.map(s => s.name).join(', '));
} finally {
  await rm(scratch, { recursive: true, force: true });
}
