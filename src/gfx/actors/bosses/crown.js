import { art } from '../../core/atlas.js';
import { color } from '../../core/batch.js';
import { actor } from '../../registry.js';
import { fly } from '../common.js';

const HULL = art('bosses/crown', 98, 56);
const AIM = color('#ff5548'), HOT = color('#ffffff'), BEAM = color('#c060ff');

actor('boss:THE CROWN', (b, view) => {
  fly(HULL, 0, b, view, { lift: 26 });
  const l = b.lance;
  if (!l || l.cancelled || b.age < l.startsAt || b.age >= l.endsAt) return;
  const x = view.px(l.x), y = view.px(l.y), w = Math.round(l.width / 2);
  if (l.active) {
    view.bullets.rect(x - (w >> 1), y, w, 450 - y, BEAM);
    view.bullets.rect(x - (w >> 1) + 4, y, w - 8, 450 - y, HOT);
    for (let at = y; at < 450; at += 40) view.light.add(x, at, 90, '#b060ff', 1);
  } else if (l.locked || b.age % .2 < .12) {
    view.bullets.rect(x - (w >> 1), y, 1, 450 - y, AIM);
    view.bullets.rect(x + (w >> 1), y, 1, 450 - y, AIM);
  }
});
