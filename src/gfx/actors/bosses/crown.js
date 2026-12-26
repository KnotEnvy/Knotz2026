import { art } from '../../core/atlas.js';
import { LIT, WHITE, color, rgba } from '../../core/batch.js';
import { actor, effect } from '../../registry.js';
import { blast, debris, muzzle, smoulder, splash, wet } from '../../fx/combat.js';
import { SMOKE, SPARK, VIOLET } from '../../fx/effects.js';

const HULL = art('bosses/crown'), HEAT = art('bosses/crown_glow'), LAMPS = art('bosses/crown_lights'), CRACKS = art('bosses/crown_cracks');
const TINE = art('bosses/crown_tine'), ORB = art('bosses/crown_eye'), LID = art('bosses/crown_lid'), JEWEL = art('bosses/crown_jewel'), BROW = art('bosses/crown_brow');
const BEAM = art('bosses/crown_beam'), FLARE = art('bosses/crown_flare'), SCAR = art('bosses/crown_scar'), MOTE = art('bosses/crown_mote'), SIGIL = art('bosses/crown_sigil'), VAPOUR = art('bosses/crown_vapour');
const PIECE = Object.fromEntries(['iris', 'arc_n', 'arc_ne', 'arc_nw', 'arc_e', 'arc_w', 'arc_s'].map(name => [name, art('bosses/crown_piece_' + name)]));

const LIFT = 30, ARRIVE = 2.8, WAKE = 2.1, HALF = 12, OPEN = 34, SHUT = 26, FLOOR = 450, SIDES = [-1, 1];
const LAMP = '#8a62e8', PALE = '#d0bcff', ROSE = '#ff2c8a', WHITE_HOT = '#fff0ff', MOON = '#fff0dc';
const VIOLET_INK = color('#8a62e8'), PALE_INK = color('#d0bcff'), ROSE_INK = color('#ff2c8a'), BLUSH = color('#ff92c4'), CORE = color('#fff4f8');
const BREAKUP = [
  { sprite: PIECE.iris, vx: 0, vy: 16, at: 0, fall: .7, burn: .5, sink: 1.2, size: 2 },
  { sprite: PIECE.arc_n, vx: 4, vy: -50, at: .05, fall: .95, burn: 1.2, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_ne, vx: 46, vy: -28, at: .14, fall: 1, burn: 1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_nw, vx: -46, vy: -26, at: .2, fall: .9, burn: 1.3, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_e, vx: 50, vy: 20, at: .3, fall: 1.05, burn: .9, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_w, vx: -52, vy: 22, at: .36, fall: 1, burn: 1.1, sink: 1.3, size: 1 },
  { sprite: PIECE.arc_s, vx: -3, vy: 44, at: .5, fall: 1.1, burn: 1.2, sink: 1.4, size: 2 },
];

let king = null;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = k => 1 - (1 - clamp(k)) ** 3;
const flare = (b, k) => b.flash > .04 ? rgba(244, 232, 255, Math.min(1, b.flash) * 210 * k) : 0;
const mix = (n, m) => { const v = Math.sin(n * 127.1 + m * 311.7) * 43758.5453; return v - Math.floor(v); };
const spot = (x, y, name, frame) => { const [px, py] = HULL.point(name, frame); return [x + px, y + py]; };

function court(b) {
  if (king?.id !== b.id) king = { id: b.id, phase: 1, turned: -9, salvo: b.salvo || 0, shot: -9, fired: '', told: '', lid: 1, awake: false, x: 0, y: 0,
    out: 0, gate: null, lance: null, locked: false, loosed: false, ended: false, cancelled: false, tines: SIDES.map(side => ({ side, x: 0, y: 0, frame: 0 })) };
  return king;
}

function breath(view, x, y, side = 0) {
  const { fx } = view;
  fx.play(VAPOUR, x, y, { tag: 'rise', layer: 'low', sea: true, vx: side * fx.random(8, 20) + fx.random(-4, 4), vy: fx.random(-16, -5), speed: fx.random(.7, 1.1), flags: 0 });
}

