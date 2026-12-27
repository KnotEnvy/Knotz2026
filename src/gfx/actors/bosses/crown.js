import { art } from '../../core/atlas.js';
import { LIT, WHITE, rgba } from '../../core/batch.js';
import { clamp } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { blast, debris, muzzle, smoulder, splash } from '../../fx/combat.js';
import { FOAM, SMOKE, VIOLET } from '../../fx/effects.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { fall } from './crown-fall.js';
import { LAMP, LIFT, MURK, PALE, ROSE, SIDES, lancers, lane } from './crown-lance.js';
import { cracked, flare, muster, salvo, spot } from './common.js';

const HULL = art('bosses/crown'), HEAT = art('bosses/crown_glow'), LAMPS = art('bosses/crown_lights'), CRACKS = art('bosses/crown_cracks');
const ORB = art('bosses/crown_eye'), LID = art('bosses/crown_lid'), JEWEL = art('bosses/crown_jewel'), BROW = art('bosses/crown_brow');

const ARRIVE = 2.8, WAKE = 2.1, BREACH = 0.45, DEPTH = [2, 5], RISES = [96, 60], MOON = '#fff0dc';
const TIPS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324], DYING = { age: 99, phase: 3, flash: 0 };

let king = null;

function court(b) {
  if (king?.id !== b.id)
    king = muster(b, { lid: 1, awake: false, breached: false, out: 0, gate: null, lance: null, tines: SIDES.map(side => ({ side, x: 0, y: 0, frame: 0 })) });
  return king;
}

function eyes(s, b, view, x, y, eye, hot = 0) {
  const { air, light } = view, l = b.lance, age = b.age, p = view.game.player;
  const charging = b.phase >= 2 && l && !l.cancelled && age >= l.locksAt && age < l.endsAt;
  const aim = b.phase >= 2 && l && !l.cancelled && age >= l.startsAt - 0.35 && age < l.endsAt ? [view.px(l.x), view.px(l.y) + 60] : [view.px(p.x), view.px(p.y)];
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
    const [jx, jy] = spot(HULL, x, y, side < 0 ? 'jewel_l' : 'jewel_r');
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
  const [bx, by] = spot(HULL, x, y, 'brow'), told = /s/.test(s.told);
  if (s.awake) air.whole(BROW, BROW.at(told ? age : view.time, told ? 'tell' : 'idle'), bx, by);
}

function volley(s, view, x, y, eye) {
  const { fx, light } = view, p = view.game.player;
  if (/e/.test(s.fired)) {
    light.flash(eye[0], eye[1], 110, PALE, 0.14, 0.6);
    fx.burst(eye[0], eye[1] + 6, 8, 80, 0.3, VIOLET, { drag: 2.4 });
  }
  if (/s/.test(s.fired)) {
    const [bx, by] = spot(HULL, x, y, 'brow');
    muzzle(view, bx, by + 3, view.px(p.x) - bx, view.px(p.y) - by);
  }
  if (/[lr]/.test(s.fired))
    for (const side of SIDES) {
      const [jx, jy] = spot(HULL, x, y, side < 0 ? 'jewel_l' : 'jewel_r');
      light.flash(jx, jy, 70, ROSE, 0.14, 1.1);
      fx.burst(jx, jy, 6, 70, 0.28, VIOLET, { drag: 2.6 });
    }
}

