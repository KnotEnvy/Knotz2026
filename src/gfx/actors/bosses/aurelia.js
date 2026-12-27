import { art } from '../../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, color, crop, rgba, struck, strikes } from '../../core/batch.js';
import { TAU, clamp, settle } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { blast, debris, embers, muzzle, smoulder } from '../../fx/combat.js';
import { FIRE, GOLD, SMOKE, SPARK } from '../../fx/effects.js';
import { put } from '../common.js';
import { fall } from './aurelia-fall.js';
import { GOLDEN, HANG, LIFT, MOLTEN, breach, drop, hiss, rise, runOut, spill, under, veil } from './aurelia-molten.js';
import { bearing, flare, muster, salvo, spot, swing } from './common.js';

const HULL = art('bosses/aurelia'), HEAT = art('bosses/aurelia_glow'), LAMPS = art('bosses/aurelia_lights');
const POT = art('bosses/aurelia_crucible'), CROWN = art('bosses/aurelia_crown'), TAP = art('bosses/aurelia_tap');
const CRANE = art('bosses/aurelia_crane'), THROAT = art('bosses/aurelia_throat'), WELL = art('bosses/aurelia_well');
const FLANK = ['port', 'star'].map(name => ({
  hull: art('bosses/aurelia_' + name),
  heat: art('bosses/aurelia_' + name + '_glow'),
  lamps: art('bosses/aurelia_' + name + '_lights'),
}));

const ARRIVE = 2.8, LIGHT_UP = 2.1, TELL = 0.5, LIST = 1.8, SIDES = [-1, 1], BEAM = 63, SEAT = 12;
const GRAIN = 3, ROUND = [[-2, 0], [2, 0], [0, -2], [0, 2]], DUSK = rgba(5, 7, 16, 112), GAP = rgba(5, 7, 16, 124);
const RIM = color('#a8bace'), COLD = color('#a4aac2'), RAIN = color('#ffd9a0');
const IRON = color('#282636'), GIRDER = color('#666470'), EDGE = color('#e4c660'), UNDER = color('#14121e'), RIVET = color('#b08c36');
const RUNNING = ['#f67e22', '#ffc242', '#fff0a6'].map(color), GLINT = ['#fff0a6', '#ffc242', '#f67e22', '#a8482c'].map(color);

let ship = null;

const crew = b =>
  ship?.id === b.id
    ? ship
    : (ship = muster(b, {
        aim: Math.PI,
        door: 1,
        lit: false,
        sag: [0, 0],
        pots: SIDES.map(side => ({ side, state: 'home', low: 0, hp: 0, struck: -9 })),
      }));

function seat(s, x, y, side) {
  const k = settle(s.sag[side < 0 ? 0 : 1]);
  return [x + side * BEAM + Math.round(side * k), y + SEAT + Math.round(k * 4)];
}

function ashore(view, sprite, index, x, y, lift) {
  const { sea, low } = view, f = sprite.frames[index];
  if (!f || f.page < 0) return;
  const dx = Math.round(lift * 0.62), left = x - sprite.px + f.ox + dx, top = y - sprite.py + f.oy + lift;
  for (let cx = 0; cx < f.w; cx += GRAIN) {
    const w = Math.min(GRAIN, f.w - cx);
    for (let cy = 0, from = -1; cy < f.h + GRAIN; cy += GRAIN) {
      const on = cy < f.h && sea.landAt(left + cx + 1, top + cy + 1);
      if (on && from < 0) from = cy;
      if (on || from < 0) continue;
      low.frame(sprite, crop(f, f.ox + cx, f.oy + from, w, cy - from), x + dx, y + lift, SILHOUETTE, DUSK);
      from = -1;
    }
  }
}

function stands(view, sprite, index, x, y, lift) {
  const { sea, low } = view;
  sea.shadow(sprite, index, x, y, lift);
  ashore(view, sprite, index, x, y, lift);
  for (const [dx, dy] of ROUND) low.sprite(sprite, index, x + dx, y + dy, SILHOUETTE, GAP);
}

