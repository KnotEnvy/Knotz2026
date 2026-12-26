import { art } from '../../core/atlas.js';
import { actor } from '../../registry.js';
import { sail } from '../common.js';

const HULL = art('bosses/leviathan', 210, 90);

actor('boss:LEVIATHAN', (b, view) => {
  sail(HULL, 0, b, view, { vy: -view.sector.pace, reach: .5 });
  if (b.core > 0) view.light.add(view.px(b.x), view.px(b.y), 70, '#ff6a40', b.core);
});
