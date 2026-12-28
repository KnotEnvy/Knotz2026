import { art } from '../core/atlas.js';
import { struck } from '../core/batch.js';
import { blast, crash, scrap } from '../fx/combat.js';
import { actor, death } from '../registry.js';
import { hot, put } from './common.js';
import { charge, flight, leaning, wound } from './life.js';

const HUNTER = art('enemies/hunter'), ARC = art('fx/dread_arc');
const LIFT = 16, REACH = 7, GLANCE = 0.46, SWING = 12, SHUDDER = 0.5, CRAWL = 0.56, LOOK = [0.3, 0.62], BACK = 1.1, LIVE = 16, RAGE = 0.085;
const WINGS = [['arc_l0', 'arc_l1', 'arc_l2', 'eye_l'], ['arc_r0', 'arc_r1', 'arc_r2', 'eye_r']], EYES = ['eye_l', 'eye_r'];
const packs = new WeakMap();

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

actor('hunter', (e, view) => {
  if (e.state === 'stalk') return;
  const { game, dt, time } = view, p = game.player, t = e.age - e.since, mate = game._pack(e);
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
  put(view.air, HUNTER, frame, x, y, s.wrath && s.shock > -0.07 ? struck(1) : hot(e));
  if (s.wrath) s.shock -= dt;
  view.light.add(x, y, s.wrath ? 46 : 30, '#8fd0ff', s.wrath ? 0.8 : 0.5);
  view.mounts.set(e.id, { x, y });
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

death('hunter', (e, view, x, y) => {
  blast(view, x, y, 1, false, scrap(view));
  if (!view.sector.airless) crash(view, HUNTER, x, y, view.fx.random(-30, 30), 24);
});
