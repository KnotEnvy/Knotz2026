import { art, arts } from '../core/atlas.js';
import { wrap } from '../core/math.js';
import { effect } from '../registry.js';
import { CYAN, GOLD, VIOLET } from './effects.js';

const GRAZE = art('fx/spark_graze'), LIFE = art('fx/pickup_life');
const SPECIAL = arts('fx/special_', ['nova', 'barrier', 'storm']);
const TIERS = new Set([7, 14, 25]);

effect(['pickup', 'salvageRecover'], (e, view, x, y) => {
  if (e.value === 'life') view.fx.play(LIFE, x, y - 30, { vy: -14, drag: 0.8, life: 1.5, layer: 'pickups' });
  view.fx.burst(x, y, 10, 80, 0.4, GOLD);
});
effect('routeBonus', (e, view, x, y) => {
  view.fx.burst(x, y, 18, 110, 0.5, CYAN, { size: 2 });
});
effect('powerUp', (e, view, x, y) => {
  if (!TIERS.has(e.value)) return;
  view.fx.burst(x, y, 26, 130, 0.5, CYAN, { size: 2 });
  view.light.flash(x, y, 90, '#92c6ff', 0.25, 1.2);
});
effect('bomb', (e, view, x, y) => {
  const { fx, light } = view, tint = e.value === 'barrier' ? '#62e0ff' : e.value === 'storm' ? '#e070ff' : '#ffd070';
  light.flash(x, y, 320, tint, 0.9, 2);
  if (SPECIAL[e.value]) fx.play(SPECIAL[e.value], x, y, { tag: 'burst', layer: 'low' });
  fx.burst(x, y, 24, 260, 0.9, e.value === 'storm' ? VIOLET : e.value === 'barrier' ? CYAN : GOLD, { size: 2, drag: 1 });
  for (let i = 0; i < 3; i++) fx.after(i * 0.12, v => v.fx.ring(x, y, { from: 10, to: 210 - i * 40, life: 1.1, foam: 0.8, up: 0.22, width: 6 }));
});
effect(['roll', 'wakeRoll'], (e, view, x, y) => {
  const { fx } = view, p = view.game.player, back = Math.atan2(-(p.rollY || 0), -(p.rollX || 0)), charged = e.type === 'wakeRoll';
  for (let i = 0; i < (charged ? 18 : 9); i++) {
    const a = back + fx.random(-0.7, 0.7), v = fx.random(50, charged ? 190 : 120);
    fx.particle(x, y, Math.cos(a) * v, Math.sin(a) * v, fx.random(0.2, 0.42), CYAN, { size: charged && i % 3 === 0 ? 2 : 1, drag: 3 });
  }
  if (charged) view.light.flash(x, y, 80, '#9cf6ec', 0.3, 1.3);
  if (view.sector.sea) fx.ring(x + 6, y + 14, { from: 6, to: charged ? 58 : 36, life: 0.6, foam: 0.5, up: 0.12 });
});
effect('wakeConvert', (e, view, x, y) => {
  view.fx.play(GRAZE, x, y, { tag: 'abcd'[Math.floor(view.fx.random(4))] });
  view.fx.burst(x, y, 6, 80, 0.35, CYAN);
  view.light.flash(x, y, 34, '#9cf6ec', 0.12, 0.9);
});
effect('ceasefire', (e, view) => {
  for (const [x, y] of e.shots) view.fx.burst(view.px(x), view.px(y), 4, 60, 0.3, CYAN);
});
effect('wakeReady', (e, view, x, y) => {
  view.fx.burst(x, y, 16, 90, 0.4, CYAN);
  view.light.flash(x, y, 60, '#9cf6ec', 0.25, 1);
});
effect(['orbitalEat', 'flakEat'], (e, view, x, y) => view.fx.burst(x, y, 4, 60, 0.3, CYAN));
effect('brush', (e, view, x, y) => {
  const { fx } = view, p = view.game.player, px = view.px(p.x), py = view.px(p.y);
  const quarter = Math.round(Math.atan2(x - px, py - y) / (Math.PI / 2) - 0.3);
  fx.play(GRAZE, Math.round((x + px) / 2), Math.round((y + py) / 2), { tag: 'abcd'[wrap(quarter, 4)] });
  if (e.value > 0.55) for (let i = 0; i < 3; i++) fx.particle(x, y, (px - x) * 5 + fx.random(-20, 20), (py - y) * 5 + fx.random(-20, 20), 0.22, CYAN);
});
effect(['shieldHit', 'shieldBreak'], (e, view, x, y) => {
  view.fx.burst(x, y, 18, 120, 0.5, CYAN, { size: 2 });
  view.light.flash(x, y, 60, '#62e0ff', 0.3, 1);
});
