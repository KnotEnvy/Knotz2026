import { art } from '../core/atlas.js';
import { LIT } from '../core/batch.js';
import { actor, death, effect } from '../registry.js';
import { fly, heading, hot, put } from './common.js';
import { blast, scrap, smoulder, splash } from '../fx/combat.js';
import { FIRE, GOLD, STEEL, particleRamp } from '../fx/effects.js';
import * as sim from '../../sim/strays.js';

const BEARER = art('enemies/torch_crown'), BEACON = art('enemies/beacon_crown'), BRAND = art('enemies/brand_crown'), BLAZE = art('world/beacon_fire'),
  TRAIL = art('enemies/flame_crown');
const SWING = 0.72;
const HERMIT = art('enemies/mirror_hermit'), HUSK = art('enemies/mirror_husk');
const DOOR = { tank: 9, dish: 11, panel: 7 }, SILL = 0.09, ASIDE = 46, ADRIFT = 75;
const glance = aside => (Math.abs(aside) < ASIDE ? 0 : aside < 0 ? 1 : 2);
const PUFFER = art('enemies/puffer'), REACH = art('enemies/puffer_reach');
const VAPOUR = particleRamp('#fffae6', '#eee2c4', '#c9bcae', '#8c8396');
const LAST = 0.6, SPOUT = [9, 10, 12, 13];

function beacon(view, x, y, lit, age = 0) {
  view.sea.vessel(BEACON, BEACON.tag(lit ? 'lit' : 'dark')[0], x, y, { reach: 0, wake: 0, wash: 0.5 });
  if (!lit) return;
  const flicker = 0.82 + 0.1 * Math.sin(view.time * 13) + 0.08 * Math.sin(view.time * 29), grown = Math.min(1, 0.4 + age * 2);
  view.sea.glow.frame(BLAZE, BLAZE.glow[BLAZE.at(view.time)], x, y - 3);
  view.light.add(x, y + 20, 110 * grown, '#ff7a2c', flicker * 0.5 * grown, 1.2);
  view.light.add(x, y - 6, 44, '#ffc26a', flicker * 0.5);
}

function standing(view, x, y, lit) {
  view.fx.hulk(x, y, (w, v) => {
    beacon(v, Math.round(w.x), Math.round(w.y), lit, w.age);
    return true;
  });
}

function torch(view, x, y, dx, dy) {
  const { fx, time, dt } = view;
  view.air.whole(TRAIL, TRAIL.tag('trail')[0], x, y);
  view.light.add(x, y, 54, '#ffa04a', 0.6 + 0.1 * Math.sin(time * 31));
  if (Math.floor(time * 40) !== Math.floor((time - dt) * 40))
    fx.play(TRAIL, x + dx * 3 + fx.random(-1, 1), y + dy * 3 + fx.random(-1, 1), { tag: 'trail', vx: dx * 16, vy: dy * 16 - 5, layer: 'air' });
  if (fx.random() < dt * 14) fx.particle(x + dx * 8, y + dy * 8, dx * 30 + fx.random(-14, 14), dy * 30 - fx.random(6, 26), fx.random(0.3, 0.6), FIRE);
}

actor('torch', (e, view) => {
  const t = e.age - e.since, bx = view.px(e.bx), by = view.px(e.by);
  if (e.state !== 'away') {
    beacon(view, bx, by, false);
    if (Math.floor(e.age * 2.5) !== Math.floor((e.age - view.dt) * 2.5)) smoulder(view, bx, by - 5, true, true);
  }
  if (e.state === 'wait') return null;
  const angle = heading(e, view.game), dash = sim.TORCH.run, swung = e.state === 'run' && t > dash * SWING, k = swung ? Math.min(1, (t - dash * SWING) / (dash * (1 - SWING))) : 0;
  const frame = BEARER.dir(angle, swung ? (e.side < 0 ? 'right' : 'left') : e.state === 'away' ? (e.side < 0 ? 'left' : 'right') : 'dir');
  const at = fly(BEARER, frame, e, view, { lift: Math.round(10 - 6 * k) });
  if (e.state === 'run') {
    const [tx, ty] = BEARER.point('torch', frame);
    const back = [-Math.sin(angle), Math.cos(angle)], to = [bx - at.x, by - 6 - at.y], far = Math.hypot(...to) || 1;
    const dx = back[0] * (1 - k) + (to[0] / far) * k, dy = back[1] * (1 - k) + (to[1] / far) * k, long = Math.hypot(dx, dy) || 1;
    torch(view, at.x + Math.round(tx * (1 - k)), at.y + Math.round(ty * (1 - k)), dx / long, dy / long);
  }
  return at;
});

