import { art } from '../../core/atlas.js';
import { LIT, WHITE, color, rgba } from '../../core/batch.js';
import { clamp } from '../../core/math.js';
import { blast } from '../../fx/combat.js';
import { FIRE, GOLD } from '../../fx/effects.js';
import { actor, actorFor, effect } from '../../registry.js';
import { rising } from '../../sky/clouds.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { hot } from '../common.js';

const HULL = art('bosses/halcyon');
const BAYS = art('bosses/halcyon_bays');
const FLOW = art('bosses/halcyon_flow');
const CHARGE = art('bosses/halcyon_charge');
const WRECK = art('bosses/halcyon_wreck');
const SHARD = art('bosses/halcyon_shard');
const FEATHER = art('bosses/halcyon_feather');
const STATES = ['intact', 'hurt', 'ruin'];
const SLOTS = [['west', -62, 5], ['mid', 0, 21], ['east', 62, 5]];
const GLIDE = [1, 2, 1, 0], BEAT = 1.1;
const LIFT = 26, FALL = [0.62, 1];
const PART = '#ff0000', HEAT = '#00ff00';
const SUN = '#ffdcae', FURNACE = '#ff8a3a';
const VOID = color('#b47cff'), STATIC = art('bosses/halcyon_emp');
const GLOW = { small: art('bosses/halcyon_glow_small'), large: art('bosses/halcyon_glow_large') };
const WOUNDS = [
  [],
  [[-34, 2], [-24, 8], [-44, 4], [82, -21], [96, 2], [0, -8], [88, 20]],
  [[-34, 2], [-24, 8], [82, -21], [96, 2], [0, -8], [-90, -12], [-45, -12], [44, -12], [38, 6], [0, 6], [-98, 16]],
];
const MOULT = [
  [[-34, -4], [84, -22], [0, -8], [-26, 6], [98, 8], [-44, 4]],
  [[-90, -10], [-60, -30], [-36, -14], [40, -14], [62, -30], [96, -6], [0, -8], [-104, 14], [104, 18], [12, 46]],
];
const PIECES = [
  ['west', -62, -8, -15, 3, 0.2, 2.3, 3], ['east', 62, -8, 16, 5, 0.5, 2.3, 3], ['tail', 0, 46, 2, 12, 0.8, 1.7, 1],
  ['spine', 0, -10, 0, -2, 1.3, 2.1, 2],
];
const DUSK = [70, 52, 98];
const LOOSE = 0.3, SWEEP = [1, BOSS_WARNING_LEAD], HIGH = 64;

let heralded = -9;

const slot = e => (e.ox < 0 ? 0 : e.ox > 0 ? 2 : 1);

function drip(view, x, y, heavy = false, warm = true) {
  const { fx } = view, life = fx.random(0.55, 0.85);
  fx.particle(x, y, (LIFT * FALL[0]) / life + fx.random(-5, 5), (LIFT * FALL[1]) / life + fx.random(-4, 4), life, heavy ? GOLD : FIRE, {
    size: heavy || fx.random() < 0.3 ? 2 : 1,
    drag: 0,
  });
  if (warm && fx.random() < (heavy ? 0.5 : 0.2))
    fx.after(life, v => v.sky?.stirs.flash(x + LIFT * FALL[0], y + LIFT, heavy ? 30 : 20, HEAT, 0.5, heavy ? 0.8 : 0.5, true));
}

function shed(view, x, y, count, reach = 60) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const a = fx.random(Math.PI * 2), v = reach * fx.random(0.35, 1);
    fx.play(SHARD, x + fx.random(-5, 5), y + fx.random(-4, 4), {
      tag: 'abcd'[Math.floor(fx.random(4))],
      vx: Math.cos(a) * v + 14,
      vy: Math.sin(a) * v * 0.7 + 26,
      drag: 1.1,
      life: fx.random(0.7, 1.5),
      speed: fx.random(0.7, 1.4),
    });
  }
}

