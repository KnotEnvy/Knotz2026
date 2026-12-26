const wanted = new Map();
const plans = new Map();
const PLACEHOLDER = -1;
export const CELL = 3;

class Sprite {
  constructor(name) {
    this.name = name;
    this.size = null;
    this.missing = true;
    this.w = this.h = this.px = this.py = 0;
    this.frames = [];
    this.glow = this.waterline = this.terrain = this.bed = this.height = this.relief = null;
    this.tags = {};
    this.points = {};
    this.length = 0;
    this.outline = null;
    this.standIns = [];
  }

  tag(name) { return Array.isArray(name) ? name : this.tags[name] || this.all; }

  at(seconds, name, loop = true) {
    const [from, to] = this.tag(name), total = this.spans(from, to);
    let ms = seconds * 1000;
    if (ms >= total) { if (!loop) return -1; ms %= total; }
    for (let f = from; f <= to; f++) { if (ms < this.ms[f]) return f; ms -= this.ms[f]; }
    return to;
  }

  spans(from, to) {
    let total = 0;
    for (let f = from; f <= to; f++) total += this.ms[f];
    return total;
  }

  seconds(name) { const [from, to] = this.tag(name); return this.spans(from, to) / 1000; }

  dir(angle, name = 'dir') {
    const [from, to] = this.tag(name), n = to - from + 1;
    return from + ((Math.round(angle / (Math.PI * 2) * n) % n) + n) % n;
  }

  point(name, frame = 0) {
    const list = this.points[name];
    if (!list) return null;
    const p = list[frame] || list[0];
    return [p[0] - this.px, p[1] - this.py];
  }

  bank(amount, name = 'bank') {
    const [from, to] = this.tag(name), half = (to - from) / 2;
    return from + Math.round(half + Math.max(-1, Math.min(1, amount)) * half);
  }
}

export function art(name, ...rest) {
  let sprite = wanted.get(name);
  if (!sprite) wanted.set(name, sprite = new Sprite(name));
  const names = rest.filter(r => typeof r === 'string'), size = rest.filter(r => typeof r === 'number');
  if (names.length) sprite.standIns = names;
  if (size.length) sprite.size = [size[0], size[1] || size[0]];
  return sprite;
}

export function layout(name) {
  if (!plans.has(name)) plans.set(name, { name, pieces: [], life: [], loop: null });
  return plans.get(name);
}
export const layoutNames = () => [...plans.keys()];

export function arrange(name, { pieces, life = [], loop, ...rest }) {
  Object.assign(layout(name), rest, { loop,
    pieces: pieces.map(p => ({ ...p, sprite: art('world/' + p.chunk) })),
    life: life.map(e => ({ ...e, sprite: art('world/' + e.sprite) })) });
}

export function choose(available) {
  const used = new Set(), missing = [], pending = [];
  for (const [name, sprite] of wanted) {
    const source = [name, ...sprite.standIns].find(n => available.has(n));
    if (source) used.add(source);
    if (source !== name) (source || sprite.size ? pending : missing).push(name);
  }
  return { used, missing: missing.sort(), pending: pending.sort() };
}

function fill(sprite, source) {
  const list = frames => frames ? frames.map(f => f ? { page: f[0], u: f[1], v: f[2], w: f[3], h: f[4], ox: f[5], oy: f[6] } : null) : null;
  Object.assign(sprite, { missing: false, w: source.w, h: source.h, px: source.pivot[0], py: source.pivot[1], ms: source.ms,
    frames: list(source.frames), glow: list(source.glow), waterline: list(source.waterline), terrain: list(source.terrain), bed: list(source.bed), height: list(source.height),
    tags: source.tags || {}, points: source.points || {}, all: [0, source.frames.length - 1], length: source.frames.length });
}

function stand(sprite) {
  const [w, h] = sprite.size || [16, 16];
  Object.assign(sprite, { missing: true, w, h, px: w >> 1, py: h >> 1, ms: [100], tags: {}, points: {}, all: [0, 0], length: 1,
    frames: [{ page: PLACEHOLDER, u: 0, v: 0, w, h, ox: 0, oy: 0 }], glow: null, waterline: null, terrain: null, bed: null, height: null });
}

function spans(count, across, wet, start, side) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    let low = -1, high = -1;
    for (let j = 0; j < across; j++) if (wet(i, j)) { if (low < 0) low = j; high = j; }
    if (low >= 0) lines.push({ at: i + start, low: low + side, high: high + side });
  }
  return { lines, beam: Math.max(...lines.map(l => l.high - l.low + 1)), first: lines[0].at, last: lines.at(-1).at };
}