effect('torch', (e, view, x, y) => {
  const { fx } = view, bx = view.px(e.bx), by = view.px(e.by);
  if (e.value === 'lit') {
    standing(view, bx, by, true);
    fx.burst(bx, by - 6, 14, 90, 0.5, FIRE, { drag: 2 });
    view.light.flash(bx, by, 120, '#ffb060', 0.5, 1.6, true);
  } else if (e.value === 'doused') {
    const vx = (e.vx || 0) * 0.3, vy = (e.vy || 0) * 0.3 + 30;
    standing(view, bx, by, false);
    for (let i = 1; i < 7; i++) fx.play(TRAIL, x + vx * i * 0.07, y + vy * i * 0.07, { tag: 'trail', delay: i * 0.07, vy: -8, layer: 'low' });
    fx.play(BRAND, x, y, {
      tag: 'tumble',
      vx,
      vy,
      life: 0.55,
      layer: 'low',
      then: (v, px, py) => {
        splash(v, px, py, 0);
        for (let i = 0; i < 5; i++) v.fx.after(i * 0.12, (q, sx, sy) => smoulder(q, sx + q.fx.random(-3, 3), sy - 2, i % 2 === 0, true), px, py);
      },
    });
  }
});

death('torch', (e, view, x, y) => blast(view, x, y, 0, false, scrap(view)));

function husk(view, x, y, shell, holed, heat = 0) {
  put(view.air, HUSK, HUSK.tag(shell)[0] + (holed ? 1 : 0), x, y, heat, 0);
}

function face(e, t, aside) {
  const out = e.state === 'peek' ? t : e.state === 'linger' ? sim.HERMIT.linger - t : -1;
  if (out < 0) return HERMIT.at(e.age + e.seed, 'den');
  if (out < SILL) return HERMIT.tag('sill')[0];
  return HERMIT.tag('look')[0] + glance(aside);
}

actor('hermit', (e, view) => {
  const { game } = view, x = view.px(e.x), y = view.px(e.y), t = e.age - e.since, heat = hot(e);
  if (game.enemies.find(o => o.husks === e.husks && !o.dead) === e) for (const h of e.husks) husk(view, view.px(h.x), view.px(game._huskAt(h)), h.shell, h.holed);
  if (e.to) husk(view, view.px(e.to.x), view.px(game._huskAt(e.to)), e.to.shell, e.to.holed);
  if (e.shell) {
    husk(view, x, y, e.shell, e.hp < e.maxHp / 2, heat);
    put(view.pickups, HERMIT, face(e, t, game.player.x - e.x), x, y + DOOR[e.shell], 0, 0);
  } else put(view.pickups, HERMIT, e.state === 'start' ? HERMIT.at(t, 'start') : HERMIT.at(e.age * 1.6, 'run'), x, y, heat, 0);
  view.mounts.set(e.id, { x, y });
  return { x, y };
});

effect('hermit', (e, view, x, y) => {
  const { fx } = view;
  if (e.value === 'start') {
    blast(view, x, y, 0, false, scrap(view));
    fx.burst(x, y, 12, 120, 0.9, STEEL, { drag: 0.6 });
  } else if (e.value === 'home') fx.burst(x, y, 7, 70, 0.35, STEEL, { drag: 2 });
  else if (e.value === 'adrift')
    for (const h of e.husks)
      fx.wreck({
        x: view.px(h.x),
        y: view.px(h.y),
        draw(w, v) {
          w.y += ADRIFT * v.dt;
          husk(v, Math.round(w.x), Math.round(w.y), h.shell, h.holed);
          return w.y < 480;
        },
      });
});

