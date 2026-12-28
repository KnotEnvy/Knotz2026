import { effectsFor } from '../registry.js';
import { color } from '../core/batch.js';

const PARTICLES = 900;
const ANIMS = 140;
const WRECKS = 30;
const FIELDS = 11;
const RAMPS = [];

export function particleRamp(...hexes) {
  RAMPS.push(hexes.map(h => color(h)));
  return RAMPS.length - 1;
}
export const FIRE = particleRamp('#fff8dc', '#ffe28a', '#ffb347', '#f2762e', '#b83c2c', '#5a2a35');
export const SPARK = particleRamp('#ffffff', '#fff0b0', '#ffc45a', '#e2742c');
export const FOAM = particleRamp('#fbfff4', '#d6f0e2', '#8cc9c4', '#4f9ba4');
export const SMOKE = particleRamp('#7c7474', '#5a545e', '#3e3a48', '#2a2836');
export const CYAN = particleRamp('#ffffff', '#b8fff6', '#52d8e8', '#2a7fb0');
export const STEEL = particleRamp('#c9d2c4', '#92a5a8', '#667c8c', '#44566a', '#2b3747');
export const VIOLET = particleRamp('#fff0ff', '#f49cff', '#b04cf0', '#5a2aa0');
export const GOLD = particleRamp('#fffbe0', '#ffe07a', '#ffb63c', '#c0702c');
export const SAND = particleRamp('#f4e6bd', '#e6d0a0', '#b08e68', '#8a6a55');

export class Effects {
  constructor() {
    this.p = new Float32Array(PARTICLES * FIELDS);
    this.anims = [];
    this.landed = [];
    this.salvo = 0;
    this.pool = [];
    this.rings = [];
    this.wrecks = [];
    this.wrecksBuf = [];
    this.tasks = [];
    this.tasksBuf = [];
    this.breakers = [];
    this.seed = 99;
    this.thin = 1;
    this.glinted = -1;
    this.reset();
  }

  reset() {
    this.count = 0;
    this.cursor = 0;
    this.pool.push(...this.anims);
    this.anims.length = this.rings.length = this.wrecks.length = this.tasks.length = this.breakers.length = 0;
  }

