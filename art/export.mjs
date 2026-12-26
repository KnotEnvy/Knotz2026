import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { encodePng } from './tools/png.mjs';
import { choose } from '../src/gfx/core/atlas.js';
import '../src/gfx/renderer.js';

const root = resolve(import.meta.dirname, '..');
const art = join(root, 'art');
const out = join(root, 'assets/atlas');
const PAGE = 1024;
const SHORE_RANGE = 48;
const GROUPS = ['aircraft', 'enemies', 'bosses', 'world', 'fx', 'ui', 'dev'];
const aseprite = process.env.ASEPRITE || 'aseprite';

async function findSources() {
  const found = [];
  for (const group of GROUPS) {
    const walk = async directory => {
      if (!existsSync(directory)) return;
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await walk(path);
        else if (/\.(aseprite|ase)$/.test(entry.name)) {
          found.push({ path, name: relative(art, path).replaceAll('\\', '/').replace(/\.\w+$/, '') });
        }
      }
    };
    await walk(join(art, group));
  }
  return found.sort((a, b) => (a.name < b.name ? -1 : 1));
}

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
  const pad = depth ? 0 : SHORE_RANGE, w = land.w + pad * 2, h = land.h + pad * 2;
  const solid = new Uint8Array(w * h), data = Buffer.alloc(w * h * 4);
  const dry = j => land.data[j + 3] > 127 && (!depth || !depth.data[j + 3] || depth.data[j] >= 250);
  for (let y = 0; y < land.h; y++) for (let x = 0; x < land.w; x++) solid[(y + pad) * w + x + pad] = dry((y * land.w + x) * 4) ? 1 : 0;
  const shore = distances(solid, w, h);
  for (let i = 0; i < w * h; i++) {
    const range = Math.min(255, Math.round(shore[i] / SHORE_RANGE * 255));
    const deep = solid[i] ? 0 : !depth ? range : depth.data[i * 4 + 3] ? 255 - depth.data[i * 4] : 255;
    if (deep < 255 || range < 255) data.set([deep, range, 255, 255], i * 4);
  }
  return { w, h, data, padX: pad, padY: pad };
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

class Packer {
  constructor() { this.pages = []; this.known = new Map(); }
  add(image) {
    const key = image.w + 'x' + image.h + createHash('sha1').update(image.data).digest('hex');
    if (!this.known.has(key)) this.known.set(key, { image, page: 0, x: 0, y: 0 });
    return this.known.get(key);
  }
  pack() {
    const items = [...this.known.values()].sort((a, b) => b.image.h - a.image.h || b.image.w - a.image.w);
    for (const item of items) {
      const { w, h, data } = item.image;
      if (w > PAGE || h > PAGE) throw new Error('Frame of ' + w + 'x' + h + ' does not fit a ' + PAGE + ' page');
      let spot = null;
      for (let p = 0; !spot; p++) {
        const page = this.pages[p] ||= { shelves: [], top: 0, data: Buffer.alloc(PAGE * PAGE * 4) };
        const shelf = page.shelves.find(s => h <= s.h && s.x + w <= PAGE && h > s.h * .6) ||
          (page.top + h <= PAGE ? null : page.shelves.find(s => h <= s.h && s.x + w <= PAGE));
        if (shelf) { spot = { p, x: shelf.x, y: shelf.y }; shelf.x += w; }
        else if (page.top + h <= PAGE) {
          page.shelves.push({ x: w, y: page.top, h });
          spot = { p, x: 0, y: page.top };
          page.top += h;
        }
      }
      Object.assign(item, { page: spot.p, x: spot.x, y: spot.y });
      for (let y = 0; y < h; y++) data.copy(this.pages[spot.p].data, ((spot.y + y) * PAGE + spot.x) * 4, y * w * 4, (y + 1) * w * 4);
    }
    return this.pages;
  }
}

