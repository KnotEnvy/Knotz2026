import { art } from '../../core/atlas.js';
import { LIT, WHITE, color, rgba } from '../../core/batch.js';
import { blast } from '../../fx/combat.js';
import { FIRE, GOLD } from '../../fx/effects.js';
import { actor, actorFor, effect } from '../../registry.js';
import { fly, hot } from '../common.js';

const HULL = art('bosses/halcyon', 244, 140);
const BAYS = art('bosses/halcyon_bays', 244, 140);
const FLOW = art('bosses/halcyon_flow', 244, 140);
const CHARGE = art('bosses/halcyon_charge', 244, 140);
const WRECK = art('bosses/halcyon_wreck', 244, 140);
const SHARD = art('bosses/halcyon_shard', 13, 11);
const STATES = ['intact', 'hurt', 'ruin'];
const SLOTS = [['west', -62, 5], ['mid', 0, 21], ['east', 62, 5]];
const LIFT = 26, FALL = [.62, 1];
const PART = '#ff0000', HEAT = '#00ff00';
const SUN = '#ffdcae', FURNACE = '#ff8a3a';
const BEAM = color('#ff5aa8'), VOID = color('#a45cff');
const WOUNDS = [[], [[-33, -2], [82, -21], [0, -4], [40, -33]], [[-33, -2], [82, -21], [0, -4], [40, -33], [-90, -12], [-45, -12], [44, -12], [96, -4], [0, 6], [-64, -34]]];
const MOULT = [[[-34, -4], [82, -22], [0, -6], [40, -34], [100, 8]], [[-90, -10], [-60, -30], [-36, -14], [40, -14], [62, -30], [96, -6], [0, -8], [-104, 14], [104, 18], [12, 46]]];
const PIECES = [['west', -62, -8, -17, 4, .15, 1.9], ['east', 62, -8, 18, 6, .4, 1.9], ['tail', 0, 46, 2, 14, .7, 1.5], ['spine', 0, -10, 0, -2, 1.3, 2]];
const DUSK = [70, 52, 98];

const slot = e => e.ox < 0 ? 0 : e.ox > 0 ? 2 : 1;
const clamp = v => Math.max(0, Math.min(1, v));

function drip(view, x, y, heavy = false) {
  const { fx } = view, life = fx.random(.55, .85);
  fx.particle(x, y, LIFT * FALL[0] / life + fx.random(-5, 5), LIFT * FALL[1] / life + fx.random(-4, 4), life, heavy ? GOLD : FIRE, { size: heavy || fx.random() < .3 ? 2 : 1, drag: 0 });
  if (fx.random() < (heavy ? .5 : .2)) fx.after(life, v => v.sky?.stirs.flash(x + LIFT * FALL[0], y + LIFT, heavy ? 30 : 20, HEAT, .5, heavy ? .8 : .5, true));
}

function shed(view, x, y, count, reach = 60) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const a = fx.random(Math.PI * 2), v = reach * fx.random(.35, 1);
    fx.play(SHARD, x + fx.random(-5, 5), y + fx.random(-4, 4), { tag: 'abcd'[Math.floor(fx.random(4))], vx: Math.cos(a) * v + 14, vy: Math.sin(a) * v * .7 + 26, drag: 1.1, life: fx.random(.7, 1.5), speed: fx.random(.7, 1.4),
      then: (v2, px, py) => v2.sky?.burst(px, py, 0, false) });
  }
}

function bays(b, view, at) {
  const { air, light, time, fx, dt } = view, live = [];
  for (const e of view.game.enemies) if (e.parentId === b.id && e.type === 'foundryBay' && !e.dead) live[slot(e)] = e;
  SLOTS.forEach(([name, ox, oy], n) => {
    const e = live[n], first = BAYS.tag(name)[0], open = e?.open || 0;
    const frame = first + (!e ? 6 : open >= 1 ? 5 : open > .02 ? 2 + Math.min(2, Math.floor(open * 3)) : b.age > 3.6 && e.launch < 1.1 && time * 7 % 2 < 1.2 ? 1 : 0);
    air.sprite(BAYS, frame, at.x, at.y, LIT, WHITE, e ? hot(e) : 0);
    air.frame(BAYS, BAYS.glow[frame], at.x, at.y);
    if (e && open > .1) light.add(at.x + ox, at.y + oy, 34, FURNACE, open * .6);
    if (!e) {
      light.add(at.x + ox, at.y + oy, 22, FURNACE, .3 + Math.sin(time * 9 + n) * .08);
      if (fx.random() < dt * 7) drip(view, at.x + ox + fx.random(-3, 3), at.y + oy + 3, fx.random() < .3);
    }
  });
}

