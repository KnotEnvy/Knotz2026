import { art } from '../core/atlas.js';
import { SILHOUETTE, rgba, struck } from '../core/batch.js';
import { debris } from '../fx/combat.js';
import { CYAN } from '../fx/effects.js';
import { actor, death, effect } from '../registry.js';
import { hot, put } from './common.js';
import { HUNTER as HUNT } from '../../sim/hunters.js';
import { charge, flight, leaning, wound } from './life.js';

const HUNTER = art('enemies/hunter'), ARC = art('fx/dread_arc');
const LIFT = 16, REACH = 7, GLANCE = 0.46, SWING = 12, SHUDDER = 0.5, CRAWL = 0.56, LOOK = [0.3, 0.62], BACK = 1.1, LIVE = 16, RAGE = 0.085;
const WINGS = [['arc_l0', 'arc_l1', 'arc_l2', 'eye_l'], ['arc_r0', 'arc_r1', 'arc_r2', 'eye_r']], EYES = ['eye_l', 'eye_r'];
const packs = new WeakMap();
const STRIKE = art('fx/strike'), PALE = rgba(200, 228, 255);
const SHOULDER = [[-1, 0], [0, -1]], BEVEL = [[1, 0], [0, 1]], NIGHT = [0, 0, 0, 0, 1, 0.6, 1], RIM = rgba(150, 208, 255), BURN = rgba(46, 104, 214), DIM = rgba(32, 62, 150), WET = rgba(84, 140, 204), DAMP = rgba(30, 52, 92);
const PUPIL = rgba(242, 252, 255), INWARD = 0.7;
const SEIZED = 0.5, BEAT = 0.07, PACE = 1.5, WARN = HUNT.warn, SEATS = [[-9, 3, 2], [9, 3, 6], [-5, -4, 4], [5, -4, 4], [0, 8, 0], [0, -9, 4], [-7, 8, 1], [7, 8, 7]];
const shown = new Map();

const nearer = (from, to, most) => from + Math.max(-most, Math.min(most, Math.atan2(Math.sin(to - from), Math.cos(to - from))));

function arc(view, frame, x, y, wing, seat, live) {
  const [ax, ay] = HUNTER.point(wing[seat], frame), [bx, by] = HUNTER.point(wing[seat + 1], frame);
  const way = ((Math.round(Math.atan2(by - ay, bx - ax) / (Math.PI / 8)) % 8) + 8) % 8;
  view.air.sprite(ARC, (live ? LIVE : 0) + way * 2 + (Math.floor(view.time * 24) & 1), x + Math.round((ax + bx) / 2), y + Math.round((ay + by) / 2));
}

function eyes(view, frame, x, y, size) {
  const [from] = HUNTER.tag('flare');
  for (const name of EYES) {
    const [ex, ey] = HUNTER.point(name, frame);
    view.air.frame(HUNTER, HUNTER.glow[from + size], x + ex, y + ey);
  }
}

function gaze(view, e, frame, x, y, to) {
  const far = Math.hypot(to.x - e.x, to.y - e.y) || 1, dx = (to.x - e.x) / far, dy = (to.y - e.y) / far;
  const [lx, ly] = HUNTER.point('gaze_l', frame), [rx, ry] = HUNTER.point('gaze_r', frame), apart = Math.hypot(rx - lx, ry - ly) || 1;
  const ix = ((rx - lx) / apart) * INWARD, iy = ((ry - ly) / apart) * INWARD;
  view.air.rect(x + lx + +(dx + ix > 0), y + ly + +(dy + iy > 0), 1, 1, PUPIL);
  view.air.rect(x + rx + +(dx - ix > 0), y + ry + +(dy - iy > 0), 1, 1, PUPIL);
}