function lane(s, b, view, eye) {
  const l = b.lance, { low, bullets, light, fx, sea } = view, age = b.age;
  if (!l || l.cancelled || age < l.startsAt || age >= l.endsAt + .2) return;
  const x = view.px(l.x), top = view.px(l.y), tall = FLOOR - top, time = view.time;
  if (age >= l.endsAt) {
    const [from] = BEAM.tag('fade'), frame = from + Math.min(2, Math.floor((age - l.endsAt) / .2 * 3));
    for (let y = top + 16; y < FLOOR + 16; y += 32) bullets.whole(BEAM, frame, x, y);
    return;
  }
  if (age >= l.firesAt) {
    for (let y = top + 16, n = 0; y < FLOOR + 16; y += 32, n++) bullets.whole(BEAM, BEAM.at(time + n * .04, 'run'), x, y);
    bullets.whole(FLARE, FLARE.at(time, 'burn'), x, top + 9);
    for (let y = top + 50; y < FLOOR; y += 80) light.add(x, y, 100, PALE, .7);
    for (const [tx, ty] of s.tines.map(t => [t.x, t.y])) bullets.line(eye[0], eye[1], tx, ty + 2, CORE, 1);
    for (let i = 0; i < 2; i++) {
      const y = top + 24 + fx.random(tall - 24), side = fx.random() < .5 ? -1 : 1;
      if (!wet(view, x, y)) continue;
      sea.splat(x + side * fx.random(8, 13), y, 3, 5, { up: .32, foam: .55, air: .3 });
      if (fx.random() < .55) breath(view, x + side * 13, y, side);
    }
    return;
  }
  const locked = age >= l.locksAt, k = locked ? (age - l.locksAt) / (l.firesAt - l.locksAt) : (age - l.startsAt) / (l.locksAt - l.startsAt);
  low.rect(x - HALF, top, HALF * 2, tall, locked ? ROSE_INK : VIOLET_INK, locked ? 34 + k * 60 : 40 + k * 26);
  const rate = locked ? 150 + k * 160 : 70, count = locked ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const y = FLOOR - (time * rate * (.7 + mix(i, 1) * .6) + mix(i, 2) * tall) % tall;
    const pull = locked ? 1 - (FLOOR - y) / tall * .2 : 1;
    low.whole(MOTE, MOTE.at(time + mix(i, 4), 'rise'), Math.round(x + (mix(i, 3) * 2 - 1) * (HALF - 3) * pull), Math.round(y));
  }
  if (!locked) {
    for (const side of SIDES) for (let y = top + 6 + Math.floor(time * 30) % 12; y < FLOOR; y += 12) low.rect(x + side * HALF - (side < 0 ? 0 : 2), y, 2, 4, PALE_INK, 230);
    light.add(x, top + 60, 80, LAMP, .25);
    return;
  }
  const late = k > .72, blink = late && Math.floor(age * 16) % 2 === 0, edge = blink ? CORE : late ? BLUSH : ROSE_INK;
  for (const side of SIDES) {
    const at = x + side * HALF - (side < 0 ? 0 : 2);
    if (late) low.rect(at, top, 2, tall, edge);
    else for (let y = top + Math.floor(time * 150) % 10 - 10; y < FLOOR; y += 10) low.rect(at, Math.max(top, y), 2, 6, edge);
  }
  for (let y = top + 34 + Math.floor(time * 150) % 44; y < FLOOR; y += 44) for (let n = 0; n < 5; n++) for (const side of SIDES) low.rect(x + side * (n * 2 + 1) - (side < 0 ? 1 : 0), y - n * 2, 1, 2, edge, 190);
  low.whole(SIGIL, age - l.locksAt < .14 ? SIGIL.at(age - l.locksAt, 'form', false) : SIGIL.at(age, 'held'), x, top + 8);
  for (const t of s.tines) {
    low.line(eye[0], eye[1], t.x, t.y + 2, VIOLET_INK, 3);
    low.line(eye[0], eye[1], t.x, t.y + 2, k > .5 ? CORE : PALE_INK, 1);
  }
  for (let y = top + 50; y < FLOOR; y += 90) light.add(x, y, 90, ROSE, .28 + k * .32);
  if (fx.random() < view.dt * 14 * k) { const y = top + 30 + fx.random(tall - 30); if (wet(view, x, y)) breath(view, x + fx.random(-8, 8), y); }
}

