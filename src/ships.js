export const SHIPS = {
  kestrel: {
    name: 'KESTREL',
    role: 'BALANCED STRIKER',
    special: 'NOVA',
    speed: 4,
    fire: 4,
    hull: 3,
    text: 'Spread cannons and a nova that clears the sky. Good at everything.',
    arms: ['Wall of bolts', 'Flak all round', 'Hits hardest'],
  },
  manta: {
    name: 'MANTA',
    role: 'ARMOURED MISSILE HUNTER',
    special: 'BARRIER',
    speed: 2,
    fire: 5,
    hull: 5,
    text: 'Homing missiles behind layered shields. Slow, and hard to stop.',
    arms: ['Seeking missiles', 'Slow torpedoes', 'Adds a shield'],
  },
  wraith: {
    name: 'WRAITH',
    role: 'PRECISION RAIL WING',
    special: 'STORM',
    speed: 5,
    fire: 3,
    hull: 2,
    text: 'Fast, thin-skinned, exact. Line targets up: rails that pierce build the chain faster.',
    arms: ['Piercing rails', 'Orbiting ghosts', 'Shots to score'],
  },
};
export { SHIP_IDS } from './game.js';