function bays(b, view, at) {
  const { air, light, time, fx, dt } = view, live = [];
  for (const e of view.game.enemies) if (e.parentId === b.id && e.type === 'foundryBay' && !e.dead) live[slot(e)] = e;
  SLOTS.forEach(([name, ox, oy], n) => {
    const e = live[n], first = BAYS.tag(name)[0], open = e?.open || 0;
    const frame =
      first +
      (!e ? 6 : open >= 1 ? 5 : open > 0.02 ? 2 + Math.min(2, Math.floor(open * 3)) : b.age > 3.6 && e.launch < 1.1 && (time * 7) % 2 < 1.2 ? 1 : 0);
    view.sky?.shadow(BAYS, frame, at.x, at.y, at.lift);
    air.sprite(BAYS, frame, at.x, at.y, LIT, WHITE, e ? hot(e) : 0);
    air.frame(BAYS, BAYS.glow[frame], at.x, at.y);
    if (e && open > 0.1) light.add(at.x + ox, at.y + oy, 34, FURNACE, open * 0.6);
    if (!e) {
      light.add(at.x + ox, at.y + oy, 22, FURNACE, 0.3 + Math.sin(time * 9 + n) * 0.08);
      if (fx.random() < dt * 9) drip(view, at.x + ox + fx.random(-3, 3), at.y + oy + 2, fx.random() < 0.4);
    }
  });
}

function ribs(view, first, at, lead, tint) {
  const stage = lead < 0.3 ? 2 : lead < 0.55 ? 1 : 0, f = CHARGE.glow[first + stage];
  if (f && !(stage === 2 && (view.time * 12) % 4 >= 3)) view.air.frame(CHARGE, f, at.x, at.y, 0, tint);
}

function tells(b, view, at, pose) {
  const { air, light } = view, glow = (tag, k) => air.frame(CHARGE, CHARGE.glow[CHARGE.tag(tag)[0] + k], at.x, at.y);
  const stage = lead => (lead < 0.22 ? 2 : lead < 0.42 ? 1 : 0), guard = b.phase === 3 && b.guard;
  if (b.age < 3.6) return;
  const fan = b.fireAt - b.age;
  if (b.phase < 3 && fan < 0.62) {
    glow('fan_west', pose * 3 + stage(fan));
    glow('fan_east', pose * 3 + stage(fan));
    for (const side of [-1, 1]) light.add(at.x + side * 106, at.y + 24, 30, FURNACE, 0.25 + stage(fan) * 0.25);
  }
  const aim = b.phase > 1 ? b.aimAt - b.age : !b.baysAlive || ((b.salvo || 0) + 1) % 2 === 0 ? fan : 9;
  if (!guard && aim < 0.62) {
    glow('tail', stage(aim));
    light.add(at.x, at.y + 40, 20, '#ff5a48', 0.3 + stage(aim) * 0.25);
  }
  if (b.phase > 1 && b.hangarAt - b.age < 0.7) glow('hangar', b.hangarAt - b.age < 0.3 ? 1 : 0);
  if (b.phase > 1) {
    const beams = guard ? 9 : b.latticeAt - b.age, row = b.phase === 3 ? b.rowAt - b.age : 9, lead = Math.min(beams, row);
    if (lead < 0.8) ribs(view, CHARGE.tag('lattice')[0] + (b.phase - 2) * 9 + pose * 3, at, lead, b.phase === 3 ? VOID : WHITE);
  }
  if (b.phase === 3 && b.empAt - b.age < 0.6) {
    const near = b.empAt - b.age < 0.25, beat = Math.floor(view.time * 12);
    light.add(at.x, at.y - 54, 30, '#8ad0ff', 0.5 * clamp(1 - (b.empAt - b.age) / 0.6));
    air.sprite(STATIC, STATIC.tag(near ? 'pulse' : 'live')[0] + (beat % 2) * 8 + (beat & 1), at.x, at.y - 55);
  }
}

function weather(b, view, at) {
  const { light, sky, fx, dt } = view, calm = clamp((b.age - 1.2) / 2.5) * (1 - (b.eclipse || 0)), burn = b.eclipse || 0;
  light.add(at.x - 34, at.y - 24, 150, SUN, 0.22 * calm);
  if (sky) {
    for (const [dx, dy, r] of [[-70, 34, 46], [0, 52, 50], [70, 34, 46]])
      sky.stirs.add(at.x + dx, at.y + dy, r, PART, 0.16 * calm);
    if (burn)
      for (const dx of [-80, -28, 28, 80])
        sky.stirs.add(at.x + dx + LIFT * FALL[0], at.y + LIFT, 54, HEAT, (0.34 + Math.sin(view.time * 3 + dx) * 0.06) * burn);
  }
  const wounds = WOUNDS[b.phase - 1];
  if (wounds.length && fx.random() < dt * (b.phase === 3 ? 26 : 16)) {
    const [dx, dy] = wounds[Math.floor(fx.random(wounds.length))];
    drip(view, at.x + dx + fx.random(-3, 3), at.y + dy + fx.random(-2, 2), fx.random() < (b.phase === 3 ? 0.25 : 0.35));
  }
  if (burn) light.add(at.x, at.y - 4, 60, FURNACE, 0.4 * burn);
}