function scarred(view, x, top) {
  view.fx.wreck({ x, y: top, draw(w, v) {
    w.x += v.drift;
    w.y += v.slide;
    const k = w.age / 1.5, [from, to] = SCAR.tag('close');
    if (k >= 1) return false;
    const frame = from + Math.min(to - from, Math.floor(k * (to - from + 1))), px = Math.round(w.x);
    for (let y = Math.round(w.y) + 30; y < FLOOR + 16; y += 32) if (wet(v, px, y)) v.sea.glow.frame(SCAR, SCAR.glow[frame], px, y);
    if (k < .5) for (let y = Math.round(w.y) + 40; y < FLOOR; y += 110) v.light.add(px, y, 80, LAMP, .6 * (1 - k * 2));
    return true;
  } });
}

function lancers(s, b, view, x, y, lift, eye) {
  const l = b.phase >= 2 ? b.lance : null, age = b.age, { air, fx, light, sea } = view;
  if (l && l !== s.lance) Object.assign(s, { lance: l, locked: false, loosed: false, ended: false, cancelled: false });
  const live = l && l === s.lance && !l.cancelled && age < l.endsAt + .12;
  if (l) s.gate = [view.px(l.x), view.px(l.y)];
  s.out = live ? Math.min(1, s.out + view.dt / .42) : Math.max(0, s.out - view.dt / .75);
  const k = ease(s.out), locked = live && age >= l.locksAt, firing = live && age >= l.firesAt;
  const gap = locked ? OPEN - (OPEN - SHUT) * ease((age - l.locksAt) / .1) : OPEN;
  for (const t of s.tines) {
    const [hx, hy] = spot(x, y, t.side < 0 ? 'foot_324' : 'foot_36'), [gx, gy] = s.gate || [hx, hy];
    t.x = Math.round(hx + (gx + t.side * gap - hx) * k);
    t.y = Math.round(hy + (gy - hy) * k);
    const base = TINE.tag(t.side < 0 ? 'left' : 'right')[0];
    t.frame = s.out >= 1 && firing ? TINE.tag('spent')[0] : s.out >= 1 && locked ? TINE.at(age, 'lock') : base + Math.round(k * 3);
    sea.shadow(TINE, t.frame, t.x, t.y, Math.round(lift - k * 8));
    air.whole(TINE, t.frame, t.x, t.y, LIT);
    if (s.out > 0 && s.out < 1 && fx.random() < view.dt * 30) fx.particle(t.x, t.y - 2, fx.random(-12, 12), fx.random(-30, -6), fx.random(.2, .4), VIOLET);
  }
  if (!l || l !== s.lance) return;
  if (l.cancelled && !s.cancelled) {
    s.cancelled = true;
    for (const t of s.tines) { fx.burst(t.x, t.y + 12, 14, 110, .45, VIOLET, { drag: 2.2 }); fx.burst(t.x, t.y + 12, 6, 60, .6, SMOKE, { drag: 1.6 }); }
    light.flash(s.gate[0], s.gate[1] + 10, 110, PALE, .3, 1);
    return;
  }
  if (locked && !s.locked) {
    s.locked = true;
    light.flash(s.gate[0], s.gate[1] + 8, 130, ROSE, .28, 1.3);
    for (const t of s.tines) fx.burst(t.x - t.side * 12, t.y + 16, 8, 70, .3, SPARK, { drag: 3 });
  }
  if (firing && !s.loosed) {
    s.loosed = true;
    light.flash(s.gate[0], s.gate[1] + 30, 240, WHITE_HOT, .22, 1.2);
    light.flash(eye[0], eye[1], 100, WHITE_HOT, .2, .8);
    for (let n = 0; n < 6; n++) { const py = s.gate[1] + 30 + n * 34; if (wet(view, s.gate[0], py)) fx.after(n * .03, (v, px, qy) => { v.sea.splat(px, qy, 9, 6, { up: .4, foam: .6, air: .4 }); for (const side of SIDES) breath(v, px + side * 12, qy, side); }, s.gate[0], py); }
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
  const aim = b.phase >= 2 && l && !l.cancelled && age >= l.startsAt - .35 && age < l.endsAt ? [view.px(l.x), view.px(l.y) + 60] : p ? [view.px(p.x), view.px(p.y)] : [x, y + 200];
  const dx = aim[0] - eye[0], dy = aim[1] - eye[1], far = Math.max(1, Math.hypot(dx, dy)), gx = Math.round(dx / far * 2.4), gy = Math.round(dy / far * 2.4);
  const shut = !s.awake || b.guard;
  s.lid = shut ? Math.min(1, s.lid + view.dt / .22) : Math.max(0, s.lid - view.dt / .3);
  const tag = !s.awake && s.lid >= 1 ? 'dead' : hot || charging ? 'charge' : /e/.test(s.told) ? 'tell' : 'idle';
  air.whole(ORB, ORB.at(tag === 'idle' ? view.time * .7 : age, tag), eye[0] + gx, eye[1] + gy);
  if (s.lid > .04) air.whole(LID, s.lid < .5 ? LID.tag('closing')[0] : s.lid < .98 ? LID.tag('closing')[1] : LID.at(view.time, 'shut'), eye[0], eye[1], LIT);
  if (s.awake) light.add(eye[0], eye[1], 64, charging || hot ? PALE : LAMP, (b.guard ? .14 : .26) + (charging ? .2 : 0) + hot * .6 + (age - s.shot < .12 ? .3 : 0));
  for (const side of SIDES) {
    const [jx, jy] = spot(x, y, side < 0 ? 'jewel_l' : 'jewel_r');
    const dead = b.phase >= 3 || !s.awake, told = /[lr]/.test(s.told);
    air.whole(JEWEL, dead ? JEWEL.tag('dead')[0] : JEWEL.at(told ? age : view.time * (b.phase === 2 ? 1 : .45) + (side > 0 ? .2 : 0), told ? 'tell' : 'spin'), jx, jy, dead ? LIT : 0);
    if (!dead) light.add(jx, jy, 40, told ? ROSE : LAMP, told ? .45 : .18);
  }
  const [bx, by] = spot(x, y, 'brow'), told = /s/.test(s.told);
  if (s.awake) air.whole(BROW, BROW.at(told ? age : view.time, told ? 'tell' : 'idle'), bx, by);
}

function volley(s, b, view, x, y, eye) {
  const { fx, light } = view, p = view.game.player;
  if (/e/.test(s.fired)) {
    light.flash(eye[0], eye[1], 110, PALE, .14, .6);
    fx.burst(eye[0], eye[1] + 6, 8, 80, .3, VIOLET, { drag: 2.4 });
  }
  if (/s/.test(s.fired)) {
    const [bx, by] = spot(x, y, 'brow');
    muzzle(view, bx, by + 3, p ? view.px(p.x) - bx : 0, p ? view.px(p.y) - by : 1);
  }
  for (const side of SIDES) if (/[lr]/.test(s.fired)) {
    const [jx, jy] = spot(x, y, side < 0 ? 'jewel_l' : 'jewel_r');
    light.flash(jx, jy, 70, ROSE, .14, 1.1);
    fx.burst(jx, jy, 6, 70, .28, VIOLET, { drag: 2.6 });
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
    fx.after(.14, v => { const [px, py] = HULL.point('smoke_1', 1); blast(v, s.x + px, s.y + py, 1); v.fx.burst(s.x + px, s.y + py, 18, 130, .5, VIOLET, { drag: 2 }); v.light.flash(s.x + px, s.y + py, 110, LAMP, .4, 1.2); });
    fx.after(.3, v => { blast(v, s.x + 27, s.y - 20, 0); debris(v, s.x + 27, s.y - 20, 5, 90); });
  } else {
    const [sx, sy] = spot(x, y, 'smoke_3', 2);
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 8, 130);
    light.flash(sx, sy, 130, PALE, .4, 1.3);
    fx.after(.12, v => { const [px, py] = HULL.point('smoke_5', 2); blast(v, s.x + px, s.y + py, 1); debris(v, s.x + px, s.y + py, 6, 110); });
    fx.after(.24, v => { const [px, py] = HULL.point('smoke_4', 2); blast(v, s.x + px, s.y + py, 0); v.fx.burst(s.x + px, s.y + py, 12, 90, .5, VIOLET, { drag: 2 }); });
    for (const side of SIDES) fx.after(.34 + (side > 0 ? .1 : 0), v => { const [jx, jy] = HULL.point(side < 0 ? 'jewel_l' : 'jewel_r'); v.fx.burst(s.x + jx, s.y + jy, 16, 120, .5, VIOLET, { drag: 2 }); v.fx.burst(s.x + jx, s.y + jy, 6, 50, .7, SMOKE, { drag: 1.5 }); v.light.flash(s.x + jx, s.y + jy, 80, ROSE, .3, 1.2); });
  }
}

