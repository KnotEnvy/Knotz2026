import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname;
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 255];
const ramp = (...list) => list.map(hex);
const STEEL = ramp('#1a2230', '#2b3747', '#44566a', '#667c8c', '#92a5a8', '#c9d2c4');
const DECK = ramp('#33262f', '#54393b', '#7c5446', '#a5745a', '#c79b78', '#e4c7a0');
const RUST = ramp('#3a1622', '#6b2229', '#a33a2c', '#d4603a', '#ee9a58', '#ffd49a');
const IVORY = ramp('#2a2c44', '#4c5670', '#7d8b9c', '#b1bdbd', '#dfe2cf', '#fff9e2');
const LEAF = ramp('#0c2a2c', '#134034', '#205a38', '#3a7a3c', '#66993f', '#a3b94e');
const SAND = ramp('#8a6a55', '#b08e68', '#cfb283', '#e6d0a0', '#f4e6bd');
const ROCK = ramp('#2c2a38', '#4a4450', '#70655f', '#988a74', '#bcae8c');
const LIGHT = (v => v.map(n => n / Math.hypot(...v)))([-.62, -.62, .82]);

let seed = 1;
const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function value(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
}
const fbm = (x, y, s) => value(x, y, s) * .55 + value(x * 2.1, y * 2.1, s + 1) * .3 + value(x * 4.3, y * 4.3, s + 2) * .15;

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.data = Buffer.alloc(w * h * 4); }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h && c) this.data.set(c, (y * this.w + x) * 4); }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.data[(y * this.w + x) * 4 + 3] : 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
}

function shade(height, mat, w, h, cut = 0) {
  const pix = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const z = height(x, y);
    if (z <= cut) continue;
    const m = mat(x, y, z), l = Math.max(cut, height(x - 1, y)), r = Math.max(cut, height(x + 1, y)), t = Math.max(cut, height(x, y - 1)), b = Math.max(cut, height(x, y + 1));
    const nx = (l - r) / 2, ny = (t - b) / 2, n = Math.hypot(nx, ny, 1.6);
    const lit = (nx * LIGHT[0] + ny * LIGHT[1] + 1.6 * LIGHT[2]) / n;
    let dark = 0;
    for (let k = 1; k < 7; k++) if (height(x - k, y - k) > z + k * .95 + .4) dark = 1;
    pix.set(x, y, m[clamp(Math.round((lit - .02) * (m.length - .6)) - dark * 2, 0, m.length - 1)]);
  }
  return pix;
}

const sprites = [];
const sprite = (name, w, h, frames, tags = [], ms = 80) => sprites.push({ name, w, h, frames, tags, ms });

