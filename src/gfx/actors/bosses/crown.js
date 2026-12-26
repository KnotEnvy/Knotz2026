import { art, arts } from '../../core/atlas.js';
import { FLIP, LIT, WHITE, rgba } from '../../core/batch.js';
import { TAU, clamp, noise, settle } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { blast, debris, muzzle, smoulder, splash, wet } from '../../fx/combat.js';
import { FOAM, SMOKE, SPARK, VIOLET } from '../../fx/effects.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { put } from '../common.js';
import { cracked, dropping, falling, flare, plunge, salvo } from './common.js';

const HULL = art('bosses/crown'), HEAT = art('bosses/crown_glow'), LAMPS = art('bosses/crown_lights'),
  CRACKS = art('bosses/crown_cracks');
const TINE = art('bosses/crown_tine'), ORB = art('bosses/crown_eye'), LID = art('bosses/crown_lid'),
  JEWEL = art('bosses/crown_jewel'), BROW = art('bosses/crown_brow');
const BEAM = art('bosses/crown_beam'), MOUTH = art('bosses/crown_mouth'), SCAR = art('bosses/crown_scar'),
  MOTE = art('bosses/crown_mote'), VAPOUR = art('bosses/crown_vapour'), SPRAY = art('bosses/crown_spray'), SURGE = art('bosses/crown_surge'),
  EDGE = art('bosses/crown_lance'), TRAIL = art('bosses/crown_trail'), ARC = art('bosses/crown_arc');
const BURST = art('bosses/crown_burst'), SHARD = art('bosses/crown_shard');
const PIECE = arts('bosses/crown_piece_', ['iris', 'arc_n', 'arc_ne', 'arc_nw', 'arc_e', 'arc_w', 'arc_s']);

const LIFT = 30, ARRIVE = 2.8, WAKE = 2.1, HALF = 12, OPEN = 34, SHUT = 26, FLOOR = 450, SIDES = [-1, 1];
const BREACH = 0.45, DEPTH = [2, 5], RISES = [96, 60], TIPS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
const PRISMS = 14, FACET = [6, 10, 14], NECK = 40, TILE = 64, SURGES = ['small', 'mid', 'large'];
const MURK = [150, 140, 200], LAMP = '#8a62e8', PALE = '#d0bcff', ROSE = '#ff2c8a', WHITE_HOT = '#fff0ff', MOON = '#fff0dc';
const BREAKUP = [
  { sprite: PIECE.iris, vx: 0, vy: 16, at: 0, fall: 0.7, burn: 0.5, sink: 1.2, size: 2 },
  { sprite: PIECE.arc_n, vx: 4, vy: -50, at: 0.05, fall: 0.95, burn: 1.2, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_ne, vx: 46, vy: -28, at: 0.14, fall: 1, burn: 1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_nw, vx: -46, vy: -26, at: 0.2, fall: 0.9, burn: 1.3, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_e, vx: 50, vy: 20, at: 0.3, fall: 1.05, burn: 0.9, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_w, vx: -52, vy: 22, at: 0.36, fall: 1, burn: 1.1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_s, vx: -3, vy: 44, at: 0.5, fall: 1.1, burn: 1.2, sink: 1.4, size: 2 },
];

let king = null;

const spot = (x, y, name, frame) => {
  const [px, py] = HULL.point(name, frame);
  return [x + px, y + py];
};

function court(b) {
  if (king?.id !== b.id)
    king = {
      id: b.id,
      phase: 1,
      turned: -9,
      salvo: b.salvo || 0,
      shot: -9,
      fired: '',
      told: '',
      lid: 1,
      awake: false,
      breached: false,
      x: 0,
      y: 0,
      out: 0,
      gate: null,
      lance: null,
      locked: false,
      loosed: false,
      ended: false,
      cancelled: false,
      tines: SIDES.map(side => ({ side, x: 0, y: 0, frame: 0 })),
    };
  return king;
}

function breath(view, x, y, side = 0) {
  const { fx } = view;
  fx.play(VAPOUR, x, y, {
    tag: 'rise',
    layer: 'low',
    sea: true,
    vx: side * fx.random(8, 20) + fx.random(-4, 4),
    vy: fx.random(-16, -5),
    speed: fx.random(0.7, 1.1),
    flags: 0,
  });
}