function feather(view, t) {
  const { air, sky } = view, k = view.reduced ? 1.6 : t - LOOSE;
  if (k < 0 || t > BOSS_WARNING_LEAD + 1 || !sky) return;
  const x = Math.round(184 + Math.sin(k * 2.4) * 15 + k * 2), y = Math.round(198 + k * 58 - Math.cos(k * 4.8) * 5);
  const frame = view.reduced ? 0 : Math.floor((k / 1.3) * 8) % 8, lift = Math.max(2, Math.round(46 - k * 15)),
    under = clamp((k - 2.9) / 0.6);
  if (under >= 1) return;
  sky.shadow(FEATHER, frame, x, y, lift);
  sky.sink(FEATHER, frame, x, y, under);
  if (under > 0.02) sky.wash('feather', x, y, 18, 0.12);
  air.sprite(FEATHER, frame, x, y, LIT);
}

actor('herald:5', (t, view) => {
  const { sky } = view, k = (t - SWEEP[0]) / (SWEEP[1] - SWEEP[0]), pose = GLIDE[Math.floor(t / BEAT) % GLIDE.length];
  heralded = view.time;
  if (!sky) return;
  if (k > 0) {
    const y = view.reduced ? 300 : Math.round(526 - k * 610);
    sky.shadow(HULL, HULL.tag('intact')[0] + pose, 135, y, 0);
    for (const [name] of SLOTS) sky.shadow(BAYS, BAYS.tag(name)[0], 135, y, 0);
  }
  feather(view, t);
});

actor('boss:HALCYON', (b, view) => {
  const { air, sky } = view, x = view.px(b.x), y = view.px(b.y), at = { x, y, lift: LIFT, halcyon: true };
  const state = STATES[b.phase - 1], pose = GLIDE[Math.floor(b.age / BEAT) % GLIDE.length], frame = HULL.tag(state)[0] + pose;
  const stoops = b.age < 5 && Math.abs(view.time - b.age - heralded) < 0.5, coming = Math.max(0, 1 - b.age / 3.4);
  const depth = stoops ? 0 : Math.max(0, rising(b.age, 4.5, 0.85, 0));
  if (stoops) at.lift = Math.round(LIFT + coming * coming * HIGH);
  if (sky) {
    sky.shadow(HULL, frame, x, y, at.lift);
    sky.sink(HULL, frame, x, y, depth);
    if (depth > 0.02) sky.wash(b.id, x + 10, y + 13, 57, 0.14);
    if (stoops) feather(view, BOSS_WARNING_LEAD + b.age);
  }
  air.sprite(HULL, frame, x, y, LIT, WHITE, hot(b));
  air.frame(HULL, HULL.glow[frame], x, y);
  view.mounts.set(b.id, at);
  if (b.phase > 1) air.frame(FLOW, FLOW.glow[FLOW.tag(state)[0] + pose * 4 + (Math.floor(view.time * 9) % 4)], x, y);
  bays(b, view, at);
  tells(b, view, at, pose);
  weather(b, view, at);
});

const hatch = actorFor('foundryBay');
actor('foundryBay', (e, view) => {
  if (!view.mounts.get(e.parentId)?.halcyon) hatch(e, view);
});

effect('bossPhase', (e, view, x, y) => {
  if (!view.game.boss?.halcyon || e.value < 2) return;
  const spots = MOULT[e.value - 2];
  spots.forEach(([dx, dy], i) =>
    view.fx.after(i * (e.value === 3 ? 0.07 : 0.1), v => {
      shed(v, x + dx, y + dy, e.value === 3 ? 4 : 6);
      if (i % 2 === 0) blast(v, x + dx, y + dy, i % 4 ? 0 : 1);
      for (let k = 0; k < 6; k++) drip(v, x + dx + v.fx.random(-6, 6), y + dy + v.fx.random(-4, 4), k < 3);
    }),
  );
  view.light.flash(x, y, 150, e.value === 3 ? '#ffb060' : '#fff0d0', 0.5, 1.2);
});

effect('bayDown', (e, view, x, y) => {
  if (e.value !== 'boss') return;
  shed(view, x, y, 7, 50);
  for (let k = 0; k < 16; k++) view.fx.after(k * 0.04, v => drip(v, x + v.fx.random(-7, 7), y + v.fx.random(-4, 6), k % 3 === 0));
  view.sky?.stirs.flash(x + LIFT * FALL[0], y + LIFT, 50, HEAT, 1.2, 0.8, true);
});