function ahead(e, view, k) {
  const x = view.px(e.x) - e.side * Math.round(26 * k), y = Math.round(500 - 560 * k * k), frame = HUNTER.dir(0);
  if (view.sector.sea) view.sea.shadow(HUNTER, frame, x, y, 0);
  view.sky?.shadow(HUNTER, frame, x, y, 30);
  view.light.add(x, 446, 60, '#6fb4ff', 0.9 * k);
}

function herald(view, x) {
  view.fx.play(STRIKE, x, 452, { layer: 'bursts', speed: PACE * 1.2 });
  view.light.flash(x, 440, 170, '#bcdcff', 0.4, 1.5);
}

effect('hunters', (e, view) => {
  if (e.value === 'call') [-1, 1].forEach((side, i) => view.fx.after(0.01 + i * 0.14, herald, view.px(270 + side * HUNT.flank)));
});
actor('hunter', (e, view) => {
  const { game, dt, time } = view, p = game.player, t = e.age - e.since, mate = game._pack(e);
  if (e.state === 'stalk') return ahead(e, view, t / WARN);
  let s = packs.get(e);
  if (!s) packs.set(e, (s = { angle: e.aim + Math.PI / 2, paired: !!mate, shock: 0, wrath: false }));
  if (s.paired && !mate && e.state === 'circle') s.shock = SHUDDER;
  s.paired = !!mate;
  const glances = e.state === 'circle' && mate && t < GLANCE, looks = e.state === 'leave' && t > LOOK[0] && t < LOOK[1];
  let want = e.aim + Math.PI / 2;
  if (glances) want = Math.atan2(mate.y - e.y, mate.x - e.x) + Math.PI / 2;
  else if (looks) want = nearer(want, Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 2, BACK);
  s.angle = nearer(s.angle, want, SWING * dt);
  if (s.shock > 0 && (s.shock -= dt) <= 0) s.wrath = true;
  const state = flight(e, view, s.angle), frame = leaning(HUNTER, s.angle, state), shaking = s.shock > 0;
  const x = view.px(e.x) + (shaking ? (Math.floor(time * 30) & 1 ? 1 : -1) : 0), y = view.px(e.y);
  if (view.sector.sea) view.sea.shadow(HUNTER, frame, x, y, LIFT);
  if (NIGHT[game.stage]) {
    const beat = NIGHT[game.stage] * (0.75 + 0.25 * Math.sin(time * 6 + e.id * 2));
    view.light.add(x, y, 74, '#6fb4ff', 1.1 * beat);
    view.light.add(x, y, 36, '#a8d8ff', 0.9 * beat);
    const cold = view.sector.airless;
    for (const [dx, dy] of BEVEL) view.air.sprite(HUNTER, frame, x + dx, y + dy, SILHOUETTE, cold ? DIM : DAMP);
    for (const [dx, dy] of cold ? SHOULDER : []) view.air.sprite(HUNTER, frame, x + dx * 2, y + dy * 2, SILHOUETTE, BURN);
    for (const [dx, dy] of SHOULDER) view.air.sprite(HUNTER, frame, x + dx, y + dy, SILHOUETTE, cold ? RIM : WET);
  }
  put(view.air, HUNTER, frame, x, y, s.wrath && s.shock > -0.07 ? struck(1) : hot(e));
  gaze(view, e, frame, x, y, glances ? mate : p);
  if (s.wrath) s.shock -= dt;
  view.light.add(x, y, s.wrath ? 46 : 30, '#8fd0ff', s.wrath ? 0.8 : 0.5);
  view.mounts.set(e.id, { x, y });
  shown.set(e.side, { frame, x, y });
  wound(view, e, x, y, s.angle, REACH, state);
  const lead = e.fireAt - e.age, fires = e.state === 'circle' && lead > 0 && lead < CRAWL && game._mayFire(e, p), step = Math.floor((1 - lead / CRAWL) * 4);
  if (fires && step < 3) for (const wing of WINGS) {
    arc(view, frame, x, y, wing, step, true);
    if (step) arc(view, frame, x, y, wing, step - 1, false);
  } else if (s.wrath && !shaking) {
    const n = Math.floor(time / RAGE + e.id * 3);
    arc(view, frame, x, y, WINGS[n & 1], (n >> 1) % 3, (n & 3) !== 3);
  }
  if (shaking) return;
  if (fires && step === 3) eyes(view, frame, x, y, 2);
  else if (e.burstLeft > 0 || glances || looks || fires) eyes(view, frame, x, y, s.wrath ? 2 : 1);
  else if (s.wrath) eyes(view, frame, x, y, Math.floor(time * 12) & 1);
  if (e.state === 'circle') charge(view, HUNTER, frame, e, x, y, 'cyan');
});

