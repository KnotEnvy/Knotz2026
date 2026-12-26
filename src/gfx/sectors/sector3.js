import { art } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { placed, surge } from './place.js';

const SPIRE = art('world/spire', 'dev/stack');
const LAP = 900;
const PIECES = [{ sprite: SPIRE, x: 36, y: 300 }, { sprite: SPIRE, x: 240, y: 520 }, { sprite: SPIRE, x: 20, y: 760 }];
const EYES = [{ x: 150, y: 60 }];

sector(3, {
  sea: states.maelstrom, pace: 60, ambient: [.46, .44, .72], air: [.6, .58, .84], lightning: [.7, .68, .95],
  draw(view) {
    const eye = states.maelstrom.eye;
    eye.y = 2000;
    for (const { piece, y } of placed(EYES, LAP, view.scroll, 300)) { eye.x = piece.x; eye.y = y; }
    for (const { piece, y } of placed(PIECES, LAP, view.scroll)) {
      view.sea.ground(piece.sprite, 0, piece.x, y);
      surge(view, piece.sprite, piece.x, y, 2);
    }
  },
});