function furnace(view, x, y) {
  const { fx, sky, light } = view;
  if (sky) {
    sky.stirs.flash(x, y, 54, PART, 1.5, 0.85, true);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + fx.random(-0.3, 0.3), far = fx.random(34, 78);
      fx.after(k % 3 * 0.06, v => v.sky.stirs.flash(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7, fx.random(18, 34), PART, fx.random(0.5, 1.6), fx.random(0.45, 0.75), true));
    }
  }
  fx.play(GLOW.large, x, y + 10, { layer: 'low' });
  light.flash(x, y, 240, '#ffb060', 0.45, 2);
  blast(view, x, y - 4, 2, false, 'steel', false);
  for (let k = 0; k < 18; k++) {
    const a = -Math.PI / 2 + fx.random(-1.1, 1.1), speed = fx.random(90, 210);
    fx.play(SHARD, x + fx.random(-22, 22), y + fx.random(-6, 6), {
      tag: 'abcd'[k % 4],
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      drag: 1.3,
      life: fx.random(0.9, 1.7),
      speed: fx.random(0.7, 1.4),
      delay: 0.08 + fx.random(0.3),
    });
  }
  for (let k = 0; k < 30; k++) fx.after(fx.random(0.5), v => drip(v, x + v.fx.random(-40, 40), y + v.fx.random(-16, 10), k % 2 === 0, false));
  for (const [dx, delay] of [[-52, 0.3], [44, 0.5]]) fx.after(delay, (v, px, py) => v.fx.play(GLOW.small, px, py, { layer: 'low' }), x + dx, y + 14);
}

effect('wingBreak', (e, view, x, y) => {
  const { fx, light } = view;
  light.flash(x, y, 190, '#ffd9a0', 0.7, 1.6);
  for (let k = 0; k < 46; k++) fx.after(fx.random(0.5), v => drip(v, x + v.fx.random(-104, 104), y + v.fx.random(-30, 24), k % 2 === 0));
  for (const [dx, dy, delay, size] of [[-16, -12, 0.2, 1], [17, -10, 0.5, 1], [0, 34, 0.8, 0], [0, -34, 1.3, 1]])
    fx.after(delay, v => {
      blast(v, x + dx, y + dy, size);
      shed(v, x + dx, y + dy, 5, 70);
    });
  shed(view, x, y, 10, 90);
  fx.after(3.2, v => v.light.flash(x, y, 180, SUN, 2.6, 0.5));
  for (const [tag, ox, oy, vx, vy, start, span, steps] of PIECES) {
    const first = WRECK.tag(tag)[0];
    fx.wreck({
      x,
      y,
      draw(w, v) {
        const t = w.age, fall = clamp((t - start) / span), drop = fall * fall, lift = LIFT * (1 - drop),
          sunk = clamp((fall - 0.45) / 0.55);
        if (fall >= 1) return false;
        const slide = Math.max(0, t - start * 0.5), frame = first + Math.min(steps - 1, Math.floor(fall * 1.6 * steps));
        const px = Math.round(w.x + vx * slide + (LIFT - lift) * FALL[0]),
          py = Math.round(w.y + vy * slide + (LIFT - lift) * FALL[1]);
        v.sky?.shadow(WRECK, frame, px, py, lift);
        v.sky?.sink(WRECK, frame, px, py, sunk);
        const dim = sunk * 0.8, tint = rgba(...DUSK.map(c => 255 - (255 - c) * dim), 255);
        v.air.sprite(WRECK, frame, px, py, LIT, tint);
        v.air.frame(WRECK, WRECK.glow[frame], px, py, 0, rgba(255, 255 - 90 * dim, 255 - 150 * dim, 255));
        if (sunk < 0.6 && v.fx.random() < v.dt * 14) drip(v, px + ox + v.fx.random(-34, 34), py + oy + v.fx.random(-14, 14), v.fx.random() < 0.3, false);
        if (sunk < 0.5 && v.fx.random() < v.dt * 2.2) blast(v, px + ox + v.fx.random(-30, 30), py + oy + v.fx.random(-12, 12), 0);
        if (!w.struck && fall > 0.5) {
          w.struck = true;
          if (tag === 'spine') furnace(v, px + ox, py + oy);
          else v.fx.play(GLOW.small, px + ox, py + oy + 8, { layer: 'low' });
        }
        return true;
      },
    });
  }
});
