import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { encodePng } from './tools/png.mjs';

const root = resolve(import.meta.dirname, '..'), art = join(root, 'art'), aseprite = process.env.ASEPRITE || 'aseprite';
const SCALE = 4, SHEET = 512;
const AIRCRAFT = { kestrel: 'title/hero_kestrel', manta: 'title/slot_manta', wraith: 'title/slot_wraith' };
const FLAGSHIPS = ['vesper', 'aurelia', 'crown', 'leviathan', 'halcyon', 'sovereign'];
const NINES = { key: ['ui/button', ['rest', 'focus', 'pressed']], tab: ['ui/tab', ['active', 'idle']], paper: ['ui/panel_paper'], chart: ['ui/panel_chart'],
  tag: ['ui/panel_tag'], track: ['ui/slider_track'] };
const TILES = { rule: ['ui/divider', ['pencil', 'double', 'route']], fill: ['ui/slider_fill'] };
const SPRITES = { badge: null, pip: ['ui/pip', ['full', 'empty']], ribbon: ['ui/ribbon', ['gold', 'teal', 'paper', 'hot']], knob: ['ui/slider_knob', ['rest', 'focus']],
  switch: ['ui/toggle', ['off', 'on', 'off_focus', 'on_focus']], stamp: ['ui/stamp', ['cleared', 'lost', 'new_record', 'paused']],
  grade: ['ui/stamp_grade', ['grade_s', 'grade_a', 'grade_b', 'grade_c', 'grade_d']], clip: ['ui/clip'], logo: ['ui/logo_compact', ['dark']] };
const TOUCH = { x: 8, y: 7, w: 13, h: 9, sink: 3 }, EMBLEM = [6, 5, 18, 14];

const scratch = await mkdtemp(join(tmpdir(), 'storm-atlas-interface-')), wanted = new Map();
const want = (name, only) => wanted.set(name + (only ? '#' + only : ''), { name: name + (only ? '#' + only : ''), path: join(art, name + '.aseprite'), only });
for (const [name] of [...Object.values(NINES), ...Object.values(TILES), ...Object.values(SPRITES).filter(Boolean)]) want(name);
for (const id of [...Object.keys(AIRCRAFT), ...FLAGSHIPS]) want('ui/badge_' + id);
for (const id of Object.keys(AIRCRAFT)) want('title/plate_' + id);
for (const name of Object.values(AIRCRAFT)) for (const layer of ['hull', 'glow']) want(name, layer);
for (const layer of ['sky', 'storm', 'rain', 'fleet', 'sea', 'scud', 'glow']) want('title/scene', layer);
for (const name of ['ui/hud_touch', 'ui/cursor', 'ui/badge_focus', 'ui/logo', 'ui/icon', 'ui/icon_small']) want(name);

