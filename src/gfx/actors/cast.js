import { art } from '../core/atlas.js';
import { actor, death, effect } from '../registry.js';
import { FLIP, WHITE, rgba } from '../core/batch.js';
import { fly, heading, hot, put, sail } from './common.js';
import { charge, flight, leaning, wash, wound } from './life.js';
import { blast, crash, flotsam, scrap, smoulder, splash, wet } from '../fx/combat.js';
import { FIRE, FOAM, GOLD, STEEL, particleRamp } from '../fx/effects.js';
import { LIT } from '../core/batch.js';

const ANGLER = art('enemies/angler'), BERTH = art('enemies/angler_afloat'), KIT = art('enemies/angler_kit');
const BUOY = [6, -25], BOBBER = [-23, 18], PERCH = [-13, 9], HATCH = [-24, 9];
const RUN = 0.75, CLIMB = 0.35, STRIDE = 0.13;
const BEARER = art('enemies/torch_crown'), BEACON = art('enemies/beacon_crown'), BRAND = art('enemies/brand_crown'), BLAZE = art('world/beacon_fire'),
  TRAIL = art('enemies/flame_crown');
const DASH = 1.5, SWING = 0.72;
const HERMIT = art('enemies/mirror_hermit'), HUSK = art('enemies/mirror_husk');
const PUFFER = art('enemies/puffer'), REACH = art('enemies/puffer_reach');
const VAPOUR = particleRamp('#fffae6', '#eee2c4', '#c9bcae', '#8c8396');
const GULP = 0.26, LAST = 0.6, SPOUT = [9, 10, 12, 13];
const DOOR = { tank: 9, dish: 11, panel: 7 }, SILL = 0.09, LINGER = 0.4, ASIDE = 46, ADRIFT = 75;
const FIREBOAT = art('enemies/fireboat_harbour'), MONITOR = art('enemies/monitor_harbour'), JET = art('enemies/jet_harbour'), HOSE = art('enemies/hose_harbour');
const RISE = 0.18, FLOW = 22, FLAIL = 1.7, GOING = 3.2;
const SUB = art('enemies/periscope'), GLASS = art('enemies/periscope_mast'), VEE = art('enemies/periscope_wake');
const DEEP = [rgba(104, 176, 164, 200), rgba(70, 126, 120, 200), rgba(40, 80, 80, 200)];

function adrift(view, x, y, tag, life = 99) {
  view.fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      if (!wet(v, Math.round(w.x), Math.round(w.y))) return false;
      const px = Math.round(w.x), py = Math.round(w.y) + v.sea.bob(w.x, w.y, 0.7).y;
      v.sea.surface.whole(KIT, KIT.at(w.age, tag), px, py);
      if (v.fx.random() < v.dt * 1.5) v.sea.splat(px, py + 2, 3, 2, { foam: 0.35, up: 0.03 });
      return w.age < life;
    },
  });
}

function surface(view, x, y) {
  const up = KIT.tag('up');
  view.fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), dry = !wet(v, px, py);
      if (dry) return false;
      if (!w.broke) {
        w.broke = true;
        splash(v, px, py, 0);
        v.fx.ring(px, py, { from: 2, to: 15, life: 0.7, foam: 0.5, up: 0.08, width: 3 });
      }
      const frame = w.age < 0.26 ? up[0] + (w.age < 0.11 ? 0 : 1) : KIT.at(w.age - 0.26, 'man');
      v.sea.surface.whole(KIT, frame, px, py + v.sea.bob(w.x, w.y, 0.7).y);
      if (v.fx.random() < v.dt * 3) v.sea.splat(px + v.fx.random(-4, 4), py + 4, 3, 2, { foam: 0.5, up: 0.05 });
      return true;
    },
  });
}

function airscrew(view, frame, x, y, angle) {
  const [nx, ny] = ANGLER.point('nose', frame), k = (((Math.round(angle / (Math.PI / 8)) % 8) + 8) % 8) * 2;
  view.air.whole(KIT, KIT.tag('prop')[0] + k + (Math.floor(view.time * 30) & 1), x + nx, y + ny);
}

