import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { withSheets } from './tools/aseprite.mjs';
import { blank, blit, box, crop, dot, grow, strip } from './tools/images.mjs';
import { AIRCRAFT, CARD_LAYERS, FLAGSHIPS, INTERFACE_ART, NINES, SPRITES, TILES } from './tools/interface.mjs';
import { focusMark, MARKS } from './tools/marks.mjs';
import { encodePng } from './tools/png.mjs';

const root = resolve(import.meta.dirname, '..'), art = join(root, 'art');
const SCALE = 4, SHEET = 256;
const TOUCH = { x: 8, y: 7, w: 13, h: 9, sink: 3, across: 30, down: 28 }, EMBLEM = [6, 5, 18, 14];
const PICTURES = new Set(['key-rest', 'key-focus', 'key-pressed', 'touch-down', 'rule-route', 'badge-focus']);
const FLIGHT = [['wraith', 445, 168], ['manta', 330, 212], ['kestrel', 190, 256]];

const css = [];
let sheets = null;
const url = name => `url(../assets/ui/${name}.png)`;
const rule = (name, body) => PICTURES.has(name) || css.push(`.${name}{${body}}`);
const save = (path, image) => writeFile(join(root, 'assets', path), encodePng(image.w, image.h, image.data));
const saveUi = (name, image) => save(`ui/${name}.png`, grow(image, SCALE));
const raw = (name, frame = 0) => sheets.get(name).read(frame);

function tagged(name, tag) {
  if (!tag) return raw(name);
  const found = sheets.get(name).tags.find(t => t.name === tag);
  if (!found) throw new Error(name + ' has no tag ' + tag);
  return raw(name, found.from);
}

async function sliceOf(name, wanted, frame = 0) {
  const slices = await sheets.get(name).slices();
  return slices.find(s => s.name === wanted).keys.findLast(key => key.frame <= frame);
}

async function nine(name, image, [left, top, right, bottom]) {
  await saveUi(name, image);
  const cuts = [top, right, bottom, left], widths = cuts.map(n => n + 'px').join(' '),
    slices = cuts.map(n => n * SCALE).join(' ');
  rule(name, `border-style:solid;border-width:${widths};border-image:${url(name)} ${slices} fill ${name === 'chart' ? 'repeat' : 'stretch'}`);
}

async function nines() {
  for (const [key, [name, states = [null]]] of Object.entries(NINES)) {
    const { w, h } = sheets.get(name), { center: c } = await sliceOf(name, 'body');
    for (const state of states) await nine(state ? `${key}-${state}` : key, await tagged(name, state), [c.x, c.y, w - c.x - c.w, h - c.y - c.h]);
  }
}

function faceless(image, sink) {
  const top = TOUCH.y + sink, face = image.data.readUInt32BE((top * image.w + TOUCH.x - 1) * 4);
  for (let y = 0; y < TOUCH.h; y++) for (let x = 0; x < TOUCH.w; x++) dot(image, TOUCH.x + x, top + y, face);
  return image;
}

async function touchKeys() {
  for (const [name, tag, sink] of [['touch', 'pause', 0], ['touch-down', 'pause_down', TOUCH.sink]]) {
    const top = TOUCH.y + sink;
    await nine(name, faceless(await tagged('ui/hud_touch', tag), sink), [TOUCH.x, top, TOUCH.across - TOUCH.x - TOUCH.w, TOUCH.down - top - TOUCH.h]);
  }
}

async function tiles() {
  for (const [key, [name, states = [null]]] of Object.entries(TILES))
    for (const state of states) {
      const image = await tagged(name, state), file = state ? `${key}-${state}` : key;
      await saveUi(file, image);
      rule(file, `height:${image.h}px;background:${url(file)} 0 0/${image.w}px ${image.h}px repeat-x`);
    }
}

async function plates() {
  for (const id of Object.keys(AIRCRAFT))
    for (const [frame, cut] of ['wide', 'phone'].entries()) {
      const source = 'title/plate_' + id, name = `plate-${id}-${cut}`, image = strip([await tagged(source, cut)]),
        { bounds: pivot } = await sliceOf(source, 'pivot', frame);
      await saveUi(name, image);
      css.push(
        `.${name}{width:${image.w}px;height:${image.h}px;margin:${image.top - pivot.y}px 0 0 ${image.left - pivot.x}px;background:${url(name)} 0 0/${image.w}px ${image.h}px}`,
      );
    }
}

async function blinking() {
  for (const [name, source] of [['cursor', 'ui/cursor'], ['badge-focus', 'ui/badge_focus']]) {
    const image = strip([await raw(source, 0), await raw(source, 1)]);
    await saveUi(name, image);
    rule(name, `width:${image.frame}px;height:${image.h}px;background:${url(name)} 0 0/${image.w}px ${image.h}px;animation:${name} 0.6s steps(2) infinite`);
    css.push(`@keyframes ${name}{to{background-position-x:-${image.w}px}}`);
  }
}