function tells(b, view, at) {
  const { air, light, time } = view, glow = (tag, k, tint = WHITE, alpha = 255) => air.frame(CHARGE, CHARGE.glow[CHARGE.tag(tag)[0] + k], at.x, at.y, 0, tint, 0, alpha);
  const stage = lead => lead < .22 ? 2 : lead < .42 ? 1 : 0, guard = b.phase === 3 && b.guard;
  if (b.age < 3.6) return;
  const fan = b.fireAt - b.age;
  if (b.phase < 3 && fan < .62) {
    glow('fan_west', stage(fan));
    glow('fan_east', stage(fan));
    for (const side of [-1, 1]) light.add(at.x + side * 98, at.y + 5, 26, FURNACE, .25 + stage(fan) * .25);
  }
  const aim = b.phase > 1 ? b.aimAt - b.age : !b.baysAlive || ((b.salvo || 0) + 1) % 2 === 0 ? fan : 9;
  if (!guard && aim < .62) {
    glow('tail', stage(aim));
    light.add(at.x, at.y + 40, 20, '#ff5a48', .3 + stage(aim) * .25);
  }
  if (b.phase > 1 && b.hangarAt - b.age < .7) glow('hangar', b.hangarAt - b.age < .3 ? 1 : 0);
  if (b.phase > 1) {
    const beams = guard ? 9 : b.latticeAt - b.age, row = b.phase === 3 ? b.rowAt - b.age : 9, lead = Math.min(beams, row);
    if (lead < .8) glow('lattice', b.phase - 2, b.phase === 3 ? VOID : BEAM, 255 * clamp(1.15 - lead / .8) * (time * 12 % 2 < 1.3 ? 1 : .6));
  }
  if (b.phase === 3 && b.empAt - b.age < .6) {
    light.add(at.x, at.y - 54, 30, '#8ad0ff', 1.4 * clamp(1 - (b.empAt - b.age) / .6));
    air.rect(at.x - 4, at.y - 56, 8, 2, color('#d8f4ff'));
  }
}

function weather(b, view, at) {
  const { light, sky, fx, dt } = view, calm = clamp((b.age - 1.2) / 2.5) * (1 - (b.eclipse || 0)), burn = b.eclipse || 0;
  light.add(at.x - 34, at.y - 24, 150, SUN, .22 * calm);
  if (sky) {
    for (const [dx, dy, r] of [[-70, 34, 46], [0, 52, 50], [70, 34, 46]]) sky.stirs.add(at.x + dx, at.y + dy, r, PART, .16 * calm);
    if (burn) for (const dx of [-80, -28, 28, 80]) sky.stirs.add(at.x + dx + LIFT * FALL[0], at.y + LIFT, 54, HEAT, (.34 + Math.sin(view.time * 3 + dx) * .06) * burn);
  }
  const wounds = WOUNDS[b.phase - 1];
  if (wounds.length && fx.random() < dt * (b.phase === 3 ? 26 : 7)) {
    const [dx, dy] = wounds[Math.floor(fx.random(wounds.length))];
    drip(view, at.x + dx + fx.random(-3, 3), at.y + dy + fx.random(-2, 2), b.phase === 3 && fx.random() < .25);
  }
  if (burn) light.add(at.x, at.y - 4, 60, FURNACE, .4 * burn);
}

actor('boss:HALCYON', (b, view) => {
  const state = STATES[b.phase - 1], at = fly(HULL, HULL.tag(state)[0], b, view, { lift: LIFT });
  view.mounts.get(b.id).halcyon = true;
  if (b.phase > 1) view.air.frame(FLOW, FLOW.glow[FLOW.tag(state)[0] + Math.floor(view.time * 9) % 4], at.x, at.y);
  bays(b, view, at);
  tells(b, view, at);
  weather(b, view, at);
});

