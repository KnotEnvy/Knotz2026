import { art } from '../core/atlas.js';
import { FLIP, LIT, crop } from '../core/batch.js';
import { clamp, noise, wrap } from '../core/math.js';
import { CYAN, GOLD, VIOLET } from '../fx/effects.js';
import { actor } from '../registry.js';
import { telling } from './life.js';

const EMP = art('bosses/halcyon_emp'), TELL = art('fx/tell'), BIRD = art('fx/tell_heron'), FUSE = art('fx/flak_fuse'), GLINT = art('fx/gun_glint'), CRAFT = art('bosses/halcyon_emitter');
const WARMUP = 0.28, COMMIT = 0.26, CHASE = [2, 1, 0, 0];

const VIC = [[0, 0], [-1, -1], [-1, 1], [-2, -2], [-2, 2]];
function herald(t, view) {
  const flags = t.dx < 0 ? FLIP : 0, [first] = BIRD.tag(t.dx ? 'side' : t.dy > 0 ? 'down' : 'up'), beat = Math.floor(t.age / 0.11);
  VIC.forEach(([back, out], k) => {
    const ahead = 30 + back * 11, look = beat < k * 2 ? 0 : beat % 5 === k ? 2 : 1;
    view.over.sprite(BIRD, first + look, view.px(t.x) + t.dx * ahead + t.dy * out * 12, view.px(t.y) + t.dy * ahead + t.dx * out * 12, flags);
  });
}

