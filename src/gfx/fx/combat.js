import { art } from '../core/atlas.js';
import { WHITE } from '../core/batch.js';
import { effect } from '../registry.js';
import { FIRE, SPARK, FOAM, SMOKE, STEEL, GOLD } from './effects.js';

const SMALL = art('fx/blast_small', 'dev/blast_small');
const MEDIUM = art('fx/blast_medium', 64, 64);
const LARGE = art('fx/blast_large', 'dev/blast_large');
const PUFF = art('fx/smoke', 'dev/smoke');
const SPLASH = art('fx/splash', 'dev/splash');
const COLUMN = art('fx/splash_large', 'dev/splash_large');
const FALLING = art('enemies/scout', 33, 33);

const HEAVY = new Set(['bomber', 'carrier', 'turret', 'mini', 'boxBomber', 'satellite', 'foundryBay', 'stationTurret', 'mirrorEscort']);
const AFLOAT = new Set(['gunboat', 'hull', 'mine', 'torpedoEnemy']);
const MOUNTED = new Set(['hullTurret', 'tailGunner']);

export function splash(view, x, y, large = false) {
  const { fx, sea } = view;
  if (!view.sector.sea) return;
  fx.play(large ? COLUMN : SPLASH, x, y, { layer: 'low', sea: true });
  sea.splat(x, y, large ? 9 : 3, large ? 8 : 3, { up: large ? .5 : .22, foam: large ? 1 : .6, air: large ? .5 : .1 });
  if (large) fx.ring(x, y, { from: 6, to: 34, life: .9, foam: .5, up: .12 });
}

export function blast(view, x, y, size, afloat = false) {
  const { fx, light } = view, big = size > 1;
  const lift = afloat ? 0 : 14;
  fx.play(size > 1 ? LARGE : size > 0 ? MEDIUM : SMALL, x, y, { sea: afloat });
  light.flash(x + lift * .4, y + lift, [54, 96, 170][size], '#ff9a48', [.35, .6, 1][size], [1, 1.3, 1.8][size], afloat);
  fx.burst(x, y, [7, 14, 34][size], [80, 120, 190][size], [.4, .6, .9][size], SPARK, { drag: 2.4 });
  fx.burst(x, y, [3, 8, 20][size], [45, 70, 110][size], [.6, .9, 1.4][size], STEEL, { size: 2, drag: 1.2, fall: 40 });
  if (size > 0) for (let i = 0; i < size * 4; i++) fx.play(PUFF, x + fx.random(-14, 14) * size, y + fx.random(-14, 14) * size, { delay: .3 + fx.random(.4), vy: -8, vx: 6, sea: afloat, speed: .7 });
  if (view.sector.sea && (afloat || big)) {
    fx.ring(x, y + lift, { from: 8, to: big ? 110 : 52, life: big ? 1.2 : .8, foam: big ? 1.2 : .9, up: .2, width: big ? 6 : 4 });
    view.sea.splat(x, y + lift, big ? 26 : 12, big ? 22 : 10, { up: .4, foam: afloat ? 1 : .3, air: afloat ? .7 : .2 });
  }
}

function crash(view, x, y, vx, vy) {
  const { fx } = view;
  fx.wreck({ x, y, vx: vx * .5, vy: Math.max(10, vy * .4), spin: fx.random(-9, 9), turn: fx.random(16), drop: 0, draw(w, v) {
    const dt = v.dt;
    w.x += w.vx * dt;
    w.y += w.vy * dt + v.slide * w.drop;
    w.turn += w.spin * dt;
    w.drop = Math.min(1, w.drop + dt / .85);
    const lift = Math.round(12 * (1 - w.drop)), px = Math.round(w.x), py = Math.round(w.y), frame = ((Math.floor(w.turn) % 16) + 16) % 16;
    if (FALLING.length < 16) return false;
    v.sea.shadow(FALLING, frame, px, py, lift);
    v.low.sprite(FALLING, frame, px, py, 8, 0xff8890a0);
    if (v.fx.random() < dt * 26) v.fx.play(PUFF, px, py, { speed: 1.6, vy: -4 });
    v.fx.particle(px, py, v.fx.random(-8, 8), v.fx.random(-20, 0), .3, FIRE, { size: 2 });
    if (w.drop < 1) return true;
    splash(v, px, py, true);
    v.sea.splat(px, py + 2, 10, 7, { oil: .8 });
    for (let i = 0; i < 5; i++) v.fx.after(.4 + i * .5, q => q.sea.splat(px + v.fx.random(-5, 5), py + (q.scroll - v.scroll) + v.fx.random(-3, 3), 3, 2, { foam: .5, air: .4 }));
    return false;
  } });
}

