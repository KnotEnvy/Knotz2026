import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decks, orbit } from './sky.mjs';

const here = import.meta.dirname;
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 255];
const ramp = (...list) => list.map(hex);
const STEEL = ramp('#1a2230', '#2b3747', '#44566a', '#667c8c', '#92a5a8', '#c9d2c4');
const DECK = ramp('#33262f', '#54393b', '#7c5446', '#a5745a', '#c79b78', '#e4c7a0');
const RUST = ramp('#3a1622', '#6b2229', '#a33a2c', '#d4603a', '#ee9a58', '#ffd49a');
const IVORY = ramp('#2a2c44', '#4c5670', '#7d8b9c', '#b1bdbd', '#dfe2cf', '#fff9e2');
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
const turned = pix => { const out = new Pix(pix.h, pix.w); for (let y = 0; y < pix.h; y++) for (let x = 0; x < pix.w; x++) if (pix.get(x, y)) out.data.set(pix.data.subarray((y * pix.w + x) * 4, (y * pix.w + x) * 4 + 4), (x * pix.h + pix.h - 1 - y) * 4); return out; };
function ship(name, L, B, build, turn = false) {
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
  if (turn) sprite(name, h, w, [{ color: turned(color), waterline: turned(mask), glow: turned(glow) }]);
  else sprite(name, w, h, [{ color, waterline: mask, glow }]);
}
ship('destroyer', 134, 38, ({ block, color, cx, top }) => {
  block(-11, 46, 22, 21, 5, STEEL, 6); block(-7, 49, 14, 10, 4, STEEL, 3); block(-4, 52, 8, 4, 3, IVORY, 1);
  block(-6, 73, 12, 12, 5, RUST, 4); block(-3, 75, 6, 5, 1, ramp('#0d0f16', '#0d0f16', '#0d0f16', '#0d0f16', '#0d0f16', '#262a34'), 1);
  block(-9, 92, 18, 13, 4, STEEL, 4); block(-14, 74, 4, 12, 1, IVORY, 1); block(10, 74, 4, 12, 1, IVORY, 1);
  color.rect(cx - 13, top + 40, 26, 2, RUST[2]); color.rect(cx - 13, top + 110, 26, 1, RUST[3]);
  for (const y of [20, 24, 28]) color.rect(cx - 2, top + y, 4, 1, STEEL[1]);
});
ship('leviathan', 226, 70, ({ block, color, cx, top }) => {
  block(-17, 78, 34, 44, 6, STEEL, 7); block(-11, 84, 22, 20, 5, STEEL, 4); block(-6, 90, 12, 8, 4, IVORY, 2);
  block(-9, 132, 18, 18, 6, RUST, 5); block(-9, 156, 18, 16, 6, RUST, 5); block(-14, 180, 28, 16, 4, STEEL, 4);
  for (const x of [-27, 21]) for (const y of [90, 112, 134, 156]) block(x, y, 6, 12, 2, STEEL, 2);
  for (const y of [30, 36, 42]) color.rect(cx - 3, top + y, 6, 1, STEEL[1]);
}, true);

const dir = make => Array.from({ length: 16 }, (_, i) => ({ color: make(i / 16 * Math.PI * 2) }));
sprite('turret', 24, 24, dir(turn => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return shade((px, py) => {
    const dx = px + .5 - 12, dy = py + .5 - 12, x = dx * c + dy * s, y = -dx * s + dy * c;
    if (Math.abs(x) < 4.6 && Math.abs(y - 1) < 5.4 && Math.abs(x) + Math.abs(y - 1) < 8) return 4;
    if (Math.abs(Math.abs(x) - 2) < .9 && y < 0 && y > -11) return 3;
    return 0;
  }, () => STEEL, 24, 24);
}), [{ name: 'dir', from: 0, to: 15 }]);

function round(name, size, colors) {
  const pix = new Pix(size, size), c = (size - 1) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - c, y - c), step = d > c + .35 ? -1 : d > c - .75 ? 0 : d > c - 1.8 ? 1 : 2;
    if (step >= 0) pix.set(x, y, colors[step]);
  }
  sprite(name, size, size, [{ color: pix }]);
}
for (const [kind, size, edge, mid, core] of [['amber', 9, '#4a1808', '#ffb42e', '#fffbe0'], ['magenta', 9, '#3a0c5a', '#d94cff', '#fff0ff'], ['void', 9, '#1c0838', '#b98aff', '#2c0a48'], ['mirror', 9, '#2a3454', '#c8dcff', '#ffffff']]) round('bullet_' + kind, size, [edge, mid, core].map(hex));
const CONCRETE = ramp('#15191f', '#222a31', '#333e45', '#47555a', '#5f6e6f', '#7f8c88', '#a5aea4');
const SODIUM = [hex('#ff9a3c'), hex('#ffd88a')];
const BLACKROCK = ramp('#0a1214', '#121e1f', '#1c2d2c', '#2a403b', '#41594e', '#637a68');
const MOSS = ramp('#0a1613', '#10241c', '#183426', '#234832', '#356040', '#567a52');