function tells(view) {
  for (const t of view.game.tells) {
    if (t.age < 0) continue;
    if (t.kind === 'heron') {
      herald(t, view);
      continue;
    }
    const beat = Math.floor(t.age / 0.09), x = view.px(t.x), y = view.px(t.y), flags = t.dx < 0 ? FLIP : 0,
      [first] = TELL.tag(t.dx ? 'side' : t.dy > 0 ? 'down' : 'up'), half = (t.spread || 0) / 2;
    view.light.add(x + t.dx * 8, y + t.dy * 8, 34, '#ff4a30', beat & 1 ? 0.75 : 0.5);
    for (let k = 0; k < 3; k++) view.over.sprite(TELL, first + CHASE[wrap(beat - k, 4)], x + t.dx * k * 7, y + t.dy * k * 7, flags);
    if (half > 12)
      for (const side of [-1, 1]) view.over.sprite(TELL, first + CHASE[wrap(beat - 2, 4)], x + side * half * Math.abs(t.dy) + t.dx * 14, y + side * half * Math.abs(t.dx) + t.dy * 14, flags);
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
  rose: { ...sheets('bosses/halcyon_beam', 'down', 'level'), glow: '#ff5aa8', sparks: GOLD },
  void: { ...sheets('bosses/halcyon_void', 'down', 'level'), glow: '#8a3cff', sparks: VIOLET },
  rail: { down: art('enemies/mirror_rail'), light: art('enemies/mirror_light'), glow: '#ff5aa8', sparks: CYAN },
  sweep: { lean: art('enemies/mirror_sweep'), light: art('enemies/mirror_light'), glow: '#ff5aa8', sparks: CYAN },
};
const LONG = 48, CHUNK = 8, SLOPES = 24, CAP = 24, SNAP = 0.07, PIECES = 0.05, FLOOR = 452;
const HULL = 16, NOSE = 6, COLLAR = 6, PAIR = 40, ARRIVE = 0.18, LEAVE = 0.32, LIFT = 16, FALL = [0.62, 1], COMES = 64;
const burning = new Map(), breaking = [], holding = new Map(), leaving = [];
const STRIKES = ['short', 'mid', 'long'], CLOSES = 14, rings = new WeakMap();
let current = null;

function shape(bar) {
  if (bar.rotating) return { kind: 'sweep', x: bar.pivotX / 2, y: bar.pivotY / 2, angle: bar.angle, reach: bar.len / 2 };
  const kind = bar.mirror ? 'rail' : bar.void ? 'void' : 'rose', at = Math.round(bar.pos / 2 - (bar.mirror ? 0 : 0.5)), from = Math.round(bar.from / 2), to = Math.round(bar.to / 2);
  const g = bar.orient === 'v' ? { kind, x: at, y: from, to } : { kind, level: true, y: at, from, to, right: bar.to < 540 };
  if (!bar.mirror) g.crew = crew(g);
  return g;
}

function stage(bar, crewed) {
  if (bar.state === 'fire') return bar.age - bar.warn < SNAP ? ['snap', 0] : ['full', Math.floor((bar.age - bar.warn) * 14) % (crewed ? 4 : 3)];
  const beat = Math.floor(bar.age / 0.09) % (crewed ? 4 : 2);
  return [bar.warn - bar.age < COMMIT ? 'charge' : bar.age < bar.warn * 0.4 ? 'thread' : 'swell', beat];
}

function leaning(layer, sprite, state, step, g) {
  const rise = Math.sin(g.angle);
  if (rise < 0.3) return;
  const run = Math.cos(g.angle) / rise, lean = Math.round(run * CHUNK), [first] = sprite.tag(state),
    frame = sprite.frames[first + step * (SLOPES + 1) + Math.min(SLOPES, Math.abs(lean))], top = Math.round(g.y),
    rows = Math.min(g.reach * rise, FLOOR - top);
  for (let k = 0, y = 0; y < rows; k++, y += CHUNK) {
    const part = k % 3;
    layer.frame(sprite, crop(frame, 0, part * CHUNK, sprite.w, CHUNK), Math.round(g.x + y * run), top + y - part * CHUNK, lean < 0 ? FLIP : 0);
  }
}

function span(g) {
  const paired = g.crew && g.to - g.from >= PAIR, lamp = paired ? HULL : 0, blind = g.crew ? COLLAR : 0;
  return g.right ? [g.to - blind, g.from + lamp] : [g.from + blind, g.to - lamp];
}

function lengths(layer, kind, state, step, g) {
  if (g.level) {
    const sprite = kind.level, turn = g.right ? 0 : FLIP, way = g.right ? -1 : 1, [tip, far] = span(g);
    const capped = state === 'full' && way * (far - tip) > CAP;
    if (capped) layer.sprite(sprite, sprite.tag('cap')[0] + step, tip, g.y, turn);
    const frame = sprite.frames[sprite.tag(state)[0] + step];
    for (let x = tip + way * (capped ? CAP : 0); way * (far - x) > 0; x += way * LONG) {
      const left = LONG - Math.min(LONG, way * (far - x));
      layer.frame(sprite, left ? crop(frame, left, 0, LONG - left, sprite.h) : frame, x, g.y, turn);
    }
    return;
  }
  const sprite = kind.down, end = Math.min(g.to, FLOOR);
  const frame = sprite.frames[sprite.tag(state)[0] + step];
  for (let y = g.y; y < end; y += LONG) layer.frame(sprite, y + LONG > end ? crop(frame, 0, 0, sprite.w, end - y) : frame, g.x, y);
  if (g.crew && (state === 'snap' || state === 'full')) layer.sprite(sprite, sprite.tag('throat')[0] + step, g.x, g.y);
}

function paint(view, g, state, step) {
  const kind = KINDS[g.kind], layer = view.bullets;
  if (g.kind === 'sweep') leaning(layer, kind.lean, state, step, g);
  else lengths(layer, kind, state, step, g);
  if (state === 'break' || !kind.light) return;
  const hot = state === 'snap' || state === 'full', glint = state === 'thread' ? 0 : state === 'swell' ? 1 : 1 + (step & 1);
  layer.sprite(kind.light, kind.light.tag(hot ? 'flare' : 'mote')[0] + (hot ? Math.floor(view.time * 14) % 3 : glint), g.x, Math.round(g.y));
}

function crew(g) {
  const long = g.to - g.from, blind = CRAFT.tag('catch')[0];
  if (!g.level) return [{ first: CRAFT.tag(g.kind + '_down')[0], x: g.x, y: g.y - 1, turn: 0, bx: 0, by: -1, far: Math.min(COMES, g.y + HULL), lamp: true }];
  const way = g.right ? -1 : 1, turn = g.right ? 0 : FLIP, paired = long >= PAIR, list = [];
  if (paired)
    list.push({ first: CRAFT.tag(g.kind + '_level')[0], x: g.right ? g.from + HULL - 1 : g.to - HULL + 1, y: g.y, turn, bx: way, by: 0, far: HULL + 4, lamp: true });
  list.push({ first: blind, x: g.right ? g.to - 1 : g.from + 1, y: g.y, turn, bx: way, by: 0, far: paired ? long - HULL - 4 : long + 4, hot: g.kind === 'void' ? 4 : 3 });
  return list;
}

function arming(h, state, time) {
  if (h.state === 'fire') return 6 + (Math.floor(time * 14) & 1);
  return state === 'thread' ? 2 : state === 'swell' ? 3 : 4 + (Math.floor(h.age / 0.09) & 1);
}

function craft(view, c, frame, noseX, noseY, lift = LIFT, sunk = 0) {
  const x = noseX + c.bx * NOSE, y = noseY + c.by * NOSE;
  view.sky.shadow(CRAFT, frame, x, y, lift, c.turn);
  view.sky.sink(CRAFT, frame, x, y, sunk, c.turn);
  view.air.whole(CRAFT, frame, x, y, LIT | c.turn);
}

function posted(view, g, h, state) {
  const k = clamp(h.age / ARRIVE), fires = h.state === 'fire';
  for (const c of g.crew) {
    const back = Math.round((1 - k) * (1 - k) * c.far), x = c.x + c.bx * back, y = c.y + c.by * back;
    const step = k < 0.7 ? 0 : k < 1 ? 1 : c.lamp ? arming(h, state, view.time) : fires ? c.hot : 2;
    craft(view, c, c.first + step, x, y);
    if (c.lamp && k >= 1) view.light.add(x, y, fires ? 20 : 10, KINDS[g.kind].glow, fires ? 0.7 : 0.3);
  }
}

function spent(view) {
  for (let i = leaving.length - 1; i >= 0; i--) {
    const l = leaving[i], k = l.age / LEAVE, drop = k * k, lift = Math.round(LIFT * (1 - drop));
    l.age += view.dt;
    l.x += view.drift;
    l.y += view.slide;
    if (k >= 1) {
      leaving.splice(i, 1);
      continue;
    }
    for (const c of l.g.crew)
      craft(view, c, c.first + (k < 0.3 ? 1 : 0), Math.round(c.x + l.x + (LIFT - lift) * FALL[0]), Math.round(c.y + l.y + (LIFT - lift) * FALL[1]), lift, clamp((k - 0.35) / 0.65));
  }
}

function along(g, k) {
  if (g.kind === 'sweep') return [g.x + Math.cos(g.angle) * g.reach * k, g.y + Math.sin(g.angle) * g.reach * k];
  return g.level ? [g.from + (g.to - g.from) * k, g.y] : [g.x, g.y + (Math.min(g.to, FLOOR) - g.y) * k];
}

function torn(view, g, power) {
  const [x0, y0] = along(g, 0), [x1, y1] = along(g, 1), count = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16), beat = Math.floor(view.time * 10);
  for (let i = 0; i <= count; i++)
    view.sky.stirs.add(x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count, 22 + noise(i, beat) * 10, '#ff0000', power * (0.7 + 0.5 * noise(i + 40, beat)));
}

