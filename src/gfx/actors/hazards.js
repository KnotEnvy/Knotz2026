import { art } from '../core/atlas.js';
import { FLIP, crop } from '../core/batch.js';
import { noise } from '../core/math.js';
import { CYAN, GOLD, VIOLET } from '../fx/effects.js';
import { actor } from '../registry.js';
import { telling } from './life.js';

const EMP = art('bosses/halcyon_emp'), TELL = art('fx/tell'), FUSE = art('fx/flak_fuse'), GLINT = art('fx/gun_glint'), POD = art('bosses/halcyon_emitter');
const WARMUP = 0.28, COMMIT = 0.26, CHASE = [2, 1, 0, 0];

function tells(view) {
  for (const t of view.game.tells) {
    const beat = Math.floor(t.age / 0.09), x = view.px(t.x), y = view.px(t.y), flags = t.dx < 0 ? FLIP : 0,
      [first] = TELL.tag(t.dx ? 'side' : t.dy > 0 ? 'down' : 'up'), half = (t.spread || 0) / 2;
    for (let k = 0; k < 3; k++) view.over.sprite(TELL, first + CHASE[(((beat - k) % 4) + 4) % 4], x + t.dx * k * 7, y + t.dy * k * 7, flags);
    if (half > 12)
      for (const side of [-1, 1]) view.over.sprite(TELL, first + CHASE[(((beat - 2) % 4) + 4) % 4], x + side * half * Math.abs(t.dy) + t.dx * 14, y + side * half * Math.abs(t.dx) + t.dy * 14, flags);
  }
}

function flak(h, view) {
  const { low, light, time } = view, y = view.px(h.y), last = h.warn - h.age < COMMIT, beat = Math.floor(time * 11),
    [first] = FUSE.tag(last ? 'last' : h.age > h.warn * 0.45 ? 'near' : 'far');
  for (let at = 12, k = 0; at <= 528; at += 26, k++) {
    const reach = Math.min(540, ...h.gaps.map(gap => Math.abs(at - gap))) - h.gapW / 2;
    if (reach < 0 || h.age < reach / 1400) continue;
    low.sprite(FUSE, first + Math.floor(noise(k, h.id) * 4) * 2 + (noise(k, beat) < 0.5 ? 0 : 1), view.px(at), y);
    if (last && k % 3 === 0) light.add(view.px(at), y, 34, '#ffb842', 0.45);
  }
}

function warmups(view) {
  const { game } = view, p = game.player;
  for (const e of game.enemies) {
    if (e.dead || e.hidden || !(e.fireAt < 90) || telling(e, view.time)) continue;
    const left = e.fireAt - e.age;
    if (left < 0 || left > WARMUP || !game._mayFire(e, p)) continue;
    const at = view.mounts.get(e.id), step = Math.min(2, Math.floor((1 - left / WARMUP) * 3));
    view.over.sprite(GLINT, step, at?.x ?? view.px(e.x), (at?.y ?? view.px(e.y)) + 3, e.id & 1 ? FLIP : 0);
  }
}

function sheets(name, ...parts) {
  return Object.fromEntries(parts.map(part => [part, art(`${name}_${part}`)]));
}

const KINDS = {
  rose: { ...sheets('bosses/halcyon_beam', 'down', 'level'), wide: 9, glow: '#ff5aa8', sparks: GOLD, breath: true, pod: 'rose' },
  void: { ...sheets('bosses/halcyon_void', 'down', 'level'), wide: 9, glow: '#8a3cff', sparks: VIOLET, breath: true, pod: 'void' },
  rail: { down: art('enemies/mirror_rail'), light: art('enemies/mirror_light'), wide: 6, glow: '#ff5aa8', sparks: CYAN },
  sweep: { lean: art('enemies/mirror_sweep'), light: art('enemies/mirror_light'), wide: 8, glow: '#ff5aa8', sparks: CYAN },
};
const LONG = 48, CHUNK = 8, SLOPES = 24, CAP = 24, SNAP = 0.07, PIECES = 0.05, FLOOR = 452, EDGE = 9, UNFOLD = 0.07;
const burning = new Map(), breaking = [];

function shape(bar) {
  const kind = bar.rotating ? 'sweep' : bar.mirror ? 'rail' : bar.void ? 'void' : 'rose', odd = (KINDS[kind].wide % 2) / 2;
  if (bar.rotating) return { kind, x: bar.pivotX / 2, y: bar.pivotY / 2, angle: bar.angle, reach: bar.len / 2 };
  const at = Math.round(bar.pos / 2 - odd), from = Math.round(bar.from / 2), to = Math.round(bar.to / 2);
  return bar.orient === 'v' ? { kind, x: at, y: from, to } : { kind, level: true, y: at, from, to, right: bar.to < 540 };
}