function jib(layer, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy);
  if (length < 6) return;
  const ux = dx / length, uy = dy / length, side = uy - ux > 0 ? 1 : -1, nx = -uy * side, ny = ux * side;
  const mx = x0 + dx * 0.5, my = y0 + dy * 0.5;
  layer.line(x0 + 1, y0 + 2, x1 + 1, y1 + 2, UNDER, 5, LIT);
  layer.line(x0, y0, mx, my, IRON, 7, LIT);
  layer.line(mx, my, x1, y1, IRON, 5, LIT);
  layer.line(x0, y0, mx, my, GIRDER, 5, LIT);
  layer.line(mx, my, x1, y1, GIRDER, 3, LIT);
  layer.line(x0 + nx * 2, y0 + ny * 2, mx + nx * 2, my + ny * 2, EDGE, 1, LIT);
  layer.line(mx + nx, my + ny, x1 + nx, y1 + ny, EDGE, 1, LIT);
  for (let d = 5, n = 0; d < length - 4; d += 4, n++) {
    const wide = d < length * 0.5 ? 1 : 0, lace = (n % 2 ? 1 : -1) * wide;
    layer.rect(Math.round(x0 + ux * d - nx * lace), Math.round(y0 + uy * d - ny * lace), 1, 1, n % 4 === 3 ? RIVET : IRON, 255, LIT);
  }
}

function carry(s, b, view, x, y, pot) {
  const r = b.reactor?.side === pot.side ? b.reactor : null, [hx, hy] = seat(s, x, y, pot.side),
    cover = b.cover?.side === pot.side && b.age < b.cover.until ? b.cover : null;
  if (r && !r.broken) {
    if (pot.state !== 'out') {
      pot.state = 'out';
      pot.hp = r.hp;
      pot.open = false;
    }
    if (r.hp < pot.hp) pot.struck = b.age;
    pot.hp = r.hp;
    pot.x = view.px(r.x);
    pot.y = view.px(r.y);
    pot.low = settle((b.age - r.opensAt + 0.9) / 0.9);
    if (!pot.open && b.age >= r.opensAt) {
      pot.open = true;
      view.light.flash(pot.x, pot.y, 80, MOLTEN, 0.35, 1.1);
      view.fx.burst(pot.x, pot.y, 8, 60, 0.4, GOLD, { drag: 2 });
    }
  } else if (cover && (r || pot.state === 'out' || pot.state === 'pour')) {
    if (pot.state !== 'pour') {
      pot.state = 'pour';
      pot.at = b.age;
      if (r) {
        pot.x = view.px(r.x);
        pot.y = view.px(r.y);
      }
      breach(view, pot);
    }
  } else if (pot.state === 'pour') {
    pot.state = 'gone';
    pot.at = b.age;
    pot.from = [pot.x, pot.y];
    drop(view, POT, POT.tag('shell')[0], pot.x, pot.y, pot.side * 8, 10, HANG);
  } else if (pot.state === 'out') {
    pot.state = 'back';
    pot.at = b.age;
    pot.from = [pot.x, pot.y];
  }
  if (pot.state === 'back' || pot.state === 'gone') {
    const since = b.age - pot.at, k = settle(pot.state === 'back' ? since / 0.8 : (since - 0.3) / 0.9);
    pot.x = Math.round(pot.from[0] + (hx - pot.from[0]) * k);
    pot.y = Math.round(pot.from[1] + (hy - pot.from[1]) * k);
    pot.low = 1 - k;
    if (pot.state === 'back' && k >= 1) pot.state = 'home';
  }
}

function vessels(s, b, view, x, y) {
  const { air, sea, light, fx, time } = view;
  for (const pot of s.pots) {
    const [hx, hy] = seat(s, x, y, pot.side), [cx, cy] = FLANK[pot.side < 0 ? 0 : 1].hull.point('crane'),
      away = pot.state !== 'home', cold = pot.state === 'pour' || pot.state === 'gone';
    if (!away) [pot.x, pot.y] = [hx, hy];
    if (away && !cold) {
      air.whole(WELL, WELL.at(time, 'embers'), hx, hy);
      light.add(hx, hy, 30, '#ff7a30', 0.25);
    }
    jib(air, hx + cx, hy + cy, pot.x, pot.y - 2);
    air.sprite(CRANE, 0, hx + cx, hy + cy, LIT, cold ? COLD : WHITE, flare(b));
    if (pot.state === 'gone') continue;
    const lift = Math.round(LIFT - (LIFT - HANG) * pot.low), [gx, gy] = under(pot.x, pot.y, lift);
    const pouring = pot.state === 'pour', hurt = pot.state === 'out' && pot.hp < b.reactor.maxHp * 0.55;
    const cell = POT.at(time + pot.side, pouring ? 'pour' : hurt ? 'hurt' : 'full');
    if (away) sea.shadow(POT, cell, pot.x, pot.y, lift);
    put(air, POT, cell, pot.x, pot.y, b.age - pot.struck < 0.05 ? rgba(255, 250, 232, 200) : 0);
    light.add(gx, gy, away ? 84 : 46, MOLTEN, (away ? 0.62 : 0.34) + 0.08 * Math.sin(time * 11 + pot.side));
    hiss(view, pot.x, pot.y, away ? 5 : 2.4);
    if (hurt && fx.random() < view.dt * 14)
      fx.particle(pot.x + fx.random(-9, 9), pot.y + 8, fx.random(-12, 12), fx.random(10, 40), fx.random(0.3, 0.6), GOLD, { fall: 160, drag: 0.5 });
    if (pouring) spill(view, pot, b);
  }
}