function hullShape(L, B, bow, stern) {
  return t => t < 0 || t > 1 ? 0 : B / 2 * Math.min(1, (t / bow) ** .62) * (1 - stern * smooth(.72, 1, t) * .5);
}
function ship(name, L, B, build) {
  const w = B + 10, h = L + 12, cx = w / 2, top = 5, half = hullShape(L, B, .42, .5);
  const color = new Pix(w, h), mask = new Pix(w, h), glow = new Pix(w, h);
  const inside = (x, y) => Math.abs(x + .5 - cx) < half((y + .5 - top) / L);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) ? -1 : !inside(x + 1, y) ? 1 : 0, two = !inside(x - 2, y) || !inside(x + 2, y);
    const south = !inside(x, y + 1) || !inside(x, y + 2) || !inside(x, y + 3) || !inside(x, y + 4), north = !inside(x, y - 1);
    let c;
    if (edge || north) { c = edge > 0 ? STEEL[1] : STEEL[2]; mask.set(x, y, [255, 255, 255, 255]); }
    else if (south && y > top + L * .8) { c = STEEL[y % 5 === 0 ? 1 : 2]; if (!inside(x, y + 2)) mask.set(x, y, [255, 255, 255, 255]); }
    else if (two) c = x < cx ? STEEL[5] : STEEL[3];
    else c = y < top + L * .24 ? STEEL[3 + (x < cx ? 1 : 0)] : DECK[(x % 4 === 0 ? 2 : 3)];
    color.set(x, y, c);
  }
  const tall = [];
  const block = (x, y, bw, bh, z, m, face = 4) => tall.push({ x: Math.round(cx + x), y: Math.round(top + y), bw, bh, z, m, face });
  build({ block, color, glow, cx, top, L, B });
  for (const b of tall) {
    for (let j = 0; j < b.bh; j++) for (let i = 0; i < b.bw; i++) {
      const X = b.x + i + b.z, Y = b.y + j + b.z;
      if (inside(X, Y) && color.get(X, Y)) color.set(X, Y, inside(X + 1, Y) ? DECK[1] : STEEL[1]);
    }
  }
  for (const b of tall) {
    for (let j = 0; j < b.bh; j++) for (let i = 0; i < b.bw; i++) {
      const front = j >= b.bh - b.face, e = i === 0 || j === 0 ? 1 : 0, r = i === b.bw - 1;
      color.set(b.x + i, b.y + j, front ? b.m[r ? 0 : j === b.bh - b.face ? 2 : 1] : b.m[r ? 2 : e ? b.m.length - 1 : 3]);
      if (front && j === b.bh - b.face + 1 && i % 3 === 1 && b.z > 2 && b.bw > 6) { color.set(b.x + i, b.y + j, hex('#ffe08a')); glow.set(b.x + i, b.y + j, hex('#ffe08a')); }
    }
  }
  sprite(name, w, h, [{ color, waterline: mask, glow }]);
}
ship('gunboat', 60, 24, ({ block, color, cx, top }) => {
  block(-6, 24, 12, 15, 4, STEEL, 5); block(-4, 26, 8, 6, 3, STEEL, 2); block(-3, 41, 6, 6, 2, RUST, 2);
  block(-7, 48, 4, 5, 1, STEEL, 1); block(3, 48, 4, 5, 1, STEEL, 1);
  for (let i = 0; i < 6; i++) { color.set(cx - 1 + (i % 2), top + 8 + i, STEEL[1]); }
  color.rect(cx - 8, top + 21, 16, 2, RUST[2]);
});
ship('destroyer', 134, 38, ({ block, color, cx, top }) => {
  block(-11, 46, 22, 21, 5, STEEL, 6); block(-7, 49, 14, 10, 4, STEEL, 3); block(-4, 52, 8, 4, 3, IVORY, 1);
  block(-6, 73, 12, 12, 5, RUST, 4); block(-3, 75, 6, 5, 1, ramp('#0d0f16', '#0d0f16', '#0d0f16', '#0d0f16', '#0d0f16', '#262a34'), 1);
  block(-9, 92, 18, 13, 4, STEEL, 4); block(-14, 74, 4, 12, 1, IVORY, 1); block(10, 74, 4, 12, 1, IVORY, 1);
  color.rect(cx - 13, top + 40, 26, 2, RUST[2]); color.rect(cx - 13, top + 110, 26, 1, RUST[3]);
  for (const y of [20, 24, 28]) color.rect(cx - 2, top + y, 4, 1, STEEL[1]);
});
ship('skiff', 19, 9, ({ block, color, cx, top }) => { block(-2, 8, 4, 6, 2, IVORY, 2); color.rect(cx - 1, top + 4, 2, 2, RUST[3]); });

function craft({ size, wing, sweep, body, tail, mat, roll = 0, turn = 0 }) {
  const w = size, h = size, c = Math.cos(turn), s = Math.sin(turn), squeeze = Math.cos(roll * .9);
  const z = (px, py) => {
    const dx = px + .5 - w / 2, dy = py + .5 - h / 2;
    let x = (dx * c + dy * s) / squeeze, y = -dx * s + dy * c;
    const tilt = x * Math.sin(roll) * .5;
    let best = 0;
    const f = clamp(1 - (x / body[0]) ** 2 - (Math.abs(y - body[2]) / body[1]) ** 2.4);
    if (f > 0) best = Math.max(best, 2.2 + 4.2 * Math.sqrt(f));
    const ax = Math.abs(x), front = wing[1] + ax * sweep, back = wing[2] + ax * sweep * .32;
    if (ax < wing[0] && y > front && y < back) best = Math.max(best, 2.4 + 1.1 * clamp((y - front) / 3) * clamp((back - y) / 4) + tilt);
    const tf = tail[1] + ax * .7, tb = tail[2] + ax * .3;
    if (ax < tail[0] && y > tf && y < tb) best = Math.max(best, 2.8 + tilt);
    if (Math.abs(ax - tail[0] * .62) < 1 && y > tail[1] && y < tail[2] + 1) best = Math.max(best, 5 + tilt);
    return best;
  };
  const pick = (px, py, v) => {
    const dx = px + .5 - w / 2, dy = py + .5 - h / 2, x = (dx * c + dy * s) / squeeze, y = -dx * s + dy * c;
    return mat(Math.abs(x), y, v);
  };
  return shade(z, pick, w, h);
}
const kestrel = roll => craft({ size: 48, wing: [22, -4, 8], sweep: .55, body: [4.6, 21, -1], tail: [9, 12, 17], roll,
  mat: (x, y) => x < 2.6 && y < -4 && y > -12 ? ramp('#12304a', '#1d5470', '#2f86a0', '#62c2cc', '#b9f2ec') : x > 17 || (y > -1 && y < 1.5 && x > 6) ? RUST : IVORY });
