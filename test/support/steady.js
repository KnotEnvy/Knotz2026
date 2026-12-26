import { Game as Moving } from '../../src/game.js';
export * from '../../src/game.js';
export class Game extends Moving {
  constructor(...args) { super(...args); this.steady = true; }
}
