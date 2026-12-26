import { color } from '../core/batch.js';
import { actor } from '../registry.js';

const WARN = color('#ff5548'), HOT = color('#ffffff'), BEAM = color('#ff5aa8'), VOID = color('#8a3cff'), MIRROR = color('#8ce8ff'), FLAK = color('#ffb63c');

const GLINT = [color('#ff2c8a'), color('#ff92c4'), color('#fff4f8')], WARMUP = .28, UNDER_HUD = 28;

function chevron(layer, x, y, dx, dy, tint) {
  for (let k = -4; k <= 4; k++) {
    const back = Math.abs(k);
    layer.rect(x + (dx ? -dx * back : k), y + (dy ? -dy * back : k), 2, 2, tint);
  }
}

function tells(view) {
  for (const t of view.game.tells) {
    const beat = Math.floor(t.age / .09), x = view.px(t.x), y = view.px(t.y);
    for (let k = 0; k < 3; k++) if ((beat - k + 6) % 4 < 2) chevron(view.over, x + t.dx * k * 6, y + t.dy * k * 6, t.dx, t.dy, WARN);
    if (t.spread) for (let k = t.spread / 2; k > 12; k -= 9) for (const side of [-1, 1]) view.over.rect(x + side * k, y, 4, 2, WARN, beat % 2 ? 255 : 120);
  }
}

function lane(h, view) {
  if (h.age > h.warn + .1) return;
  const gap = h.gaps[0], tall = 2 + Math.floor(Math.min(1, h.age / h.warn) * 7), on = h.age % .16 < .1;
  for (let x = 24; x <= 516; x += 28) if (Math.abs(x - gap) > h.open) view.over.rect(view.px(x), UNDER_HUD, 1, on ? tall : tall - 2, FLAK);
  const left = view.px(gap - h.open), right = view.px(gap + h.open);
  for (const x of [left, right]) view.over.rect(x, UNDER_HUD, 1, 11, HOT);
  view.over.rect(left, UNDER_HUD, 4, 1, HOT);
  view.over.rect(right - 3, UNDER_HUD, 4, 1, HOT);
}

function warmups(view) {
  const { game } = view, p = game.player;
  for (const e of game.enemies) {
    if (e.dead || e.hidden || !(e.fireAt < 90)) continue;
    const left = e.fireAt - e.age;
    if (left < 0 || left > WARMUP || !game._mayFire(e, p)) continue;
    const at = view.mounts.get(e.id), step = Math.min(2, Math.floor((1 - left / WARMUP) * 3)), x = at?.x ?? view.px(e.x), y = (at?.y ?? view.px(e.y)) + 3;
    view.over.rect(x - step, y, step * 2 + 1, 1, GLINT[step]);
    view.over.rect(x, y - step, 1, step * 2 + 1, GLINT[step]);
  }
}

function beam(view, x0, y0, x1, y1, bar) {
  const tint = bar.void ? VOID : bar.mirror || bar.rotating ? MIRROR : BEAM, layer = view.bullets, thick = Math.max(3, Math.round(bar.width));
  if (bar.state === 'warn') {
    if (bar.age % .16 < .1) layer.line(x0, y0, x1, y1, WARN, 1);
    return;
  }
  if (bar.state !== 'fire') return;
  layer.line(x0, y0, x1, y1, tint, thick);
  layer.line(x0, y0, x1, y1, HOT, Math.max(1, thick - 4));
  const n = 10;
  for (let i = 0; i <= n; i++) view.light.add(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 46, tint, .5);
}

actor('hazards', (list, view) => {
  tells(view);
  warmups(view);
  for (const h of list) {
    if (h.kind === 'lane') { lane(h, view); continue; }
    if (h.kind === 'flakBand') {
      if (h.state !== 'mark' || h.age % .3 > .18) continue;
      const y = view.px(h.y);
      for (let x = 2; x < 270; x += 8) if (!h.gaps.some(g => Math.abs(x * 2 - g) < h.gapW / 2)) view.bullets.rect(x, y, 4, 2, FLAK);
    } else if (h.kind === 'emp') {
      const r = h.r / 2 * (h.state === 'pulse' ? 1 : h.charge), n = Math.round(r * 3), x = view.px(h.x), y = view.px(h.y);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; view.bullets.rect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), h.state === 'pulse' ? 3 : 1, 1, MIRROR); }
      view.light.add(x, y, h.r / 2 + 20, '#62b8ff', h.charge);
    } else if (h.rotating) {
      const x = h.pivotX / 2, y = h.pivotY / 2, reach = h.len / 2;
      beam(view, x, y, x + Math.cos(h.angle) * reach, y + Math.sin(h.angle) * reach, h);
      if (h.state === 'warn') for (let d = 12; d < reach; d += 14) view.bullets.rect(Math.round(x + Math.cos(h.angle1) * d), Math.round(y + Math.sin(h.angle1) * d), 2, 2, WARN, 190);
    } else if (h.orient === 'v') beam(view, h.pos / 2, h.from / 2, h.pos / 2, h.to / 2, h);
    else beam(view, h.from / 2, h.pos / 2, h.to / 2, h.pos / 2, h);
  }
});
