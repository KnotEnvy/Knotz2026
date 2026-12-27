import { effect } from '../registry.js';
import { STEEL } from './effects.js';
import { blast, debris, embers, scrap, smoulder } from './combat.js';

const SEAMS = [null, [[-46, -8], [42, 4]], [[-40, -6], [44, 8]], [[-38, -22], [36, 20]]];
const HEAVE = [[0, -30, 14], [0.09, 32, -8], [0.2, -4, 22]];

effect('bossGuard', (e, view, x, y) => {
  if (view.game.boss?.plate) view.fx.burst(x, y, 22, 110, 0.45, STEEL, { size: 2, drag: 0.6 });
});

effect('plateCrack', (e, view, x, y) => {
  const { fx, game } = view, { boss } = game, seams = SEAMS[game.stage];
  if (!boss || !seams) return;
  const [dx, dy] = seams[(e.value + boss.phase) % 2], phase = boss.phase, id = boss.id;
  blast(view, x + dx, y + dy, 1, false, scrap(view));
  fx.burst(x + dx, y + dy, 12, 130, 0.5, STEEL, { size: 2 });
  fx.wreck({
    x: x + dx,
    y: y + dy,
    draw(w, v) {
      const b = v.game.boss;
      if (b?.id !== id || b.dead || b.phase !== phase) return false;
      w.x = v.px(b.x) + dx;
      w.y = v.px(b.y) + dy;
      v.light.add(w.x, w.y, 26, '#ff8a3c', 0.4 + 0.14 * Math.sin(w.age * 21));
      if (v.fx.random() < v.dt * 9) smoulder(v, w.x + v.fx.random(-3, 3), w.y - 2, v.fx.random() < 0.5);
      if (v.fx.random() < v.dt * 5) embers(v, w.x, w.y, 1, 3);
      return true;
    },
  });
});

effect('plateBreak', (e, view, x, y) => {
  const { fx } = view, kind = scrap(view);
  view.light.flash(x, y, 150, '#ffe2b0', 0.22, 1.4);
  debris(view, x, y, 10, 150, kind);
  fx.burst(x, y, 24, 200, 0.6, STEEL, { size: 2 });
  for (const [delay, dx, dy] of HEAVE) fx.after(delay, v => blast(v, x + dx, y + dy, 0, false, kind));
});

effect('bossArmorHit', (e, view, x, y) => {
  if (view.game.boss?.plate && view.fx.random() < 0.55) debris(view, x, y, 1, 90, scrap(view));
});