function crowns(s, b, view, x, y) {
  const { air, light, time } = view;
  for (const side of SIDES) {
    const key = side < 0 ? 'l' : 'r', [cx, cy] = HULL.point('crown_' + key),
      dead = side > 0 && b.phase === 3 && b.reactor?.phase === 3 && b.reactor.broken;
    const telling = !dead && s.told.includes(key), kick = s.fired.includes(key) && b.age - s.shot < 0.09;
    const cell = dead ? CROWN.tag('dead')[0] : CROWN.at(time * (telling ? 2.4 : 1) + (side > 0 ? 0.21 : 0), telling || kick ? 'tell' : 'spin');
    if (kick) strikes.add(x + cx, y + cy + 4, 8, 0.03);
    put(air, CROWN, cell, x + cx, y + cy, kick ? struck(1) : flare(b));
    if (telling) light.add(x + cx, y + cy, 40, '#ff8a3c', 0.5 * clamp(1 - (b.fireAt - b.age) / TELL));
    if (dead && view.fx.random() < view.dt * 3) smoulder(view, x + cx, y + cy, view.fx.random() < 0.5);
  }
}

function tap(s, b, view, x, y, live) {
  const { air, light } = view, p = view.game.player, [tx, ty] = HULL.point('tap'), px = x + tx, py = y + ty;
  if (live) s.aim = swing(s.aim, b.age < ARRIVE ? Math.PI : Math.atan2(p.x / 2 - px, py - p.y / 2), 2.4 * view.dt);
  const telling = live && s.told.includes('t'), turn = TAP.dir(s.aim, telling ? 'tell' : 'dir'), a = bearing(turn);
  const kick = live && s.fired.includes('t') && b.age - s.shot < 0.1 ? 1 : 0;
  put(air, TAP, turn, px - Math.round(Math.sin(a) * kick), py + Math.round(Math.cos(a) * kick), flare(b));
  if (telling) {
    const [mx, my] = TAP.point('muzzle', turn);
    light.add(px + mx, py + my, 30, '#ff5a3c', 0.5 * clamp(1 - (b.fireAt - b.age) / TELL));
  }
  if (live && s.told.includes('f')) {
    const k = clamp(1 - (b.fireAt - b.age) / TELL), run = Math.round(k * 9);
    air.rect(px - 1, py + 6, 3, run, RUNNING[0]);
    air.rect(px, py + 6, 1, run, RUNNING[1]);
    air.rect(px - 1, py + 5 + run, 3, 2, RUNNING[2]);
    light.add(px, py + 12, 46, MOLTEN, 0.7 * k);
  }
}

function volley(s, view, x, y) {
  const { fx, light } = view;
  for (const side of SIDES) {
    const key = side < 0 ? 'l' : 'r', [cx, cy] = HULL.point('crown_' + key);
    if (!s.fired.includes(key)) continue;
    light.flash(x + cx, y + cy, 54, '#ffb070', 0.12, 0.8);
    fx.burst(x + cx, y + cy, 8, 90, 0.22, SPARK, { drag: 3 });
  }
  const [tx, ty] = HULL.point('tap');
  if (s.fired.includes('t')) {
    const turn = TAP.dir(s.aim), [mx, my] = TAP.point('muzzle', turn), a = bearing(turn);
    muzzle(view, x + tx + mx, y + ty + my, Math.sin(a), -Math.cos(a));
  }
  if (s.fired.includes('f')) {
    light.flash(x + tx, y + ty + 14, 70, MOLTEN, 0.16, 1);
    for (let i = 0; i < 9; i++) fx.particle(x + tx, y + ty + 14, fx.random(-90, 90), fx.random(20, 110), fx.random(0.2, 0.4), GOLD, { drag: 2.4 });
  }
}