const hatch = actorFor('foundryBay');
actor('foundryBay', (e, view) => { if (!view.mounts.get(e.parentId)?.halcyon) hatch(e, view); });

effect('bossPhase', (e, view, x, y) => {
  if (!view.game.boss?.halcyon || e.value < 2) return;
  const spots = MOULT[e.value - 2];
  spots.forEach(([dx, dy], i) => view.fx.after(i * (e.value === 3 ? .07 : .1), v => {
    shed(v, x + dx, y + dy, e.value === 3 ? 4 : 5);
    if (i % 2 === 0) blast(v, x + dx, y + dy, i % 4 ? 0 : 1);
    for (let k = 0; k < 5; k++) drip(v, x + dx + v.fx.random(-6, 6), y + dy + v.fx.random(-4, 4), k < 2);
  }));
  view.light.flash(x, y, 150, e.value === 3 ? '#ffb060' : '#fff0d0', .5, 1.2);
});

effect('bayDown', (e, view, x, y) => {
  if (e.value !== 'boss') return;
  shed(view, x, y, 7, 50);
  for (let k = 0; k < 16; k++) view.fx.after(k * .04, v => drip(v, x + v.fx.random(-7, 7), y + v.fx.random(-4, 6), k % 3 === 0));
  view.sky?.burst(x + LIFT * FALL[0], y + LIFT, 1);
});

effect('wingBreak', (e, view, x, y) => {
  const { fx, light } = view;
  light.flash(x, y, 190, '#ffd9a0', .7, 1.6);
  for (let k = 0; k < 46; k++) fx.after(fx.random(.5), v => drip(v, x + v.fx.random(-104, 104), y + v.fx.random(-30, 24), k % 2 === 0));
  for (const dx of [-84, -42, 0, 42, 84]) fx.after(.5 + Math.abs(dx) * .002, v => v.sky?.burst(x + dx + LIFT * FALL[0], y + LIFT, 1));
  shed(view, x, y, 14, 90);
  fx.after(3, v => v.light.flash(x, y, 180, SUN, 2.6, .5));
  for (const [tag, ox, oy, vx, vy, start, span] of PIECES) {
    const frame = WRECK.tag(tag)[0];
    fx.wreck({ x, y, draw(w, v) {
      const t = w.age, fall = clamp((t - start) / span), drop = fall * fall, lift = LIFT * (1 - drop), sunk = clamp((fall - .55) / .45);
      const slide = Math.max(0, t - start * .5);
      const px = Math.round(w.x + vx * slide + (LIFT - lift) * FALL[0]), py = Math.round(w.y + vy * slide + (LIFT - lift) * FALL[1]);
      if (fall >= 1) { v.sky?.burst(px + ox, py + oy, 1, false); return false; }
      v.sky?.shadow(WRECK, frame, px, py, lift);
      v.sky?.sink(WRECK, frame, px, py, sunk);
      const dim = drop * .75, tint = rgba(...DUSK.map(c => 255 - (255 - c) * dim), 255);
      v.air.sprite(WRECK, frame, px, py, LIT, tint, t < .12 ? rgba(255, 250, 232, 200) : 0);
      v.air.frame(WRECK, WRECK.glow[frame], px, py, 0, rgba(255, 255 - 90 * dim, 255 - 150 * dim, 255));
      v.light.add(px + ox, py + oy, 46, FURNACE, .5 * (1 - sunk));
      if (sunk < .7 && v.fx.random() < v.dt * 16) drip(v, px + ox + v.fx.random(-34, 34), py + oy + v.fx.random(-14, 14), v.fx.random() < .3);
      if (t > start && v.fx.random() < v.dt * 1.6) blast(v, px + ox + v.fx.random(-30, 30), py + oy + v.fx.random(-12, 12), 0);
      if (sunk > 0) v.sky?.stirs.add(px + ox, py + oy, 60, HEAT, .5 * (1 - sunk) + .2);
      if (!w.struck && fall > .55) { w.struck = true; v.sky?.burst(px + ox, py + oy, 2); v.light.flash(px + ox, py + oy, 90, FURNACE, .6, 1); }
      return true;
    } });
  }
});
