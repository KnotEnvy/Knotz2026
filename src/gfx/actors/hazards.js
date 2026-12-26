import { color } from '../core/batch.js';
import { actor } from '../registry.js';

const WARN = color('#ff5548'), HOT = color('#ffffff'), BEAM = color('#ff5aa8'), VOID = color('#8a3cff'), MIRROR = color('#8ce8ff'), FLAK = color('#ffb63c');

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
  for (const h of list) {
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
    } else if (h.orient === 'v') beam(view, h.pos / 2, h.from / 2, h.pos / 2, h.to / 2, h);
    else beam(view, h.from / 2, h.pos / 2, h.to / 2, h.pos / 2, h);
  }
});
