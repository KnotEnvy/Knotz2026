import { art } from '../../core/atlas.js';
import { LIT, color } from '../../core/batch.js';
import { actor } from '../../registry.js';
import { write } from '../../core/text.js';
import { fly } from '../common.js';

const HULL = art('bosses/aurelia', 98, 56);
const REACTOR = art('bosses/aurelia_reactor', 22, 22);
const COVER = color('#5ad6c8');

actor('boss:AURELIA', (b, view) => {
  fly(HULL, 0, b, view, { lift: 26 });
  const r = b.reactor, cover = b.cover;
  if (r && !r.broken) {
    const x = view.px(r.x), y = view.px(r.y);
    view.air.sprite(REACTOR, 0, x, y, LIT);
    if (b.age >= r.opensAt) view.light.add(x, y, 60, '#ffd060', .8 + .3 * Math.sin(view.time * 9));
  }
  if (cover && b.age < cover.until) {
    const x = view.px(cover.x), w = cover.width / 4;
    write(view.over, 'COVER ' + (cover.until - b.age).toFixed(1), Math.max(38, Math.min(232, x)), Math.max(view.px(cover.y) + 40, 210), { align: .5, tint: COVER });
    for (let y = view.px(cover.y); y < 450; y += 10) for (const side of [-w, w]) view.low.rect(Math.round(x + side), y, 1, 5, COVER);
  }
});