function furnace(s, b, view, x, y, frame, rage = 0) {
  const { air, light, fx, time, dt } = view, [tx, ty] = HULL.point('throat'), want = b.guard || !s.lit ? 1 : 0;
  s.door = clamp(s.door + ((want ? 1 : -1) * dt) / 0.34);
  const [closing] = THROAT.tag('closing'), cracks = b.plate?.cracks || 0,
    cell =
      s.door >= 1
        ? THROAT.at(time * 0.8, cracks > 1 ? 'crack_2' : cracks ? 'crack_1' : 'shut')
        : s.door > 0
          ? closing + (s.door > 0.5 ? 1 : 0)
          : THROAT.at(time * (1 + rage), 'fire');
  air.sprite(THROAT, cell, x + tx, y + ty, LIT, WHITE, flare(b));
  if (THROAT.glow && (s.lit || s.door < 1)) air.frame(THROAT, THROAT.glow[cell], x + tx, y + ty);
  const open = 1 - s.door, banked = 0.45 + 0.55 * open, [gx, gy] = under(x + tx, y + ty, LIFT);
  if (s.lit || open > 0) {
    light.add(x + tx, y + ty, 48, MOLTEN, banked * (0.45 + 0.08 * Math.sin(time * 9)) + rage);
    light.add(gx, gy + 12, 150 + rage * 60, GOLDEN, banked * (0.3 + 0.05 * Math.sin(time * 7.3)) + rage * 0.5);
  }
  if (s.lit && s.door >= 1 && fx.random() < dt * 5) {
    const end = fx.random() < 0.5 ? -1 : 1;
    fx.particle(x + tx + fx.random(-1, 1), y + ty + end * 9, fx.random(-26, 26), end * fx.random(20, 54), fx.random(0.2, 0.45), GOLD, { drag: 1.6 });
  }
  if (open > 0 && fx.random() < dt * (5 + rage * 40)) {
    const px = x + tx + fx.random(-6, 6), py = y + ty + fx.random(-6, 6);
    fx.particle(px, py, fx.random(-14, 22), fx.random(-50, -16) * (1 + rage), fx.random(0.4, 0.8), GOLD, { drag: 1.2 });
  }
  air.whole(HEAT, HEAT.at(time, 'glow_' + (frame + 1)), x, y);
  for (let n = 1; n <= 3; n++) {
    if (frame === 2 && n === 3) continue;
    const [sx, sy] = HULL.point('stack_' + n);
    if (fx.random() < dt * 3.2) smoulder(view, x + sx + fx.random(-1, 1), y + sy - 2, fx.random() < 0.3);
  }
  const vents = frame === 0 ? [] : frame === 1 ? [1] : [1, 2, 3, 4];
  for (const n of vents) {
    const [vx, vy] = HULL.point('smoke_' + n);
    light.add(x + vx, y + vy, 30, '#ff8a3c', 0.28 + 0.1 * Math.sin(time * 17 + n * 2.3));
    if (fx.random() < dt * 2.4) smoulder(view, x + vx + fx.random(-3, 3), y + vy + fx.random(-3, 2), fx.random() < 0.5);
    if (fx.random() < dt * 0.5) embers(view, x + vx, y + vy, 1, 4);
  }
  if (frame > 0) {
    const [fx0, fy0] = HULL.point('torch'), jet = 0.7 + 0.3 * Math.sin(time * 31);
    for (let i = 0; i < 2; i++)
      fx.particle(x + fx0, y + fy0, fx.random(-70, -36) * jet, fx.random(-52, -24) * jet, fx.random(0.12, 0.26), FIRE, { drag: 1 });
    light.add(x + fx0 - 5, y + fy0 - 4, 44, '#ff9a48', 0.5 * jet);
  }
  hiss(view, x + fx.random(-80, 80), y + fx.random(-90, 30), 4, 2);
  if (s.lit) firelight(view, x, y, banked + rage);
}

function firelight(view, x, y, k) {
  const { air, sea, fx, time } = view, [gx, gy] = under(x, y + 44, LIFT);
  for (let i = 0; i < 9; i++) {
    const a = fx.random(TAU), d = Math.sqrt(fx.random()) * 74, px = Math.round(x + Math.cos(a) * d),
      py = Math.round(y - 6 + Math.sin(a) * d * 0.8);
    air.line(px, py, px - 1, py + 3, RAIN, 1, 0, 190 * k * (1 - d / 74));
  }
  for (let i = 0; i < 12; i++) {
    const sway = Math.sin(time * 2.3 + i * 1.9), long = Math.round((12 - i) * 0.6 + sway * 2);
    if (long < 1 || Math.sin(time * 1.7 + i * 4.3) < -0.5) continue;
    sea.glow.rect(Math.round(gx - long / 2 + ((i % 3) - 1) * (2 + i * 0.6) + sway), gy + i * 3, long, 1, GLINT[Math.min(3, i >> 2)], 255 * k);
  }
}