export class Atlas {
  constructor(base) { this.base = base; this.images = []; this.data = null; }

  async load(progress = () => {}) {
    const response = await fetch(new URL('atlas.json', this.base));
    if (!response.ok) throw new Error('Sprite atlas could not be loaded (' + response.status + ').');
    this.data = await response.json();
    let done = 0;
    this.images = await Promise.all(this.data.pages.map(async page => {
      const file = await fetch(new URL(page, this.base));
      if (!file.ok) throw new Error('Sprite page ' + page + ' could not be loaded.');
      const image = await createImageBitmap(await file.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      progress(++done / this.data.pages.length);
      return image;
    }));
    for (const [name, plan] of Object.entries(this.data.layouts || {})) arrange(name, plan);
    const { missing } = choose(new Set(Object.keys(this.data.sprites)));
    for (const [name, sprite] of wanted) {
      sprite.standing = !this.data.sprites[name];
      const source = this.data.sprites[[name, ...sprite.standIns].find(n => this.data.sprites[n])];
      if (source) fill(sprite, source);
      else stand(sprite);
    }
    if (missing.length) throw new Error('Missing sprites: ' + missing.join(', ') + '. Run node art/export.mjs, or give art() a size to accept a placeholder.');
    this.measure();
    return this;
  }

  shores(sprite, c, surface) {
    const cut = sprite.terrain?.[0];
    if (!cut) return;
    surface.width = cut.w;
    surface.height = cut.h;
    c.drawImage(this.images[cut.page], -cut.u, -cut.v);
    const cols = Math.ceil(cut.w / CELL), rows = Math.ceil(cut.h / CELL), solid = new Uint8Array(cols * rows);
    const pixels = c.getImageData(0, 0, cut.w, cut.h).data, land = (x, y) => x >= 0 && y >= 0 && x < cut.w && y < cut.h && pixels[(y * cut.w + x) * 4 + 3] > 0 && pixels[(y * cut.w + x) * 4 + 1] === 0;
    const sides = Array.from({ length: 8 }, () => []);
    for (let y = 0; y < cut.h; y++) for (let x = 0; x < cut.w; x++) {
      if (!land(x, y)) continue;
      solid[(y / CELL | 0) * cols + (x / CELL | 0)] = 1;
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a);
        if (!land(x + Math.round(dx), y + Math.round(dy)) && !land(x + Math.round(dx * 5), y + Math.round(dy * 5)) && land(x - Math.round(dx * 3), y - Math.round(dy * 3))) sides[k].push([x + cut.ox - sprite.px, y + cut.oy - sprite.py]);
      }
    }
    if (!sides.some(s => s.length)) return;
    sprite.shoreline = sides;
    sprite.solid = { cells: solid, cols, rows, left: cut.ox - sprite.px, top: cut.oy - sprite.py };
  }

  relief(sprite, c, surface) {
    const { w, h } = sprite, read = cut => {
      surface.width = w;
      surface.height = h;
      c.drawImage(this.images[cut.page], cut.u, cut.v, cut.w, cut.h, cut.ox, cut.oy, cut.w, cut.h);
      return c.getImageData(0, 0, w, h).data;
    };
    const data = new Uint8Array(read(sprite.frames[0])), height = read(sprite.height[0]);
    for (let i = 0; i < data.length; i += 4) data[i + 3] = height[i];
    sprite.relief = { w, h, data };
  }

  measure() {
    const surface = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    const c = surface.getContext('2d', { willReadFrequently: true });
    for (const sprite of wanted.values()) {
      this.shores(sprite, c, surface);
      if (sprite.height) this.relief(sprite, c, surface);
      const mask = sprite.waterline?.[0];
      if (!mask) continue;
      surface.width = mask.w;
      surface.height = mask.h;
      c.clearRect(0, 0, mask.w, mask.h);
      c.drawImage(this.images[mask.page], -mask.u, -mask.v);
      const pixels = c.getImageData(0, 0, mask.w, mask.h).data, left = mask.ox - sprite.px, top = mask.oy - sprite.py;
      const wet = (x, y) => pixels[(y * mask.w + x) * 4 + 3] > 0;
      sprite.outline = { rows: spans(mask.h, mask.w, (i, j) => wet(j, i), top, left), columns: spans(mask.w, mask.h, wet, left, top) };
    }
  }

  upload(gpu) {
    const gl = gpu.gl;
    this.texture = gpu.texture(this.data.size, this.data.size, { layers: Math.max(1, this.images.length) });
    this.images.forEach((image, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.data.size, this.data.size, 1, gl.RGBA, gl.UNSIGNED_BYTE, image));
    return this.texture;
  }
}