function turned(s, view, x, y) {
  const { fx, light } = view;
  s.phase++;
  if (s.phase === 2) {
    const [tx, ty] = spot(HULL, x, y, 'tip_144'), [fx0, fy0] = spot(HULL, x, y, 'foot_144');
    blast(view, fx0, fy0, 1);
    debris(view, (tx + fx0) / 2, (ty + fy0) / 2, 8, 120);
    fx.after(0.14, v => {
      const [px, py] = spot(HULL, s.x, s.y, 'smoke_1', 1);
      blast(v, px, py, 1);
      v.fx.burst(px, py, 18, 130, 0.5, VIOLET, { drag: 2 });
      v.light.flash(px, py, 110, LAMP, 0.4, 1.2);
    });
    fx.after(0.3, v => {
      blast(v, s.x + 27, s.y - 20, 0);
      debris(v, s.x + 27, s.y - 20, 5, 90);
    });
  } else {
    const [sx, sy] = spot(HULL, x, y, 'smoke_3', 2);
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 8, 130);
    light.flash(sx, sy, 130, PALE, 0.4, 1.3);
    fx.after(0.12, v => {
      const [px, py] = spot(HULL, s.x, s.y, 'smoke_5', 2);
      blast(v, px, py, 1);
      debris(v, px, py, 6, 110);
    });
    fx.after(0.24, v => {
      const [px, py] = spot(HULL, s.x, s.y, 'smoke_4', 2);
      blast(v, px, py, 0);
      v.fx.burst(px, py, 12, 90, 0.5, VIOLET, { drag: 2 });
    });
    for (const side of SIDES)
      fx.after(0.34 + (side > 0 ? 0.1 : 0), v => {
        const [jx, jy] = spot(HULL, s.x, s.y, side < 0 ? 'jewel_l' : 'jewel_r');
        v.fx.burst(jx, jy, 16, 120, 0.5, VIOLET, { drag: 2 });
        v.fx.burst(jx, jy, 6, 50, 0.7, SMOKE, { drag: 1.5 });
        v.light.flash(jx, jy, 80, ROSE, 0.3, 1.2);
      });
  }
}

function vents(view, x, y, frame) {
  const { fx } = view;
  for (let n = 1; n <= (frame === 0 ? 0 : frame === 1 ? 2 : 5); n++)
    if (fx.random() < view.dt * (n === 3 ? 5 : 2.4)) {
      const [px, py] = spot(HULL, x, y, 'smoke_' + n, frame);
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
  const { sea, light } = view, [ex, ey] = spot(HULL, x + DEPTH[0], y + DEPTH[1], 'eye');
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
    const [tx, ty] = spot(HULL, x, y, 'tip_' + TIPS[Math.floor(fx.random(TIPS.length))]);
    sea.splat(tx + fx.random(-4, 4), ty + fx.random(-4, 4), 5, 4, { foam: 0.5 * k, air: 0.4 * k, up: 0.06 * k });
  }
}

actor('herald:3', (t, view) => {
  const [x, y] = RISES, p = view.game.player, [ex, ey] = spot(HULL, x, y, 'eye');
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
  for (const tip of TIPS) splash(view, ...spot(HULL, x, y, 'tip_' + tip), 1);
}

function sheds(view, x, y, lift, power) {
  const { fx, sea } = view;
  for (const tip of TIPS) {
    if (fx.random() > view.dt * 9 * power) continue;
    const [fx0, fy0] = spot(HULL, x, y, 'foot_' + tip), [tx, ty] = spot(HULL, x, y, 'tip_' + tip), k = fx.random(), px = fx0 + (tx - fx0) * k, py = fy0 + (ty - fy0) * k;
    fx.particle(px + fx.random(-2, 2), py, lift * 0.62 * 2 + fx.random(-5, 5), lift * 2 + fx.random(8, 20), 0.5, FOAM, { sea: true });
    sea.splat(px + Math.round(lift * 0.62), py + lift, 4, 3, { foam: 0.3, air: 0.4, up: 0.05 });
  }
}

actor('boss:THE CROWN', (b, view) => {
  const s = court(b), { air } = view, x = view.px(b.x), y = view.px(b.y), frame = Math.min(2, b.phase - 1);
  const up = clamp((b.age - BREACH) / (ARRIVE - BREACH)), lift = Math.round(LIFT * up * up * (3 - 2 * up)), eye = spot(HULL, x, y, 'eye');
  while (s.phase < b.phase) turned(s, view, x, y);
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

function dying(s, view, x, y, lift, lamps, k) {
  s.awake = true;
  hull(DYING, view, x, y, 2, lift, 0, lamps);
  eyes(s, DYING, view, x, y, spot(HULL, x, y, 'eye'), k);
  vents(view, x, y, 2);
}

effect('bossDown', (e, view) => {
  if (e.value !== 3 || !king) return;
  fall(view, king, dying);
  king = null;
});