function feed(layer, eye, tines, look, beat) {
  for (const t of tines) {
    const dx = t.x - eye[0], dy = t.y + 2 - eye[1], count = Math.max(1, Math.round(Math.hypot(dx, dy) / 12)),
      turn = Math.round((((Math.atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI) / (Math.PI / 8)) % 8;
    for (let n = 0; n < count; n++)
      layer.sprite(ARC, (look * 8 + turn) * 2 + ((n + beat) & 1), Math.round(eye[0] + (dx * (n + 0.5)) / count), Math.round(eye[1] + (dy * (n + 0.5)) / count));
  }
}

function edges(layer, x, top, since, look, all, lit) {
  const tall = FLOOR - top, run = 22 * since + 75 * since ** 3, speed = 22 + 225 * since * since,
    [prism] = EDGE.tag(look), trail = TRAIL.tag(look)[0] + (speed < 60 ? 0 : speed < 250 ? 1 : speed < 375 ? 2 : 3),
    pulse = top + ((since * 330) % (tall + 90));
  for (const side of SIDES)
    for (let i = 0; i < PRISMS; i++) {
      if (!all && i % 3 === 2) continue;
      const n = i + (side > 0 ? 40 : 0), size = Math.floor(noise(n, 7) * 3),
        from = ((i + noise(n, 5) * 0.8) / PRISMS) * tall - run * (0.75 + size * 0.2 + noise(n, 9) * 0.15),
        y = top + Math.floor(((from % tall) + tall) % tall), flags = side > 0 ? FLIP : 0;
      layer.sprite(EDGE, prism + size * 2 + (lit || Math.abs(y - pulse) < 14 ? 1 : 0), x + side * HALF, y, flags);
      layer.sprite(TRAIL, trail, x + side * HALF, y + FACET[size], flags);
    }
}

function thrown(view, x, top, look, beat, since) {
  const { low } = view;
  for (const side of SIDES) {
    const flags = side < 0 ? FLIP : 0;
    for (let y = top + (side < 0 ? 3 : 17), n = 0; y < FLOOR; y += 32, n++)
      if (wet(view, x + side * (HALF + 3), y + 16))
        low.sprite(SPRAY, SPRAY.tag(look + '_' + 'abc'[Math.floor(noise(n, side + 2) * 3)])[0] + beat, x + side * HALF, y, flags);
    if (look === 'rise' || (look === 'fall' && beat > 0)) continue;
    for (let j = side < 0 ? 0 : 2; j < (side < 0 ? 2 : 4); j++) {
      const at = since / (0.17 + j * 0.028) + noise(j, 3), turn = Math.floor(at), phase = at - turn,
        y = Math.round(top + 18 + noise(j * 7 + 1, turn) * (FLOOR - top - 44) + phase * 9);
      if (wet(view, x + side * (HALF + 5), y))
        low.sprite(SURGE, SURGE.tag(SURGES[Math.floor(noise(j + 9, turn) * 3)])[0] + (look === 'fall' ? 4 : Math.floor(phase * 5)), x + side * HALF, y, flags);
    }
  }
}

function lane(s, b, view, eye) {
  const l = b.lance, { low, bullets, light, fx, sea } = view, age = b.age;
  if (!l || l.cancelled || age < l.startsAt || age >= l.endsAt + 0.2) return;
  const x = view.px(l.x), top = view.px(l.y), tall = FLOOR - top, time = view.time;
  if (age >= l.endsAt) {
    const frame = BEAM.tag('fade')[0] + Math.min(2, Math.floor(((age - l.endsAt) / 0.2) * 3));
    for (let y = top; y < FLOOR; y += TILE) bullets.sprite(BEAM, frame, x, y);
    if (age - l.endsAt < 0.1) thrown(view, x, top, 'fall', age - l.endsAt < 0.05 ? 0 : 1, l.endsAt - l.firesAt);
    return;
  }
  if (age >= l.firesAt) {
    const beat = Math.floor(time * 25) % 8, frame = age - l.firesAt < 0.05 ? BEAM.tag('snap')[0] + (beat & 1) : BEAM.tag('run')[0] + beat;
    for (let y = top + NECK; y < FLOOR; y += TILE) bullets.sprite(BEAM, frame, x, y);
    bullets.sprite(MOUTH, MOUTH.tag('burn')[0] + beat, x, top);
    for (let y = top + 50; y < FLOOR; y += 80) light.add(x, y, 100, PALE, 0.7);
    feed(bullets, eye, s.tines, 1, Math.floor(time * 16));
    if (age - l.firesAt < 0.05) thrown(view, x, top, 'rise', 0, 0);
    else thrown(view, x, top, 'boil', Math.floor(time * 14) % 4, age - l.firesAt);
    for (let i = 0; i < 2; i++) {
      const y = top + 24 + fx.random(tall - 24), side = fx.random() < 0.5 ? -1 : 1;
      if (!wet(view, x, y)) continue;
      sea.splat(x + side * fx.random(8, 13), y, 3, 5, { up: 0.32, foam: 0.55, air: 0.3 });
      if (fx.random() < 0.12) breath(view, x + side * 15, y, side);
    }
    return;
  }
  const locked = age >= l.locksAt,
    k = locked ? (age - l.locksAt) / (l.firesAt - l.locksAt) : (age - l.startsAt) / (l.locksAt - l.startsAt);
  const rate = locked ? 150 + k * 160 : 70, count = locked ? 10 : 5;
  for (let i = 0; i < count; i++) {
    const y = FLOOR - ((time * rate * (0.7 + noise(i, 1) * 0.6) + noise(i, 2) * tall) % tall);
    const pull = locked ? 1 - ((FLOOR - y) / tall) * 0.2 : 1;
    low.whole(MOTE, MOTE.at(time + noise(i, 4), 'rise'), Math.round(x + (noise(i, 3) * 2 - 1) * (HALF - 3) * pull), Math.round(y));
  }
  if (!locked) {
    edges(low, x, top, age - l.startsAt, 'aim', false, age - l.startsAt < 0.07);
    for (let y = top + 50; y < FLOOR; y += 110) light.add(x, y, 70, LAMP, 0.22 + k * 0.14);
    return;
  }
  const late = k > 0.72;
  edges(low, x, top, age - l.startsAt, late ? 'late' : 'lock', true, age - l.locksAt < 0.07 || (late && Math.floor(age * 16) % 2 === 0));
  low.sprite(MOUTH, MOUTH.tag('kindle')[0] + Math.min(4, Math.floor(k * 5)), x, top);
  feed(low, eye, s.tines, k > 0.5 ? 1 : 0, Math.floor(time * 12));
  for (let y = top + 50; y < FLOOR; y += 90) light.add(x, y, 90, ROSE, 0.28 + k * 0.32);
  if (fx.random() < view.dt * 14 * k) {
    const y = top + 30 + fx.random(tall - 30);
    if (wet(view, x, y)) breath(view, x + fx.random(-8, 8), y);
  }
}

function scarred(view, x, top) {
  view.fx.wreck({
    x,
    y: top,
    draw(w, v) {
      w.x += v.drift;
      w.y += v.slide;
      const k = w.age / 1.5, [from, to] = SCAR.tag('close');
      if (k >= 1) return false;
      const frame = from + Math.min(to - from, Math.floor(k * (to - from + 1))), px = Math.round(w.x);
      for (let y = Math.round(w.y) + 6; y < FLOOR; y += 32) if (wet(v, px, y + 16)) v.sea.glow.frame(SCAR, SCAR.glow[frame], px, y);
      if (k < 0.5) for (let y = Math.round(w.y) + 40; y < FLOOR; y += 110) v.light.add(px, y, 80, LAMP, 0.6 * (1 - k * 2));
      return true;
    },
  });
}

function lancers(s, b, view, x, y, lift, eye) {
  const l = b.phase >= 2 ? b.lance : null, age = b.age, { air, fx, light, sea } = view;
  if (l && l !== s.lance) Object.assign(s, { lance: l, locked: false, loosed: false, ended: false, cancelled: false });
  const live = l && l === s.lance && !l.cancelled && age < l.endsAt + 0.12;
  if (l) s.gate = [view.px(l.x), view.px(l.y)];
  s.out = live ? Math.min(1, s.out + view.dt / 0.42) : Math.max(0, s.out - view.dt / 0.75);
  const k = settle(s.out), locked = live && age >= l.locksAt, firing = live && age >= l.firesAt;
  const gap = locked ? OPEN - (OPEN - SHUT) * settle((age - l.locksAt) / 0.1) : OPEN;
  for (const t of s.tines) {
    const [hx, hy] = spot(x, y, t.side < 0 ? 'foot_324' : 'foot_36'), [gx, gy] = s.gate || [hx, hy];
    t.x = Math.round(hx + (gx + t.side * gap - hx) * k);
    t.y = Math.round(hy + (gy - hy) * k);
    const base = TINE.tag(t.side < 0 ? 'left' : 'right')[0];
    t.frame = s.out >= 1 && firing ? TINE.tag('spent')[0] : s.out >= 1 && locked ? TINE.at(age, 'lock') : base + Math.round(k * 3);
    sea.shadow(TINE, t.frame, t.x, t.y, Math.round(lift - k * 8));
    air.whole(TINE, t.frame, t.x, t.y, LIT);
    if (s.out > 0 && s.out < 1 && fx.random() < view.dt * 30)
      fx.particle(t.x, t.y - 2, fx.random(-12, 12), fx.random(-30, -6), fx.random(0.2, 0.4), VIOLET);
  }
  if (!l || l !== s.lance) return;
  if (l.cancelled && !s.cancelled) {
    s.cancelled = true;
    for (const t of s.tines) {
      fx.burst(t.x, t.y + 12, 14, 110, 0.45, VIOLET, { drag: 2.2 });
      fx.burst(t.x, t.y + 12, 6, 60, 0.6, SMOKE, { drag: 1.6 });
    }
    light.flash(s.gate[0], s.gate[1] + 10, 110, PALE, 0.3, 1);
    return;
  }
  if (locked && !s.locked) {
    s.locked = true;
    light.flash(s.gate[0], s.gate[1] + 8, 130, ROSE, 0.28, 1.3);
    for (const t of s.tines) fx.burst(t.x - t.side * 12, t.y + 16, 8, 70, 0.3, SPARK, { drag: 3 });
  }
  if (firing && !s.loosed) {
    s.loosed = true;
    light.flash(s.gate[0], s.gate[1] + 30, 240, WHITE_HOT, 0.22, 1.2);
    light.flash(eye[0], eye[1], 100, WHITE_HOT, 0.2, 0.8);
    for (let n = 0; n < 6; n++) {
      const py = s.gate[1] + 30 + n * 34;
      if (wet(view, s.gate[0], py))
        fx.after(
          n * 0.03,
          (v, px, qy) => {
            v.sea.splat(px, qy, 9, 6, { up: 0.4, foam: 0.6, air: 0.4 });
            breath(v, px + (qy & 1 ? 14 : -14), qy, qy & 1 ? 1 : -1);
          },
          s.gate[0],
          py,
        );
    }
  }
  if (age >= l.endsAt && s.loosed && !s.ended) {
    s.ended = true;
    scarred(view, s.gate[0], s.gate[1]);
    for (const t of s.tines) for (let n = 0; n < 3; n++) breath(view, t.x + fx.random(-5, 5), t.y + 10 + n * 7);
  }
}

function eyes(s, b, view, x, y, eye, hot = 0) {
  const { air, light } = view, l = b.lance, age = b.age, p = view.game.player;
  const charging = b.phase >= 2 && l && !l.cancelled && age >= l.locksAt && age < l.endsAt;
  const aim =
    b.phase >= 2 && l && !l.cancelled && age >= l.startsAt - 0.35 && age < l.endsAt
      ? [view.px(l.x), view.px(l.y) + 60]
      : p
        ? [view.px(p.x), view.px(p.y)]
        : [x, y + 200];
  const dx = aim[0] - eye[0], dy = aim[1] - eye[1], far = Math.max(1, Math.hypot(dx, dy)), gx = Math.round((dx / far) * 2.4),
    gy = Math.round((dy / far) * 2.4);
  const shut = !s.awake || b.guard;
  s.lid = shut ? Math.min(1, s.lid + view.dt / 0.22) : Math.max(0, s.lid - view.dt / 0.3);
  const tag = !s.awake && s.lid >= 1 ? 'dead' : hot || charging ? 'charge' : /e/.test(s.told) ? 'tell' : 'idle';
  air.whole(ORB, ORB.at(tag === 'idle' ? view.time * 0.7 : age, tag), eye[0] + gx, eye[1] + gy);
  if (s.lid > 0.04)
    air.whole(LID, s.lid < 0.5 ? LID.tag('closing')[0] : s.lid < 0.98 ? LID.tag('closing')[1] : LID.at(view.time, 'shut'), eye[0], eye[1], LIT);
  if (s.awake)
    light.add(
      eye[0],
      eye[1],
      64,
      charging || hot ? PALE : LAMP,
      (b.guard ? 0.14 : 0.26) + (charging ? 0.2 : 0) + hot * 0.6 + (age - s.shot < 0.12 ? 0.3 : 0),
    );
  for (const side of SIDES) {
    const [jx, jy] = spot(x, y, side < 0 ? 'jewel_l' : 'jewel_r');
    const dead = b.phase >= 3 || !s.awake, told = /[lr]/.test(s.told);
    air.whole(
      JEWEL,
      dead ? JEWEL.tag('dead')[0] : JEWEL.at(told ? age : view.time * (b.phase === 2 ? 1 : 0.45) + (side > 0 ? 0.2 : 0), told ? 'tell' : 'spin'),
      jx,
      jy,
      dead ? LIT : 0,
    );
    if (!dead) light.add(jx, jy, 40, told ? ROSE : LAMP, told ? 0.45 : 0.18);
  }
  const [bx, by] = spot(x, y, 'brow'), told = /s/.test(s.told);
  if (s.awake) air.whole(BROW, BROW.at(told ? age : view.time, told ? 'tell' : 'idle'), bx, by);
}

function volley(s, view, x, y, eye) {
  const { fx, light } = view, p = view.game.player;
  if (/e/.test(s.fired)) {
    light.flash(eye[0], eye[1], 110, PALE, 0.14, 0.6);
    fx.burst(eye[0], eye[1] + 6, 8, 80, 0.3, VIOLET, { drag: 2.4 });
  }
  if (/s/.test(s.fired)) {
    const [bx, by] = spot(x, y, 'brow');
    muzzle(view, bx, by + 3, p ? view.px(p.x) - bx : 0, p ? view.px(p.y) - by : 1);
  }
  for (const side of SIDES)
    if (/[lr]/.test(s.fired)) {
      const [jx, jy] = spot(x, y, side < 0 ? 'jewel_l' : 'jewel_r');
      light.flash(jx, jy, 70, ROSE, 0.14, 1.1);
      fx.burst(jx, jy, 6, 70, 0.28, VIOLET, { drag: 2.6 });
    }
}

function turned(s, b, view, x, y) {
  const { fx, light } = view;
  s.phase++;
  s.turned = b.age;
  if (s.phase === 2) {
    const [tx, ty] = spot(x, y, 'tip_144'), [fx0, fy0] = spot(x, y, 'foot_144');
    blast(view, fx0, fy0, 1);
    debris(view, (tx + fx0) / 2, (ty + fy0) / 2, 8, 120);
    fx.after(0.14, v => {
      const [px, py] = HULL.point('smoke_1', 1);
      blast(v, s.x + px, s.y + py, 1);
      v.fx.burst(s.x + px, s.y + py, 18, 130, 0.5, VIOLET, { drag: 2 });
      v.light.flash(s.x + px, s.y + py, 110, LAMP, 0.4, 1.2);
    });
    fx.after(0.3, v => {
      blast(v, s.x + 27, s.y - 20, 0);
      debris(v, s.x + 27, s.y - 20, 5, 90);
    });
  } else {
    const [sx, sy] = spot(x, y, 'smoke_3', 2);
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 8, 130);
    light.flash(sx, sy, 130, PALE, 0.4, 1.3);
    fx.after(0.12, v => {
      const [px, py] = HULL.point('smoke_5', 2);
      blast(v, s.x + px, s.y + py, 1);
      debris(v, s.x + px, s.y + py, 6, 110);
    });
    fx.after(0.24, v => {
      const [px, py] = HULL.point('smoke_4', 2);
      blast(v, s.x + px, s.y + py, 0);
      v.fx.burst(s.x + px, s.y + py, 12, 90, 0.5, VIOLET, { drag: 2 });
    });
    for (const side of SIDES)
      fx.after(0.34 + (side > 0 ? 0.1 : 0), v => {
        const [jx, jy] = HULL.point(side < 0 ? 'jewel_l' : 'jewel_r');
        v.fx.burst(s.x + jx, s.y + jy, 16, 120, 0.5, VIOLET, { drag: 2 });
        v.fx.burst(s.x + jx, s.y + jy, 6, 50, 0.7, SMOKE, { drag: 1.5 });
        v.light.flash(s.x + jx, s.y + jy, 80, ROSE, 0.3, 1.2);
      });
  }
}

function vents(view, x, y, frame) {
  const { fx } = view;
  for (let n = 1; n <= (frame === 0 ? 0 : frame === 1 ? 2 : 5); n++)
    if (fx.random() < view.dt * (n === 3 ? 5 : 2.4)) {
      const [px, py] = spot(x, y, 'smoke_' + n, frame);
      if (n === 3)
        fx.particle(px + fx.random(-2, 2), py + fx.random(-6, 6), fx.random(-30, -8), fx.random(-14, 14), fx.random(0.3, 0.6), VIOLET, { drag: 1.5 });
      else smoulder(view, px + fx.random(-2, 2), py + fx.random(-2, 2), fx.random() < 0.5);
    }
}

function hull(b, view, x, y, frame, lift, flash, lamps = true) {
  const { sea, air, light } = view;
  sea.shadow(HULL, frame, x, y, lift);
  light.add(x + Math.round(lift * 0.62), y + lift + 10, 230, LAMP, lamps ? 0.08 : 0.05);
  light.add(x, y, 120, MOON, lamps ? 0.26 : 0.12);
  air.sprite(HULL, frame, x, y, LIT, WHITE, flash);
  cracked(view, CRACKS, b, frame, x, y);
  air.whole(HEAT, HEAT.at(view.time, 'glow_' + (frame + 1)), x, y);
  if (lamps) air.whole(LAMPS, LAMPS.at(view.time, 'idle_' + (frame + 1)), x, y);
}

function deep(view, x, y, frame, see, lid, gx = 0, gy = 0) {
  const { sea, light } = view, [ex, ey] = spot(x + DEPTH[0], y + DEPTH[1], 'eye');
  if (see > 0) sea.under.sprite(HULL, frame, x + DEPTH[0], y + DEPTH[1], 0, rgba(...MURK, 255 * see));
  if (lid < 1) {
    const cell = ORB.at(view.time * 0.7, 'idle');
    sea.under.sprite(ORB, cell, ex + gx, ey + gy, 0, rgba(...MURK));
    sea.glow.frame(ORB, ORB.glow[cell], ex + gx, ey + gy);
    light.add(ex, ey, 58, LAMP, 0.34 * (1 - lid));
  }
  if (lid > 0.04 && (see > 0 || lid < 1))
    sea.under.sprite(LID, lid < 0.5 ? LID.tag('closing')[0] : lid < 0.98 ? LID.tag('closing')[1] : LID.tag('shut')[0], ex, ey, 0, rgba(...MURK, 255 * (lid < 1 ? 1 : see)));
}

function swell(view, x, y, power) {
  const { sea, fx } = view, k = view.dt * 30 * power;
  sea.splat(x + fx.random(-20, 20), y + fx.random(-20, 20), 46, 40, { up: 0.05 * k });
  for (let i = 0; i < 3; i++) {
    const [tx, ty] = spot(x, y, 'tip_' + TIPS[Math.floor(fx.random(TIPS.length))]);
    sea.splat(tx + fx.random(-4, 4), ty + fx.random(-4, 4), 5, 4, { foam: 0.5 * k, air: 0.4 * k, up: 0.06 * k });
  }
}

actor('herald:3', (t, view) => {
  const [x, y] = RISES, p = view.game.player, [ex, ey] = spot(x, y, 'eye');
  if (view.reduced) return deep(view, x, y, 0, 0.45, 0, 0, 2);
  const lid = t < 0.5 ? 1 : t < 0.9 ? 1 - (t - 0.5) / 0.4 : t < BOSS_WARNING_LEAD - 0.4 ? 0 : Math.min(1, (t - BOSS_WARNING_LEAD + 0.4) / 0.3);
  const dx = view.px(p.x) - ex, dy = view.px(p.y) - ey, far = Math.max(1, Math.hypot(dx, dy));
  const [gx, gy] = t < 1.3 ? [-2, 0] : t < 1.9 ? [2, 1] : [Math.round((dx / far) * 2.4), Math.round((dy / far) * 2.4)];
  deep(view, x, y, 0, clamp((t - 1.5) / 3.4), lid, gx, gy);
  if (t >= 0.5 && t - view.dt < 0.5) view.fx.ring(ex, ey, { from: 4, to: 36, life: 1.3, foam: 0.25, up: 0.1, width: 3 });
  if (t > 1.9) swell(view, x, y, clamp((t - 1.9) / 1.3) * 0.7);
});

function breach(s, view, x, y) {
  const { fx } = view;
  s.breached = true;
  fx.ring(x, y + 8, { from: 46, to: 150, life: 1.6, foam: 0.55, up: 0.2, width: 8 });
  for (const tip of TIPS) splash(view, ...spot(x, y, 'tip_' + tip), 1);
}

function sheds(view, x, y, lift, power) {
  const { fx, sea } = view;
  for (const tip of TIPS) {
    if (fx.random() > view.dt * 9 * power) continue;
    const [fx0, fy0] = spot(x, y, 'foot_' + tip), [tx, ty] = spot(x, y, 'tip_' + tip), k = fx.random(), px = fx0 + (tx - fx0) * k, py = fy0 + (ty - fy0) * k;
    fx.particle(px + fx.random(-2, 2), py, lift * 0.62 * 2 + fx.random(-5, 5), lift * 2 + fx.random(8, 20), 0.5, FOAM, { sea: true });
    sea.splat(px + Math.round(lift * 0.62), py + lift, 4, 3, { foam: 0.3, air: 0.4, up: 0.05 });
  }
}

actor('boss:THE CROWN', (b, view) => {
  const s = court(b), { air } = view, x = view.px(b.x), y = view.px(b.y), frame = Math.min(2, b.phase - 1);
  const up = clamp((b.age - BREACH) / (ARRIVE - BREACH)), lift = Math.round(LIFT * up * up * (3 - 2 * up)), eye = spot(x, y, 'eye');
  while (s.phase < b.phase) turned(s, b, view, x, y);
  if (salvo(s, b)) volley(s, view, x, y, eye);
  if (b.age < BREACH) {
    deep(view, x, y, frame, view.reduced ? 1 : 0.5 + (0.5 * b.age) / BREACH, 1);
    if (!view.reduced) swell(view, x, y, 1.6);
    view.mounts.set(b.id, { x, y });
    s.x = x;
    s.y = y;
    return;
  }
  if (!s.breached) breach(s, view, x, y);
  if (b.age < ARRIVE && !view.reduced) sheds(view, x, y, lift, 1 - up);
  if (!s.awake && b.age >= WAKE) {
    s.awake = true;
    view.light.flash(eye[0], eye[1], 220, PALE, 0.45, 1);
    view.fx.ring(x + 18, y + lift + 12, { from: 30, to: 130, life: 1.5, foam: 0.4, up: 0.12, width: 6 });
  }
  hull(b, view, x, y, frame, lift, flare(b), s.awake);
  lane(s, b, view, eye);
  eyes(s, b, view, x, y, eye);
  lancers(s, b, view, x, y, lift, eye);
  vents(view, x, y, frame);
  const set = frame + 1;
  if (/e/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_eye_' + set), x, y);
  if (/[lr]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_side_' + set), x, y);
  if (/s/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_brow_' + set), x, y);
  view.mounts.set(b.id, { x, y });
  s.x = x;
  s.y = y;
});

function strike(view, x, y, size) {
  const { fx, light } = view;
  if (!wet(view, x, y)) {
    blast(view, x, y, size ? 1 : 0, true);
    fx.burst(x, y, 10, 90, 0.5, SPARK, { drag: 2, fall: 120, sea: true });
    return;
  }
  splash(view, x, y, size);
  fx.ring(x, y, { from: 8, to: 34 + size * 26, life: 0.9 + size * 0.3, foam: 0.45, up: 0.2, width: 4 + size });
  light.flash(x, y, 90 + size * 40, PALE, 0.5, 1, true);
  for (let i = 0; i < 4 + size * 4; i++)
    fx.after(fx.random(0.3), (v, px, py) => breath(v, px, py), x + fx.random(-14, 14) * (1 + size * 0.5), y + fx.random(-10, 10) * (1 + size * 0.4));
}

function tumble(p, v) {
  const { sea, fx } = v, r = (a, b) => fx.random(a, b), sprite = p.sprite, [mx, my] = sprite.point('mass'),
    k = Math.min(1, p.age / p.fall);
  if (k < 1) {
    p.x += p.vx * v.dt * (1 - k * 0.5);
    p.y += p.vy * v.dt * (1 - k * 0.5);
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k));
    sea.shadow(sprite, 0, px, py, lift);
    const layer = dropping(v, sprite, px, py, lift);
    if (p.orb) layer.whole(ORB, ORB.tag('dead')[0], px + p.orb[0], py + p.orb[1]);
    v.light.add(px + mx, py + my + lift, 80, LAMP, 0.5);
    if (r(0, 1) < v.dt * 14) fx.particle(px + mx + r(-12, 12), py + my + r(-12, 12), r(-20, 20), r(10, 60), r(0.3, 0.6), VIOLET, { fall: 140 });
    if (r(0, 1) < v.dt * 8) smoulder(v, px + mx + r(-8, 8), py + my + r(-8, 8), r(0, 1) < 0.4);
    return true;
  }
  const px = Math.round(p.x), py = Math.round(p.y), afloat = wet(v, px + mx, py + my), since = p.age - p.fall;
  if (!p.sea) {
    p.sea = true;
    strike(v, px + mx, py + my, p.size);
    if (afloat) for (let i = 0; i < 2; i++) fx.after(0.08 + i * 0.1, (q, sx, sy) => strike(q, sx + r(-22, 22), sy + r(-14, 14), 0), px + mx, py + my);
  }
  const flicker = 0.3 + 0.12 * Math.sin(p.age * 17 + mx);
  if (!afloat) {
    v.low.sprite(sprite, 0, px, py, LIT);
    v.low.frame(sprite, sprite.glow[0], px, py, 0, WHITE, 0, 255 * clamp(1.4 - since * 0.25, 0.35, 1));
    v.light.add(px + mx, py + my, 60, LAMP, flicker);
    return py < 520;
  }
  if (since < p.burn) {
    sea.vessel(sprite, 0, px, py, { wake: 0, reach: 0.4 });
    sea.glow.frame(sprite, sprite.glow[0], px, py);
    v.light.add(px + mx, py + my, 70, LAMP, flicker + 0.15);
    if (r(0, 1) < v.dt * 8) breath(v, px + mx + r(-18, 18), py + my + r(-12, 12));
    return true;
  }
  const gone = (since - p.burn) / p.sink;
  if (gone >= 1) return false;
  plunge(v, sprite, 0, px, py, gone, MURK);
  v.light.add(px + mx, py + my, 60, LAMP, flicker * (1 - gone));
  if (r(0, 1) < v.dt * 10) breath(v, px + mx + r(-16, 16), py + my + r(-10, 10));
  return true;
}

function shatter(v, x, y) {
  const { fx } = v;
  fx.play(BURST, x, y, { tag: 'break' });
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * TAU + fx.random(-0.2, 0.2), speed = fx.random(90, 230);
    fx.play(SHARD, x + Math.cos(a) * 10, y + Math.sin(a) * 10, {
      tag: 'abcdef'[n % 6],
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.86 + 20,
      drag: 1.5,
      life: fx.random(0.55, 1.05),
      delay: n % 4 ? 0.06 : 0,
      then: (q, px, py) => (wet(q, px, py) ? splash(q, px, py, 0) : q.fx.burst(px, py, 4, 50, 0.3, SPARK, { drag: 2 })),
    });
  }
}

effect('bossDown', (e, view) => {
  if (e.value !== 3 || !king) return;
  const s = king, { fx } = view, still = { age: 99, phase: 3, flash: 0, guard: false, lance: null, tell: null }, HOLD = 1.3;
  const [ex, ey] = HULL.point('eye'),
    parts = BREAKUP.map(p => ({ ...p, x: s.x, y: s.y, age: 0, orb: p.sprite === PIECE.iris ? [ex, ey] : null }));
  const feet = [180, 144, 216, 108, 252, 72, 288, 0].map(deg => 'tip_' + deg);
  king = null;
  s.told = s.fired = '';
  for (const t of s.tines)
    fx.play(TINE, t.x, t.y, {
      tag: [t.frame, t.frame],
      vx: t.side * 80,
      vy: 34,
      drag: 0.8,
      life: 0.8,
      flags: LIT,
      layer: 'air',
      delay: 0,
      then: (v, px, py) => strike(v, px, py + 14, 0),
    });
  fx.wreck({
    x: s.x,
    y: s.y,
    n: 0,
    draw(w, v) {
      if (w.age < HOLD) {
        const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 71) > 0.2 ? 1 : 0), y = s.y + Math.round(k * 5),
          eye = [x + ex, y + ey];
        hull(still, v, x, y, 2, Math.round(LIFT - k * 6), 0, Math.floor(w.age * 14) % 2 === 0 && k < 0.6);
        s.awake = true;
        eyes(s, still, v, x, y, eye, k);
        vents(v, x, y, 2);
        while (w.n < feet.length && w.age > 0.12 + w.n * 0.16) {
          const [px, py] = HULL.point(feet[w.n++]);
          blast(v, x + px, y + py, w.n % 3 ? 0 : 1);
          v.fx.burst(x + px, y + py, 12, 130, 0.5, VIOLET, { drag: 1.8 });
          v.light.flash(x + px, y + py, 90, PALE, 0.25, 1.1);
        }
        for (let n = 0; n < 2; n++)
          if (v.fx.random() < v.dt * 60 * (0.3 + k)) {
            const a = v.fx.random(TAU), far = v.fx.random(50, 120), life = v.fx.random(0.3, 0.5);
            v.fx.particle(
              eye[0] + Math.cos(a) * far,
              eye[1] + Math.sin(a) * far,
              (-Math.cos(a) * far) / life,
              (-Math.sin(a) * far) / life,
              life,
              VIOLET,
              { drag: 0, size: n ? 2 : 1 },
            );
          }
        v.light.add(eye[0], eye[1], 60 + k * 80, PALE, k * 0.7);
        for (const p of parts) {
          p.x = x;
          p.y = y;
        }
        return true;
      }
      if (!w.broke) {
        w.broke = true;
        const x = (w.x = parts[0].x), y = (w.y = parts[0].y);
        v.light.flash(x + ex, y + ey, 340, WHITE_HOT, 1, 2.2);
        v.fx.burst(x + ex, y + ey, 70, 240, 1.1, VIOLET, { drag: 1.2 });
        v.fx.burst(x + ex, y + ey, 26, 150, 0.8, SPARK, { drag: 1.6, fall: 90 });
        v.fx.ring(x + 18, y + LIFT + 10, { from: 24, to: 170, life: 1.8, foam: 0.5, up: 0.22, width: 8 });
        v.fx.after(0.35, (q, px, py) => q.fx.ring(px, py, { from: 16, to: 120, life: 1.5, foam: 0.4, up: 0.16, width: 6 }), x + 18, y + LIFT + 10);
        debris(v, x, y, 12, 170);
        shatter(v, x + ex, y + ey);
      }
      let left = w.age - HOLD < 1.5;
      for (const p of parts) {
        p.age = w.age - HOLD - p.at;
        if (p.gone) continue;
        if (p.age < 0) {
          const px = Math.round(p.x) + (Math.sin(w.age * 67 + p.at * 40) > 0.3 ? 1 : 0), py = Math.round(p.y);
          v.sea.shadow(p.sprite, 0, px, py, LIFT - 6);
          put(v.air, p.sprite, 0, px, py);
          left = true;
          continue;
        }
        if (!p.loose) {
          p.loose = true;
          const [mx, my] = p.sprite.point('mass');
          blast(v, Math.round(p.x) + mx, Math.round(p.y) + my, 1);
          v.fx.burst(Math.round(p.x) + mx, Math.round(p.y) + my, 16, 150, 0.6, VIOLET, { drag: 1.6 });
        }
        if (falling(p, v, tumble)) left = true;
      }
      return left;
    },
  });
});
