import { art } from '../core/atlas.js';
import { FLIP, color, crop } from '../core/batch.js';
import { noise } from '../core/math.js';
import { CYAN, GOLD, VIOLET } from '../fx/effects.js';
import { actor } from '../registry.js';
import { telling } from './life.js';

const WARN = color('#ff5548'), HOT = color('#ffffff'), FLAK = color('#ffb63c');
const EMP = art('bosses/halcyon_emp');

const GLINT = [color('#ff2c8a'), color('#ff92c4'), color('#fff4f8')], WARMUP = 0.28, UNDER_HUD = 28, COMMIT = 0.26, BURST = 33, TICKS = 38,
  EMBER = color('#8c2f3c'), SOOT = color('#2a1030'), FLARE = color('#ffc0a0');

function chevron(layer, x, y, dx, dy, tint) {
  for (let k = -4; k <= 4; k++) {
    const back = Math.abs(k);
    layer.rect(x + (dx ? -dx * back : k), y + (dy ? -dy * back : k), 2, 2, tint);
  }
}

function tells(view) {
  for (const t of view.game.tells) {
    const beat = Math.floor(t.age / 0.09), x = view.px(t.x), y = view.px(t.y);
    for (let k = 0; k < 3; k++) if ((beat - k + 6) % 4 < 2) chevron(view.over, x + t.dx * k * 6, y + t.dy * k * 6, t.dx, t.dy, WARN);
    if (t.spread)
      for (let k = t.spread / 2; k > 12; k -= 9) for (const side of [-1, 1]) view.over.rect(x + side * k, y, 4, 2, WARN, beat % 2 ? 255 : 120);
  }
}

function flak(h, view) {
  const { low } = view, y = view.px(h.y), near = Math.min(1, h.age / h.warn), last = h.warn - h.age < COMMIT;
  const off = Math.round(4 + (BURST - 4) * (1 - near)), dash = 4 + Math.round(near * 4), tint = last ? FLARE : WARN;
  let from = 0;
  for (const gap of [...h.gaps, 0].sort((a, b) => (a || 1e4) - (b || 1e4))) {
    const to = gap ? view.px(gap - h.gapW / 2) : 270;
    for (let x = from; x < to; x += 10) {
      const wide = Math.min(dash, to - x);
      low.rect(x, y + 1, wide, 1, SOOT);
      low.rect(x, y, wide, 1, tint);
    }
    for (let x = from + 9; x < to - 6; x += 38) for (const side of [-1, 1]) low.rect(x, y + side * BURST, 5, 1, EMBER);
    const count = Math.max(1, Math.round((to - from) / TICKS));
    for (let i = 0; i < count && to - from > 8; i++) {
      const x = Math.round(from + ((i + 0.5) * (to - from)) / count);
      for (const side of [-1, 1])
        for (let k = -2; k <= 2; k++) low.rect(x + k, y + side * (off + Math.abs(k)) - (side < 0 ? 1 : 0), 1, 2, tint);
    }
    if (from) low.rect(from, y - 2, 1, 5, HOT);
    if (gap) low.rect(to - 1, y - 2, 1, 5, HOT);
    from = view.px(gap + h.gapW / 2);
  }
}

function lane(h, view) {
  if (h.age > h.warn + 0.1) return;
  const { gap = -999 } = h.rows[0], tall = 2 + Math.floor(Math.min(1, h.age / h.warn) * 7), on = h.age % 0.16 < 0.1;
  for (let x = 24; x <= 516; x += 28) if (Math.abs(x - gap) > h.open) view.over.rect(view.px(x), UNDER_HUD, 1, on ? tall : tall - 2, FLAK);
  const left = view.px(gap - h.open), right = view.px(gap + h.open);
  for (const x of [left, right]) view.over.rect(x, UNDER_HUD, 1, 11, HOT);
  view.over.rect(left, UNDER_HUD, 4, 1, HOT);
  view.over.rect(right - 3, UNDER_HUD, 4, 1, HOT);
}

function warmups(view) {
  const { game } = view, p = game.player;
  for (const e of game.enemies) {
    if (e.dead || e.hidden || !(e.fireAt < 90) || telling(e, view.time)) continue;
    const left = e.fireAt - e.age;
    if (left < 0 || left > WARMUP || !game._mayFire(e, p)) continue;
    const at = view.mounts.get(e.id), step = Math.min(2, Math.floor((1 - left / WARMUP) * 3)), x = at?.x ?? view.px(e.x),
      y = (at?.y ?? view.px(e.y)) + 3;
    view.over.rect(x - step, y, step * 2 + 1, 1, GLINT[step]);
    view.over.rect(x, y - step, 1, step * 2 + 1, GLINT[step]);
  }
}

function sheets(name, ...parts) {
  return Object.fromEntries(parts.map(part => [part, art(`${name}_${part}`)]));
}

const KINDS = {
  rose: { ...sheets('bosses/halcyon_beam', 'down', 'level', 'light'), wide: 9, glow: '#ff5aa8', sparks: GOLD },
  void: { ...sheets('bosses/halcyon_void', 'down', 'level', 'light'), wide: 9, glow: '#8a3cff', sparks: VIOLET },
  rail: { down: art('enemies/mirror_rail'), light: art('enemies/mirror_light'), wide: 6, glow: '#ff5aa8', sparks: CYAN },
  sweep: { lean: art('enemies/mirror_sweep'), light: art('enemies/mirror_light'), wide: 8, glow: '#ff5aa8', sparks: CYAN },
};
const LONG = 48, CHUNK = 8, SLOPES = 24, CAP = 24, SNAP = 0.07, PIECES = 0.05, FLOOR = 452;
const burning = new Map(), breaking = [];

