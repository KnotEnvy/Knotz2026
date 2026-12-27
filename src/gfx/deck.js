import { NIGHT, panel } from './kit.js';
import { chain, chainShown, hullBar, over, points, stock, wakeBoard } from './hud.js';

const steps = p => [p.lives, p.bombs, p.hp, p.shield, Math.round(p.wake * 16), p.wake >= 0.5, p.rollCooldown > 0];

export function deckKey({ game, model, time, reduced }) {
  const { player: p } = game;
  return [
    ...steps(p),
    Math.floor(game.score),
    chainShown(model, game, reduced).toFixed(1),
    model.loss && Math.floor(model.loss.age * 10),
    Math.round(game._comboClock * 6),
    model.hurt,
    p.hp <= 1 && time % 0.5 < 0.25,
    over(game),
  ].join();
}

export function drawDeck(layer, { game, model, time, reduced }, { x, y, h }) {
  const p = game.player, { head } = model;
  panel(layer, 'board', x - 3, y - head - 2, 279, head);
  layer.rect(x + 223, y - head + 3, 1, head - 11, NIGHT);
  hullBar(layer, p, time, model.hurt || 0, x + 10, y - head + 6);
  points(layer, game, x + 10, y - head + 21);
  stock(layer, p, x + 217, y - head + 4);
  chain(layer, game, model, x + 217, y - head + 21, reduced);
  panel(layer, 'board', x - 3, y + 453, 279, h - y - 450);
  wakeBoard(layer, p, x + 10, y + 463, over(game));
}