function turned(s, b, view, x, y) {
  const { fx } = view;
  s.phase++;
  const n = s.phase === 2 ? 0 : 1, pot = s.pots[n];
  if (pot.state !== 'pour' && pot.state !== 'gone') {
    const [hx, hy] = seat(s, x, y, pot.side), [wx, wy] = FLANK[n].hull.point('wound');
    fx.after(
      0.32,
      (v, px, py) => {
        blast(v, px, py, 1);
        debris(v, px, py, 8, 120);
      },
      hx + wx,
      hy + wy,
    );
  }
  if (s.phase === 2) {
    const [sx, sy] = spot(HULL, x, y, 'smoke_1', 1);
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 7, 110);
    fx.after(0.14, v => {
      const [tx, ty] = spot(HULL, s.x, s.y, 'torch');
      blast(v, tx, ty, 0);
      v.fx.burst(tx, ty, 16, 150, 0.5, FIRE, { drag: 2 });
    });
  } else {
    const [sx, sy] = spot(HULL, x, y, 'stack_3');
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 8, 120);
    fx.burst(sx, sy, 14, 70, 0.9, SMOKE, { drag: 1.4 });
    fx.after(0.12, v => blast(v, ...spot(HULL, s.x, s.y, 'smoke_3', 2), 1));
    fx.after(0.26, v => {
      const [px, py] = spot(HULL, s.x, s.y, 'smoke_4', 2);
      blast(v, px, py, 0);
      v.fx.burst(px, py, 18, 120, 0.6, GOLD, { drag: 2, fall: 120 });
      v.light.flash(px, py, 120, MOLTEN, 0.5, 1.2);
    });
  }
}

function gutter(s, view, x, y, side) {
  const { fx, light } = view, [hx, hy] = seat(s, x, y, side), [bx, by] = FLANK[side < 0 ? 0 : 1].hull.point('breach');
  blast(view, hx + bx, hy + by, 1);
  debris(view, hx + bx, hy + by, 9, 130);
  light.flash(hx + bx, hy + by, 120, MOLTEN, 0.5, 1.2);
  fx.burst(hx + bx, hy + by, 18, 140, 0.6, GOLD, { drag: 1.8, fall: 150 });
  for (let i = 1; i < 5; i++)
    fx.after(
      0.16 + i * 0.2,
      (v, px, py) => {
        blast(v, px + v.fx.random(-7, 7), py, 0);
        v.fx.burst(px, py, 6, 60, 0.8, SMOKE, { drag: 1.4 });
      },
      hx,
      hy + 12 - i * 24,
    );
}