function shape(bar) {
  const kind = bar.rotating ? 'sweep' : bar.mirror ? 'rail' : bar.void ? 'void' : 'rose', odd = (KINDS[kind].wide % 2) / 2;
  if (bar.rotating) return { kind, x: bar.pivotX / 2, y: bar.pivotY / 2, angle: bar.angle, reach: bar.len / 2 };
  const at = Math.round(bar.pos / 2 - odd), from = Math.round(bar.from / 2), to = Math.round(bar.to / 2);
  return bar.orient === 'v' ? { kind, x: at, y: from, to } : { kind, level: true, y: at, from, to, right: bar.to < 540 };
}

function stage(bar) {
  if (bar.state === 'fire') return bar.age - bar.warn < SNAP ? ['snap', 0] : ['full', Math.floor((bar.age - bar.warn) * 14) % 3];
  const beat = Math.floor(bar.age / 0.09) % 2;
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
    const sprite = kind.level, burns = state === 'snap' || state === 'full', turn = g.right ? 0 : FLIP, way = g.right ? -1 : 1,
      tip = g.right ? g.to : g.from, far = g.right ? g.from : g.to;
    if (!sprite.length) return;
    const capped = state === 'full';
    if (capped) layer.sprite(sprite, sprite.tag('cap')[0] + step, tip, g.y, turn);
    else if (!burns && state !== 'break') layer.sprite(kind.light, kind.light.tag('mote')[0] + (state === 'charge' ? 1 : 0), tip + way * 2, g.y);
    for (let x = tip + way * (capped ? CAP : 0); way * (far - x) > 0; x += way * LONG) layer.sprite(sprite, sprite.tag(state)[0] + step, x, g.y, turn);
    return;
  }
  const sprite = kind.down, end = Math.min(g.to, FLOOR);
  if (!sprite.length) return;
  const frame = sprite.frames[sprite.tag(state)[0] + step];
  for (let y = g.y; y < end; y += LONG) layer.frame(sprite, y + LONG > end ? crop(frame, 0, 0, sprite.w, end - y) : frame, g.x, y);
}

function paint(view, g, state, step) {
  const kind = KINDS[g.kind], layer = view.bullets;
  if (g.kind === 'sweep') leaning(layer, kind.lean, state, step, g);
  else lengths(layer, kind, state, step, g);
  if (g.level || state === 'break' || !kind.light.length) return;
  const hot = state === 'snap' || state === 'full' || state === 'charge';
  layer.sprite(kind.light, kind.light.tag(hot ? 'flare' : 'mote')[0] + (hot ? Math.floor(view.time * 14) % 3 : state === 'swell' ? 1 : 0), g.x, Math.round(g.y));
}

function along(g, k) {
  if (g.kind === 'sweep') return [g.x + Math.cos(g.angle) * g.reach * k, g.y + Math.sin(g.angle) * g.reach * k];
  return g.level ? [g.from + (g.to - g.from) * k, g.y] : [g.x, g.y + (Math.min(g.to, FLOOR) - g.y) * k];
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
  leaning(layer, kind.lean, 'far', 0, { ...g, angle: h.angle1 });
  if (!kind.light.length) return;
  const [mote] = kind.light.tag('mote');
  for (let down = Math.round(g.y) + 60, row = 0; down < 440; down += 44, row++) {
    const from = across(h.angle, down), to = across(h.angle1, down);
    if (Math.abs(to - from) < 14) continue;
    for (let k = 0; k < 3; k++) {
      const u = (h.age * 0.9 + row * 0.37 + k / 3) % 1;
      layer.sprite(kind.light, mote + (u < 0.25 ? 0 : u < 0.8 ? 1 : 2), Math.round(from + (to - from) * u), down + ((row + k) % 3) - 1);
    }
  }
}

function lasers(list, view) {
  const seen = new Set();
  for (const h of list) {
    if (h.kind !== 'laser' || h.state === 'off') continue;
    const g = shape(h), [state, step] = stage(h);
    paint(view, g, state, step);
    if (h.rotating) sweeping(h, view, g);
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
    else paint(view, b.g, 'break', Math.floor(b.age / PIECES));
    b.age += view.dt;
  }
}

function crackle(h, view) {
  const r = h.r / 2, x = view.px(h.x), y = view.px(h.y), pulse = h.state === 'pulse', slots = Math.round((Math.PI * 2 * r) / 12),
    beat = Math.floor(view.time * 12), state = pulse ? 2 : h.charge > 0.6 ? 1 : 0;
  for (let i = 0; i < slots; i++) {
    if (!pulse && noise(i, beat) > 0.3 + h.charge * 0.55) continue;
    const a = (i / slots) * Math.PI * 2, turn = Math.round(((a + Math.PI / 2) % Math.PI) / (Math.PI / 8)) % 8;
    view.bullets.sprite(EMP, (state * 8 + turn) * 2 + ((i + beat) & 1), Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r));
  }
  view.light.add(x, y, r + 20, '#62b8ff', h.charge);
}

actor('hazards', (list, view) => {
  tells(view);
  warmups(view);
  lasers(list, view);
  for (const h of list) {
    if (h.kind === 'lane') {
      lane(h, view);
      continue;
    }
    if (h.kind === 'flakBand') {
      if (h.state === 'mark') flak(h, view);
    } else if (h.kind === 'emp') crackle(h, view);
  }
});