sprite('kestrel', 48, 48, [-1, -.66, -.33, 0, .33, .66, 1].map(r => ({ color: kestrel(r * 1.0) })), [{ name: 'bank', from: 0, to: 6 }]);
const dir = make => Array.from({ length: 16 }, (_, i) => ({ color: make(i / 16 * Math.PI * 2) }));
sprite('scout', 28, 28, dir(turn => craft({ size: 28, wing: [12, -3, 4], sweep: .5, body: [2.9, 11.5, 0], tail: [5, 7, 10], turn,
  mat: (x, y) => x < 1.8 && y < -2 && y > -6 ? ramp('#1c1420', '#40202a', '#8a3a30', '#ffb45c') : x > 8 ? IVORY : RUST })), [{ name: 'dir', from: 0, to: 15 }]);
sprite('bomber', 48, 48, [{ color: craft({ size: 48, wing: [22, -7, 4], sweep: .2, body: [5, 20, 1], tail: [10, 13, 18], turn: Math.PI,
  mat: (x, y) => (x > 9 && x < 12) || (x < 2.4 && y < -9) ? RUST : STEEL }) }]);
sprite('turret', 24, 24, dir(turn => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return shade((px, py) => {
    const dx = px + .5 - 12, dy = py + .5 - 12, x = dx * c + dy * s, y = -dx * s + dy * c;
    if (Math.abs(x) < 4.6 && Math.abs(y - 1) < 5.4 && Math.abs(x) + Math.abs(y - 1) < 8) return 4;
    if (Math.abs(Math.abs(x) - 2) < .9 && y < 0 && y > -11) return 3;
    return 0;
  }, () => STEEL, 24, 24);
}), [{ name: 'dir', from: 0, to: 15 }]);

