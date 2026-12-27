import { arts } from '../core/atlas.js';
import { color, strikes } from '../core/batch.js';
import { SHIP_IDS } from '../../ships.js';
import { actor } from '../registry.js';
import { CYAN, STEEL } from '../fx/effects.js';

const BOLT = arts('fx/bolt_', SHIP_IDS);
const CORE = color('#f2fcff'), AZURE = color('#48b6ff'), PALE = color('#a8e8ff'), DEEP = color('#1a68ce'),
  WARM = color('#f67e22');
const COLS = 18, ROWS = 30, CELL = 15;
const NOSE = 20, WAKE = 46, SPAN = 26;
const crowd = new Uint8Array(COLS * ROWS);

function survey(bullets) {
  crowd.fill(0);
  for (const b of bullets) {
    if (b.dead) continue;
    const c = Math.floor(b.x / 2 / CELL), r = Math.floor(b.y / 2 / CELL);
    for (let y = Math.max(0, r - 1); y <= Math.min(ROWS - 1, r + 1); y++)
      for (let x = Math.max(0, c - 1); x <= Math.min(COLS - 1, c + 1); x++) crowd[y * COLS + x] = 1;
  }
}
const faint = (x, y) =>
  crowd[Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)))] > 0;

function near(x, y, view) {
  const p = view.game.player, ahead = view.px(p.y) - y;
  return Math.abs(x - view.px(p.x)) > SPAN || ahead > WAKE || ahead < -NOSE ? 0 : ahead < NOSE ? 2 : 1;
}

function streak(layer, x, y, vx, vy, length, core, edge) {
  const v = Math.hypot(vx, vy) || 1, tx = x - (vx / v) * length, ty = y - (vy / v) * length;
  if (Math.abs(vx) * 8 < Math.abs(vy)) {
    const top = Math.min(y, Math.round(ty));
    layer.rect(x - 1, top + 1, 3, length - 2, edge);
    layer.rect(x, top, 1, length - 1, core);
    return;
  }
  layer.line(x, y, tx, ty, edge, 2);
  layer.line(x, y, x - (vx / v) * length * 0.55, y - (vy / v) * length * 0.55, core, 1);
}

function rocket(s, x, y, view) {
  const dim = faint(x, y), v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v, big = s.kind === 'torpedo';
  streak(view.shots, x, y, s.vx, s.vy, big ? 11 : 7, dim ? AZURE : PALE, DEEP);
  if (dim) return;
  view.shots.rect(Math.round(x - ux * (big ? 12 : 8)), Math.round(y - uy * (big ? 12 : 8)), 2, 2, WARM);
  if (view.fx.random() < view.dt * (big ? 24 : 9)) view.fx.particle(x - ux * 9, y - uy * 9, -ux * 14, -uy * 14, 0.26, STEEL);
}

function main(s, x, y, view) {
  const close = near(x, y, view);
  if (close > 1) return;
  const sprite = BOLT[view.game.player.shipId], heft = s.heft || 0;
  view.shots.whole(sprite, sprite.at(s.age, ((close && heft > 1) || faint(x, y) ? 'faint' : 'bolt') + heft), x, y);
}

const small = (core, edge) => (s, x, y, view) =>
  faint(x, y) ? streak(view.shots, x, y, s.vx, s.vy, 4, DEEP, DEEP) : streak(view.shots, x, y, s.vx, s.vy, 6, core, edge);
function returned(s, x, y, view) {
  streak(view.shots, x, y, s.vx, s.vy, 9, CORE, PALE);
  if (view.fx.random() < view.dt * 30) view.fx.particle(x, y, 0, 0, 0.2, CYAN);
}
const DRAW = { shot: main, lance: main, pierce: main, missile: rocket, sidewinder: rocket, torpedo: rocket, reflect: returned },
  SUPPORT = small(AZURE, DEEP);

const HEAVY = new Set(['missile', 'torpedo', 'sidewinder']);
const flown = new Map();
let round = 0;
const strike = (x, y, heavy) => strikes.add(Math.round(x / 2), Math.round(y / 2), heavy ? 15 : 10);
function landed(list, dt) {
  strikes.step(dt);
  round++;
  for (const s of list) {
    const hits = s.hitIds?.length || 0;
    let was = flown.get(s);
    if (was && (s.dead || hits > was.hits)) strike(s.x, s.y, was.heavy);
    if (s.dead) {
      if (was) flown.delete(s);
      continue;
    }
    if (!was) flown.set(s, (was = { heavy: HEAVY.has(s.kind) }));
    was.x = s.x + s.vx * dt;
    was.y = s.y + s.vy * dt;
    was.hits = hits;
    was.round = round;
  }
  for (const [s, was] of flown)
    if (was.round !== round) {
      strike(was.x, was.y, was.heavy);
      flown.delete(s);
    }
}

actor('shots', (list, view) => {
  landed(list, view.dt);
  survey(view.game.bullets);
  for (const s of list) if (!s.dead) (s.style === 'rocket' ? rocket : DRAW[s.kind] || SUPPORT)(s, view.px(s.x), view.px(s.y), view);
});
