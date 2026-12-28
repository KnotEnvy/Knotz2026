import { CELL } from '../core/atlas.js';
import { LIT, crop } from '../core/batch.js';
import { folk } from './folk.js';

const FLOCK = [[0, 0], [-13, 9], [12, 13], [-24, 21], [22, 27], [-3, 24]];
const BOTTOM = 450;

export function along(list, loop, scroll, reach) {
  const span = loop ? loop[1] - loop[0] : 0, found = [];
  for (const item of list) {
    const base = BOTTOM + scroll - item.y, room = reach(item);
    const last = span && item.y >= loop[0] ? Math.floor((base + room) / span) : 0;
    for (let lap = span ? Math.max(0, Math.min(last, Math.ceil((base - BOTTOM - room) / span))) : 0; lap <= last; lap++) {
      const y = base - lap * span;
      if (y > -room && y < BOTTOM + room) found.push({ item, y, lap });
    }
  }
  return found;
}

const tall = piece => (piece.sprite.h >> 1) + 12;
const roaming = () => 110;

const LIFE = {
  under(e, x, y, view) {
    view.sea.under.sprite(e.sprite, e.sprite.at(view.time + e.x * 0.13), x, y);
  },
  sea(e, x, y, view) {
    const at = view.sea.vessel(e.sprite, e.sprite.at(view.time + e.x * 0.37), x, y, { vx: e.vx || 0, vy: -(e.vy || 0), wash: 0.8, reach: 0.5 });
    folk(view, e, x, y + at.y);
  },
  shore(e, x, y, view) {
    view.low.sprite(e.sprite, e.sprite.at(view.time + e.x * 0.77 + e.y * 0.31, e.tag), x, y);
  },
  air(e, x, y, view) {
    for (let i = 0; i < e.count; i++) {
      const [dx, dy] = FLOCK[i % FLOCK.length], sway = Math.round(Math.sin(view.time * 1.3 + i * 2.1) * 2);
      const frame = e.sprite.at(view.time + i * 0.31 + e.x, e.tag), bx = x + dx + sway,
        by = y + dy + Math.round(Math.sin(view.time * 0.9 + i) * 2);
      view.low.sprite(e.sprite, frame, bx, by, LIT);
      view.sea.shadow(e.sprite, frame, bx, by, 13);
    }
  },
};

export function coverWithLand(view, x, y, w, h) {
  const { pieces, loop } = view.plan;
  for (const { item, y: at } of along(pieces, loop, view.scroll, tall)) {
    const { sprite } = item, px = item.x - view.across, part = crop(sprite.frames[0], x - px + sprite.px, y - at + sprite.py, w, h);
    view.sea.surface.frame(sprite, part, px, at);
  }
}

export function landAt({ pieces, loop }, scroll, x, y) {
  return along(pieces, loop, scroll, tall).some(({ item, y: at }) => {
    const { solid } = item.sprite;
    if (!solid) return false;
    const col = Math.floor((x - item.x - solid.left) / CELL), row = Math.floor((y - at - solid.top) / CELL);
    return col >= 0 && row >= 0 && col < solid.cols && row < solid.rows && solid.cells[row * solid.cols + col] > 0;
  });
}

export function drawStage(plan, view) {
  view.plan = plan;
  for (const { item, y } of along(plan.pieces, plan.loop, view.scroll, tall)) {
    view.sea.ground(item.sprite, 0, item.x - view.across, y);
    folk(view, item, item.x - view.across, y);
  }
  for (const { item, y } of along(plan.life, plan.loop, view.scroll, roaming)) {
    const seen = Math.max(0, y + 40) / view.sector.pace;
    LIFE[item.layer](item, Math.round(item.x - view.across + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen), view);
  }
}