function vents(s, b, view, x, y, frame) {
  const { fx } = view;
  for (let n = 1; n <= (frame === 0 ? 0 : frame === 1 ? 2 : 5); n++) if (fx.random() < view.dt * (n === 3 ? 5 : 2.4)) {
    const [px, py] = spot(x, y, 'smoke_' + n, frame);
    if (n === 3) fx.particle(px + fx.random(-2, 2), py + fx.random(-6, 6), fx.random(-30, -8), fx.random(-14, 14), fx.random(.3, .6), VIOLET, { drag: 1.5 });
    else smoulder(view, px + fx.random(-2, 2), py + fx.random(-2, 2), fx.random() < .5);
  }
}

function hull(s, b, view, x, y, frame, lift, flash, lamps = true) {
  const { sea, air, light } = view;
  sea.shadow(HULL, frame, x, y, lift);
  light.add(x + Math.round(lift * .62), y + lift + 10, 230, LAMP, lamps ? .08 : .05);
  light.add(x, y, 120, MOON, lamps ? .26 : .12);
  air.sprite(HULL, frame, x, y, LIT, WHITE, flash);
  const cracks = b.plate?.cracks || 0;
  if (cracks) air.whole(CRACKS, frame * 3 + (cracks > 1 ? 2 : (1 + b.phase) % 2), x, y, LIT);
  air.whole(HEAT, HEAT.at(view.time, 'glow_' + (frame + 1)), x, y);
  if (lamps) air.whole(LAMPS, LAMPS.at(view.time, 'idle_' + (frame + 1)), x, y);
}

