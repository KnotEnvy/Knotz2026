import { GRID, color } from '../core/batch.js';
import { actor } from '../registry.js';
import { telling } from './life.js';

const WARN = color('#ff5548'), HOT = color('#ffffff'), BEAM = color('#ff5aa8'), VOID = color('#8a3cff'),
  MIRROR = color('#8ce8ff'), FLAK = color('#ffb63c');

const GLINT = [color('#ff2c8a'), color('#ff92c4'), color('#fff4f8')], WARMUP = 0.28, UNDER_HUD = 28, COMMIT = 0.26, RUN = 110, DASH = 30, ARROW = 16, BURST = 33, STEP = 14, ROW = 34,
  EMBER = color('#8c2f3c'), FLARE = color('#ffc0a0');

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
  const layer = view.bullets, y = view.px(h.y), near = h.age / h.warn, last = h.warn - h.age < COMMIT, beat = h.age % 0.2 < 0.1;
  const open = Math.round(4 + (BURST - 4) * near * near), run = Math.floor(h.age * 40) % STEP;
  let from = 0;
  for (const gap of [...h.gaps, 0].sort((a, b) => (a || 1e4) - (b || 1e4))) {
    const to = gap ? view.px(gap - h.gapW / 2) : 270, wide = to - from;
    if (wide > 2) {
      layer.rect(from, y - open, wide, open * 2 + 1, last && beat ? BEAM : WARN, last ? 100 : 30 + 55 * near, GRID);
      layer.rect(from, y, wide, 1, last ? HOT : WARN);
      for (const side of [-1, 1]) {
        layer.rect(from, y + side * open, wide, 1, last ? HOT : beat ? WARN : FLARE);
        for (let x = from + ((wide % ROW) >> 1) + (wide < ROW ? 0 : ROW >> 1); x < to - 4; x += ROW)
          for (let d = 9 + run; d < BURST; d += STEP)
            for (let k = -4; k <= 4; k++) layer.rect(x + k, y + side * (d - Math.abs(k)), 1, 2, d > open ? EMBER : last ? HOT : WARN);
      }
      if (from) layer.rect(from, y - open, 1, open * 2 + 1, HOT);
      if (gap) layer.rect(to - 1, y - open, 1, open * 2 + 1, HOT);
    }
    from = view.px(gap + h.gapW / 2);
  }
}

function lane(h, view) {
  if (h.age > h.warn + 0.1) return;
  const gap = h.gaps[0], tall = 2 + Math.floor(Math.min(1, h.age / h.warn) * 7), on = h.age % 0.16 < 0.1;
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

function sweepMark(h, view) {
  const x = h.pivotX / 2, y = h.pivotY / 2, reach = h.len / 2, dir = h.sweep < 0 ? 1 : -1, layer = view.bullets;
  const across = (angle, down) => x + ((down - y) * Math.cos(angle)) / Math.sin(angle);
  layer.line(x, y, x + Math.cos(h.angle1) * reach, y + Math.sin(h.angle1) * reach, EMBER, 1);
  const run = Math.floor(h.age * 60) % ARROW;
  for (let down = Math.round(y) + 60; down < 440; down += 44) {
    const from = across(h.angle, down), to = across(h.angle1, down);
    for (let d = 8 + run; d < Math.abs(to - from) - 3; d += ARROW) {
      const at = Math.round(from + dir * d);
      for (let k = -3; k <= 3; k++) layer.rect(at - dir * Math.abs(k), down + k, 2, 1, WARN);
    }
  }
}

function lit(layer, x0, y0, x1, y1, thick, bar) {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / long, uy = (y1 - y0) / long, side = thick / 2 + 1;
  const last = bar.warn - bar.age < COMMIT, beat = bar.age % 0.2 < 0.1;
  layer.line(x0, y0, x1, y1, last && beat ? BEAM : WARN, thick, GRID, last ? 150 : 40 + 60 * (bar.age / bar.warn));
  for (const k of [-side, side]) layer.line(x0 - uy * k, y0 + ux * k, x1 - uy * k, y1 + ux * k, last ? HOT : beat ? WARN : FLARE, 1);
  for (let d = (bar.age * RUN) % DASH; d < long - 6; d += DASH) layer.line(x0 + ux * d, y0 + uy * d, x0 + ux * (d + 6), y0 + uy * (d + 6), HOT, 2);
}

function beam(view, x0, y0, x1, y1, bar) {
  const tint = bar.void ? VOID : BEAM, layer = view.bullets, thick = Math.max(3, Math.round(bar.width));
  if (bar.state === 'warn') {
    lit(layer, x0, y0, x1, y1, thick, bar);
    return;
  }
  if (bar.state !== 'fire') return;
  layer.line(x0, y0, x1, y1, tint, thick);
  layer.line(x0, y0, x1, y1, HOT, Math.max(1, thick - 4));
  const n = 10;
  for (let i = 0; i <= n; i++) view.light.add(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 46, tint, 0.5);
}

actor('hazards', (list, view) => {
  tells(view);
  warmups(view);
  for (const h of list) {
    if (h.kind === 'lane') {
      lane(h, view);
      continue;
    }
    if (h.kind === 'flakBand') {
      if (h.state === 'mark') flak(h, view);
    } else if (h.kind === 'emp') {
      const r = (h.r / 2) * (h.state === 'pulse' ? 1 : h.charge), n = Math.round(r * 3), x = view.px(h.x), y = view.px(h.y);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        view.bullets.rect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), h.state === 'pulse' ? 3 : 1, 1, MIRROR);
      }
      view.light.add(x, y, h.r / 2 + 20, '#62b8ff', h.charge);
    } else if (h.rotating) {
      const x = h.pivotX / 2, y = h.pivotY / 2, reach = h.len / 2;
      beam(view, x, y, x + Math.cos(h.angle) * reach, y + Math.sin(h.angle) * reach, h);
      if (h.state !== 'off') sweepMark(h, view);
    } else if (h.orient === 'v') beam(view, h.pos / 2, h.from / 2, h.pos / 2, h.to / 2, h);
    else beam(view, h.from / 2, h.pos / 2, h.to / 2, h.pos / 2, h);
  }
});