function spray(view, x, y, angle, power) {
  const { fx, sea, dt } = view, bx = -Math.sin(angle), by = Math.cos(angle);
  for (const side of [-1, 1]) {
    const sx = x + bx * 8 + by * side * 4, sy = y + by * 8 - bx * side * 4;
    if (!wet(view, sx, sy)) continue;
    sea.splat(sx, sy, 3 + power * 3, 3 + power * 2, { foam: (0.5 + power) * 22 * dt, air: 12 * dt, up: (0.1 + power * 0.2) * 20 * dt });
    if (fx.random() < dt * (10 + 30 * power))
      fx.particle(sx + fx.random(-2, 2), sy, bx * 30 + fx.random(-12, 12), by * 30 - fx.random(10, 34), fx.random(0.25, 0.45), FOAM, { drag: 1, fall: 110, sea: true });
  }
}

actor('angler', (e, view) => {
  const t = e.age - e.since;
  if (e.state === 'moored' || e.state === 'scramble') {
    const bite = BERTH.tag('bite')[0], frame = e.state === 'moored' ? BERTH.at(e.age + e.seed * 3, 'fish')
      : bite + (t < STRIDE ? 0 : t < STRIDE * 2 ? 1 : 2 + (Math.floor(t * 16) & 1));
    const at = sail(BERTH, frame, e, view, { wash: 0.4 });
    view.sea.surface.whole(KIT, KIT.at(e.age, 'buoy'), at.x + BUOY[0], at.y + BUOY[1]);
    return at;
  }
  const angle = heading(e, view.game), state = flight(e, view, angle), frame = leaning(ANGLER, angle, state);
  const k = e.afloat ? Math.min(1, t / RUN) : 1, lift = e.afloat ? Math.round(k * k * 3) : e.state === 'out' ? Math.round(3 + 10 * Math.min(1, t / CLIMB)) : 13;
  const at = fly(ANGLER, frame, e, view, { lift });
  airscrew(view, frame, at.x, at.y, angle);
  if (e.afloat) spray(view, at.x, at.y, angle, k);
  else if (lift < 13) wash(view, at.x, at.y, lift, 5, 14);
  wound(view, e, at.x, at.y, angle, 4, state);
  charge(view, ANGLER, frame, e, at.x, at.y, 'amber');
  return at;
});

effect('angler', (e, view, x, y) => {
  const { fx } = view;
  if (e.value === 'scramble') {
    splash(view, x + BOBBER[0], y + BOBBER[1], 0);
    fx.after(STRIDE, (v, sx, sy) => adrift(v, sx, sy, 'rod', 14), x + PERCH[0], y + PERCH[1]);
  } else if (e.value === 'run') {
    adrift(view, x + BUOY[0], y + BUOY[1], 'buoy');
    smoulder(view, x, y + 15);
  } else if (e.value === 'out') {
    fx.ring(x, y + 3, { from: 4, to: 22, life: 0.6, foam: 0.6, up: 0.12, width: 3 });
  }
});

death('angler', (e, view, x, y) => {
  const { fx } = view;
  if (!e.afloat) {
    blast(view, x, y, 0, false, 'oxblood');
    crash(view, ANGLER, x, y, e.vx * 0.16, e.vy * 0.16, (v, px, py) => v.fx.after(0.4, surface, px, py));
    return;
  }
  blast(view, x, y, 1, true, 'oxblood');
  flotsam(view, x, y, 2, 10);
  fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    age: -0.2,
    draw(w, v) {
      if (w.age < 0) return true;
      const px = Math.round(w.x), py = Math.round(w.y);
      v.sea.vessel(BERTH, BERTH.at(w.age, 'turtle'), px, py, { wash: 0.5, wake: 0 });
      if (v.fx.random() < v.dt * 5) v.sea.splat(px + v.fx.random(-12, 12), py + v.fx.random(-12, 14), 3, 2, { foam: 0.5, air: 0.4, up: 0.05 });
      return true;
    },
  });
  if (e.state !== 'run') adrift(view, x + BUOY[0], y + BUOY[1], 'buoy');
  fx.after(0.55, surface, x + HATCH[0], y + HATCH[1]);
});