const FIRE = ramp('#fff8dc', '#ffe28a', '#ffb347', '#f2762e', '#b83c2c', '#6d2a35');
const SMOKE = ramp('#2a2836', '#3e3a48', '#5a545e', '#7c7474', '#a29a90');
function blast(size, count, name, puffs) {
  const lumps = Array.from({ length: puffs }, () => { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * size * .19; return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: size * (.1 + rnd() * .1), t: rnd() * .25 }; });
  const frames = Array.from({ length: count }, (_, f) => {
    const k = f / (count - 1), pix = new Pix(size, size), c = size / 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let z = 0, heat = 0;
      for (const l of lumps) {
        const a = clamp((k - l.t * .5) / (1 - l.t * .5)), grow = .55 + 1.1 * Math.sqrt(a), px = c + l.x * (1 + a * 1.1), py = c + l.y * (1 + a) - a * size * .06, r = l.r * grow * (1 - smooth(.72, 1, a));
        const d = Math.hypot(x + .5 - px, y + .5 - py) / Math.max(.01, r);
        if (d < 1) { const v = Math.sqrt(1 - d * d); if (v > z) { z = v; heat = 1 - a * 1.6 + v * .35 + ((px - x) + (py - y)) / r * .1; } }
      }
      if (k < .12) { const d = Math.hypot(x + .5 - c, y + .5 - c); if (d < size * (.16 + k * 1.3)) { z = 1; heat = 1.4; } }
      if (!z) continue;
      if (heat > .28) pix.set(x, y, FIRE[clamp(Math.floor((1.25 - heat) * 5.6), 0, 5)]);
      else { const lit = heat * 2 + z * 2.1 + .8; pix.set(x, y, SMOKE[clamp(Math.floor(lit), 0, 4)]); }
    }
    return { color: pix };
  });
  sprite(name, size, size, frames, [{ name: 'play', from: 0, to: count - 1 }], 55);
}
seed = 7; blast(38, 10, 'blast_small', 7);
seed = 21; blast(74, 14, 'blast_medium', 13);
seed = 5; blast(136, 17, 'blast_large', 22);
seed = 3;
sprite('smoke', 16, 16, Array.from({ length: 6 }, (_, f) => {
  const r = 3 + f * .9, pix = new Pix(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.min(Math.hypot(x - 7.5, y - 7) / r, Math.hypot(x - 5, y - 9) / (r * .7), Math.hypot(x - 10, y - 9.5) / (r * .62));
    if (d < 1 && (f < 4 || hash(x >> 1, y >> 1, f) > (f - 3) * .3)) pix.set(x, y, SMOKE[clamp(Math.round(3.4 - (x + y - 11) * .22 - f * .25), 0, 4)]);
  }
  return { color: pix };
}), [{ name: 'play', from: 0, to: 5 }], 90);
const FOAM = ramp('#3f8f9c', '#8cc9c4', '#d6f0e2', '#fbfff4');
sprite('splash', 16, 24, Array.from({ length: 7 }, (_, f) => {
  const pix = new Pix(16, 24), k = f / 6, up = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 13;
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) / 4, x = 7.5 + a * (1.5 + k * 5.5), hgt = up * (1 - Math.abs(a) * .75);
    for (let j = 0; j < hgt; j++) if (k < .5 || hash(i, j >> 1, 3) > (k - .45) * 1.7) pix.set(x + (j > hgt * .6 ? a : 0), 18 - j, FOAM[clamp(1 + Math.round(j / hgt * 2 - a * .6), 0, 3)]);
  }
  return { color: pix };
}), [{ name: 'play', from: 0, to: 6 }], 50);
seed = 11;
sprite('splash_large', 40, 52, Array.from({ length: 10 }, (_, f) => {
  const pix = new Pix(40, 52), k = f / 9, up = Math.sin(Math.min(1, k * 1.15) ** .7 * Math.PI) * 38;
  for (let i = 0; i < 27; i++) {
    const a = (i - 13) / 13, x = 19.5 + a * (6 + k * 11), hgt = up * (1 - Math.abs(a) ** 1.4 * .85) * (.75 + hash(i, 1, 9) * .35);
    for (let j = 0; j < hgt; j++) if (hash(i, j >> 2, 5) > (k - .4) * 1.6) pix.set(x + a * (j / 38) * 6, 42 - j + Math.abs(a) * -2, FOAM[clamp(Math.round(.7 + j / hgt * 2.2 - a * .9), 0, 3)]);
  }
  return { color: pix };
}), [{ name: 'play', from: 0, to: 9 }], 60);

const GLYPHS = {
  '!': '1/1/1/1/1/0/1', '%': '11001/11010/00010/00100/01000/01011/10011', '(': '01/10/10/10/10/10/01', ')': '10/01/01/01/01/01/10', '+': '000/000/010/111/010/000/000', ',': '00/00/00/00/00/01/10',
  '-': '000/000/000/111/000/000/000', '.': '0/0/0/0/0/0/1', '/': '0001/0001/0010/0010/0100/1000/1000', ':': '0/0/1/0/0/1/0', "'": '1/1/0/0/0/0/0', '*': '00000/10101/01110/11111/01110/10101/00000',
  0: '01110/11011/11011/11011/11011/11011/01110', 1: '00110/01110/00110/00110/00110/00110/01111', 2: '11110/00011/00011/01110/11000/11000/11111', 3: '11110/00011/00011/01110/00011/00011/11110', 4: '00111/01011/11011/11011/11111/00011/00011',
  5: '11111/11000/11110/00011/00011/11011/01110', 6: '01110/11000/11000/11110/11011/11011/01110', 7: '11111/00011/00011/00110/01100/01100/01100', 8: '01110/11011/11011/01110/11011/11011/01110', 9: '01110/11011/11011/01111/00011/00011/01110',
  A: '01110/11011/11011/11111/11011/11011/11011', B: '11110/11011/11011/11110/11011/11011/11110', C: '01110/11011/11000/11000/11000/11011/01110', D: '11110/11011/11011/11011/11011/11011/11110', E: '1111/1100/1100/1110/1100/1100/1111', F: '1111/1100/1100/1110/1100/1100/1100',
  G: '01111/11000/11000/11011/11011/11011/01111', H: '11011/11011/11011/11111/11011/11011/11011', I: '11/11/11/11/11/11/11', J: '00011/00011/00011/00011/11011/11011/01110', K: '11011/11011/11110/11100/11110/11011/11011', L: '1100/1100/1100/1100/1100/1100/1111',
  M: '1100011/1110111/1111111/1101011/1100011/1100011/1100011', N: '110011/111011/111111/110111/110011/110011/110011', O: '01110/11011/11011/11011/11011/11011/01110', P: '11110/11011/11011/11110/11000/11000/11000', Q: '01110/11011/11011/11011/11011/11110/01101',
  R: '11110/11011/11011/11110/11110/11011/11011', S: '01111/11000/11000/01110/00011/00011/11110', T: '111111/001100/001100/001100/001100/001100/001100', U: '11011/11011/11011/11011/11011/11011/01110', V: '11011/11011/11011/11011/11011/01110/00100', W: '1100011/1100011/1100011/1101011/1111111/1110111/1100011',
  X: '11011/11011/01110/00100/01110/11011/11011', Y: '11011/11011/11011/01110/00100/00100/00100', Z: '11111/00011/00110/00100/01100/11000/11111',
};
sprite('font', 8, 8, Array.from({ length: 59 }, (_, i) => {
  const pix = new Pix(8, 8), rows = (GLYPHS[String.fromCharCode(32 + i)] || '').split('/');
  rows.forEach((row, y) => [...row].forEach((bit, x) => bit === '1' && pix.set(x, y, [255, 255, 255, 255])));
  return { color: pix };
}));

