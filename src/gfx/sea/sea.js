import { FULLSCREEN } from '../core/gl.js';
import { CELL } from '../core/atlas.js';
import { Layer, FLIP, SILHOUETTE, WHITE, rgba, color } from '../core/batch.js';
import { wrap } from '../core/math.js';
import { TILE, LACE, waveTile, strokeTile, laceTile } from './patterns.js';
import { SIM_W, SIM_H, SWELLS, GRID, SEA_VERTEX, SPLAT_VERTEX, SPLAT_FRAGMENT, RIPPLE_FRAGMENT, FOAM_FRAGMENT, SEA_FRAGMENT, DRAWN_FRAGMENT } from './shaders.js';

export const MARGIN = 8;
const TICK = 1 / 30;
const SPLAT = 9;
const MAX_SPLATS = 3000;
const TAU = Math.PI * 2;
const KEEL = premultiplied('#081c30', 0.8), SHADE = premultiplied('#06182c', 0.5), WETLINE = premultiplied('#27506a', 0.9);
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const NEAR = [[3, 150], [2, 196], [1, 232]];
const RIM = NEAR.flatMap(([far, value]) => AROUND.map(([dx, dy]) => [far * dx, far * dy, value]));
const HALO = RIM.map(([dx, dy, value]) => [(dx * (dy ? 0.75 : 1)) | 0, (dy * (dx ? 0.75 : 1)) | 0, value]).filter(([dx, dy]) => dx || dy);
const TONES = 24;
const BEACH = [
  [9, 8, 6.5, 5, 3.5, 2.2, 1.2, 0.6, 1.6, 3, 4.6, 6.2],
  [1.2, 1.4, 1.8, 3.2, 4.6, 5.4, 5.6, 5.4, 5, 4.4, 3.4, 2.2],
  [0.28, 0.34, 0.42, 0.7, 0.8, 0.74, 0.6, 0.5, 0.42, 0.34, 0.26, 0.2],
  [0.16, 0, 0, 0, 0, 0, 0, 0.56, 0.5, 0.42, 0.34, 0.24],
];
const BREAKER = [
  [1, 2.2, 3.2, 4, 4.8, 5.4, 5.9, 6.6, 7.6, 8.8, 10, 11],
  [0, 0, 0, 0, 0, 0, 0, 0.45, 0.45, 0.62, 0.62, 0.62],
];
const FIELD_W = 270, FIELD_H = 450;
const CLEAR = [0, 0, 0, 0], WHOLE = [1, 1, 1, 1], FROTH = [1, 0, 0, 0], LEAF = [0.27, 0.52, 0.53, 1];
const STILL_RIPPLE = [128 / 255, 0, 128 / 255, 0], EMPTY_LOOP = [0, 0], ZERO_LANE = [0, 0, 0, 0];

