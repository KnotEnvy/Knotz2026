import { art } from '../../core/atlas.js';
import { FLIP, LIT } from '../../core/batch.js';
import { noise, settle } from '../../core/math.js';
import { wet } from '../../fx/combat.js';
import { SMOKE, SPARK, VIOLET } from '../../fx/effects.js';
import { spot } from './common.js';

const HULL = art('bosses/crown'), TINE = art('bosses/crown_tine'), ARC = art('bosses/crown_arc');
const BEAM = art('bosses/crown_beam'), MOUTH = art('bosses/crown_mouth'), SCAR = art('bosses/crown_scar'), MOTE = art('bosses/crown_mote');
const EDGE = art('bosses/crown_lance'), TRAIL = art('bosses/crown_trail');
const VAPOUR = art('bosses/crown_vapour'), SPRAY = art('bosses/crown_spray'), SURGE = art('bosses/crown_surge');

export const LIFT = 30, SIDES = [-1, 1], MURK = [150, 140, 200], LAMP = '#8a62e8', PALE = '#d0bcff', ROSE = '#ff2c8a', WHITE_HOT = '#fff0ff';
const HALF = 12, OPEN = 34, SHUT = 26, FLOOR = 450, PRISMS = 14, FACET = [6, 10, 14], NECK = 40, TILE = 64, SURGES = ['small', 'mid', 'large'];

export function breath(view, x, y, side = 0) {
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

export function lane(s, b, view, eye) {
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

export function lancers(s, b, view, x, y, lift, eye) {
  const l = b.phase >= 2 ? b.lance : null, age = b.age, { air, fx, light, sea } = view;
  if (l && l !== s.lance) Object.assign(s, { lance: l, locked: false, loosed: false, ended: false, cancelled: false });
  const live = l && l === s.lance && !l.cancelled && age < l.endsAt + 0.12;
  if (l) s.gate = [view.px(l.x), view.px(l.y)];
  s.out = live ? Math.min(1, s.out + view.dt / 0.42) : Math.max(0, s.out - view.dt / 0.75);
  const k = settle(s.out), locked = live && age >= l.locksAt, firing = live && age >= l.firesAt;
  const gap = locked ? OPEN - (OPEN - SHUT) * settle((age - l.locksAt) / 0.1) : OPEN;
  for (const t of s.tines) {
    const [hx, hy] = spot(HULL, x, y, t.side < 0 ? 'foot_324' : 'foot_36'), [gx, gy] = s.gate || [hx, hy];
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
