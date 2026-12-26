import { art } from '../core/atlas.js';
import { effect } from '../registry.js';
import { CYAN, GOLD, VIOLET } from './effects.js';

const GRAZE = art('fx/graze_spark'), LIFE = art('fx/pickup_life');
const NAMES = { power: 'POWER UP', escort: 'WINGMEN', sidewinder: 'MISSILES', signature: 'SPECIALTY', shield: 'SHIELD', reflector: 'REFLECTOR', bomb: 'BOMB', life: 'EXTRA LIFE' };
const TINTS = { power: '#ffd23c', escort: '#5cff8a', sidewinder: '#ff8a3c', signature: '#fff08a', shield: '#4cd8ff', reflector: '#c08aff', bomb: '#ff5a5a', life: '#ffffff' };

effect(['pickup', 'salvageRecover'], (e, view, x, y) => {
  if (e.value === 'life') view.fx.play(LIFE, x, y - 30, { vy: -14, drag: .8, life: 1.5, layer: 'pickups' });
  if (e.value !== 'power') view.fx.label(NAMES[e.value] || '+1500', x, y - 14, TINTS[e.value] || '#ffffff');
  view.fx.burst(x, y, 12, 80, .45, GOLD);
});
effect('powerUp', (e, view, x, y) => { view.fx.unlabel(/^POWER/); view.fx.label('POWER ' + e.value, x, y - 26, TINTS.power, 1.1); });
effect(['bomb'], (e, view, x, y) => {
  const { fx, light } = view, tint = e.value === 'barrier' ? '#62e0ff' : e.value === 'storm' ? '#e070ff' : '#ffd070';
  light.flash(x, y, 320, tint, .9, 2);
  fx.burst(x, y, 60, 260, .9, e.value === 'storm' ? VIOLET : e.value === 'barrier' ? CYAN : GOLD, { size: 2, drag: 1 });
  for (let i = 0; i < 3; i++) fx.after(i * .12, v => v.fx.ring(x, y, { from: 10, to: 210 - i * 40, life: 1.1, foam: 1.3, up: .22, width: 7 }));
});
effect(['roll', 'wakeRoll'], (e, view, x, y) => {
  view.fx.burst(x, y, e.type === 'roll' ? 10 : 22, 90, .4, CYAN);
  if (view.sector.sea) view.fx.ring(x + 6, y + 14, { from: 6, to: 40, life: .6, foam: .5, up: .12 });
});
effect('wakeConvert', (e, view, x, y) => { if (e.value >= 3) view.fx.label('+' + Math.round(e.points || e.value * 120) + ' CONVERT', x, y - 14, '#b8fff6'); view.fx.burst(x, y, 6, 70, .4, CYAN); });
effect(['orbitalEat', 'flakEat'], (e, view, x, y) => view.fx.burst(x, y, 4, 60, .3, CYAN));
effect('graze', (e, view, x, y) => { const a = view.fx.random(Math.PI * 2); view.fx.play(GRAZE, x + Math.round(Math.cos(a) * 13), y + Math.round(Math.sin(a) * 11)); });
effect(['shieldHit', 'shieldBreak'], (e, view, x, y) => { view.fx.burst(x, y, 18, 120, .5, CYAN, { size: 2 }); view.light.flash(x, y, 60, '#62e0ff', .3, 1); });
effect(['missileLaunch', 'sidewinderLaunch', 'torpedoLaunch'], (e, view, x, y) => view.fx.burst(x, y + 6, 4, 40, .3, GOLD));