function premultiplied(hex, alpha) {
  const c = color(hex);
  return rgba((c & 255) * alpha, ((c >> 8) & 255) * alpha, ((c >> 16) & 255) * alpha, 255 * alpha);
}
const texels = channels => new Float32Array(channels[0].flatMap((_, i) => [0, 1, 2, 3].map(k => channels[k]?.[i] ?? 0)));
const rgb = hex => {
  const c = color(hex);
  return [(c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255];
};

export class Sea {
  constructor() {
    this.terrain = new Layer(64);
    this.bed = new Layer(64);
    this.under = new Layer(256);
    this.surface = new Layer(512);
    this.glow = new Layer(256);
    this.mask = new Layer(1024);
    this.marks = new Layer(1024);
    this.froth = new Layer(64);
    this.leaf = new Layer(64);
    this.layers = [this.terrain, this.bed, this.under, this.surface, this.glow, this.mask, this.marks, this.froth, this.leaf];
    for (const layer of this.layers) layer.shiftX = layer.shiftY = MARGIN;
    this.splats = new Float32Array(MAX_SPLATS * SPLAT);
    this.pressed = [];
    this.columns = [];
    this.splatCount = 0;
    this.lands = [];
    this.landCount = 0;
    this.wakes = [];
    this.wakeCount = 0;
    this.time = 0;
    this.pending = 0;
    this.scroll = this.across = 0;
    this.drift = [0, 0];
    this.seed = 1;
    this.tiles = new Map();
    this.swell = new Float32Array(SWELLS * 4);
    this.swellMove = new Float32Array(SWELLS * 4);
    this.base = new Float32Array(2);
    this.moved = new Int32Array(12);
    this.sample = { h: 0, x: 0, y: 0 };
    this._bob = { x: 0, y: 0, roll: 0, h: 0 };
    this._splitCut = { page: 0, u: 0, v: 0, w: 0, h: 0, ox: 0, oy: 0 };
    this._fillOpts = { light: null, blend: undefined };
    this._glowOpts = { light: null };
  }

  random() {
    this.seed = (Math.imul(this.seed ^ (this.seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    return ((this.seed ^ (this.seed >>> 13)) >>> 0) / 4294967296;
  }

  prepare(states) {
    this.lace ||= laceTile();
    for (const state of Object.values(states))
      if (!state.drawn && !this.tiles.has(state)) {
        const w = state.wind, [m, s] = [state.mid, state.small];
        this.tiles.set(state, [
          waveTile(5, w - m.spread, m.fan, m.short, m.long, 15),
          waveTile(23, w + m.spread, m.fan, m.short, m.long, 15),
          waveTile(41, w - s.spread, s.fan, s.short, s.long, 18),
          waveTile(67, w + s.spread, s.fan, s.short, s.long, 18),
          strokeTile(3, state.chop),
          strokeTile(12, state.rollers),
        ]);
      }
  }

  build(gpu, batch, w, h) {
    const gl = gpu.gl;
    this.gpu = gpu;
    this.batch = batch;
    this.w = w;
    this.h = h;
    this.splatProgram = gpu.program('splat', SPLAT_VERTEX, SPLAT_FRAGMENT);
    this.rippleProgram = gpu.program('ripple', FULLSCREEN, RIPPLE_FRAGMENT, ['uPrevious', 'uImpulse']);
    this.foamProgram = gpu.program('foam', FULLSCREEN, FOAM_FRAGMENT, ['uPrevious', 'uImpulse', 'uWaves', 'uLace', 'uTerrain']);
    this.program = gpu.program('sea', SEA_VERTEX, SEA_FRAGMENT, [
      'uTerrain', 'uUnder', 'uSurface', 'uMask', 'uLight', 'uRipple', 'uFoam', 'uLace', 'uWaves', 'uBed', 'uList',
    ]);
    this.drawn = gpu.program('drawn', FULLSCREEN, DRAWN_FRAGMENT, [
      'uTerrain', 'uUnder', 'uSurface', 'uMask', 'uLight', 'uRipple', 'uFoam', 'uLace', 'uBed', 'uMarks', 'uFroth', 'uLeaf', 'uList',
    ]);
    this.targets = {
      bed: gpu.target(w, h),
      terrain: gpu.target(w, h),
      under: gpu.target(w, h),
      surface: gpu.target(w, h),
      mask: gpu.target(w, h),
      marks: gpu.target(w, h),
      froth: gpu.target(w, h),
      leaf: gpu.target(w, h),
    };
    this.impulse = gpu.target(SIM_W, SIM_H);
    this.ripple = [gpu.target(SIM_W, SIM_H), gpu.target(SIM_W, SIM_H)];
    this.foam = [gpu.target(SIM_W, SIM_H), gpu.target(SIM_W, SIM_H)];
    this.laceTexture = gpu.texture(LACE, LACE, { data: this.lace });
    this.list = gpu.texture(TONES, 3, { exact: true });
    gpu.list(this.list, 1, texels(BEACH));
    gpu.list(this.list, 2, texels(BREAKER));
    this.uniforms = null;
    this.waveTextures = new Map();
    for (const [state, tiles] of this.tiles) this.waveTextures.set(state, gpu.texture(TILE, TILE, { layers: tiles.length, data: tiles }));
    this.splatVao = gl.createVertexArray();
    this.splatBuffer = gl.createBuffer();
    gpu.attributes(this.splatVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.splatBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.splats.byteLength, gl.DYNAMIC_DRAW);
    [[0, 4, 0], [1, 1, 16], [2, 4, 20]].forEach(([at, size, offset]) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, SPLAT * 4, offset);
      gl.vertexAttribDivisor(at, 1);
    });
    this.still();
  }

  still() {
    const gpu = this.gpu;
    for (const t of this.ripple) gpu.into(t, STILL_RIPPLE);
    for (const t of this.foam) gpu.into(t, CLEAR);
    gpu.into(this.impulse, CLEAR);
    this.splatCount = 0;
    this.pending = 0;
  }

  configure(state) {
    this.state = state;
    this.uniforms = null;
    this.hour = 1;
    state.swell.forEach(([length, amount, turn, bend], i) => {
      const a = state.wind + turn, k = TAU / length;
      this.swell.set([Math.cos(a), Math.sin(a), k, amount], i * 4);
      this.swellMove.set([0, TAU / (length * 3.1), i * 2.3, bend], i * 4);
    });
    if (this.gpu) this.still();
  }

  begin(scroll, time, across = 0) {
    this.scroll = scroll;
    this.across = across;
    this.time = time;
    this.base[0] = across;
    this.base[1] = -scroll - MARGIN;
    this.left = wrap(across, SIM_W);
    this.top = wrap(this.base[1], SIM_H);
    const layers = this.layers;
    for (let i = 0; i < layers.length; i++) layers[i].clear();
    this.pressed.length = this.columns.length = 0;
    this.wakeCount = this.landCount = 0;
    const { mountain, roll, swell, swellSpeed } = this.state, train = mountain || roll;
    if (train) this.climb = (time * train.speed) / train.length;
    const move = this.swellMove;
    for (let i = 0; i < swell.length; i++) {
      const length = swell[i][0];
      move[i * 4] = wrap((time * swellSpeed * Math.sqrt(length)) / length, 1) * TAU;
    }
  }

  tileLayer(layer, sprite, frame, right, down) {
    const bottom = FIELD_H + this.scroll + down, sw = sprite.w, sh = sprite.h;
    const startX = -wrap(this.across - right, sw) - sw;
    for (let y = bottom - sh * Math.ceil((bottom + MARGIN) / sh); y < FIELD_H + MARGIN; y += sh)
      for (let x = startX; x < FIELD_W + MARGIN; x += sw) layer.sprite(sprite, frame, x, y);
  }

  setDown({ waves, net, lace, leaf, plan }) {
    const { scroll, across, time, marks } = this, sea = plan.sea;
    if (!sea) return;
    this.tileLayer(this.froth, lace, lace.at(time), 0, 0);
    if (net) this.tileLayer(marks, net, net.at(time), 0, 0);
    const beat = Math.floor(time / sea.beat), turn = Math.floor(beat / leaf.frames.length);
    this.tileLayer(this.leaf, leaf, beat - turn * leaf.frames.length, wrap(turn * sea.creep[0], leaf.w), wrap(turn * sea.creep[1], leaf.h));
    const list = sea.marks, loop = plan.loop || EMPTY_LOOP, from = loop[0], span = loop[1] - from;
    const low = scroll - MARGIN, high = scroll + FIELD_H + MARGIN + (waves?.h || 0) + (sea.run || 0);
    for (let lap = 0; list.length && lap <= (span > 0 ? Math.max(0, Math.floor((high - from) / span)) : 0); lap++) {
      const least = lap ? Math.max(low - lap * span, from) : low, most = high - lap * span;
      let a = 0, b = list.length >> 2;
      while (a < b) {
        const mid = (a + b) >> 1;
        if (list[mid * 4 + 1] < least) a = mid + 1;
        else b = mid;
      }
      for (let i = a * 4; i < list.length && list[i + 1] <= most; i += 4) {
        const [name, period, right = 0, down = 0] = sea.kinds[list[i + 2]], age = (time + (list[i + 3] / 256) * period) % period;
        const frame = waves.at(age, name, false);
        if (frame >= 0)
          marks.sprite(waves, frame, (sea.wide ? wrap(list[i] - across + 170, sea.wide) - 170 : list[i] - across) + Math.round(right * age), FIELD_H + scroll + lap * span - list[i + 1] + Math.round(down * age));
      }
    }
    for (const [sprite, frame, x, y] of this.pressed) marks.sprite(sprite, frame, x, y);
    for (const [x, y, w, h, power] of this.columns) marks.rect(x, y, w, h, rgba(0, 0, power * 80, 0), 255, SILHOUETTE);
  }

  column(x, y, w, h, power) {
    this.columns.push([x, y, w, h, power]);
  }

  press(sprite, x, y) {
    this.pressed.push([sprite, sprite.at(this.time), x, y]);
  }

  at(x, y) {
    const wx = x + MARGIN + this.across, wy = y - this.scroll, out = this.sample, s = this.swell, m = this.swellMove;
    out.h = out.x = out.y = 0;
    for (let i = 0; i < SWELLS * 4; i += 4) {
      const bend = Math.sin((-wx * s[i + 1] + wy * s[i]) * m[i + 1] + m[i + 2]) * m[i + 3];
      const a = (wx * s[i] + wy * s[i + 1]) * s[i + 2] - m[i] + bend, slope = -s[i + 3] * (Math.sin(a) + 0.56 * Math.sin(a * 2));
      out.h += s[i + 3] * (Math.cos(a) + 0.28 * Math.cos(a * 2));
      out.x += slope * s[i];
      out.y += slope * s[i + 1];
    }
    if (this.state.mountain) out.h += this.ridge(wx, wy) * this.state.mountain.height * 0.8;
    return out;
  }

  ridge(x, y) {
    const { heading, length } = this.state.mountain, c = Math.cos(heading), n = Math.sin(heading), v = x * c + y * n,
      u = y * c - x * n;
    const s = v / length - this.climb + 0.15 * Math.sin(u * 0.0148 + v * 0.0021) + 0.06 * Math.sin(u * 0.037 - v * 0.006 + 2),
      k = Math.floor(s + 0.68);
    const own = Math.sin(k * 1.9), broad = 0.42 * Math.sin(u * (0.015 + 0.0062 * own) + k * 2.4),
      fine = (0.2 + 0.12 * Math.sin(k * 2.7)) * Math.sin(u * (0.041 - 0.012 * own) + k * 4.7);
    const tall = Math.min(1.15, Math.max(0, 0.63 + 0.2 * Math.sin(k * 3.3 + 0.5) + broad + fine)),
      d = s - k - (tall - 0.5) * 0.1 - 0.035 * Math.sin(u * 0.021 + k * 3.1);
    const fall = Math.min(1, Math.abs(d) / (d > 0 ? 0.2 : 0.66)), rest = 1 - fall * fall * (3 - 2 * fall);
    return tall * (d > 0 ? rest : rest ** 1.6);
  }

  splat(x, y, rx, ry, { up = 0, foam = 0, air = 0, oil = 0, ring = 0 } = {}) {
    this.splatAt(x, y, rx, ry, up, foam, air, oil, ring);
  }

  splatAt(x, y, rx, ry, up, foam, air, oil, ring) {
    if (x < -rx - MARGIN || x > SIM_W + rx || y < -40 - ry || y > SIM_H - 40 + ry) return;
    this.push(wrap(x + MARGIN + this.across, SIM_W), wrap(y - this.scroll, SIM_H), rx, ry, ring, up, oil, foam, air);
  }

  push(x, y, rx, ry, ring, up, oil, foam, air) {
    if (this.splatCount >= MAX_SPLATS) return;
    const { splats } = this, i = this.splatCount++ * SPLAT;
    splats[i] = x;
    splats[i + 1] = y;
    splats[i + 2] = rx;
    splats[i + 3] = ry;
    splats[i + 4] = ring;
    splats[i + 5] = up;
    splats[i + 6] = oil;
    splats[i + 7] = foam;
    splats[i + 8] = air;
    if (this.wrapping) return;
    this.wrapping = true;
    if (x - rx < 2) this.push(x + SIM_W, y, rx, ry, ring, up, oil, foam, air);
    if (x + rx > SIM_W - 2) this.push(x - SIM_W, y, rx, ry, ring, up, oil, foam, air);
    if (y - ry < 2) this.push(x, y + SIM_H, rx, ry, ring, up, oil, foam, air);
    if (y + ry > SIM_H - 2) this.push(x, y - SIM_H, rx, ry, ring, up, oil, foam, air);
    this.wrapping = false;
  }

  ground(sprite, frame, x, y) {
    if (sprite.terrain) this.terrain.frame(sprite, sprite.terrain[frame], x, y);
    if (sprite.bed) this.bed.frame(sprite, sprite.bed[frame], x, y);
    if (sprite.solid) {
      const land = (this.lands[this.landCount++] ||= {});
      land.solid = sprite.solid;
      land.x = x;
      land.y = y;
    }
    this.surface.sprite(sprite, frame, x, y);
    if (sprite.glow) this.glow.frame(sprite, sprite.glow[frame], x, y);
  }

  deck(solid, x, y) {
    const land = (this.lands[this.landCount++] ||= {});
    land.solid = solid;
    land.x = x;
    land.y = y;
  }

  landAt(x, y) {
    for (let i = 0; i < this.landCount; i++) {
      const { solid, x: cx, y: cy } = this.lands[i], col = Math.floor((x - cx - solid.left) / CELL),
        row = Math.floor((y - cy - solid.top) / CELL);
      if (col >= 0 && row >= 0 && col < solid.cols && row < solid.rows && solid.cells[row * solid.cols + col]) return true;
    }
    return false;
  }

  bob(x, y, reach = 1) {
    const s = this.at(x, y), out = this._bob;
    out.x = 0;
    out.y = -Math.round(s.h * this.state.bob * reach);
    out.roll = s.x * this.state.bob;
    out.h = s.h;
    return out;
  }

  vessel(sprite, frame, x, y, { vx = 0, vy = 0, flash = 0, sunk = 0, wash = 1, wake = 1, flags = 0, reach = 1, awash = 0 } = {}) {
    const bob = this.bob(x, y, reach), cut = sprite.frames[frame], line = sprite.waterline?.[frame];
    y += bob.y;
    if (sunk > 0) {
      this.founder(sprite, frame, x, y, sunk, flags);
      return bob;
    }
    const { under, mask } = this, cast = flags | SILHOUETTE;
    under.frame(sprite, cut, x + 2, y + 4, cast, SHADE);
    under.frame(sprite, cut, x + 1, y + 2, cast, KEEL);
    if (line) under.frame(sprite, line, x, y, cast, WETLINE);
    for (let i = 0; i < HALO.length; i++) {
      const h = HALO[i];
      mask.frame(sprite, cut, x + h[0], y + h[1], cast, rgba(0, h[2] * wash, 0, 0));
    }
    mask.frame(sprite, cut, x, y, cast, rgba(0, 255, awash, 0));
    if (line) {
      const low = Math.abs(bob.roll) > 0.25 ? Math.sign(bob.roll) : 0;
      for (let i = 0; i < AROUND.length; i++) {
        const a = AROUND[i];
        mask.frame(sprite, line, x + a[0], y + a[1], cast, rgba(0, 0, 128, 0));
      }
      if (low) mask.frame(sprite, line, x - low * 2, y, cast, rgba(0, 0, 128, 0));
      mask.frame(sprite, line, x, y, cast, rgba(0, 0, 230, 0));
    }
    this.surface.frame(sprite, cut, x, y, flags, WHITE, flash);
    if (sprite.glow) this.glow.frame(sprite, sprite.glow[frame], x, y, flags);
    if (wake && sprite.outline) {
      const w = (this.wakes[this.wakeCount++] ||= {});
      w.outline = sprite.outline;
      w.x = x;
      w.y = y;
      w.vx = vx;
      w.vy = vy;
      w.power = wake;
    }
    return bob;
  }

  founder(sprite, frame, x, y, sunk, flags) {
    const cut = sprite.frames[frame], glide = Math.round(sunk * cut.h * 0.16),
      split = Math.round(cut.h * Math.max(0, 1 - sunk * 1.45));
    const see = Math.max(0, 1 - Math.max(0, sunk - 0.25) / 0.75);
    this.under.frame(sprite, cut, x + Math.round(sunk * 4), y + glide + Math.round(sunk * 5), flags, rgba(150, 170, 190, 255 * see));
    if (split > 1) {
      const top = this._splitCut;
      top.page = cut.page;
      top.u = cut.u;
      top.v = cut.v;
      top.w = cut.w;
      top.h = split;
      top.ox = cut.ox;
      top.oy = cut.oy;
      this.surface.frame(sprite, top, x, y + glide, flags, rgba(150, 140, 140));
      for (let i = 0; i < RIM.length; i++) {
        const rm = RIM[i];
        this.mask.frame(sprite, top, x + rm[0], y + glide + rm[1], flags | SILHOUETTE, rgba(0, rm[2], 0, 0));
      }
    }
    return see;
  }

  shadow(sprite, frame, x, y, lift = 12, flags = 0, depth = 255) {
    this.mask.frame(sprite, sprite.frames[frame], x + Math.round(lift * 0.62), y + lift, (flags & FLIP) | SILHOUETTE, rgba(depth, 0, 0, 0));
  }

  trail({ outline, x, y, vx, vy, power }) {
    const speed = Math.hypot(vx, vy), upright = Math.abs(vy) >= Math.abs(vx),
      { lines, beam, first, last } = upright ? outline.rows : outline.columns;
    const length = last - first, fast = Math.min(1, speed / 38) * power;
    if (speed < 3) {
      if (this.random() < 0.3) {
        const along = first + this.random() * length, side = (this.random() - 0.5) * beam;
        if (upright) this.splatAt(x + side, y + along, 3, 3, 0.02, 0, 0, 0, 0);
        else this.splatAt(x + along, y + side, 3, 3, 0.02, 0, 0, 0, 0);
      }
      return;
    }
    const ahead = (upright ? vy : vx) > 0, bow = ahead ? last : first, stern = ahead ? first : last, back = ahead ? -1 : 1,
      count = lines.length;
    if (upright) this.splatAt(x, y + bow + back * 3, beam * 0.16 + 2, 4, 0.16 * fast, 0.3 * fast, 0, 0, 0);
    else this.splatAt(x + bow + back * 3, y, 4, beam * 0.16 + 2, 0.16 * fast, 0.3 * fast, 0, 0, 0);
    const lim = count * 0.45;
    for (let i = 0; i < lim; i += 2) {
      const line = lines[ahead ? count - 1 - i : i], k = 1 - i / lim,
        strength = fast * (0.2 + k * 0.5) * (0.4 + this.random() * 0.9), up = 0.05 * fast * k;
      if (upright) {
        this.splatAt(x + line.low - 1, y + line.at, 2.2, 2, up, strength, 0, 0, 0);
        this.splatAt(x + line.high + 1, y + line.at, 2.2, 2, up, strength, 0, 0, 0);
      } else {
        this.splatAt(x + line.at, y + line.low - 1, 2, 2.2, up, strength, 0, 0, 0);
        this.splatAt(x + line.at, y + line.high + 1, 2, 2.2, up, strength, 0, 0, 0);
      }
    }
    const long = length > 300, spread = long ? 0.44 : Math.min(0.62, 9 / Math.max(14, speed) + 0.16);
    const arm = long ? 180 : length * 0.95;
    for (let s = 0; s < arm; s += 3) {
      const fade = 1 - s / arm, wide = beam * 0.3 + s * spread, gate = this.random();
      if (gate > 0.75 && !long) continue;
      const along = bow + back * (s + 5), thick = long ? 2.6 : 1.6, w = long ? 1.4 + s * 0.01 : 2 + s * 0.03;
      const up = 0.035 * fast * fade, foam = (long ? 0.24 + gate * 0.1 : 0.42 * (0.35 + gate)) * fast * fade;
      const jit = long ? 0.6 : 2;
      const sL = -wide + (this.random() - 0.5) * jit;
      if (upright) this.splatAt(x + sL, y + along, w, thick, up, foam, 0, 0, 0);
      else this.splatAt(x + along, y + sL, thick, w, up, foam, 0, 0, 0);
      const sR = wide + (this.random() - 0.5) * jit;
      if (upright) this.splatAt(x + sR, y + along, w, thick, up, foam, 0, 0, 0);
      else this.splatAt(x + along, y + sR, thick, w, up, foam, 0, 0, 0);
    }
    const wash = beam * 0.3, swirl = this.random() - 0.5;
    const sw = wash * (0.6 + this.random() * 0.5);
    if (upright) this.splatAt(x + swirl * wash * 0.8, y + stern + back * 2, sw, 3, 0, 0.75 * fast, 0.5 * fast, 0, 0);
    else this.splatAt(x + stern + back * 2, y + swirl * wash * 0.8, 3, sw, 0, 0.75 * fast, 0.5 * fast, 0, 0);
    const upL = 0.05 * fast * this.random(), s1 = -beam * 0.3 + swirl * 2;
    if (upright) this.splatAt(x + s1, y + stern + back * 3, 2.6, 2.4, upL, 0.5 * fast, 0, 0, 0);
    else this.splatAt(x + stern + back * 3, y + s1, 2.4, 2.6, upL, 0.5 * fast, 0, 0, 0);
    const upR = 0.05 * fast * this.random(), s2 = beam * 0.3 + swirl * 2;
    if (upright) this.splatAt(x + s2, y + stern + back * 3, 2.6, 2.4, upR, 0.5 * fast, 0, 0, 0);
    else this.splatAt(x + stern + back * 3, y + s2, 2.4, 2.6, upR, 0.5 * fast, 0, 0, 0);
    if (upright) this.splatAt(x, y + stern + back * 4, beam * 0.42, 4, 0, 0, 0.34 * fast, 0, 0);
    else this.splatAt(x + stern + back * 4, y, 4, beam * 0.42, 0, 0, 0.34 * fast, 0, 0);
  }

  tick(beats = 1) {
    const gpu = this.gpu, gl = gpu.gl, state = this.state;
    for (let i = 0; i < this.wakeCount; i++) for (let k = 0; k < beats; k++) this.trail(this.wakes[i]);
    gpu.into(this.impulse, CLEAR);
    if (this.splatCount) {
      gpu.use(this.splatProgram);
      gpu.blend('add');
      gpu.attributes(this.splatVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.splatBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.splats, 0, this.splatCount * SPLAT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.splatCount);
      this.splatCount = 0;
    }
    gpu.blend('none');
    let u = gpu.use(this.rippleProgram, this.ripple[0], this.impulse);
    gl.uniform1i(u.uTop, this.top);
    gl.uniform1i(u.uLeft, this.left);
    gl.uniform1f(u.uDamp, 0.965 ** beats);
    gl.uniform1f(u.uSpread, Math.min(0.48, state.ripple * beats));
    gpu.into(this.ripple[1]);
    gpu.fill();
    this.ripple.reverse();
    const scale = state.drift * TICK * beats;
    this.drift[0] += Math.cos(state.wind) * scale;
    this.drift[1] += Math.sin(state.wind) * scale;
    const stepX = Math.trunc(this.drift[0]), stepY = Math.trunc(this.drift[1]);
    this.drift[0] -= stepX;
    this.drift[1] -= stepY;
    const waves = this.waveTextures.get(state) || this.waveTextures.values().next().value;
    u = gpu.use(this.foamProgram, this.foam[0], this.impulse, waves, this.laceTexture, this.targets.terrain);
    this.field(u);
    gl.uniform1f(u.uTear, 0.24 * beats);
    gl.uniform1i(u.uTop, this.top);
    gl.uniform1i(u.uLeft, this.left);
    gl.uniform2i(u.uDrift, stepX, stepY);
    gl.uniform2i(u.uMid, this.moved[0], this.moved[1]);
    gl.uniform1f(u.uCap, state.caps[0]);
    gl.uniform1f(u.uCapGain, state.caps[1]);
    gl.uniform4f(u.uDecay, state.fade[0] * beats, state.fade[1] * beats, 0.004 * beats, 0.02 * beats);
    gl.uniform1f(u.uGrain, this.random() * 40);
    gl.uniform2fv(u.uBase, this.base);
    gpu.into(this.foam[1]);
    gpu.fill();
    this.foam.reverse();
  }

  field(u) {
    const gl = this.gpu.gl;
    gl.uniform1f(u.uTime, this.time);
    gl.uniform4fv(u.uSwell, this.swell);
    gl.uniform4fv(u.uSwellMove, this.swellMove);
    const m = this.state.mountain;
    gl.uniform4f(u.uMount, m ? 1 / m.length : 1, m ? m.height : 0, m ? this.climb : 0, m ? m.breaks : 9);
    const roll = this.state.roll, train = m || roll;
    gl.uniform4f(u.uRoll, roll ? 1 / roll.length : 1, roll ? this.climb % 1024 : 0, roll ? roll.height : 0, roll ? roll.lag : 0);
    if (train) gl.uniform2f(u.uMountDir, Math.cos(train.heading), Math.sin(train.heading));
  }

  update(dt) {
    const state = this.state, w = state.wind, t = this.time, moved = this.moved;
    if (state.drawn) this.setDown(state.drawn);
    else {
      const mid = state.mid, sm = state.small;
      let a = w - mid.spread, d = t * mid.speed;
      moved[0] = -Math.round(Math.cos(a) * d);
      moved[1] = -Math.round(Math.sin(a) * d);
      a = w + mid.spread;
      d = t * mid.speed * 0.86;
      moved[2] = -Math.round(Math.cos(a) * d);
      moved[3] = -Math.round(Math.sin(a) * d);
      a = w - sm.spread;
      d = t * sm.speed;
      moved[4] = -Math.round(Math.cos(a) * d);
      moved[5] = -Math.round(Math.sin(a) * d);
      a = w + sm.spread;
      d = t * sm.speed * 0.86;
      moved[6] = -Math.round(Math.cos(a) * d);
      moved[7] = -Math.round(Math.sin(a) * d);
      const cw = Math.cos(w), sw = Math.sin(w);
      moved[8] = -Math.round(cw * state.chop.speed * t);
      moved[9] = -Math.round(sw * state.chop.speed * t);
      moved[10] = -Math.round(cw * state.rollers.speed * t);
      moved[11] = -Math.round(sw * state.rollers.speed * t);
    }
    const beats = this.half ? 2 : 1, beat = TICK * beats;
    this.pending = Math.min(this.pending + dt, TICK * 3);
    while (this.pending >= beat) {
      this.pending -= beat;
      this.tick(beats);
    }
  }

  daybreak(hour) {
    hour = Math.round(hour * 48) / 48;
    if (hour !== this.hour) this.uniforms = null;
    this.hour = hour;
  }

  flare(x, y, radius, power, near, bright) {
    this.flash = { path: [x + MARGIN, y + MARGIN, radius, power], gild: new Float32Array([...rgb(near), ...rgb(bright)]) };
  }

  colours() {
    const { state, hour } = this, dawn = state.dawn, steps = state.ramp.length, last = i => Math.min(steps - 1, i);
    const at = (day, first) => {
      const b = rgb(day);
      if (!first || hour >= 1) return b;
      const a = rgb(first);
      return b.map((v, i) => a[i] + (v - a[i]) * hour);
    };
    const list = (count, pick) => new Float32Array(Array.from({ length: count }, (_, i) => pick(i)).flat());
    return {
      ramp: list(TONES, i => [...at(state.ramp[last(i)], dawn?.ramp[last(i)]), 1]),
      foam: list(3, i => at(state.foam[i], dawn?.foam[i])),
      bloom: list(2, i => rgb(state.bloom?.colors[i] || '#000000')),
      shade: at(state.shade, dawn?.shade),
      dawn: [...rgb(dawn?.light || '#000000'), dawn?.warmth ? dawn.warmth[0] + (dawn.warmth[1] - dawn.warmth[0]) * hour : 0],
      cool: at('#ffffff', dawn?.cool),
      gild: list(2, i => rgb(dawn?.gild?.[i] || '#000000')),
      warm: list(3, i => rgb(dawn?.warm?.[i] || '#000000')),
      sheen: list(3, i => rgb(state.drawn?.sheen?.[i] || '#000000')),
      lamp: list(3, i => rgb(state.drawn?.lamp?.[i] || '#000000')),
      lump: list(4, i => at(state.drawn?.lump?.[i] || '#000000', dawn?.lump?.[i])),
      path: dawn ? [...dawn.path.slice(0, 3), dawn.path[3] * (1 - hour) + dawn.path[4] * hour] : [0, 0, 1, 0],
      lane: dawn?.lane || [0, 0, 0, 0],
    };
  }

  tones() {
    if (!this.uniforms) this.gpu.list(this.list, 0, (this.uniforms = this.colours()).ramp);
    return this.uniforms;
  }

  fill(layer, target, light, ground = CLEAR, blend) {
    if (!layer.count && target.bare) return;
    this.gpu.into(target, ground);
    const opts = this._fillOpts;
    opts.light = light;
    opts.blend = blend;
    this.batch.draw(layer, target, opts);
    target.bare = !layer.count;
  }

  render(scene, light, ambient, hull = ambient) {
    const { gpu, batch, targets: t, state } = this, gl = gpu.gl;
    this.fill(this.terrain, t.terrain, light, WHOLE, 'min');
    this.fill(this.bed, t.bed, light);
    this.fill(this.under, t.under, light);
    this.fill(this.surface, t.surface, light);
    this.fill(this.mask, t.mask, light, CLEAR, 'max');
    if (state.drawn) return this.paint(scene, light, ambient, hull);
    const k = this.tones();
    gpu.into(scene);
    gpu.blend('none');
    const u = gpu.use(
      this.program,
      t.terrain,
      t.under,
      t.surface,
      t.mask,
      light,
      this.ripple[0],
      this.foam[0],
      this.laceTexture,
      this.waveTextures.get(state),
      t.bed,
      this.list,
    );
    this.field(u);
    gl.uniform1i(u.uTop, this.top);
    gl.uniform1i(u.uLeft, this.left);
    gl.uniform2fv(u.uBase, this.base);
    gl.uniform2f(u.uWind, Math.cos(state.wind), Math.sin(state.wind));
    gl.uniform4f(u.uStroke, state.chop.cover, state.rollers.cover, state.shoal[0], state.shoal[1]);
    gl.uniform2iv(u.uMid, this.moved);
    gl.uniform3fv(u.uAmbient, state.land || ambient);
    gl.uniform3fv(u.uHull, hull);
    gl.uniform4f(u.uCloud, this.time * state.cloud.speed, state.cloud.cover, state.cloud.dark, 0);
    const eye = state.eye;
    gl.uniform4f(u.uEye, eye.x + MARGIN + this.across, eye.y - this.scroll, eye.radius, eye.power);
    gl.uniform1f(u.uSteps, state.ramp.length);
    gl.uniform2fv(u.uLevel, state.level);
    gl.uniform3fv(u.uFoamColor, k.foam);
    gl.uniform3fv(u.uShade, k.shade);
    gl.uniform4fv(u.uDawn, k.dawn);
    gl.uniform3fv(u.uCool, k.cool);
    gl.uniform4fv(u.uPath, this.flash?.path || k.path);
    gl.uniform3fv(u.uGild, this.flash?.gild || k.gild);
    this.flash = null;
    gl.uniform1f(u.uLustre, state.lustre);
    gl.uniform4fv(u.uStrength, state.strength);
    gl.uniform2fv(u.uSun, state.sun);
    gl.uniform1f(u.uShore, state.shore);
    gl.uniform1f(u.uDepthNoise, state.depthNoise);
    gl.uniform1f(u.uWash, state.wash);
    gl.uniform1f(u.uStreak, state.streak);
    gl.uniform4f(u.uBloom, state.bloom.power, state.bloom.crest, state.bloom.crests, 0);
    gl.uniform3fv(u.uBloomColor, k.bloom);
    const across = Math.ceil(this.w / GRID) + 1, down = Math.ceil(this.h / GRID) + 1;
    gl.uniform3i(u.uGrid, across, this.w, this.h);
    gpu.attributes(gpu.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (across * 2 + 4) * down);
    this._glowOpts.light = light;
    batch.draw(this.glow, scene, this._glowOpts);
  }

  paint(scene, light, ambient, hull) {
    const { gpu, batch, targets: t, state } = this, gl = gpu.gl;
    this.fill(this.marks, t.marks, light);
    this.fill(this.froth, t.froth, light, FROTH);
    this.fill(this.leaf, t.leaf, light, LEAF);
    const k = this.tones();
    gpu.into(scene);
    gpu.blend('none');
    const u = gpu.use(this.drawn, t.terrain, t.under, t.surface, t.mask, light, this.ripple[0], this.foam[0], this.laceTexture, t.bed, t.marks, t.froth, t.leaf, this.list);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1i(u.uTop, this.top);
    gl.uniform1i(u.uLeft, this.left);
    gl.uniform2fv(u.uBase, this.base);
    gl.uniform2fv(u.uSun, state.sun);
    gl.uniform1f(u.uSteps, state.ramp.length);
    gl.uniform3fv(u.uFoamColor, k.foam);
    gl.uniform3fv(u.uAmbient, ambient);
    gl.uniform3fv(u.uHull, hull);
    gl.uniform3fv(u.uShade, k.shade);
    gl.uniform3fv(u.uCool, k.cool);
    gl.uniform1f(u.uWash, state.wash);
    gl.uniform4fv(u.uPath, this.flash?.path || k.path);
    gl.uniform4fv(u.uLane, this.flash ? ZERO_LANE : k.lane);
    gl.uniform3fv(u.uWarm, this.flash ? [...this.flash.gild.slice(0, 3), ...this.flash.gild] : k.warm);
    gl.uniform4f(u.uWater, state.drawn.floor || 0, state.drawn.chop || 1, state.drawn.quay || 0, state.drawn.rain || 0);
    gl.uniform3fv(u.uSheen, k.sheen);
    gl.uniform3fv(u.uLamp, k.lamp);
    gl.uniform3fv(u.uLump, k.lump);
    this.field(u);
    this.flash = null;
    gpu.fill();
    this._glowOpts.light = light;
    batch.draw(this.glow, scene, this._glowOpts);
  }
}