function beacon(view, x, y, lit, age = 0) {
  view.sea.vessel(BEACON, BEACON.tag(lit ? 'lit' : 'dark')[0], x, y, { reach: 0, wake: 0, wash: 0.5 });
  if (!lit) return;
  const flicker = 0.82 + 0.1 * Math.sin(view.time * 13) + 0.08 * Math.sin(view.time * 29), grown = Math.min(1, 0.4 + age * 2);
  view.sea.glow.frame(BLAZE, BLAZE.glow[BLAZE.at(view.time)], x, y - 3);
  view.light.add(x, y + 20, 110 * grown, '#ff7a2c', flicker * 0.5 * grown, 1.2);
  view.light.add(x, y - 6, 44, '#ffc26a', flicker * 0.5);
}

function standing(view, x, y, lit) {
  view.fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      beacon(v, Math.round(w.x), Math.round(w.y), lit, w.age);
      return true;
    },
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
  const angle = heading(e, view.game), swung = e.state === 'run' && t > DASH * SWING;
  const frame = BEARER.dir(angle, swung ? (e.side < 0 ? 'right' : 'left') : e.state === 'away' ? (e.side < 0 ? 'left' : 'right') : 'dir');
  const at = fly(BEARER, frame, e, view, { lift: swung ? Math.round(10 - 6 * Math.min(1, (t - DASH * SWING) / (DASH * (1 - SWING)))) : 10 });
  if (e.state === 'run') {
    const [tx, ty] = BEARER.point('torch', frame), k = swung ? Math.min(1, (t - DASH * SWING) / (DASH * (1 - SWING))) : 0;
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
  const out = e.state === 'peek' ? t : e.state === 'linger' ? LINGER - t : -1;
  if (out < 0) return HERMIT.at(e.age + e.seed, 'den');
  if (out < SILL) return HERMIT.tag('sill')[0];
  return HERMIT.tag('look')[0] + (Math.abs(aside) < ASIDE ? 0 : aside < 0 ? 1 : 2);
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
  if (e.size && e.age - e.grown < GULP) return PUFFER.tag('wince')[0] + e.size - 1;
  if (e.state === 'sigh' && e.size) return PUFFER.tag('sigh')[0] + 3 - e.size;
  if (e.size) return PUFFER.tag('full' + e.size)[0] + (Math.abs(aside) < ASIDE ? 0 : aside < 0 ? 1 : 2);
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
  const { fx } = view;
  if (e.value === 'burst') {
    view.light.flash(x, y, 150, '#ffc060', 0.5, 1.8);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2, v = fx.random(150, 210);
      fx.particle(x + Math.cos(a) * 18, y + Math.sin(a) * 18, Math.cos(a) * v, Math.sin(a) * v, 0.42, GOLD, { drag: 2.6, size: 2 });
    }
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

function arch(view, e, x, y, name, frame) {
  const { sea, fx, dt } = view, lean = Math.round(e.lean * 2);
  for (const side of [-1, 1]) {
    const reach = 2 + side * lean, [first] = JET.tag(name + reach), cut = first + (name === 'run' ? (frame + (side > 0 ? 3 : 0)) % 8 : frame), flags = side < 0 ? FLIP : 0;
    const [ex, ey] = JET.point('end', JET.tag('run' + reach)[0]), fx0 = x + side * ex, fy = y + ey;
    if (view.sector.sea) sea.shadow(JET, cut, x, y, 7, flags);
    if (name !== 'rise') {
      const land = !wet(view, fx0, fy);
      view.low.whole(MONITOR, MONITOR.at(view.time + side * 0.1, 'foot'), fx0, fy, flags);
      if (!land && fx.random() < dt * 24) sea.splat(fx0 + fx.random(-7, 7), fy + fx.random(-2, 4), 5, 4, { foam: 0.7, air: 0.6, up: 0.16 });
      if (fx.random() < dt * 20) fx.particle(fx0 + fx.random(-6, 6), fy - 2, side * fx.random(4, 26), -fx.random(16, 40), fx.random(0.25, 0.45), FOAM, { drag: 1, fall: 120 });
    }
    view.low.whole(JET, cut, x, y, flags);
  }
}

actor('fireboat', (e, view) => {
  const t = e.age - e.since, frame = FIREBOAT.at(e.age + e.seed, 'level'), at = sail(FIREBOAT, frame, e, view, { reach: 0.6 });
  const [mx, my] = FIREBOAT.point('monitor', frame), x = at.x + mx, y = at.y + my, idle = e.state === 'steam' || e.state === 'dry';
  view.sea.surface.sprite(MONITOR, idle ? MONITOR.tag('low')[0] : MONITOR.tag('aim')[0] + 2 + Math.round(e.lean * 2), x, y, 0, WHITE, hot(e));
  if (e.state === 'hose') arch(view, e, x, y, t < RISE ? 'rise' : 'run', t < RISE ? Math.floor((t / RISE) * 2) : Math.floor(e.age * FLOW) % 8);
  else if (e.state === 'dry') {
    const dry = JET.at(t, 'dry0', false);
    if (dry >= 0) arch(view, e, x, y, 'dry', dry - JET.tag('dry0')[0]);
    if (view.fx.random() < view.dt * 6) view.fx.particle(x + view.fx.random(-5, 5), y + 8, 0, 8, 0.35, FOAM, { fall: 70, sea: true });
  } else if (e.state === 'swing' && view.fx.random() < view.dt * 40)
    view.fx.particle(x + view.fx.random(-7, 7), y + 6, view.fx.random(-14, 14), view.fx.random(4, 22), 0.3, FOAM, { fall: 60, sea: true });
  charge(view, FIREBOAT, frame, e, at.x, at.y, 'amber');
  if (e.hp < e.maxHp * 0.5 && view.fx.random() < view.dt * 5) smoulder(view, at.x + view.fx.random(-5, 5), at.y + view.fx.random(-12, 2), view.fx.random() < 0.7);
  return at;
});

effect('fireboat', (e, view, x, y) => {
  const { fx } = view;
  if (e.value !== 'hiss') return;
  fx.burst(x, y, 2, 46, 0.35, FOAM, { fall: 90 });
  if (fx.random() < 0.5) fx.play(MONITOR, x + fx.random(-4, 4), y - 2, { tag: 'steam', vy: -9, vx: 5 });
});

death('fireboat', (e, view, x, y) => {
  const { fx } = view, [mx, my] = FIREBOAT.point('monitor', 0), wreck = FIREBOAT.tag('wreck')[0];
  blast(view, x + mx, y + my, 1, true, scrap(view));
  splash(view, x + mx, y + my, 2);
  flotsam(view, x, y, 2, 14);
  fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), k = (w.age - FLAIL) / GOING, bob = v.sea.bob(px, py, 0.6).y;
      if (k >= 1.2) return false;
      if (k < 1) v.sea.vessel(FIREBOAT, wreck, px, py, { wake: 0, reach: 0.6, sunk: Math.max(0, k) });
      if (w.age < FLAIL + 0.9) v.low.whole(HOSE, HOSE.at(w.age, 'whip'), px + mx, py + my + bob);
      if (v.fx.random() < v.dt * (k < 0 ? 5 : 16)) v.sea.splat(px + v.fx.random(-12, 12), py + v.fx.random(-24, 28), 4, 3, { foam: 0.6, air: 0.7, up: 0.12 });
      if (k < 0.5 && v.fx.random() < v.dt * 9) fx.play(MONITOR, px + v.fx.random(-7, 7), py - v.fx.random(0, 14), { tag: 'steam', vy: -12, vx: 6, sea: true });
      return true;
    },
  });
});

