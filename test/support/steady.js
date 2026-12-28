import assert from 'node:assert/strict';
import { Game as Moving } from '../../src/game.js';
export * from '../../src/game.js';

export class Game extends Moving {
  constructor(...args) {
    super(...args);
    this.steady = true;
  }
}

export const types = game => game.events.map(e => e.type);
export const count = (events, type) => events.filter(e => e.type === type).length;

export function sortie(ship = 'kestrel') {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(1 / 60, {});
  assert.equal(game.mode, 'playing');
  return game;
}

export function quiet(ship) {
  const game = sortie(ship);
  game._beatIndex = game._laneIndex = 999;
  game.stageTime = -1e6;
  return game;
}

export function kit(game, loadout) {
  Object.assign(game.player, loadout);
  if (loadout.shield != null) game.player.maxShield = Math.max(game.player.maxShield, loadout.shield);
  game._syncEscortSlots();
  game._syncOrbitals();
  game._syncArsenal();
  game._resetDread(game._heft() === 3);
}

export function quietSector(stage, ship, loadout) {
  const game = sortie(ship);
  Object.assign(game, { stage, stageTime: 0, _beatIndex: 999, _laneIndex: 999, stageGoal: game.stageGoal.with(stage, 1e9) });
  if (loadout) {
    kit(game, loadout);
    game.threat = game._threatTarget();
  }
  game.player.invuln = 999;
  return game;
}

export function give(game, type, extra = {}) {
  const { x, y } = game.player;
  game.events = [];
  game.pickups.push({ x, y, r: 16, type, age: 0, vy: 0, ...extra });
  game._collide();
}

export function step(game, seconds, input = {}) {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60) && game.mode === 'playing'; i++) {
    game.update(1 / 60, typeof input === 'function' ? input(game) : input);
    seen.push(...game.events);
  }
  return seen;
}

const fly = (pointerX, pointerY) => ({ fire: true, pointerActive: true, pointerX, pointerY });

export function pilot(game) {
  const p = game.player, inReach = i => !i.dead && i.y >= 160 && i.y <= 860 && Math.hypot(i.x - p.x, i.y - p.y) < 300;
  const nearest = (a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a), lowest = (a, b) => (b.y > a.y ? b : a);
  const picks = game.pickups.filter(inReach);
  if (picks.length) {
    const pick = picks.reduce(nearest);
    return fly(pick.x, Math.max(230, Math.min(820, pick.y + 10)));
  }
  const foes = game.enemies.filter(e => !e.dead && e.y > -10 && e.y < 640);
  return fly(foes.length ? foes.reduce(lowest).x : p.x, 700);
}

export function seeker(game, target, y = 700) {
  const p = game.player, pick = game.pickups.find(i => !i.dead && i.y > 240 && Math.hypot(i.x - p.x, i.y - p.y) < 300);
  return pick ? fly(pick.x, pick.y) : fly((target || game.boss || p).x, y);
}