actor('boss:THE CROWN', (b, view) => {
  const s = court(b), { air } = view, x = view.px(b.x), y = view.px(b.y), frame = Math.min(2, b.phase - 1);
  const coming = Math.max(0, 1 - b.age / ARRIVE), lift = Math.round(LIFT + coming * coming * 44), eye = spot(x, y, 'eye');
  while (s.phase < b.phase) turned(s, b, view, x, y);
  if ((b.salvo || 0) !== s.salvo) {
    s.salvo = b.salvo || 0;
    s.shot = b.age;
    s.fired = s.told;
    volley(s, b, view, x, y, eye);
  }
  s.told = b.tell || '';
  if (!s.awake && b.age >= WAKE) {
    s.awake = true;
    view.light.flash(eye[0], eye[1], 220, PALE, .45, 1);
    view.fx.ring(x + 18, y + lift + 12, { from: 30, to: 130, life: 1.5, foam: .4, up: .12, width: 6 });
  }
  hull(s, b, view, x, y, frame, lift, flare(b, .1), s.awake);
  lane(s, b, view, eye);
  eyes(s, b, view, x, y, eye);
  lancers(s, b, view, x, y, lift, eye);
  vents(s, b, view, x, y, frame);
  const set = frame + 1;
  if (/e/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_eye_' + set), x, y);
  if (/[lr]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_side_' + set), x, y);
  if (/s/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_brow_' + set), x, y);
  view.mounts.set(b.id, { x, y });
  s.x = x;
  s.y = y;
});

function drown(view, sprite, x, y, k) {
  const { sea, fx } = view, cut = sprite.frames[0], hot = sprite.glow?.[0], line = cut.oy + Math.round(cut.h * (1 - k)), down = Math.round(k * 5);
  sea.under.frame(sprite, cut, x + 1 + Math.round(k * 3), y + down + 3, 0, rgba(150, 140, 200, 255 * (1 - k * k)));
  if (line - cut.oy > 1) {
    sea.surface.frame(sprite, { ...cut, h: line - cut.oy }, x, y + down);
    sea.splat(x - sprite.px + cut.ox + fx.random(cut.w), y - sprite.py + line + down, 4, 2.5, { foam: .5, air: .4, up: .06 });
  }
  if (hot && line - hot.oy > 1) sea.glow.frame(sprite, { ...hot, h: Math.min(hot.h, line - hot.oy) }, x, y + down, 0, WHITE, 0, 255 * (1 - k * .7));
}

function strike(view, x, y, size) {
  const { fx, light } = view;
  if (!wet(view, x, y)) { blast(view, x, y, size ? 1 : 0, true); fx.burst(x, y, 10, 90, .5, SPARK, { drag: 2, fall: 120, sea: true }); return; }
  splash(view, x, y, size);
  fx.ring(x, y, { from: 8, to: 34 + size * 26, life: .9 + size * .3, foam: .45, up: .2, width: 4 + size });
  light.flash(x, y, 90 + size * 40, PALE, .5, 1, true);
  for (let i = 0; i < 4 + size * 4; i++) fx.after(fx.random(.3), (v, px, py) => breath(v, px, py), x + fx.random(-14, 14) * (1 + size * .5), y + fx.random(-10, 10) * (1 + size * .4));
}

function tumble(p, v) {
  const { sea, fx } = v, r = (a, b) => fx.random(a, b), sprite = p.sprite, [mx, my] = sprite.point('mass'), k = Math.min(1, p.age / p.fall);
  if (k < 1) {
    p.x += p.vx * v.dt * (1 - k * .5);
    p.y += p.vy * v.dt * (1 - k * .5);
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k)), layer = lift > 9 ? v.air : v.low;
    sea.shadow(sprite, 0, px, py, lift);
    layer.sprite(sprite, 0, px, py, LIT);
    layer.frame(sprite, sprite.glow[0], px, py);
    if (p.orb) layer.whole(ORB, ORB.tag('dead')[0], px + p.orb[0], py + p.orb[1]);
    v.light.add(px + mx, py + my + lift, 80, LAMP, .5);
    if (r(0, 1) < v.dt * 14) fx.particle(px + mx + r(-12, 12), py + my + r(-12, 12), r(-20, 20), r(10, 60), r(.3, .6), VIOLET, { fall: 140 });
    if (r(0, 1) < v.dt * 8) smoulder(v, px + mx + r(-8, 8), py + my + r(-8, 8), r(0, 1) < .4);
    return true;
  }
  const px = Math.round(p.x), py = Math.round(p.y), afloat = wet(v, px + mx, py + my), since = p.age - p.fall;
  if (!p.sea) {
    p.sea = true;
    strike(v, px + mx, py + my, p.size);
    if (afloat) for (let i = 0; i < 2; i++) fx.after(.08 + i * .1, (q, sx, sy) => strike(q, sx + r(-22, 22), sy + r(-14, 14), 0), px + mx, py + my);
  }
  const flicker = .3 + .12 * Math.sin(p.age * 17 + mx);
  if (!afloat) {
    v.low.sprite(sprite, 0, px, py, LIT);
    v.low.frame(sprite, sprite.glow[0], px, py, 0, WHITE, 0, 255 * clamp(1.4 - since * .25, .35, 1));
    v.light.add(px + mx, py + my, 60, LAMP, flicker);
    return py < 520;
  }
  if (since < p.burn) {
    sea.vessel(sprite, 0, px, py, { wake: 0, reach: .4 });
    sea.glow.frame(sprite, sprite.glow[0], px, py);
    v.light.add(px + mx, py + my, 70, LAMP, flicker + .15);
    if (r(0, 1) < v.dt * 8) breath(v, px + mx + r(-18, 18), py + my + r(-12, 12));
    return true;
  }
  const gone = (since - p.burn) / p.sink;
  if (gone >= 1) return false;
  drown(v, sprite, px, py, gone);
  v.light.add(px + mx, py + my, 60, LAMP, flicker * (1 - gone));
  if (r(0, 1) < v.dt * 10) breath(v, px + mx + r(-16, 16), py + my + r(-10, 10));
  return true;
}

function rays(v, x, y, t) {
  const out = ease(t / .22), fade = clamp(1 - (t - .4) / .6);
  if (fade <= 0) return;
  for (let n = 0; n < 9; n++) {
    const a = n / 9 * Math.PI * 2 + mix(n, 7) * .5, reach = (80 + mix(n, 9) * 140) * out, from = 12 + (1 - fade) * reach * .7, cx = Math.cos(a), cy = Math.sin(a);
    for (let part = 0; part < 3; part++) {
      const r0 = from + (reach - from) * part / 3, r1 = from + (reach - from) * (part + 1) / 3, wide = Math.max(1, Math.round((7 - part * 2) * fade));
      v.bursts.line(x + cx * r0, y + cy * r0, x + cx * r1, y + cy * r1, VIOLET_INK, wide + 2, 0, 255 * fade);
      v.bursts.line(x + cx * r0, y + cy * r0, x + cx * r1, y + cy * r1, part ? PALE_INK : CORE, wide);
    }
  }
}

function shock(v, x, y, t, wide) {
  const k = t / 1.1;
  if (k <= 0 || k >= 1) return;
  const r = 24 + ease(k) * wide, steps = 28, thick = k < .5 ? 3 : 2;
  for (let n = 0; n < steps; n++) {
    if ((n + Math.floor(k * 9)) % 7 === 6 && k > .45) continue;
    const a0 = n / steps * Math.PI * 2, a1 = (n + 1) / steps * Math.PI * 2;
    v.low.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r * .86, x + Math.cos(a1) * r, y + Math.sin(a1) * r * .86, k < .3 ? CORE : k < .6 ? PALE_INK : VIOLET_INK, thick, 0, 255 * clamp(1.5 - k * 1.5));
  }
}