function taken(view, x, y) {
  const { fx, light } = view;
  fx.play(STRIKE, x, y, { layer: 'bursts', speed: PACE });
  light.flash(x, y, 240, '#bcdcff', 0.4, 1.8);
  light.flash(x, y - 150, 170, '#8fb8ff', 0.25, 1.2);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, v = fx.random(170, 250);
    fx.particle(x + Math.cos(a) * 6, y + Math.sin(a) * 6, Math.cos(a) * v, Math.sin(a) * v, fx.random(0.25, 0.45), CYAN, { size: i % 3 ? 1 : 2, drag: 2.4 });
  }
  debris(view, x, y, 5, 80, 'steel');
  if (view.sector.sea && !view.sea.landAt(x, y)) fx.ring(x + 10, y + LIFT, { from: 6, to: 60, life: 0.8, foam: 0.7, up: 0.18, width: 4 });
  view.camera.kick(0, 1, 4);
  fx.wreck({
    x,
    y,
    light: true,
    draw(w, v) {
      v.sky?.bolt(w.x, w.x, w.y, 1 - w.age / 0.35, 0.6);
      return w.age < 0.35;
    },
  });
}

death('hunter', (e, view, x, y) => {
  const { fx, light } = view;
  let seen = null;
  for (const look of shown.values()) if (!seen || Math.hypot(look.x - x, look.y - y) < Math.hypot(seen.x - x, seen.y - y)) seen = look;
  const frame = seen ? seen.frame : HUNTER.dir(0), seat = Math.floor(fx.random(SEATS.length));
  light.flash(x, y, 80, '#bcdcff', 0.15, 1.2);
  fx.wreck({
    x,
    y,
    vx: (e.vx || 0) / 2,
    vy: (e.vy || 0) / 2,
    light: true,
    draw(w, v) {
      const dt = v.dt, slow = Math.exp(-dt * 5), beat = Math.floor(w.age / BEAT), white = beat % 3 === 0;
      w.vx *= slow;
      w.vy *= slow;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      const px = Math.round(w.x) + (beat & 1 ? 1 : -1), py = Math.round(w.y);
      if (w.age >= SEIZED) {
        taken(v, px, py);
        return false;
      }
      if (v.sector.sea) v.sea.shadow(HUNTER, frame, px, py, LIFT);
      v.sky?.shadow(HUNTER, frame, px, py, LIFT);
      if (white) v.air.sprite(HUNTER, frame, px, py, SILHOUETTE, PALE);
      else put(v.air, HUNTER, frame, px, py);
      for (let i = 0; i < 2; i++) {
        const [dx, dy, turn] = SEATS[(seat + beat * 3 + i * 4) % SEATS.length];
        v.air.sprite(ARC, LIVE + turn * 2 + (Math.floor(w.age * 24) & 1), px + dx, py + dy);
      }
      v.light.add(px, py, 40, '#8fd0ff', 0.6 + (white ? 0.3 : 0));
      if (v.fx.random() < dt * 30) v.fx.particle(px, py, v.fx.random(-70, 70), v.fx.random(-70, 70), 0.2, CYAN, { drag: 2 });
      return true;
    },
  });
});