function round(name, size, colors) {
  const pix = new Pix(size, size), c = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const d = Math.hypot(x + .5 - c, y + .5 - c) / (size / 2); if (d < 1.02) pix.set(x, y, colors[d > .78 ? 0 : d > .45 ? 1 : 2]); }
  sprite(name, size, size, [{ color: pix }]);
}
for (const [kind, edge, mid, core] of [['red', '#7a1030', '#ff3b4e', '#fff0e0'], ['amber', '#7c2a08', '#ff9a1f', '#fff6c8'], ['rose', '#6a0f48', '#ff4fa0', '#ffe8f4'], ['magenta', '#4c0f6a', '#e645ff', '#ffe6ff'],
  ['cyan', '#0c3c78', '#35c8ff', '#eaffff'], ['void', '#1c0838', '#8a3cff', '#20082c'], ['mirror', '#3a4a6a', '#c8dcff', '#ffffff'], ['shard', '#28506a', '#a8f0ff', '#ffffff']]) round('bullet_' + kind, 7, [edge, mid, core].map(hex));
const shot = new Pix(3, 12);
for (let y = 0; y < 12; y++) { shot.set(1, y, hex(y < 8 ? '#fffbe0' : '#ffc45a')); if (y > 1 && y < 9) { shot.set(0, y, hex('#ffb03c')); shot.set(2, y, hex('#ff8a2c')); } }
sprite('shot', 3, 12, [{ color: shot }]);
const LETTER = { power: '#ffd23c', escort: '#5cff8a', sidewinder: '#ff8a3c', signature: '#fff08a', shield: '#4cd8ff', reflector: '#c08aff', bomb: '#ff5a5a' };
for (const [kind, c] of Object.entries(LETTER)) {
  const frames = Array.from({ length: 4 }, (_, f) => {
    const pix = new Pix(18, 18);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const d = Math.abs(x - 8.5) + Math.abs(y - 8.5); if (d < 9) pix.set(x, y, d > 7.4 ? hex('#fffdf0') : d > 6 ? hex(c) : hex(f % 2 ? '#1c2634' : '#2c3a4c')); }
    return { color: pix };
  });
  sprite('pickup_' + kind, 18, 18, frames, [], 120);
}