const blank = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) });
function blit(to, from, x = 0, y = 0) {
  for (let v = Math.max(0, -y); v < from.h && v + y < to.h; v++) for (let u = Math.max(0, -x); u < from.w && u + x < to.w; u++) {
    const i = (v * from.w + u) * 4;
    if (from.data[i + 3]) from.data.copy(to.data, ((v + y) * to.w + u + x) * 4, i, i + 4);
  }
  return to;
}
const crop = (image, x, y, w, h) => blit(blank(w, h), image, -x, -y);
function box(images) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const { w, h, data } of images) for (let i = 0; i < w * h; i++) if (data[i * 4 + 3]) {
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
function grow(image, k) {
  const out = blank(image.w * k, image.h * k);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) image.data.copy(out.data, (y * out.w + x) * 4, (Math.floor(y / k) * image.w + Math.floor(x / k)) * 4, (Math.floor(y / k) * image.w + Math.floor(x / k)) * 4 + 4);
  return out;
}
function strip(frames) {
  const [x, y, w, h] = box(frames), out = blank(w * frames.length, h);
  frames.forEach((f, i) => blit(out, crop(f, x, y, w, h), i * w));
  return { ...out, frame: w, left: x, top: y };
}
function vector({ w, h, data }) {
  const paths = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
    const at = i => data.readUInt32BE((y * w + i) * 4), colour = at(x), from = x;
    while (x < w && at(x) === colour) x++;
    if (colour & 255) paths.set(colour, (paths.get(colour) || '') + `M${from} ${y}h${x - from}v1H${from}z`);
  }
  const body = [...paths].map(([c, d]) => `<path fill="#${(c >>> 8).toString(16).padStart(6, '0')}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>\n`;
}
const FOCUS = [
  '.........|.........',
  '.........|.........',
  '...................',
  '........ooo........',
  '-.|....o...o....|.-',
  '.-.|..o..+..o..|.-.',
  '..-.|.o.+++.o.|.-..',
  '.-.|..o..+..o..|.-.',
  '-.|....o...o....|.-',
  '........ooo........',
  '...................',
  '.........|.........',
  '.........|.........',
  '...................',
];
const FOCUS_INKS = { '|': 0xfffae6ff, '-': 0x749cacff, o: 0xbeeee0ff, '+': 0xf59668ff };
function drawn(rows) {
  const image = blank(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (FOCUS_INKS[ch]) dot(image, x, y, FOCUS_INKS[ch]); }));
  return image;
}
const MARK = 0x749cacff, SEA = 0xc6dedaff, RULE = 0xa2c4caff, RED = 0xd85440ff, PAPER = 0xeee2c4ff;
function dot(image, x, y, colour) { if (x >= 0 && y >= 0 && x < image.w && y < image.h) image.data.writeUInt32BE(colour, (y * image.w + x) * 4); }
function round(size, paint) {
  const image = blank(size, size), r = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const colour = paint(Math.hypot(x + .5 - r, y + .5 - r), x, y); if (colour) dot(image, x, y, colour); }
  return image;
}
function roundel(radius) {
  const size = radius * 2 + 1;
  return round(size, (d, x, y) => d > radius + .3 ? 0 : d > radius - .8 ? MARK : (x === radius && Math.abs(y - radius) < radius - 5) || (y === radius && Math.abs(x - radius) < radius - 5) ? RULE : SEA);
}
function tick(image) { for (const [x, y] of [[4, 6], [5, 7], [6, 6], [7, 5], [8, 4], [4, 7], [5, 8], [6, 7], [7, 6], [8, 5]]) dot(image, x, y, PAPER); return image; }
function faceless(image, sink) {
  const face = image.data.readUInt32BE(((TOUCH.y + sink) * image.w + TOUCH.x - 1) * 4);
  for (let y = 0; y < TOUCH.h; y++) for (let x = 0; x < TOUCH.w; x++) dot(image, TOUCH.x + x, TOUCH.y + sink + y, face);
  return image;
}
function cutout(image, face) {
  for (let i = 0; i < image.data.length; i += 4) if (image.data.readUInt32BE(i) === face) image.data.writeUInt32BE(0, i);
  return image;
}
const DRAWN = {
  roundel: () => roundel(72), 'roundel-small': () => roundel(50),
  'stop-done': () => tick(round(13, d => d < 6.2 ? RED : 0)),
  'stop-here': () => round(13, d => d < 1.8 || (d < 6.6 && d > 4.4) ? RED : 0),
  'stop-ahead': () => round(13, d => d < 6 && d > 4.8 ? MARK : 0),
};
const save = (path, image) => writeFile(join(root, 'assets', path), encodePng(image.w, image.h, image.data));