function flanks(s, b, view, x, y, frame, lift, flash) {
  const { air, light, fx, time, dt } = view;
  const parts = SIDES.map(side => {
    const n = side < 0 ? 0 : 1, pot = s.pots[n], dead = pot.state === 'pour' || pot.state === 'gone' || b.failed > n;
    if (dead && !pot.cold) {
      pot.cold = true;
      gutter(s, view, x, y, side);
    }
    if (dead) s.sag[n] = Math.min(1, s.sag[n] + dt / LIST);
    const state = dead ? 2 : frame >= (side < 0 ? 1 : 2) ? 1 : 0, [hx, hy] = seat(s, x, y, side);
    return { side, n, dead, state, hx, hy, low: lift - Math.round(settle(s.sag[n]) * 3) };
  });
  for (const { n, state, hx, hy } of parts) air.sprite(FLANK[n].hull, state, hx - 1, hy - 1, SILHOUETTE, RIM);
  air.sprite(HULL, frame, x - 1, y - 1, SILHOUETTE, RIM);
  for (const { side, n, dead, state, hx, hy, low } of parts) {
    const { hull, heat, lamps } = FLANK[n];
    stands(view, hull, state, hx, hy, low);
    air.sprite(hull, state, hx, hy, LIT, dead ? COLD : WHITE, flash);
    if (dead) {
      const [bx, by] = hull.point('breach');
      air.whole(heat, heat.at(time * 0.6 + n * 0.4, 'dead'), hx, hy, 0, 255 * (1 - 0.3 * s.sag[n]));
      light.add(hx + bx, hy + by - 4, 30, '#ff5a2a', 0.2 + 0.05 * Math.sin(time * 5 + n));
      if (fx.random() < dt * 2.2) smoulder(view, hx + bx + fx.random(-5, 5), hy + by + fx.random(-5, 5), fx.random() < 0.6);
      continue;
    }
    const tag = state ? 'hurt' : 'fresh', [ux, uy] = under(hx, hy - 24, low);
    air.whole(heat, heat.at(time + n * 0.3, tag), hx, hy);
    air.whole(lamps, lamps.at(time + n * 0.25, tag), hx, hy);
    light.add(ux, uy, 56, '#ff9a48', 0.16 + 0.04 * Math.sin(time * 11 + n * 2));
    if (state) {
      const [wx, wy] = hull.point('wound');
      if (side < 0) {
        light.add(hx + wx, hy + wy, 30, '#ff8a3c', 0.3 + 0.1 * Math.sin(time * 17));
        if (fx.random() < dt * 2.4) smoulder(view, hx + wx + fx.random(-3, 3), hy + wy + fx.random(-3, 2), fx.random() < 0.5);
        if (fx.random() < dt * 0.5) embers(view, hx + wx, hy + wy, 1, 4);
      } else {
        const [vx, vy] = hull.point('vent');
        hiss(view, hx + wx, hy + wy, 6, 4);
        hiss(view, hx + vx, hy + vy, 8, 3);
      }
    }
    if (side < 0) {
      for (const name of ['funnel_1', 'funnel_2']) {
        const [px, py] = hull.point(name);
        if (fx.random() < dt * 3.4) smoulder(view, hx + px + fx.random(-1, 1), hy + py - 2, fx.random() < 0.3);
      }
      const [gx, gy] = hull.point('grate'), [wx, wy] = under(hx + gx, hy + gy, low);
      light.add(hx + gx, hy + gy, 34, '#ff8a3c', 0.42 + 0.1 * Math.sin(time * 13));
      light.add(wx, wy, 60, GOLDEN, 0.2 + 0.04 * Math.sin(time * 9));
    } else {
      const [tx, ty] = hull.point('tower');
      if (fx.random() < dt * (state ? 9 : 5))
        rise(view, hx + tx + fx.random(-7, 7), hy + ty + fx.random(-7, 7), 0.7, 1.1, { sea: false, layer: 'bursts' });
    }
  }
}

function hull(s, b, view, x, y, frame, lift, flash) {
  flanks(s, b, view, x, y, frame, lift, flash);
  stands(view, HULL, frame, x, y, lift);
  put(view.air, HULL, frame, x, y, flash);
}

function craft(s, b, view, x, y, frame, lift, { rage = 0, live = false } = {}) {
  hull(s, b, view, x, y, frame, lift, flare(b));
  furnace(s, b, view, x, y, frame, rage);
  crowns(s, b, view, x, y);
  tap(s, b, view, x, y, live);
  vessels(s, b, view, x, y);
}

actor('boss:AURELIA', (b, view) => {
  const s = crew(b), { air } = view, x = view.px(b.x), y = view.px(b.y), frame = Math.min(2, b.phase - 1);
  const coming = Math.max(0, 1 - b.age / ARRIVE), lift = Math.round(LIFT + coming * coming * 40);
  while (s.phase < b.phase) turned(s, b, view, x, y);
  if (salvo(s, b)) volley(s, view, x, y);
  if (!s.lit && b.age >= LIGHT_UP) {
    s.lit = true;
    view.light.flash(x, y + 20, 240, MOLTEN, 0.8, 1.3);
    view.fx.ring(x + 16, y + 30, { from: 30, to: 120, life: 1.4, foam: 0.4, up: 0.12, width: 6 });
  }
  for (const pot of s.pots) carry(s, b, view, x, y, pot);
  veil(b, view);
  runOut(b, view);
  craft(s, b, view, x, y, frame, lift, { live: true });
  const set = frame + 1;
  air.whole(LAMPS, LAMPS.at(view.time, 'idle_' + set), x, y);
  if (/[lr]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_crown_' + set), x, y);
  if (/[tf]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_tap_' + set), x, y);
  view.mounts.set(b.id, { x, y });
  s.x = x;
  s.y = y;
  s.reactor = b.reactor;
});

effect('bossDown', (e, view) => {
  if (e.value !== 2 || !ship) return;
  fall(view, ship, craft);
  ship = null;
});
