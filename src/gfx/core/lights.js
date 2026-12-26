import { Layer, LAMP, color } from './batch.js';

export class Lights {
  constructor(margin, timed = 48, lamps = 160) {
    this.most = timed;
    this.lamps = lamps;
    this.layer = new Layer(128);
    this.margin = margin;
    this.timed = [];
    this.spare = [];
  }

  clear() {
    this.layer.clear();
  }

  add(x, y, radius, tint, power = 1, stretch = 1) {
    const m = this.margin, r = radius / 2, tall = r * stretch;
    if (x < -radius || y < -radius * stretch || x > 270 + radius || y > 450 + radius * stretch || this.layer.count >= this.lamps) return;
    const extra = Math.max(0, Math.min(1, power - 1)) * 255;
    this.layer.put(
      Math.round((x + m) / 2 - r),
      Math.round((y + m) / 2 - tall),
      Math.max(1, Math.round(r * 2)),
      Math.max(1, Math.round(tall * 2)),
      0,
      0,
      0,
      LAMP,
      Math.min(255, power * 255),
      typeof tint === 'string' ? color(tint) : tint,
      ((extra & 255) << 24) >>> 0,
    );
  }

  flash(x, y, radius, tint, life, power = 1, anchored = false) {
    if (this.timed.length >= this.most) this.spare.push(this.timed.shift());
    const f = this.spare.pop() || {};
    Object.assign(f, { x, y, radius, tint: typeof tint === 'string' ? color(tint) : tint, life, age: 0, power, anchored });
    this.timed.push(f);
  }

  step(dt, slide, drift = 0) {
    let n = 0;
    for (const f of this.timed) {
      f.age += dt;
      if (f.anchored) {
        f.y += slide;
        f.x += drift;
      }
      if (f.age >= f.life) {
        this.spare.push(f);
        continue;
      }
      this.timed[n++] = f;
      const k = 1 - f.age / f.life;
      this.add(f.x, f.y, f.radius * (0.75 + 0.25 * k), f.tint, f.power * k * (0.86 + 0.14 * Math.sin(f.age * 71)));
    }
    this.timed.length = n;
  }

  reset() {
    this.timed.length = 0;
  }
}