effect('explode', (e, view, x, y) => {
  const type = e.value;
  if (type === 'boss') return;
  if (type === 'hull') { blast(view, x, y, 2, true); return; }
  if (MOUNTED.has(type)) { blast(view, x, y, 0, view.sector.sea); return; }
  const afloat = AFLOAT.has(type);
  blast(view, x, y, type === 'mini' || type === 'station' || type === 'foundry' ? 2 : HEAVY.has(type) || afloat ? 1 : 0, afloat);
  if (view.sector.sea && !afloat && !HEAVY.has(type) && view.fx.random() < .4) crash(view, x, y, view.fx.random(-30, 30), 40);
});
effect('bossDown', (e, view, x, y) => {
  for (let i = 0; i < 9; i++) view.fx.after(i * .16, v => blast(v, x + v.fx.random(-55, 55), y + v.fx.random(-28, 28), i % 3 === 2 ? 2 : 1, false));
  view.fx.after(1.5, v => blast(v, x, y, 2, false));
});
effect(['chipHit', 'railHit', 'hit'], (e, view, x, y) => view.fx.burst(x, y, 3, 60, .22, SPARK));
effect(['bossCoreHit', 'missileHit'], (e, view, x, y) => { view.fx.burst(x, y, 7, 80, .3, SPARK); view.light.flash(x, y, 34, '#ffb060', .12, .7); if (e.type === 'missileHit') view.fx.play(SMALL, x, y, { speed: 1.5 }); });
effect('bossArmorHit', (e, view, x, y) => view.fx.burst(x, y, 4, 70, .2, STEEL));
effect('squadronBonus', (e, view, x, y) => view.fx.label(e.points ? '+' + e.points : 'WING DOWN', x, y, '#ffe07a', 1.2));
effect('mineBurst', (e, view, x, y) => blast(view, x, y, 1, true));
effect('enemyDown', (e, view, x, y) => { if (e.value === 'mini' || e.value === 'hull' || e.value === 'carrier') view.fx.label('+' + Math.round(1200 * view.game.combo), x, y, WHITE, 1); });
effect('shoot', (e, view, x, y) => {
  view.light.flash(x, y - 4, 26, '#ffd890', .07, .55);
  if (!view.sector.sea || view.fx.random() > .24) return;
  const sx = x + view.fx.random(-14, 14), sy = y - view.fx.random(90, 210);
  view.fx.after(.18, v => { if (sy > 0 && !v.game.enemies.some(o => Math.abs(o.x / 2 - sx) < 26 && Math.abs(o.y / 2 - sy) < 40)) for (let i = 0; i < 3; i++) v.fx.after(i * .08, q => splash(q, sx + v.fx.random(-4, 4), sy - i * 15)); });
});
effect('bossShot', (e, view, x, y) => view.light.flash(x, y + 14, 70, '#ff7a50', .16, .8));
effect('playerHit', (e, view, x, y) => { blast(view, x, y, 1); view.fx.burst(x, y, 20, 160, .7, GOLD, { size: 2 }); });
effect('lifeLost', (e, view, x, y) => blast(view, x, y, 2));
effect('arsenalScatter', (e, view, x, y) => view.fx.burst(x, y, 26, 170, .8, GOLD));
effect('hullDown', (e, view, x, y) => { for (let i = 0; i < 8; i++) view.fx.after(.1 + i * .16, v => blast(v, x + v.fx.random(-16, 16), y + v.scroll - view.scroll + v.fx.random(-55, 55), i % 3 ? 0 : 1, true)); });
effect('gunnerFire', (e, view, x, y) => view.fx.burst(x, y, 2, 40, .15, SMOKE));
effect('drop', (e, view, x, y) => view.fx.burst(x, y, 6, 40, .4, FOAM));
