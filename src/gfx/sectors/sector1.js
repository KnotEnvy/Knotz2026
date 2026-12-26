import { art } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { placed } from './place.js';

const ATOLL = art('world/atoll', 'dev/atoll');
const ISLET = art('world/islet', 'dev/islet');
const REEF = art('world/reef', 'dev/reef');
const SANDBAR = art('world/sandbar', 'dev/islet');
const SKIFF = art('world/skiff', 'dev/skiff');

const PIECES = [
  { sprite: ATOLL, x: 34, y: 210 }, { sprite: REEF, x: 212, y: 60 },
  { sprite: ISLET, x: 222, y: 700 }, { sprite: SKIFF, x: 168, y: 726, boat: true }, { sprite: REEF, x: 60, y: 560 },
  { sprite: ATOLL, x: 252, y: 1010 }, { sprite: SKIFF, x: 268, y: 1030, boat: true }, { sprite: SKIFF, x: 262, y: 1056, boat: true },
  { sprite: ISLET, x: 28, y: 1290 }, { sprite: REEF, x: 150, y: 1440 },
];

sector(1, {
  sea: states.lagoon, pace: 60, ambient: [1, 1, 1],
  draw(view) {
    for (const { piece, y } of placed(PIECES, 1560, view.scroll)) {
      if (piece.boat) view.sea.vessel(piece.sprite, 0, piece.x, y, { wake: .5, vy: 0 });
      else view.sea.ground(piece.sprite, 0, piece.x, y);
    }
  },
});