function onSea(name, w, h, color, glow) {
  const depth = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = color.get(x, y) ? 255 : 0; depth.set(x, y, [v, v, v, 255]); }
  sprite(name, w, h, [glow ? { color, glow, depth } : { color, depth }]);
}
function slab(name, w, h, bw, bh, build) {
  const color = new Pix(w, h), glow = new Pix(w, h), x0 = (w - bw) >> 1, y0 = (h - bh) >> 1, face = 9;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const X = x0 + x, Y = y0 + y, front = y >= bh - face;
    const wet = fbm(X / 11, Y / 7, 60), joint = x % 24 === 0 || y % 18 === 0;
    let v = wet < .4 ? 2 : wet > .66 ? 4 : 3;
    if (joint) v--;
    if (x < 2 || y < 2) v = 5; else if (x > bw - 3) v = 1;
    if (front) v = y === bh - face ? 5 : y > bh - 3 ? 0 : (x % 24 < 2 ? 0 : 1);
    color.set(X, Y, CONCRETE[v]);
  }
  const box = (x, y, cw, ch, z, m) => {
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (color.get(x0 + x + i + z, y0 + y + j + z)) color.set(x0 + x + i + z, y0 + y + j + z, CONCRETE[1]);
    tasks.push(() => { for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) color.set(x0 + x + i, y0 + y + j, j >= ch - 5 ? m[i % 6 === 0 ? 0 : 1] : i === 0 || j === 0 ? m[4] : i === cw - 1 ? m[2] : m[j % 5 === 2 ? 2 : 3]); });
  };
  const tasks = [], lamp = (x, y) => tasks.push(() => {
    color.rect(x0 + x, y0 + y, 1, 5, CONCRETE[0]); color.rect(x0 + x - 1, y0 + y - 2, 3, 2, SODIUM[0]);
    glow.rect(x0 + x - 1, y0 + y - 2, 3, 2, SODIUM[1]);
  });
  build(box, lamp);
  for (const t of tasks) t();
  onSea(name, w, h, color, glow);
}
slab('quay', 196, 296, 100, 200, (box, lamp) => {
  box(14, 20, 44, 62, 6, RUST); box(18, 104, 34, 34, 5, STEEL); box(60, 150, 26, 18, 4, DECK); box(12, 150, 26, 14, 4, RUST);
  for (const y of [16, 60, 104, 148]) { lamp(91, y); lamp(7, y); }
});
{
  const w = 300, h = 120, color = new Pix(w, h);
  const blocks = Array.from({ length: 190 }, () => ({ x: 18 + rnd() * 264, y: 60 + (rnd() + rnd() - 1) * 15, r: 4 + rnd() * 3.4, a: rnd() * 1.57 })).sort((a, b) => a.y - b.y);
  const z = (px, py) => { let best = 0; for (const b of blocks) { const dx = px - b.x, dy = py - b.y; if (Math.abs(dx) > 8 || Math.abs(dy) > 8) continue; const c = Math.cos(b.a), s = Math.sin(b.a), u = Math.abs(dx * c + dy * s), v = Math.abs(-dx * s + dy * c), q = Math.max(u, v); if (q < b.r) best = Math.max(best, 3 + Math.min(3, (b.r - q) * 1.6) + (b.y % 3)); } return best; };
  const pix = shade(z, () => CONCRETE, w, h);
  pix.data.copy(color.data);
  onSea('breakwater', w, h, color);
}
function crag(name, w, h, salt, peaks) {
  const z = (x, y) => {
    let v = -9;
    for (const [px, py, r, tall] of peaks) v = Math.max(v, tall * (1 - Math.hypot(x - px, (y - py) * 1.1) / r));
    const ridge = 1 - Math.abs(fbm(x / 19, y / 19, salt) * 2 - 1);
    return v <= -9 ? 0 : v + (ridge - .62) * 26 + (fbm(x / 6, y / 6, salt + 4) - .5) * 9;
  };
  onSea(name, w, h, shade((x, y) => Math.max(0, z(x, y)) * .9, (x, y, v) => v > 8 && fbm(x / 10, y / 10, salt + 9) > .46 ? MOSS : BLACKROCK, w, h));
}
crag('crag', 270, 300, 14, [[128, 132, 78, 60], [96, 188, 52, 34], [168, 96, 44, 32]]);
crag('stack', 150, 150, 3, [[74, 72, 26, 30], [92, 92, 15, 16]]);

const INK = { n: '#0b1426', y: '#ffd88a', Y: '#fff3c4', o: '#f0a030', r: '#b8502a', B: '#3c7890', b: '#26506c', w: '#f8f5e6', i: '#d8d4c4', t: '#a8a8ac', u: '#70788c', N: '#26304a' };
function icon(name, text) {
  const rows = text.trim().split('\n'), pix = new Pix(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((c, x) => INK[c] && pix.set(x, y, hex(INK[c]))));
  sprite(name, pix.w, pix.h, [{ color: pix }]);
}
icon('life', `
.....n.....
....nyn....
....nBn....
..nnnbnnn..
.nwwwiwitn.
nwwiiiitttn
nbnnitunnNn
nn.nitun.nn
...nwnun...
...nn.nn...`);
icon('bomb', `
.nnnnn.
nwiiitn
nYyyyon
nyooorn
nyoorrn
.nyorn.
..nrn..
...n...`);

for (const deck of [...decks({ Pix, ramp, value, hash, clamp }), ...orbit({ Pix, ramp, value, hash, clamp, shade })]) sprite(...deck);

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