function boil(view, x, y, wide, long, rate) {
  const { sea, fx, dt } = view;
  if (fx.random() < dt * rate) sea.splat(x + fx.random(-wide, wide), y + fx.random(-long, long), 4, 3.4, { foam: 0.8, air: 0.7, up: 0.14 });
}

function stalk(e, view, t) {
  const { sea, fx, dt, game } = view, x = view.px(e.x), y = view.px(e.y), [tx, ty] = SUB.point('tower', 0), gx = x + tx, gy = y + ty;
  const grown = Math.min(1, t / 0.2), going = e.state === 'leave' && t > 0.6, look = Math.sign(Math.round((game.player.x - e.x) / 90)) + 1;
  sea.under.frame(SUB, SUB.frames[SUB.at(e.age + e.seed, 'level')], x + 2, y + 6, 0, DEEP[going ? (t > 0.95 ? 2 : 1) : 0]);
  if (e.hp < e.maxHp * 0.5 && fx.random() < dt * 12) sea.splat(x + fx.random(-5, 5), y + fx.random(0, 30), 5, 6, { oil: 0.2 });
  if (going) return { x, y };
  view.low.whole(VEE, grown < 1 ? VEE.tag('grow')[0] + (grown > 0.5 ? 1 : 0) : VEE.at(view.time, 'run'), gx, gy);
  view.low.whole(GLASS, grown < 1 ? GLASS.tag('low')[grown > 0.5 ? 0 : 1] : GLASS.tag('look')[0] + look * 2 + (Math.floor(view.time * 9) & 1), gx, gy);
  for (const side of [-1, 1]) if (fx.random() < dt * 14) sea.splat(gx + side * fx.random(20, 27), gy + fx.random(40, 54), 4, 3, { foam: 0.7, air: 0.4, up: 0.08 });
  return { x, y };
}