try {
  const sources = [...wanted.values()];
  await writeFile(join(scratch, 'job.json'), JSON.stringify({ out: scratch, sources }));
  execFileSync(aseprite, ['--batch', '--script-param', 'job=' + join(scratch, 'job.json'), '--script', join(art, 'tools/dump.lua')], { stdio: 'inherit' });
  const results = JSON.parse(await readFile(join(scratch, 'result.json'), 'utf8')), info = new Map();
  for (const [index, r] of results.entries()) { if (r.error) throw new Error(r.name + ': ' + r.error); info.set(r.name, { ...r, index, tags: Object.values(r.tags || {}) }); }
  const raw = async (name, frame, layer = 'color') => { const r = info.get(name); return { w: r.w, h: r.h, data: await readFile(join(scratch, `${r.index}-${layer}-${frame}.raw`)) }; };
  const tagged = async (name, tag) => {
    const found = info.get(name).tags.find(t => t.name === tag);
    if (tag && !found) throw new Error(name + ' has no tag ' + tag);
    return raw(name, found ? found.from : 0);
  };
  const slice = async (name, wanted, frame) => {
    const data = join(scratch, 'slices.json');
    execFileSync(aseprite, ['--batch', '--list-slices', '--format', 'json-array', '--data', data, join(art, name + '.aseprite')], { stdio: ['ignore', 'ignore', 'inherit'] });
    return JSON.parse(await readFile(data, 'utf8')).meta.slices.find(s => s.name === wanted).keys.findLast(key => key.frame <= (frame || 0));
  };
  await rm(join(root, 'assets/ui'), { recursive: true, force: true });
  await mkdir(join(root, 'assets/ui'), { recursive: true });
  await mkdir(join(root, 'assets/brand'), { recursive: true });
  const css = [], packed = [], url = name => `url(../assets/ui/${name}.png)`;
  const nine = async (name, image, [l, t, r, b]) => {
    await save(`ui/${name}.png`, grow(image, SCALE));
    css.push(`.${name}{border-style:solid;border-width:${t}px ${r}px ${b}px ${l}px;border-image:${url(name)} ${t * SCALE} ${r * SCALE} ${b * SCALE} ${l * SCALE} fill ${name === 'chart' ? 'repeat' : 'stretch'}}`);
  };
  for (const [key, [name, states]] of Object.entries(NINES)) {
    const { w, h } = info.get(name), c = (await slice(name, 'body')).center;
    for (const state of states || [null]) await nine(state ? `${key}-${state}` : key, await tagged(name, state), [c.x, c.y, w - c.x - c.w, h - c.y - c.h]);
  }
  for (const [state, tag] of [['touch', 'pause'], ['touch-down', 'pause_down']]) await nine(state, faceless(await tagged('ui/hud_touch', tag), state === 'touch' ? 0 : TOUCH.sink), [TOUCH.x, state === 'touch' ? TOUCH.y : TOUCH.y + TOUCH.sink, 30 - TOUCH.x - TOUCH.w, state === 'touch' ? 28 - TOUCH.y - TOUCH.h : 28 - TOUCH.y - TOUCH.h - TOUCH.sink]);
  for (const [key, [name, states]] of Object.entries(TILES)) for (const state of states || [null]) {
    const image = await tagged(name, state), file = state ? `${key}-${state}` : key;
    await save(`ui/${file}.png`, grow(image, SCALE));
    css.push(`.${file}{height:${image.h}px;background:${url(file)} 0 0/${image.w}px ${image.h}px repeat-x}`);
  }
  const still = async (name, picture, { bounds: pivot }) => {
    const image = strip([picture]);
    await save(`ui/${name}.png`, grow(image, SCALE));
    css.push(`.${name}{width:${image.w}px;height:${image.h}px;margin:${image.top - pivot.y}px 0 0 ${image.left - pivot.x}px;background:${url(name)} 0 0/${image.w}px ${image.h}px}`);
  };
  const strips = async (name, frames, seconds) => {
    const image = strip(frames), n = frames.length;
    await save(`ui/${name}.png`, grow(image, SCALE));
    css.push(`.${name}{width:${image.frame}px;height:${image.h}px;background:${url(name)} 0 0/${image.w}px ${image.h}px;animation:${name} ${+seconds.toFixed(2)}s steps(${n}) infinite}@keyframes ${name}{to{background-position-x:-${image.w}px}}`);
  };
  for (const id of Object.keys(AIRCRAFT)) for (const [k, cut] of ['wide', 'phone'].entries()) {
    const name = 'title/plate_' + id;
    await still(`plate-${id}-${cut}`, await tagged(name, cut), await slice(name, 'pivot', k));
  }
  await strips('cursor', [await raw('ui/cursor', 0), await raw('ui/cursor', 1)], .6);
  await strips('badge-focus', [await raw('ui/badge_focus', 0), await raw('ui/badge_focus', 1)], .6);
  for (const [name, draw] of Object.entries(DRAWN)) await save(`ui/${name}.png`, grow(draw(), SCALE));
  await save('ui/wordmark.png', grow(await raw('ui/logo', 0), SCALE));
  for (const id of Object.keys(AIRCRAFT)) packed.push(['badge-' + id, await raw('ui/badge_' + id, 0)]);
  for (const id of FLAGSHIPS) for (const state of ['met', 'locked']) packed.push([`badge-${id}-${state}`, await tagged('ui/badge_' + id, state)]);
  for (const [key, entry] of Object.entries(SPRITES)) if (entry) for (const state of entry[1] || [null]) {
    let image = await tagged(entry[0], state);
    if (key === 'stamp') image = crop(image, 0, 0, ...box([image]).slice(2));
    packed.push([state ? `${key}-${state.replace(/^grade_/, '').replaceAll('_', '-')}` : key, image]);
  }
  const plain = await tagged('ui/hud_touch', 'pause'), face = plain.data.readUInt32BE((TOUCH.y * plain.w + TOUCH.x - 1) * 4);
  for (const icon of ['roll', 'nova', 'barrier', 'storm', 'pause']) packed.push(['icon-' + icon, cutout(crop(await tagged('ui/hud_touch', icon), ...EMBLEM), face)]);
  packed.push(['icon-focus', drawn(FOCUS)]);
  packed.sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w);
  let x = 0, y = 0, tall = 0;
  const places = packed.map(([name, image]) => {
    if (x + image.w > SHEET / 2) { x = 0; y += tall + 2; tall = 0; }
    const at = { name, image, x, y };
    x += image.w + 2;
    tall = Math.max(tall, image.h);
    return at;
  });
  const sheet = blank(SHEET / 2, y + tall);
  for (const p of places) blit(sheet, p.image, p.x, p.y);
  await save('ui/kit.png', grow(sheet, SCALE));
  css.push(`.art{display:block;flex:none;background:${url('kit')} 0 0/${sheet.w}px ${sheet.h}px no-repeat}`);
  for (const p of places) css.push(`.${p.name}{width:${p.image.w}px;height:${p.image.h}px;background-position:${-p.x}px ${-p.y}px}`);
  await writeFile(join(root, 'css/kit.css'), css.join('\n') + '\n');

  const icon = await raw('ui/icon', 0), small = await raw('ui/icon_small', 0);
  await writeFile(join(root, 'assets/brand/icon.svg'), vector(small));
  await save('brand/icon-192.png', grow(icon, 3));
  const touch = blank(180, 180), big = grow(icon, 2);
  for (let i = 0; i < 180 * 180; i++) big.data.copy(touch.data, i * 4, (icon.w * 2 * 8 + 64) * 4, (icon.w * 2 * 8 + 64) * 4 + 4);
  await save('brand/apple-touch-icon.png', blit(touch, big, 26, 26));
  const card = blank(600, 315), lift = -96;
  for (const layer of ['sky', 'storm', 'rain', 'fleet', 'sea', 'glow', 'scud']) {
    const scene = await raw('title/scene#' + layer, 0);
    blit(card, scene, 290 - (scene.w >> 1), lift);
  }
  for (const [id, px, py] of [['wraith', 540, 118], ['manta', 442, 158], ['kestrel', 330, 214]]) for (const layer of ['hull', 'glow']) {
    const image = await raw(`${AIRCRAFT[id]}#${layer}`, 0), [bx, by, bw, bh] = box([await raw(`${AIRCRAFT[id]}#hull`, 0)]);
    blit(card, image, px - bx - (bw >> 1), py - by - (bh >> 1));
  }
  blit(card, await raw('ui/logo', 0), 24, 22);
  await save('brand/og-image.png', grow(card, 2));
  console.log('Interface: ' + css.length + ' rules, kit sheet ' + sheet.w + 'x' + sheet.h);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