const found = await findSources(), { used, missing } = choose(new Set(found.map(s => s.name)));
const sources = found.filter(s => used.has(s.name)), idle = found.filter(s => !used.has(s.name) && !s.name.startsWith('dev/'));
if (missing.length) throw new Error('The code asks for art that has no source: ' + missing.join(', '));
const scratch = await mkdtemp(join(tmpdir(), 'storm-atlas-export-'));
try {
  await writeFile(join(scratch, 'job.json'), JSON.stringify({ out: scratch, sources }));
  execFileSync(aseprite, ['--batch', '--script-param', 'job=' + join(scratch, 'job.json'), '--script', join(art, 'tools/dump.lua')], { stdio: 'inherit' });
  if (!existsSync(join(scratch, 'result.json'))) throw new Error('Aseprite wrote no result; run it by hand to see why');
  const results = JSON.parse(await readFile(join(scratch, 'result.json'), 'utf8'));
  const packer = new Packer(), sprites = {}, problems = [];
  for (const [index, info] of results.entries()) {
    if (info.error) { problems.push(info.name + ': ' + info.error); continue; }
    const read = async (layer, frame) => ({ w: info.w, h: info.h, padX: 0, padY: 0,
      data: await readFile(join(scratch, index + '-' + layer + '-' + frame + '.raw')) });
    const extra = Object.values(info.layers || {}), points = info.sliced ? await readSlices(sources[index].path, info, scratch) : {}, frames = [], channels = {};
    const place = (list, frame, image) => {
      const cut = image && trim(image);
      list[frame] = cut ? { item: packer.add(cut), ox: cut.ox, oy: cut.oy } : null;
    };
    for (let f = 0; f < info.durations.length; f++) {
      const color = await read('color', f);
      place(frames, f, color);
      for (const layer of ['glow', 'waterline']) if (extra.includes(layer)) place(channels[layer] ||= [], f, await read(layer, f));
      if (extra.includes('waterline')) {
        const mask = await read('waterline', f);
        let hull = 0, under = 0;
        for (let i = 3; i < mask.data.length; i += 4) { if (color.data[i]) hull++; if (mask.data[i]) under++; }
        if (under > hull * .7) problems.push(info.name + ': waterline covers most of the hull; it should be only the part at or under the sea');
      }
      if (extra.includes('seabed')) place(channels.bed ||= [], f, await read('seabed', f));
      if (info.name.startsWith('world/') || extra.includes('depth')) place(channels.terrain ||= [], f, terrain(color, extra.includes('depth') && await read('depth', f)));
    }
    const pivot = points.pivot?.[0] || [info.w >> 1, info.h >> 1];
    sprites[info.name] = { w: info.w, h: info.h, pivot, ms: info.durations, frames, ...channels };
    const tags = Object.values(info.tags || {});
    if (tags.length) sprites[info.name].tags = Object.fromEntries(tags.map(t => [t.name, [t.from, t.to]]));
    delete points.pivot;
    if (Object.keys(points).length) sprites[info.name].points = points;
  }
  if (problems.length) throw new Error('Art problems:\n  ' + problems.join('\n  '));
  const pages = packer.pack();
  const flat = list => list.map(f => f ? [f.item.page, f.item.x, f.item.y, f.item.image.w, f.item.image.h, f.ox, f.oy] : 0);
  for (const s of Object.values(sprites)) for (const key of ['frames', 'glow', 'waterline', 'terrain', 'bed']) if (s[key]) s[key] = flat(s[key]);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const [i, page] of pages.entries()) await writeFile(join(out, 'page-' + i + '.png'), encodePng(PAGE, PAGE, page.data));
  const body = Object.entries(sprites).map(([name, s]) => '  ' + JSON.stringify(name) + ': ' + JSON.stringify(s)).join(',\n');
  await writeFile(join(out, 'atlas.json'), '{\n"size": ' + PAGE + ',\n"pages": ' + JSON.stringify(pages.map((_, i) => 'page-' + i + '.png')) + ',\n"sprites": {\n' + body + '\n}\n}\n');
  console.log('Packed ' + Object.keys(sprites).length + ' sprites, ' + packer.known.size + ' unique frames, ' + pages.length + ' pages into ' + relative(root, out));
  if (idle.length) console.log('Drawn but not asked for by any module: ' + idle.map(s => s.name).join(', '));
} finally {
  await rm(scratch, { recursive: true, force: true });
}