actor('periscope', (e, view) => {
  const t = e.age - e.since, { fx, dt } = view;
  if (e.state === 'stalk' || e.state === 'leave') return e.age < 0 ? undefined : stalk(e, view, t);
  const tag = e.state === 'breach' ? 'rise' : e.state === 'lie' ? 'level' : 'dive', played = SUB.at(t, tag, false);
  const frame = e.state === 'beat' ? SUB.at(t, 'alarm') : tag === 'level' ? SUB.at(e.age + e.seed, 'level') : played < 0 ? SUB.tag(tag)[1] : played;
  const at = sail(SUB, frame, e, view, { reach: 0.5, wake: tag === 'level' ? 1 : 0.3 });
  if (tag === 'rise') boil(view, at.x, at.y - 14, 9, 22, 50);
  else if (e.state === 'dive') boil(view, at.x, at.y, 9, 12, 60);
  else if (e.state === 'beat') {
    if (frame === SUB.tag('alarm')[1]) view.light.add(at.x, at.y - 8, 34, '#ff5a3c', 0.9);
    for (const side of [-1, 1]) {
      boil(view, at.x + side * 9, at.y, 2, 24, 30);
      if (fx.random() < dt * 60) fx.particle(at.x + side * 7, at.y + fx.random(-22, 24), side * fx.random(16, 40), -fx.random(14, 34), fx.random(0.25, 0.4), FOAM, { drag: 2, fall: 110, sea: true });
    }
  } else charge(view, SUB, frame, e, at.x, at.y, 'amber');
  if (e.hp < e.maxHp * 0.5 && e.state !== 'dive' && fx.random() < dt * 9) smoulder(view, at.x + fx.random(-4, 4), at.y + fx.random(-4, 12), fx.random() < 0.7);
  return at;
});

effect('periscope', (e, view, x, y) => {
  const { fx } = view;
  if (e.value === 'breach') fx.ring(x, y - 12, { from: 6, to: 40, life: 0.8, foam: 0.8, up: 0.16 });
  else if (e.value === 'lie') {
    for (const [dx, dy] of [[-12, -22], [13, -16], [-13, 4], [12, 10]]) splash(view, x + dx, y + dy);
    fx.ring(x, y, { from: 10, to: 44, life: 0.7, foam: 0.6, up: 0.14 });
  } else if (e.value === 'dive') {
    for (const side of [-1, 1]) splash(view, x + side * 9, y - 26);
    fx.ring(x, y - 8, { from: 8, to: 40, life: 0.9, foam: 0.6, up: 0.12 });
  }
});

death('periscope', (e, view, x, y) => {
  const { fx } = view;
  blast(view, x, y + 14, 1, true, scrap(view));
  splash(view, x, y + 26, 2);
  flotsam(view, x, y, 2, 12);
  fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      const px = Math.round(w.x), py = Math.round(w.y), frame = SUB.at(w.age, 'end', false);
      if (frame < 0) {
        boil(v, px, py + 8, 7, 5, 26);
        return w.age < 4;
      }
      v.sea.vessel(SUB, frame, px, py, { wake: 0, reach: 0.4 });
      boil(v, px, py + 14, 9, 5, 44);
      if (v.fx.random() < v.dt * 10) v.sea.splat(px + v.fx.random(-9, 9), py + v.fx.random(6, 26), 7, 7, { oil: 0.2 });
      if (v.fx.random() < v.dt * 8) smoulder(v, px + v.fx.random(-4, 4), py + v.fx.random(-10, 8), true, true);
      return true;
    },
  });
});
