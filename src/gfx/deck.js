import { brass, NIGHT, panel } from './kit.js';
import { arsenal, chain, hullBar, points, stock, wakeBar } from './hud.js';

const steps = p => [p.lives, p.bombs, p.hp, p.level, p.escorts, p.sidewinder, p.signature, p.shield, Math.ceil(p.reflector || 0), Math.round(p.wake * 16)];

export function deckKey({ game, model, time }) {
  const { player: p } = game;
  return [...steps(p), Math.floor(game.score), game.combo.toFixed(1), Math.round(game._comboClock * 6), model.hurt, p.hp <= 1 && time % .5 < .25].join();
}

export function drawDeck(layer, { game, model, time }, { x, y, h }) {
  const p = game.player, { head } = model;
  panel(layer, 'board', x - 3, y - head - 2, 279, head);
  layer.rect(x + 223, y - head + 3, 1, head - 11, NIGHT);
  points(layer, game, x + 6, y - head + 5);
  chain(layer, game, x + 6, y - head + 19);
  stock(layer, p, x + 206, y - head + 4, 15);
  panel(layer, 'board', x - 3, y + 453, 279, h - y - 450);
  hullBar(layer, p, time, model.hurt || 0, x + 6, y + 462);
  wakeBar(layer, p, x + 263, y + 462);
  arsenal(layer, p, x + 8, y + 475, 44, 'numeral');
  layer.rect(x + 5, y + 471, 260, 1, brass[0]);
}
