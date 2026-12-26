import { art } from '../../core/atlas.js';
import { actor } from '../../registry.js';
import { sail } from '../common.js';

const STEAM = 60;
const HULL = art('bosses/leviathan', 'dev/leviathan');

actor('boss:LEVIATHAN', (b, view) => {
  view.steer(0, STEAM);
  sail(HULL, 0, b, view, { vx: view.flow.across, vy: 0, reach: .5 });
  if (b.core > 0) view.light.add(view.px(b.x), view.px(b.y), 70, '#ff6a40', b.core);
});
