import { art } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { placed, surge } from './place.js';

const MOUNTAIN = art('world/mountain', 'dev/crag');
const STACK = art('world/stack', 'dev/stack');
const PIECES = [{ sprite: MOUNTAIN, x: -34, y: 200 }, { sprite: STACK, x: 268, y: 330 }, { sprite: MOUNTAIN, x: 306, y: 760 }, { sprite: STACK, x: 2, y: 940 }];

sector(4, {
  sea: states.typhoon, pace: 60, ambient: [.66, .76, .8], lightning: [.6, .7, .72],
  draw(view) {
    for (const { piece, y } of placed(PIECES, 1160, view.scroll)) {
      view.sea.ground(piece.sprite, 0, piece.x - view.across, y);
      surge(view, piece.sprite, piece.x - view.across, y, 7);
    }
  },
});