function cutout(image, face) {
  for (let i = 0; i < image.data.length; i += 4) if (image.data.readUInt32BE(i) === face) image.data.writeUInt32BE(0, i);
  return image;
}

async function kitSprites() {
  const packed = [];
  for (const id of Object.keys(AIRCRAFT)) packed.push(['badge-' + id, await raw('ui/badge_' + id)]);
  for (const id of FLAGSHIPS) for (const state of ['met', 'locked']) packed.push([`badge-${id}-${state}`, await tagged('ui/badge_' + id, state)]);
  for (const [key, [name, states = [null]]] of Object.entries(SPRITES))
    for (const state of states) {
      let image = await tagged(name, state);
      if (key === 'stamp') image = crop(image, 0, 0, ...box([image]).slice(2));
      packed.push([state ? `${key}-${state.replace(/^grade_/, '').replaceAll('_', '-')}` : key, image]);
    }
  const plain = await tagged('ui/hud_touch', 'pause'), face = plain.data.readUInt32BE((TOUCH.y * plain.w + TOUCH.x - 1) * 4);
  for (const icon of ['roll', 'nova', 'barrier', 'storm', 'pause'])
    packed.push(['icon-' + icon, cutout(crop(await tagged('ui/hud_touch', icon), ...EMBLEM), face)]);
  packed.push(['icon-focus', focusMark()]);
  return packed.sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w);
}

async function kit() {
  let x = 0, y = 0, tall = 0;
  const places = (await kitSprites()).map(([name, image]) => {
    if (x + image.w > SHEET) {
      x = 0;
      y += tall + 2;
      tall = 0;
    }
    const at = { name, image, x, y };
    x += image.w + 2;
    tall = Math.max(tall, image.h);
    return at;
  });
  const sheet = blank(SHEET, y + tall);
  for (const p of places) blit(sheet, p.image, p.x, p.y);
  await saveUi('kit', sheet);
  css.push(`.art{display:block;flex:none;background:${url('kit')} 0 0/${sheet.w}px ${sheet.h}px no-repeat}`);
  for (const p of places) css.push(`.${p.name}{width:${p.image.w}px;height:${p.image.h}px;background-position:${-p.x}px ${-p.y}px}`);
}

function vector({ w, h, data }) {
  const paths = new Map();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w;) {
      const at = i => data.readUInt32BE((y * w + i) * 4), colour = at(x), from = x;
      while (x < w && at(x) === colour) x++;
      if (colour & 255) paths.set(colour, (paths.get(colour) || '') + `M${from} ${y}h${x - from}v1H${from}z`);
    }
  const body = [...paths].map(([c, d]) => `<path fill="#${(c >>> 8).toString(16).padStart(6, '0')}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${body}</svg>\n`;
}

async function icons() {
  const icon = await raw('ui/icon'), big = grow(icon, 2), touch = blank(180, 180), ground = (big.w * 8 + 64) * 4;
  await writeFile(join(root, 'assets/brand/icon.svg'), vector(await raw('ui/icon_small')));
  await save('brand/icon-192.png', grow(icon, 3));
  for (let i = 0; i < 180 * 180; i++) big.data.copy(touch.data, i * 4, ground, ground + 4);
  await save('brand/apple-touch-icon.png', blit(touch, big, 26, 26));
}

async function shareCard() {
  const card = blank(600, 315);
  for (const layer of CARD_LAYERS) {
    const scene = await raw('title/scene#' + layer);
    blit(card, scene, 240 - (scene.w >> 1), -60);
  }
  for (const [id, px, py] of FLIGHT) {
    const hull = await raw(AIRCRAFT[id] + '#hull'), [x, y, w, h] = box([hull]);
    for (const image of [hull, await raw(AIRCRAFT[id] + '#glow')]) blit(card, image, px - x - (w >> 1), py - y - (h >> 1));
  }
  blit(card, await raw('ui/logo'), 348, 10);
  await save('brand/og-image.png', grow(card, 2));
}

const sources = INTERFACE_ART.map(name => {
  const [file, only] = name.split('#');
  return { name, path: join(art, file + '.aseprite'), only };
});
await withSheets(sources, async read => {
  sheets = new Map(read.map(sheet => [sheet.name, sheet]));
  await rm(join(root, 'assets/ui'), { recursive: true, force: true });
  for (const folder of ['ui', 'brand']) await mkdir(join(root, 'assets', folder), { recursive: true });
  await nines();
  await touchKeys();
  await tiles();
  await plates();
  await blinking();
  for (const [name, draw] of Object.entries(MARKS)) await saveUi(name, draw());
  await saveUi('wordmark', await raw('ui/logo'));
  await kit();
  await writeFile(join(root, 'css/kit.css'), css.join('\n') + '\n');
  await icons();
  await shareCard();
});
console.log(`Interface: ${css.length} rules, in assets/ui and css/kit.css`);