function island(name, w, h, salt, land, extraDepth, trees) {
  const field = new Float32Array(w * h), color = new Pix(w, h), depth = new Pix(w, h), bed = new Pix(w, h);
  const grey = v => { const n = clamp(Math.round(v * 255), 0, 255); return [n, n, n, 255]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) field[y * w + x] = land(x, y) + (fbm(x / 26, y / 26, salt) - .5) * 26 + (fbm(x / 9, y / 9, salt + 5) - .5) * 7;
  const at = (x, y) => field[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = at(x, y);
    if (v > 0) {
      const slope = at(x - 2, y - 2) - at(x + 2, y + 2);
      let c = SAND[clamp(Math.round(2.6 - slope * .16 + (v > 5 ? .5 : 0) - (v < 1.5 ? 1.5 : 0)), 0, 4)];
      color.set(x, y, c);
    }
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y), out = Math.max(0, -v), extra = extraDepth(x, y) + (fbm(x / 34, y / 34, salt + 9) - .5) * 40;
    let d = Math.min(smooth(0, 62, out) * .92 + smooth(26, 60, out) * .1, clamp(1 - extra / 40, .1, 1));
    d = Math.max(d, 1 - edge / 26);
    if (d < .995) depth.set(x, y, grey(d));
    const patch = fbm(x / 13, y / 13, salt + 20), ridge = fbm(x / 5, y / 5, salt + 30);
    if (v <= 0 && d < .8 && d > .1) { if (patch > .56 && ridge > .4) bed.set(x, y, grey(ridge > .56 ? .25 : .5)); else if (patch < .34 && (y + Math.floor(x / 5 + fbm(x / 9, y / 9, 3) * 6)) % 6 === 0) bed.set(x, y, grey(.75)); }
  }
  const crowns = [];
  for (let i = 0; i < trees * 30 && crowns.length < trees; i++) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h), v = at(x, y);
    if (v > 7 && fbm(x / 20, y / 20, salt + 40) + v * .012 > .42) crowns.push({ x, y, r: 3 + rnd() * 3.5 + Math.min(3, v * .08) });
  }
  crowns.sort((a, b) => a.y - b.y);
  for (const t of crowns) for (let j = -t.r; j <= t.r; j++) for (let i = -t.r; i <= t.r; i++) if (i * i + j * j < t.r * t.r && color.get(Math.floor(t.x + i + 3), Math.floor(t.y + j + 4))) color.set(t.x + i + 3, t.y + j + 4, SAND[0]);
  for (const t of crowns) for (let j = -t.r; j <= t.r; j++) for (let i = -t.r; i <= t.r; i++) {
    const d = Math.hypot(i, j) / t.r, lump = hash(Math.floor((t.x + i) / 2), Math.floor((t.y + j) / 2), salt);
    if (d > 1 - lump * .3) continue;
    color.set(t.x + i, t.y + j, LEAF[clamp(Math.round(2.4 - (i + j) / t.r * 1.5 + (lump - .5) * 1.3 - (d > .8 ? .6 : 0)), 0, 5)]);
  }
  sprite(name, w, h, [{ color, depth, seabed: bed }]);
}
seed = 31;
island('atoll', 230, 330, 2, (x, y) => { const d = Math.hypot((x - 96) / 1, (y - 165) / 1.5), a = Math.atan2(y - 165, x - 96); return 24 - Math.abs(d - 62) - 26 * smooth(.2, .9, Math.cos(a - .5)) - 14 * smooth(.6, 1, Math.cos(a + 2)); },
  (x, y) => 24 - Math.max(0, Math.hypot((x - 96), (y - 165) / 1.5) - 58) * .9, 170);
island('islet', 150, 150, 5, (x, y) => 28 - Math.hypot((x - 72) * 1.1, (y - 74)), (x, y) => -20, 50);
island('reef', 200, 240, 8, (x, y) => -30 + 24 * Math.exp(-(((x - 120) / 9) ** 2 + ((y - 110) / 26) ** 2)), (x, y) => 34 - Math.hypot((x - 100) * .62, (y - 120) * .42 + Math.sin(x / 24) * 12), 0);

const scratch = await mkdtemp(join(tmpdir(), 'storm-atlas-dev-'));
try {
  const job = [];
  for (const [i, s] of sprites.entries()) {
    const names = Object.keys(s.frames[0]), layers = [];
    for (const name of names) {
      const files = [];
      for (const [f, frame] of s.frames.entries()) { const file = join(scratch, i + '-' + name + '-' + f); await writeFile(file, frame[name].data); files.push(file); }
      layers.push({ name, files });
    }
    job.push({ path: join(here, s.name + '.aseprite'), w: s.w, h: s.h, frames: s.frames.length, ms: s.frames.map(() => s.ms), layers, tags: s.tags });
  }
  await writeFile(join(scratch, 'job.json'), JSON.stringify(job));
  execFileSync(process.env.ASEPRITE || 'aseprite', ['--batch', '--script-param', 'job=' + join(scratch, 'job.json'), '--script', join(here, 'pack.lua')], { stdio: 'inherit' });
  console.log('Wrote ' + job.length + ' stand-in sprites');
} finally { await rm(scratch, { recursive: true, force: true }); }