death('hermit', (e, view, x, y) => {
  const { fx } = view;
  blast(view, x, y, 0, false, scrap(view));
  fx.burst(x, y, 9, 110, 0.45, GOLD, { drag: 2 });
  fx.play(HERMIT, x, y, { tag: 'curl', vx: (e.vx || 0) * 0.2, vy: (e.vy || 0) * 0.2 - 26, life: 1.3, layer: 'air', then: (v, px, py) => v.fx.burst(px, py, 5, 50, 0.3, GOLD, { drag: 2 }) });
});

function mug(e, aside) {
  if (e.state === 'strain') return PUFFER.at(e.age - e.since, 'strain');
  if (e.size && e.age - e.grown < sim.PUFFER.gulp) return PUFFER.tag('wince')[0] + e.size - 1;
  if (e.state === 'sigh' && e.size) return PUFFER.tag('sigh')[0] + 3 - e.size;
  if (e.size) return PUFFER.tag('full' + e.size)[0] + glance(aside);
  return (e.age + e.seed * 3) % 3.4 < 0.7 ? PUFFER.tag('peep')[0] : PUFFER.at(e.age + e.seed * 3, 'calm');
}

actor('puffer', (e, view) => {
  const { fx, game } = view, x = view.px(e.x), y = view.px(e.y), strained = e.state === 'strain', frame = mug(e, game.player.x - e.x);
  view.sky?.pass(PUFFER, frame, e, x, y, 14, LIT);
  if (strained) {
    const t = e.age - e.since;
    view.air.whole(REACH, REACH.at(t, t > LAST ? 'hot' : 'ring'), x, y);
    view.light.add(x, y, 64, '#ff9a3c', 0.5 + 0.3 * Math.sin(t * t * 40));
    if (fx.random() < view.dt * 30) {
      const a = fx.random(Math.PI * 2);
      fx.particle(x + Math.cos(a) * 22, y + Math.sin(a) * 22, Math.cos(a) * 50, Math.sin(a) * 50, 0.3, GOLD);
    }
  } else if (e.state === 'sigh' && fx.random() < view.dt * 34)
    fx.particle(x + fx.random(-2, 2), y + SPOUT[e.size], fx.random(-9, 9), fx.random(50, 90), fx.random(0.25, 0.5), VAPOUR, { drag: 3, size: 2 });
  put(view.air, PUFFER, frame, x, y, strained ? 0 : hot(e), strained ? 0 : LIT);
  view.mounts.set(e.id, { x, y });
  return { x, y };
});

effect('puffer', (e, view, x, y) => {
  if (e.value !== 'burst') return;
  const { fx } = view;
  view.light.flash(x, y, 150, '#ffc060', 0.5, 1.8);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2, v = fx.random(150, 210);
    fx.particle(x + Math.cos(a) * 18, y + Math.sin(a) * 18, Math.cos(a) * v, Math.sin(a) * v, 0.42, GOLD, { drag: 2.6, size: 2 });
  }
});

death('puffer', (e, view, x, y) => {
  const { fx } = view;
  blast(view, x, y, 2, false, scrap(view));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + fx.random(0.5), v = fx.random(50, 120);
    fx.play(PUFFER, x + Math.cos(a) * 12, y + Math.sin(a) * 12, { tag: 'scrap', vx: Math.cos(a) * v, vy: Math.sin(a) * v + 10, drag: 1.8, life: fx.random(0.7, 1.3), speed: fx.random(0.8, 1.4), layer: 'air' });
  }
  fx.play(PUFFER, x, y, { tag: 'rag', vx: fx.random(-8, 8), vy: 34, life: 2.6, delay: 0.12, layer: 'low', then: (v, px, py) => v.sky?.burst(px, py, 0, false) });
});