function stage(bar, breath) {
  if (bar.state === 'fire') return bar.age - bar.warn < SNAP ? ['snap', 0] : ['full', Math.floor((bar.age - bar.warn) * 14) % (breath ? 4 : 3)];
  const beat = Math.floor(bar.age / 0.09) % (breath ? 4 : 2);
  return [bar.warn - bar.age < COMMIT ? 'charge' : bar.age < bar.warn * 0.4 ? 'thread' : 'swell', beat];
}

function leaning(layer, sprite, state, step, g) {
  const rise = Math.sin(g.angle);
  if (rise < 0.3 || !sprite.length) return;
  const run = Math.cos(g.angle) / rise, lean = Math.round(run * CHUNK), [first] = sprite.tag(state),
    frame = sprite.frames[first + step * (SLOPES + 1) + Math.min(SLOPES, Math.abs(lean))], top = Math.round(g.y),
    rows = Math.min(g.reach * rise, FLOOR - top);
  for (let k = 0, y = 0; y < rows; k++, y += CHUNK) {
    const part = k % 3;
    layer.frame(sprite, crop(frame, 0, part * CHUNK, sprite.w, CHUNK), Math.round(g.x + y * run), top + y - part * CHUNK, lean < 0 ? FLIP : 0);
  }
}

function lengths(layer, kind, state, step, g) {
  if (g.level) {
    const sprite = kind.level, turn = g.right ? 0 : FLIP, way = g.right ? -1 : 1,
      tip = g.right ? g.to : g.from, far = g.right ? g.from : g.to;
    if (!sprite.length) return;
    const capped = state === 'full';
    if (capped) layer.sprite(sprite, sprite.tag('cap')[0] + step, tip, g.y, turn);
    for (let x = tip + way * (capped ? CAP : 0); way * (far - x) > 0; x += way * LONG) layer.sprite(sprite, sprite.tag(state)[0] + step, x, g.y, turn);
    return;
  }
  const sprite = kind.down, end = Math.min(g.to, FLOOR);
  if (!sprite.length) return;
  const frame = sprite.frames[sprite.tag(state)[0] + step];
  for (let y = g.y; y < end; y += LONG) layer.frame(sprite, y + LONG > end ? crop(frame, 0, 0, sprite.w, end - y) : frame, g.x, y);
  if (kind.breath && (state === 'snap' || state === 'full')) layer.sprite(sprite, sprite.tag('throat')[0] + step, g.x, g.y);
}

function paint(view, g, state, step) {
  const kind = KINDS[g.kind], layer = view.bullets;
  if (g.kind === 'sweep') leaning(layer, kind.lean, state, step, g);
  else lengths(layer, kind, state, step, g);
  if (g.level || state === 'break' || !kind.light?.length) return;
  const hot = state === 'snap' || state === 'full' || state === 'charge';
  layer.sprite(kind.light, kind.light.tag(hot ? 'flare' : 'mote')[0] + (hot ? Math.floor(view.time * 14) % 3 : state === 'swell' ? 1 : 0), g.x, Math.round(g.y));
}

function arming(h, state, time) {
  if (h.state === 'fire') return 6 + (Math.floor(time * 14) & 1);
  if (h.age < UNFOLD * 2) return h.age < UNFOLD ? 0 : 1;
  return state === 'thread' ? 2 : state === 'swell' ? 3 : 4 + (Math.floor(h.age / 0.09) & 1);
}

function pods(view, g, step, open) {
  const name = KINDS[g.kind].pod, layer = view.bullets;
  if (!name || !POD.length) return;
  if (!g.level) {
    layer.sprite(POD, POD.tag(name + '_down')[0] + step, g.x, g.y);
    return;
  }
  const turn = g.right ? 0 : FLIP;
  layer.sprite(POD, POD.tag(name + '_level')[0] + step, g.right ? EDGE : 270 - EDGE, g.y, turn);
  layer.sprite(POD, POD.tag('catch')[0] + open, g.right ? g.to : g.from, g.y, turn);
}

function along(g, k) {
  if (g.kind === 'sweep') return [g.x + Math.cos(g.angle) * g.reach * k, g.y + Math.sin(g.angle) * g.reach * k];
  return g.level ? [g.from + (g.to - g.from) * k, g.y] : [g.x, g.y + (Math.min(g.to, FLOOR) - g.y) * k];
}

