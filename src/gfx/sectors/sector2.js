import { art } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { placed, lamps, surge } from './place.js';

const QUAY = art('world/quay', 'dev/quay');
const BREAKWATER = art('world/breakwater', 'dev/breakwater');
const SKIFF = art('world/skiff', 'dev/skiff');
const LAMPS = [-84, -40, 4, 48].flatMap(y => [[41, y], [-43, y]]);

const PIECES = [
  { sprite: QUAY, x: 14, y: 180, quay: true }, { sprite: SKIFF, x: 74, y: 150, boat: true }, { sprite: SKIFF, x: 75, y: 178, boat: true },
  { sprite: BREAKWATER, x: 246, y: 420 }, { sprite: QUAY, x: 262, y: 700, quay: true }, { sprite: BREAKWATER, x: 10, y: 940 },
];

sector(2, {
  sea: states.harbour, pace: 60, ambient: [.62, .68, .84], lightning: [.5, .56, .7],
  draw(view) {
    for (const { piece, y } of placed(PIECES, 1160, view.scroll)) {
      if (piece.boat) { view.sea.vessel(piece.sprite, 0, piece.x, y, { wake: .5 }); continue; }
      view.sea.ground(piece.sprite, 0, piece.x, y);
      if (piece.quay) lamps(view, piece, y, LAMPS, '#ff9a3c');
      surge(view, piece.sprite, piece.x, y, piece.quay ? 4 : 7);
    }
  },
});
