import { art } from '../core/atlas.js';
import { effect } from '../registry.js';
import { CYAN } from './effects.js';

const STRIKE = art('fx/strike'), ARC = art('fx/dread_arc');
const LIVE = 16, WAYS = 8, HOLD = 0.17;
const SEATS = [[-19, 6, 2], [19, 6, 6], [-11, -3, 4], [11, -3, 4], [-15, 12, 1], [15, 12, 7], [0, -14, 4], [-7, 16, 3], [7, 16, 5]];
const PACE = 1.5;
const crawling = { arcs: [], wait: 0 };

export function crawl(view, charge) {
  const { fx, hero, dt, game } = view, p = game.player;
  crawling.wait -= dt * charge;
  if (crawling.wait <= 0 && charge > 0) {
    crawling.wait = fx.random(0.22, 0.8);
    const first = Math.floor(fx.random(SEATS.length));
    for (const n of fx.random() < 0.4 ? [first, (first + 4) % SEATS.length] : [first]) {
      const [dx, dy, way] = SEATS[n];
      crawling.arcs.push({ dx, dy, frame: LIVE + ((way + Math.floor(fx.random(3)) + WAYS - 1) % WAYS) * 2, age: 0 });
    }
  }
  crawling.arcs = crawling.arcs.filter(a => {
    a.age += dt;
    if (a.age > HOLD) return false;
    const x = view.px(p.x) + a.dx, y = view.px(p.y) + a.dy;
    hero.sprite(ARC, a.frame - (a.age > HOLD * 0.6 ? LIVE : 0) + (Math.floor(a.age * 24) & 1), x, y);
    view.light.add(x, y, 34, '#8fd0ff', 0.7);
    return true;
  });
}

effect('fullPower', (e, view, x, y) => {
  const { fx, light } = view;
  if (e.value < 2) {
    fx.burst(x, y, 30, 170, 0.45, CYAN, { size: 2 });
    light.flash(x, y, 130, '#a8d8ff', 0.35, 1.3);
    crawling.wait = 0;
    return;
  }
  for (let i = 0; i < 72; i++) {
    const a = fx.random(Math.PI * 2), far = fx.random(70, 165), life = fx.random(0.1, 0.2), v = (far * 0.94) / life;
    fx.particle(x + Math.cos(a) * far, y + Math.sin(a) * far, -Math.cos(a) * v, -Math.sin(a) * v, life, CYAN, { size: i % 4 ? 1 : 2, drag: 0 });
  }
});
effect('fullStrike', (e, view, x, y) => {
  const { fx } = view;
  fx.play(STRIKE, x, y, { layer: 'bursts', speed: PACE });
  fx.after(0.06 / PACE, burn, x, y);
});

function burn(view, x, y) {
  const { fx, light, camera } = view;
  light.flash(x, y, 460, '#bcdcff', 0.5, 2);
  light.flash(x, y - 210, 260, '#8fb8ff', 0.3, 1.4);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, v = fx.random(330, 430);
    fx.particle(x + Math.cos(a) * 14, y + Math.sin(a) * 14, Math.cos(a) * v, Math.sin(a) * v, fx.random(0.3, 0.55), CYAN, { size: 2, drag: 2.2 });
  }
  if (view.sector.sea) for (const [wait, to] of [[0, 230], [0.1, 150]]) fx.after(wait, v => v.fx.ring(x, y, { from: 12, to, life: 1.2, foam: 0.9, up: 0.24, width: 7 }), x, y);
  camera.kick(0, 1, 6);
}
effect('powerFade', (e, view, x, y) => {
  view.fx.burst(x, y, 16, 60, 0.6, CYAN, { fall: 40 });
});
