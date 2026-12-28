const wanted = new Map();
const plans = new Map();
const AWAY = -1;
export const CELL = 3;

class Sprite {
  constructor(name) {
    this.name = name;
    this.w = this.h = this.px = this.py = 0;
    this.frames = [];
    this.glow = this.waterline = this.terrain = this.bed = this.relief = null;
    this.tags = {};
    this.points = {};
    this.length = 0;
    this.outline = null;
  }

  tag(name) {
    return Array.isArray(name) ? name : this.tags[name] || this.all;
  }

  at(seconds, name, loop = true) {
    const [from, to] = this.tag(name), total = this.spans(from, to);
    let ms = seconds * 1000;
    if (ms >= total) {
      if (!loop) return -1;
      ms %= total;
    }
    for (let f = from; f <= to; f++) {
      if (ms < this.ms[f]) return f;
      ms -= this.ms[f];
    }
    return to;
  }

  spans(from, to) {
    let total = 0;
    for (let f = from; f <= to; f++) total += this.ms[f];
    return total;
  }

  seconds(name) {
    const [from, to] = this.tag(name);
    return this.spans(from, to) / 1000;
  }

  dir(angle, name = 'dir') {
    const [from, to] = this.tag(name), n = to - from + 1;
    return from + (((Math.round((angle / (Math.PI * 2)) * n) % n) + n) % n);
  }

  point(name, frame = 0) {
    const list = this.points[name];
    if (!list) return null;
    const p = list[frame] || list[0];
    return [p[0] - this.px, p[1] - this.py];
  }

  bank(amount) {
    const [from, to] = this.tag('bank'), half = (to - from) / 2;
    return from + Math.round(half + Math.max(-1, Math.min(1, amount)) * half);
  }
}

export function art(name) {
  if (!wanted.has(name)) wanted.set(name, new Sprite(name));
  return wanted.get(name);
}
export const arts = (prefix, names) => Object.fromEntries(names.map(name => [name, art(prefix + name)]));
export const artNames = () => [...wanted.keys()];

export function layout(name) {
  if (!plans.has(name)) plans.set(name, { name, pieces: [], life: [], loop: null });
  return plans.get(name);
}
export const layoutNames = () => [...plans.keys()];

export function arrange(name, { pieces, life = [], loop, ...rest }) {
  Object.assign(layout(name), rest, {
    loop,
    pieces: pieces.map(p => ({ ...p, sprite: art('world/' + p.chunk) })),
    life: life.map(e => ({ ...e, sprite: art('world/' + e.sprite) })),
  });
}

const CHANNELS = ['frames', 'glow', 'waterline', 'terrain', 'bed'];
const wake = lines => ({
  lines: lines.map(([at, low, high]) => ({ at, low, high })),
  beam: Math.max(...lines.map(l => l[2] - l[1] + 1)),
  first: lines[0][0],
  last: lines.at(-1)[0],
});

function fill(sprite, source, group) {
  const cut = ([leaf, u, v, w, h, ox, oy]) => {
    const frame = { page: AWAY, leaf, u, v, w, h, ox, oy };
    group.frames.push(frame);
    return frame;
  };
  for (const channel of CHANNELS) sprite[channel] = source[channel]?.map(f => (f ? cut(f) : null)) || null;
  const {
    w,
    h,
    pivot: [px, py],
    ms,
    tags = {},
    points = {},
    outline,
  } = source;
  Object.assign(sprite, {
    group: source.group,
    w,
    h,
    px,
    py,
    ms,
    tags,
    points,
    all: [0, ms.length - 1],
    length: ms.length,
    outline: outline ? { rows: wake(outline.rows), columns: wake(outline.columns) } : null,
  });
}

function coastline({ left, top, cols, rows, cells, sides }) {
  const packed = atob(cells), land = new Uint8Array(cols * rows),
    pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
  for (let i = 0; i < land.length; i++) land[i] = (packed.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return { shoreline: sides.map(pairs), solid: { left, top, cols, rows, cells: land } };
}

const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000));
const OPEN = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };

export class Atlas {
  constructor(base) {
    this.base = base;
    this.groups = new Map();
    this.wanted = new Set();
    this.units = [];
    this.tries = 4;
  }

  async get(file) {
    for (let tried = 1; ; tried++) {
      try {
        const response = await fetch(new URL(file, this.base));
        if (!response.ok) throw new Error(response.status);
        return await response.blob();
      } catch (error) {
        if (tried >= this.tries) throw new Error('The picture file ' + file + ' could not be loaded. Check the connection and reload.');
        await wait(Math.min(8, 0.4 * 2 ** tried));
      }
    }
  }

  async load(gpu, first, progress = () => {}) {
    this.gpu = gpu;
    this.read(JSON.parse(await (await this.get('atlas.json')).text()));
    this.rebuild();
    const files = first.reduce((n, name) => n + this.groups.get(name).files.length, 0);
    let done = 0;
    this.opened = () => progress(++done / files);
    this.keep(first);
    this.landed = Promise.all(first.map(name => this.fetch(this.groups.get(name)))).then(async () => {
      this.opened = null;
      this.tries = Infinity;
      while (!this.has(first)) if (!this.step()) await wait(0);
    });
    return this;
  }