function torn(view, g, power) {
  const { sky, time } = view;
  if (!sky) return;
  const [x0, y0] = along(g, 0), [x1, y1] = along(g, 1), count = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16), beat = Math.floor(time * 10);
  for (let i = 0; i <= count; i++)
    sky.stirs.add(x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count, 22 + noise(i, beat) * 10, '#ff0000', power * (0.7 + 0.5 * noise(i + 40, beat)));
}

function strikes(view, g) {
  const kind = KINDS[g.kind], { fx, light, sky, dt } = view, [x0, y0] = along(g, 0), [x1, y1] = along(g, 1),
    long = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / long, uy = (y1 - y0) / long;
  for (let i = 0; i <= 10; i++) light.add(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10, 46, kind.glow, 0.5);
  if (sky && fx.random() < dt * 16) {
    const [x, y] = along(g, fx.random());
    sky.stirs.flash(x + 5, y + 8, 22, '#00ff00', 0.5, 0.5, true);
  }
  for (const at of view.mounts.values()) {
    const reach = (at.x - x0) * ux + (at.y - y0) * uy, off = (at.x - x0) * uy - (at.y - y0) * ux;
    if (reach < 0 || reach > long || Math.abs(off) > 13 || fx.random() > dt * 30) continue;
    fx.burst(x0 + ux * reach + fx.random(-2, 2), y0 + uy * reach + fx.random(-2, 2), 3, 110, 0.3, kind.sparks, { drag: 3 });
  }
}

function sweeping(h, view, g) {
  const kind = KINDS.sweep, layer = view.bullets, across = (angle, down) => g.x + ((down - g.y) * Math.cos(angle)) / Math.sin(angle);
  if (!kind.light.length) return;
  const [spark] = kind.light.tag('spark');
  for (let down = Math.round(g.y) + 46, row = 0; down < 440; down += 30, row++) {
    const from = across(h.angle, down), to = across(h.angle1, down);
    if (Math.abs(to - from) < 14) continue;
    for (let k = 0; k < 2; k++) {
      const u = (h.age * 0.8 + noise(row, 3) + k / 2) % 1, run = Math.min(1, u / 0.62);
      layer.sprite(kind.light, spark + (u < 0.12 ? 0 : run < 1 ? 1 : 2), Math.round(from + (to - from) * run), down + Math.round(noise(row, k + 5) * 12) - 6, to < from ? FLIP : 0);
    }
  }
}

function lasers(list, view) {
  const seen = new Set();
  for (const h of list) {
    if (h.kind !== 'laser' || h.state === 'off') continue;
    const g = shape(h), breath = KINDS[g.kind].breath, [state, step] = stage(h, breath);
    paint(view, g, state, step);
    pods(view, g, arming(h, state, view.time), h.age < UNFOLD ? 0 : 1);
    if (h.rotating) sweeping(h, view, g);
    if (breath) torn(view, g, h.state === 'fire' ? 0.55 : 0.25 + 0.25 * Math.min(1, h.age / h.warn));
    if (h.state !== 'fire') continue;
    strikes(view, g);
    seen.add(h.id);
    burning.set(h.id, g);
  }
  for (const [id, g] of burning) {
    if (seen.has(id)) continue;
    burning.delete(id);
    breaking.push({ g, age: 0 });
  }
  for (let i = breaking.length - 1; i >= 0; i--) {
    const b = breaking[i];
    if (b.age >= PIECES * 3) breaking.splice(i, 1);
    else {
      paint(view, b.g, 'break', Math.floor(b.age / PIECES));
      pods(view, b.g, b.age < PIECES * 1.5 ? 1 : 0, b.age < PIECES * 1.5 ? 1 : 0);
    }
    b.age += view.dt;
  }
}

function crackle(h, view) {
  const r = h.r / 2, x = view.px(h.x), y = view.px(h.y), pulse = h.state === 'pulse', slots = Math.round((Math.PI * 2 * r) / 12),
    beat = Math.floor(view.time * 12), state = pulse ? 2 : h.charge > 0.6 ? 1 : 0;
  for (let i = 0; i < slots; i++) {
    if (!pulse && noise(i, beat) > 0.3 + h.charge * 0.55) continue;
    const a = (i / slots) * Math.PI * 2, turn = Math.round(a / (Math.PI / 8)) % 16;
    view.bullets.sprite(EMP, (state * 16 + turn) * 2 + ((i + beat) & 1), Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r));
  }
  view.light.add(x, y, r + 20, '#9a6cff', h.charge);
}

actor('hazards', (list, view) => {
  tells(view);
  warmups(view);
  lasers(list, view);
  for (const h of list) {
    if (h.kind === 'flakBand') {
      if (h.state === 'mark') flak(h, view);
    } else if (h.kind === 'emp') crackle(h, view);
  }
});