function strikes(view, g) {
  const kind = KINDS[g.kind], { fx, light, sky, dt } = view, [x0, y0] = along(g, 0), [x1, y1] = along(g, 1),
    long = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / long, uy = (y1 - y0) / long;
  for (let i = 0; i <= 10; i++) light.add(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10, 46, kind.glow, 0.5);
  if (g.crew && fx.random() < dt * 16) {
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

function gone(live, seen, list) {
  for (const [id, g] of live) {
    if (seen.has(id)) continue;
    live.delete(id);
    list.push({ g, age: 0, x: 0, y: 0 });
  }
}

function lasers(list, view) {
  if (list !== current) {
    current = list;
    for (const known of [burning, holding]) known.clear();
    breaking.length = leaving.length = 0;
  }
  const seen = new Set();
  for (const h of list) {
    if (h.kind !== 'laser' || h.state === 'off') continue;
    const g = shape(h), [state, step] = stage(h, g.crew);
    paint(view, g, state, step);
    if (g.crew) {
      posted(view, g, h, state);
      torn(view, g, h.state === 'fire' ? 0.55 : 0.25 + 0.25 * Math.min(1, h.age / h.warn));
      holding.set(h.id, g);
    } else if (h.rotating) sweeping(h, view, g);
    seen.add(h.id);
    if (h.state !== 'fire') continue;
    strikes(view, g);
    burning.set(h.id, g);
  }
  gone(burning, seen, breaking);
  gone(holding, seen, leaving);
  for (let i = breaking.length - 1; i >= 0; i--) {
    const b = breaking[i];
    if (b.age >= PIECES * 3) breaking.splice(i, 1);
    else paint(view, b.g, 'break', Math.floor(b.age / PIECES));
    b.age += view.dt;
  }
  spent(view);
}

function arcs(id) {
  const count = 6 + Math.floor(noise(id, 3) * 4), parts = new Array(count).fill(1), heads = [];
  for (let n = count; n < 16; n++) {
    let k = Math.floor(noise(id, n + 9) * count);
    while (parts[k] > 2) k = (k + 1) % count;
    parts[k]++;
  }
  let at = Math.floor(noise(id, 1) * 16);
  for (let i = 0; i < count; i++) {
    at += parts[i];
    heads.push({ turn: at % 16, size: parts[i] > 2 ? 2 : parts[i] > 1 ? (noise(id, at) < 0.4 ? 1 : 2) : noise(id, i + 40) < 0.6 ? 0 : 1 });
  }
  return { heads, wise: noise(id, 2) < 0.5 };
}

function crackle(h, view) {
  const pulse = h.state === 'pulse', beat = Math.floor(view.time * 12), x = view.px(h.x), y = view.px(h.y),
    r = h.r / 2 + (pulse ? 0 : Math.round(CLOSES * (1 - h.charge) ** 2));
  let ring = rings.get(h);
  if (!ring) rings.set(h, (ring = arcs(h.id)));
  ring.heads.forEach(({ turn, size }, i) => {
    if (!pulse && noise(i + h.id, beat) > 0.5 + h.charge * 0.6) return;
    const grown = pulse ? size : Math.min(size, Math.floor(h.charge * 3 + noise(i, h.id) * 0.8)), a = (turn * Math.PI) / 8,
      frame = EMP.tag((pulse ? 'pulse_' : 'live_') + STRIKES[grown])[0] + (ring.wise ? turn : (24 - turn) % 16) * 2 + (noise(i, beat + 5) < 0.5 ? 0 : 1);
    view.bullets.sprite(EMP, frame, Math.round(x + Math.cos(a) * r) + (ring.wise ? 0 : 1), Math.round(y + Math.sin(a) * r), ring.wise ? 0 : FLIP);
  });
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