  read(data) {
    for (const [name, group] of Object.entries(data.groups))
      this.groups.set(name, { ...group, name, files: [...group.pages, ...Object.values(group.reliefs || {})], frames: [], state: 'away' });
    for (const [name, plan] of Object.entries(data.layouts || {})) arrange(name, plan);
    const missing = artNames().filter(name => !data.sprites[name]);
    if (missing.length) throw new Error('Missing sprites: ' + missing.join(', ') + '. Run npm run art.');
    for (const [name, sprite] of wanted) fill(sprite, data.sprites[name], this.groups.get(data.sprites[name].group));
  }

  fetch(group) {
    return (group.blobs ||= Promise.all([
      ...group.files.map(file =>
        this.get(file).then(blob => {
          this.opened?.();
          return blob;
        }),
      ),
      group.coast ? this.get(group.coast).then(blob => blob.text()) : null,
    ]));
  }

  has(names) {
    return names.every(name => this.groups.get(name).state === 'here');
  }

  keep(now, soon = [], later = []) {
    const names = [...now, ...soon], key = names + '|' + later;
    if (key !== this.key) {
      this.key = key;
      this.wanted = new Set(names);
      for (const group of this.groups.values()) if (!this.wanted.has(group.name) && group.state !== 'away') this.release(group);
      for (const name of names) this.open(this.groups.get(name));
      for (const name of later) this.fetch(this.groups.get(name));
    }
    return this.has(now);
  }

  want(names) {
    this.key = '';
    for (const name of names) {
      this.wanted.add(name);
      this.open(this.groups.get(name));
    }
  }

  async open(group) {
    if (group.state !== 'away') return;
    const turn = (group.turn = {});
    group.state = 'opening';
    const loaded = await this.fetch(group), coast = loaded.at(-1);
    if (group.turn !== turn) return;
    if (coast && !group.charted)
      for (const [name, shore] of Object.entries(JSON.parse(coast))) Object.assign(wanted.get(name) || {}, coastline(shore));
    group.charted = true;
    const count = loaded.length - 1, images = new Array(count).fill(null);
    Object.assign(group, { images, state: 'landing', landed: 0 });
    await Promise.all(
      loaded.slice(0, count).map((blob, i) =>
        createImageBitmap(blob, OPEN).then(image => {
          if (group.turn !== turn) {
            image.close();
            return;
          }
          images[i] = image;
        }),
      ),
    );
  }

  unitBusy(group) {
    for (const other of this.groups.values()) if (other !== group && other.unit === group.unit && other.texture) return true;
    return false;
  }

  step() {
    let did = false;
    const deadline = (globalThis.performance?.now?.() ?? Date.now()) + 4;
    for (let budget = 0; budget < 4; budget++) {
      let landed = false;
      for (const group of this.groups.values()) {
        if (!group.images?.[group.landed] || this.unitBusy(group)) continue;
        this.land(group);
        did = landed = true;
        break;
      }
      if (!landed || (globalThis.performance?.now?.() ?? Date.now()) >= deadline) break;
    }
    return did;
  }

  land(group) {
    const { gpu } = this, k = group.landed++, image = group.images[k], leaves = group.pages.length;
    group.images[k] = null;
    if (!group.texture) group.texture = this.units[group.unit] = gpu.texture(group.w, group.h, { layers: leaves });
    if (k < leaves) gpu.leaf(group.texture, k, image);
    else wanted.get(Object.keys(group.reliefs)[k - leaves]).relief = gpu.texture(image.width, image.height, { data: image });
    image.close();
    if (group.landed < group.files.length) return;
    for (const frame of group.frames) frame.page = (group.unit << 4) | frame.leaf;
    Object.assign(group, { images: null, state: 'here' });
  }

  release(group) {
    group.turn = null;
    if (group.images) for (const image of group.images) if (image) image.close();
    for (const frame of group.frames) frame.page = AWAY;
    for (const name of Object.keys(group.reliefs || {})) {
      const sprite = wanted.get(name);
      if (sprite.relief !== this.blank) this.gpu.free(sprite.relief);
      sprite.relief = this.blank;
    }
    if (group.texture) {
      this.gpu.free(group.texture);
      this.units[group.unit] = this.none;
    }
    Object.assign(group, { images: null, texture: null, state: 'away' });
  }

  rebuild() {
    this.none = this.gpu.texture(1, 1, { layers: 1 });
    this.blank = this.gpu.texture(1, 1, { data: new Uint8Array(4) });
    const units = 1 + Math.max(...[...this.groups.values()].map(g => g.unit));
    for (let unit = 0; unit < units; unit++) this.units[unit] ||= this.none;
    for (const group of this.groups.values()) for (const name of Object.keys(group.reliefs || {})) wanted.get(name).relief ||= this.blank;
  }

  recover() {
    this.units = [];
    for (const group of this.groups.values()) {
      group.texture = null;
      for (const name of Object.keys(group.reliefs || {})) wanted.get(name).relief = null;
    }
    this.rebuild();
    for (const group of this.groups.values()) this.release(group);
    for (const name of this.wanted) this.open(this.groups.get(name));
  }
}