effect('bossDown', (e, view) => {
  if (e.value !== 3 || !king) return;
  const s = king, { fx } = view, still = { age: 99, phase: 3, flash: 0, guard: false, lance: null, tell: null }, HOLD = 1.3;
  const [ex, ey] = HULL.point('eye'), parts = BREAKUP.map(p => ({ ...p, x: s.x, y: s.y, age: 0, orb: p.sprite === PIECE.iris ? [ex, ey] : null }));
  const feet = [180, 144, 216, 108, 252, 72, 288, 0].map(deg => 'tip_' + deg);
  king = null;
  s.told = s.fired = '';
  for (const t of s.tines) fx.play(TINE, t.x, t.y, { tag: [t.frame, t.frame], vx: t.side * 80, vy: 34, drag: .8, life: .8, flags: LIT, layer: 'air', delay: 0, then: (v, px, py) => strike(v, px, py + 14, 0) });
  fx.wreck({ x: s.x, y: s.y, n: 0, draw(w, v) {
    if (w.age < HOLD) {
      const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 71) > .2 ? 1 : 0), y = s.y + Math.round(k * 5), eye = [x + ex, y + ey];
      hull(s, still, v, x, y, 2, Math.round(LIFT - k * 6), rgba(240, 224, 255, k * k * k * 120), Math.floor(w.age * 14) % 2 === 0 && k < .6);
      s.awake = true;
      eyes(s, still, v, x, y, eye, k);
      vents(s, still, v, x, y, 2);
      while (w.n < feet.length && w.age > .12 + w.n * .16) {
        const [px, py] = HULL.point(feet[w.n++]);
        blast(v, x + px, y + py, w.n % 3 ? 0 : 1);
        v.fx.burst(x + px, y + py, 12, 130, .5, VIOLET, { drag: 1.8 });
        v.light.flash(x + px, y + py, 90, PALE, .25, 1.1);
      }
      for (let n = 0; n < 2; n++) if (v.fx.random() < v.dt * 60 * (.3 + k)) {
        const a = v.fx.random(Math.PI * 2), far = v.fx.random(50, 120), life = v.fx.random(.3, .5);
        v.fx.particle(eye[0] + Math.cos(a) * far, eye[1] + Math.sin(a) * far, -Math.cos(a) * far / life, -Math.sin(a) * far / life, life, VIOLET, { drag: 0, size: n ? 2 : 1 });
      }
      v.light.add(eye[0], eye[1], 60 + k * 80, PALE, k * .7);
      for (const p of parts) { p.x = x; p.y = y; }
      return true;
    }
    if (!w.broke) {
      w.broke = true;
      const x = w.x = parts[0].x, y = w.y = parts[0].y;
      v.light.flash(x + ex, y + ey, 340, WHITE_HOT, 1, 2.2);
      v.fx.burst(x + ex, y + ey, 70, 240, 1.1, VIOLET, { drag: 1.2 });
      v.fx.burst(x + ex, y + ey, 26, 150, .8, SPARK, { drag: 1.6, fall: 90 });
      v.fx.ring(x + 18, y + LIFT + 10, { from: 24, to: 170, life: 1.8, foam: .5, up: .22, width: 8 });
      v.fx.after(.35, (q, px, py) => q.fx.ring(px, py, { from: 16, to: 120, life: 1.5, foam: .4, up: .16, width: 6 }), x + 18, y + LIFT + 10);
      debris(v, x, y, 12, 170);
    }
    const t = w.age - HOLD;
    rays(v, w.x + ex, w.y + ey, t);
    shock(v, w.x + 18, w.y + LIFT + 10, t, 190);
    shock(v, w.x + 18, w.y + LIFT + 10, t - .3, 140);
    let left = t < 1.5;
    for (const p of parts) {
      p.age = w.age - HOLD - p.at;
      if (p.gone) continue;
      if (p.age < 0) {
        const px = Math.round(p.x) + (Math.sin(w.age * 67 + p.at * 40) > .3 ? 1 : 0), py = Math.round(p.y);
        v.sea.shadow(p.sprite, 0, px, py, LIFT - 6);
        v.air.sprite(p.sprite, 0, px, py, LIT);
        v.air.frame(p.sprite, p.sprite.glow[0], px, py);
        left = true;
        continue;
      }
      if (!p.loose) {
        p.loose = true;
        const [mx, my] = p.sprite.point('mass');
        blast(v, Math.round(p.x) + mx, Math.round(p.y) + my, 1);
        v.fx.burst(Math.round(p.x) + mx, Math.round(p.y) + my, 16, 150, .6, VIOLET, { drag: 1.6 });
      }
      if (p.sea) { p.x += v.drift; p.y += v.slide; }
      if (tumble(p, v)) left = true; else p.gone = true;
    }
    return left;
  } });
});