  random(a = 1, b) {
    this.seed = (Math.imul(this.seed ^ (this.seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    const v = ((this.seed ^ (this.seed >>> 13)) >>> 0) / 4294967296;
    return b === undefined ? v * a : a + (b - a) * v;
  }

  particle(x, y, vx, vy, life, ramp, { size = 1, drag = 1.5, fall = 0, sea = false } = {}) {
    const i = (this.count < PARTICLES ? this.count++ : (this.cursor = (this.cursor + 1) % PARTICLES)) * FIELDS;
    const { p } = this;
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = vx;
    p[i + 3] = vy;
    p[i + 4] = p[i + 5] = life;
    p[i + 6] = ramp;
    p[i + 7] = size;
    p[i + 8] = drag;
    p[i + 9] = fall;
    p[i + 10] = sea ? 1 : 0;
  }

  burst(x, y, count, speed, life, ramp, options) {
    count = Math.ceil(count * this.thin);
    for (let i = 0; i < count; i++) {
      const a = this.random(Math.PI * 2), s = speed * (0.25 + this.random() * 0.75);
      this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.5 + this.random() * 0.6), ramp, options);
    }
  }

  play(
    sprite,
    x,
    y,
    { tag, layer = 'bursts', sea = false, vx = 0, vy = 0, drag = 0, delay = 0, flags = 0, speed = 1, life = 0, follow = null, then = null } = {},
  ) {
    if (this.anims.length >= ANIMS) this.pool.push(this.anims.shift());
    const a = this.pool.pop() || {};
    Object.assign(a, { sprite, x, y, tag, layer, sea, vx, vy, drag, age: -delay, flags, speed, life, follow, then });
    this.anims.push(a);
    return a;
  }

  ring(x, y, { from = 4, to = 60, life = 0.8, foam = 0.8, up = 0.1, width = 4 } = {}) {
    if (this.rings.length > 16) this.rings.shift();
    this.rings.push({ x, y, from, to, life, foam, up, width, age: 0 });
  }

  wreck(entry) {
    if (this.wrecks.length > WRECKS) {
      const light = this.wrecks.findIndex(w => w.light);
      this.wrecks.splice(Math.max(0, light < 0 ? this.wrecks.findIndex(w => !w.stays) : light), 1);
    }
    this.wrecks.push({ age: 0, ...entry });
  }

  hulk(x, y, draw, age = 0) {
    this.wreck({ x, y, age, sea: true, stays: true, draw });
  }

  breaker(x, y) {
    this.breakers.push({ x, y, age: 0, size: this.random(0.6, 1.2) });
  }

  after(delay, run, x = 0, y = 0) {
    if (this.tasks.length < 80) this.tasks.push({ delay, run, x, y });
  }

  update(view) {
    const { dt, slide, drift, game, layers, sea } = view;
    if (this.seen !== game.events)
      for (const event of game.events) {
        const plays = effectsFor(event.type);
        if (plays) for (const play of plays) play(event, view, view.px(event.x || 0), view.px(event.y || 0));
      }
    this.seen = game.events;
    let n = 0;
    const due = this.tasks;
    this.tasks = this.tasksBuf;
    this.tasks.length = 0;
    this.tasksBuf = due;
    for (let i = 0; i < due.length; i++) {
      const task = due[i];
      task.x += drift;
      task.y += slide;
      if ((task.delay -= dt) <= 0) task.run(view, task.x, task.y);
      else this.tasks.push(task);
    }
    due.length = 0;
    const wrecks = this.wrecks;
    this.wrecks = this.wrecksBuf;
    this.wrecks.length = 0;
    this.wrecksBuf = wrecks;
    for (let i = 0; i < wrecks.length; i++) {
      const w = wrecks[i];
      w.age += dt;
      if (w.sea) {
        w.y += slide;
        w.x += drift;
      }
      if (w.draw(w, view) !== false && w.y < 560) this.wrecks.push(w);
    }
    wrecks.length = 0;
    const rings = this.rings;
    let rn = 0;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      r.age += dt;
      r.y += slide;
      r.x += drift;
      const k = Math.min(1, r.age / r.life), radius = r.from + (r.to - r.from) * (1 - (1 - k) ** 2);
      if (view.sector.sea)
        sea.splat(r.x, r.y, radius, radius * 0.86, {
          ring: r.width,
          foam: r.foam * (1 - k) ** 2 * 12 * dt,
          air: r.foam * (1 - k) * 9 * dt,
          up: r.up * (1 - k) * 60 * dt,
        });
      if (k < 1) rings[rn++] = r;
    }
    rings.length = rn;
    const breakers = this.breakers;
    let bn = 0;
    for (let i = 0; i < breakers.length; i++) {
      const b = breakers[i];
      b.age += dt;
      b.y += slide;
      b.x += drift;
      if (b.age < 0.25)
        for (let j = 0; j < 3; j++)
          this.particle(b.x + this.random(-7, 7) * b.size, b.y, this.random(-14, 22), this.random(-62, -20) * b.size, this.random(0.35, 0.75), FOAM, {
            size: this.random() < 0.4 ? 2 : 1,
            drag: 1,
            fall: 90,
            sea: true,
          });
      sea.splat(b.x, b.y - 2, 9 * b.size, 4, { foam: 30 * dt * Math.max(0, 1 - b.age * 2), up: 3 * dt });
      if (b.age < 0.5) breakers[bn++] = b;
    }
    breakers.length = bn;
    const landed = this.landed;
    this.salvo = 0;
    for (const a of this.anims) {
      a.age += dt * a.speed;
      if (a.sea) {
        a.y += slide;
        a.x += drift;
      }
      if (a.age < 0) {
        this.anims[n++] = a;
        continue;
      }
      if (a.drag) {
        const k = Math.max(0, 1 - a.drag * dt);
        a.vx *= k;
        a.vy *= k;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      const frame = a.life && a.age > a.life ? -1 : a.sprite.at(a.age, a.tag, a.life > 0);
      if (frame < 0) {
        if (a.then) landed.push(a);
        else this.pool.push(a);
        continue;
      }
      this.anims[n++] = a;
      const at = a.follow;
      layers[a.layer].whole(a.sprite, frame, Math.round(a.x) + (at ? view.px(at.x) : 0), Math.round(a.y) + (at ? view.px(at.y) : 0), a.flags);
    }
    this.anims.length = n;
    for (const a of landed) {
      a.then(view, Math.round(a.x), Math.round(a.y));
      a.then = null;
      this.pool.push(a);
    }
    landed.length = 0;
    const p = this.p, fx = layers.bursts;
    let live = 0;
    for (let i = 0; i < this.count; i++) {
      const k = i * FIELDS;
      if ((p[k + 4] -= dt) <= 0) continue;
      const drag = Math.max(0, 1 - p[k + 8] * dt);
      p[k + 2] *= drag;
      p[k + 3] = p[k + 3] * drag + p[k + 9] * dt;
      p[k] += p[k + 2] * dt + (p[k + 10] ? drift : 0);
      p[k + 1] += p[k + 3] * dt + (p[k + 10] ? slide : 0);
      if (live !== i) p.copyWithin(live * FIELDS, k, k + FIELDS);
      live++;
      const ramp = RAMPS[p[k + 6]], old = 1 - p[k + 4] / p[k + 5], size = p[k + 7];
      fx.rect(Math.round(p[k]), Math.round(p[k + 1]), size, size, ramp[Math.min(ramp.length - 1, (old * ramp.length) | 0)]);
    }
    this.count = live;
  }
}
