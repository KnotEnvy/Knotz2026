import { art, arts } from '../../core/atlas.js';
import { LIT, SILHOUETTE, WHITE, color, crop, rgba, struck, strikes } from '../../core/batch.js';
import { TAU, clamp, noise, settle } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { blast, debris, embers, muzzle, smoulder, splash, wet } from '../../fx/combat.js';
import { FIRE, GOLD, SMOKE, SPARK } from '../../fx/effects.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { put } from '../common.js';
import { dropping, falling, flare, plunge, salvo, swing } from './common.js';

const HULL = art('bosses/aurelia'), HEAT = art('bosses/aurelia_glow'), LAMPS = art('bosses/aurelia_lights');
const POT = art('bosses/aurelia_crucible'), CROWN = art('bosses/aurelia_crown'), TAP = art('bosses/aurelia_tap');
const CRANE = art('bosses/aurelia_crane'), THROAT = art('bosses/aurelia_throat'), STEAM = art('bosses/aurelia_steam'),
  CURTAIN = art('bosses/aurelia_curtain'), WELL = art('bosses/aurelia_well'), SPILL = art('bosses/aurelia_spill');
const POUR = art('bosses/aurelia_pour'), BANK = art('bosses/aurelia_bank');
const FLANK = ['port', 'star'].map(name => ({
  hull: art('bosses/aurelia_' + name),
  heat: art('bosses/aurelia_' + name + '_glow'),
  lamps: art('bosses/aurelia_' + name + '_lights'),
}));
const PIECE = arts('bosses/aurelia_piece_', ['stern', 'bow', 'yoke_l', 'yoke_r', 'left', 'right', 'port_fore', 'port_aft', 'star_fore', 'star_aft']);

const LIFT = 26, HANG = 13, ARRIVE = 2.8, LIGHT_UP = 2.1, TELL = 0.5, SIDES = [-1, 1], BEAM = 63, SEAT = 12, LIST = 1.8,
  GRAIN = 3;
const MURK = [150, 170, 190], GOLDEN = '#ffb84a', MOLTEN = '#ffd060', WHITE_HOT = '#fff0c0';
const IRON = color('#282636'), GIRDER = color('#666470'), EDGE = color('#e4c660'), UNDER = color('#14121e'),
  RIVET = color('#b08c36'), RUNNING = [color('#f67e22'), color('#ffc242'), color('#fff0a6')], HAZE = color('#e2e4ee'),
  FIRELIT = color('#f0d8b8'), COLD = color('#a4aac2'), DUSK = rgba(5, 7, 16, 112), GAP = rgba(5, 7, 16, 124), RIM = color('#a8bace'), ROUND = [[-2, 0], [2, 0], [0, -2], [0, 2]], RAIN = color('#ffd9a0'),
  GLINT = ['#fff0a6', '#ffc242', '#f67e22', '#a8482c'].map(hex => color(hex));
const BREAKUP = [
  { sprite: PIECE.port_aft, dx: -BEAM, dy: SEAT, vx: -40, vy: -38, fall: 1.3, burn: 1, sink: 1.8 },
  { sprite: PIECE.star_aft, dx: BEAM, dy: SEAT, vx: 46, vy: -28, fall: 1.2, burn: 0.9, sink: 1.6 },
  { sprite: PIECE.port_fore, dx: -BEAM, dy: SEAT, vx: -38, vy: 54, fall: 1.05, burn: 1.2, sink: 1.6 },
  { sprite: PIECE.star_fore, dx: BEAM, dy: SEAT, vx: 34, vy: 60, fall: 1.1, burn: 1.1, sink: 1.6 },
  { sprite: PIECE.stern, dx: 0, dy: 0, vx: 6, vy: -50, fall: 1.15, burn: 0.8, sink: 1.2 },
  { sprite: PIECE.yoke_l, dx: 0, dy: 0, vx: -16, vy: 34, fall: 0.9, burn: 1.4, sink: 1.5 },
  { sprite: PIECE.yoke_r, dx: 0, dy: 0, vx: 14, vy: 40, fall: 0.95, burn: 1.3, sink: 1.5 },
  { sprite: PIECE.bow, dx: 0, dy: 0, vx: -4, vy: 66, fall: 0.8, burn: 1.1, sink: 1.2 },
  { sprite: PIECE.left, dx: 0, dy: 0, vx: -26, vy: -16, fall: 0.9, burn: 1.4, sink: 1.5 },
  { sprite: PIECE.right, dx: 0, dy: 0, vx: 26, vy: 14, fall: 0.95, burn: 1.3, sink: 1.5 },
];

let ship = null, heralded = -9, hissed = -9;
const STRIKES = [112, 104], LYING = [[-24, 1, 0], [22, -1, 1], [-1, 5, 2]], vapours = [];

const under = (x, y, lift) => [x + Math.round(lift * 0.62), y + lift];

function crew(b) {
  if (ship?.id !== b.id)
    ship = {
      id: b.id,
      phase: 1,
      turned: -9,
      salvo: b.salvo || 0,
      shot: -9,
      fired: '',
      told: '',
      aim: Math.PI,
      door: 1,
      lit: false,
      x: 0,
      y: 0,
      reactor: null,
      sag: [0, 0],
      pots: SIDES.map(side => ({ side, state: 'home', x: 0, y: 0, at: 0, hp: 0, struck: -9, from: null })),
    };
  return ship;
}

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
  if (view.sector.sea) {
    sea.shadow(sprite, index, x, y, lift);
    ashore(view, sprite, index, x, y, lift);
  }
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

function hiss(view, x, y, rate, reach = 6) {
  const { fx } = view;
  if (fx.random() < view.dt * rate)
    fx.play(STEAM, x + fx.random(-reach, reach), y + fx.random(-reach, reach), {
      tag: [0, 2],
      vx: fx.random(6, 14),
      vy: fx.random(-22, -10),
      speed: fx.random(1.4, 2),
      flags: LIT,
    });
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
  if (pot.state === 'back') {
    const k = settle((b.age - pot.at) / 0.8);
    pot.x = Math.round(pot.from[0] + (hx - pot.from[0]) * k);
    pot.y = Math.round(pot.from[1] + (hy - pot.from[1]) * k);
    pot.low = 1 - k;
    if (k >= 1) pot.state = 'home';
  }
  if (pot.state === 'home') {
    pot.x = hx;
    pot.y = hy;
    pot.low = 0;
  }
  if (pot.state === 'gone') {
    const k = settle((b.age - pot.at - 0.3) / 0.9);
    pot.x = Math.round(pot.from[0] + (hx - pot.from[0]) * k);
    pot.y = Math.round(pot.from[1] + (hy - pot.from[1]) * k);
    pot.low = 1 - k;
  }
}

function breach(view, pot) {
  const { fx, light } = view;
  blast(view, pot.x, pot.y, 1);
  light.flash(pot.x, pot.y + 10, 150, MOLTEN, 0.6, 1.5);
  fx.burst(pot.x, pot.y + 6, 26, 150, 0.7, GOLD, { drag: 1.6, fall: 160 });
  fx.burst(pot.x, pot.y + 6, 12, 90, 0.5, FIRE, { drag: 2 });
  for (let i = 0; i < 9; i++)
    fx.after(
      0.03 + i * 0.035,
      (v, sx, sy) => {
        const at = sy + 20 + i * 44, px = sx + v.fx.random(-14, 14);
        if (at > 460) return;
        splash(v, px, at, i % 3 ? 0 : 1);
        v.sea.splat(px, at, 20, 9, { foam: 0.8, up: 0.25, air: 0.5 });
        v.light.flash(px, at, 70, MOLTEN, 0.5, 0.9, true);
        v.fx.burst(px, at, 4, 60, 0.45, GOLD, { drag: 2, fall: 120, sea: true });
      },
      pot.x,
      pot.y,
    );
}

function drop(view, sprite, frame, x, y, vx, vy, lift) {
  view.fx.wreck({
    x,
    y,
    vx,
    vy,
    draw(w, v) {
      const fall = 0.55, k = Math.min(1, w.age / fall);
      if (k < 1) {
        w.x += w.vx * v.dt;
        w.y += (w.vy + lift / fall) * v.dt;
        const px = Math.round(w.x), py = Math.round(w.y);
        if (v.sector.sea) v.sea.shadow(sprite, frame, px, py, Math.round(lift * (1 - k)));
        put(v.low, sprite, frame, px, py);
        return true;
      }
      const px = Math.round(w.x), py = Math.round(w.y);
      if (!w.sea) {
        w.sea = true;
        quench(v, px, py, 1);
      }
      const gone = (w.age - fall) / 1.1;
      if (!wet(v, px, py)) {
        v.low.sprite(sprite, frame, px, py, LIT);
        return py < 500;
      }
      if (gone < 1) plunge(v, sprite, frame, px, py, gone, MURK);
      return gone < 1;
    },
  });
}

function quench(view, x, y, size) {
  const { fx, light } = view, r = (a, b) => fx.random(a, b);
  if (!wet(view, x, y)) {
    blast(view, x, y, size ? 1 : 0, true);
    fx.burst(x, y, 10 + size * 8, 90, 0.5, SPARK, { drag: 2, fall: 120, sea: true });
    return;
  }
  splash(view, x, y, size);
  fx.ring(x, y, { from: 6, to: 30 + size * 16, life: 0.9, foam: 0.4, up: 0.2, width: 4 });
  light.flash(x, y, 80 + size * 30, GOLDEN, 0.5, 1, true);
  for (let i = 0; i < 5 + size * 4; i++)
    fx.play(STEAM, x + r(-12, 12) * (1 + size * 0.6), y + r(-9, 9) * (1 + size * 0.5), {
      tag: 'rise',
      sea: true,
      delay: r(0, 0.35),
      vx: r(4, 12),
      vy: r(-20, -8),
      speed: r(0.7, 1.1),
      flags: LIT,
      layer: 'low',
    });
}

function vessels(s, b, view, x, y, frame) {
  const { air, sea, light, fx, time } = view;
  for (const pot of s.pots) {
    const [hx, hy] = seat(s, x, y, pot.side), [cx, cy] = FLANK[pot.side < 0 ? 0 : 1].hull.point('crane'),
      away = pot.state !== 'home', cold = pot.state === 'pour' || pot.state === 'gone';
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
    if (away && view.sector.sea) sea.shadow(POT, cell, pot.x, pot.y, lift);
    put(air, POT, cell, pot.x, pot.y, b.age - pot.struck < 0.05 ? rgba(255, 250, 232, 200) : 0);
    light.add(gx, gy, away ? 84 : 46, MOLTEN, (away ? 0.62 : 0.34) + 0.08 * Math.sin(time * 11 + pot.side));
    hiss(view, pot.x, pot.y, away ? 5 : 2.4);
    if (hurt && fx.random() < view.dt * 14)
      fx.particle(pot.x + fx.random(-9, 9), pot.y + 8, fx.random(-12, 12), fx.random(10, 40), fx.random(0.3, 0.6), GOLD, { fall: 160, drag: 0.5 });
    if (pouring) spill(view, pot, b);
  }
}

function spill(view, pot, b) {
  const { fx, sea, light, dt } = view, r = (a, c) => fx.random(a, c), [gx, gy] = under(pot.x, pot.y + 10, HANG);
  light.add(gx, gy, 120, MOLTEN, 0.9 + 0.15 * Math.sin(b.age * 23));
  light.add(gx, gy + 50, 120, GOLDEN, 0.25, 1.4);
  for (let i = 0; i < 2; i++) fx.particle(pot.x + r(-2, 2), pot.y + 10, r(-16, 16), r(40, 110), r(0.25, 0.5), GOLD, { fall: 220, drag: 0.4 });
  if (r(0, 1) < dt * 20) fx.particle(gx + r(-6, 6), gy, r(-70, 70), r(-90, -20), r(0.3, 0.6), FIRE, { fall: 200, drag: 0.8, sea: true });
  if (wet(view, gx, gy)) sea.splat(gx + r(-5, 5), gy + r(-3, 3), 9, 6, { up: 0.3 * dt * 20, foam: 0.5, air: 0.5 });
}

function veil(b, view) {
  const c = b.cover, { low, fx } = view;
  if (!c) return;
  const left = c.until - b.age, age = 3.2 - left;
  if (left < -0.15) return;
  const cx = view.px(c.x), top = view.px(c.y) + 4, front = Math.min(462, top + age * 900);
  const [wall] = STEAM.tag('wall'), [rag] = STEAM.tag('rag'), [drift] = STEAM.tag('drift');
  const hang = b.age * 16, slide = hang % 32, pass = Math.floor(hang / 32);
  for (let row = 0; top + row * 32 + slide + 4 < front; row++) {
    const y = Math.round(top + row * 32 + slide + 20), worn = left / 0.8 - noise(row - pass, 5) * 0.5;
    if (worn < 0.15) continue;
    low.sprite(CURTAIN, worn < 0.5 ? 2 : worn < 0.8 || y - top > 190 ? 1 : 0, cx, y, 0, HAZE);
  }
  const flow = b.age * 34, shift = flow % 13, turn = Math.floor(flow / 13);
  for (let row = -1; ; row++) {
    const y = Math.round(top + row * 13 + shift), n = row - turn, deep = y - top;
    if (y > front) break;
    for (let col = -1; col <= 1; col++) {
      const k = noise(n, col), last = left - k * 0.8, odd = ((n % 4) + 4) % 4;
      if (last < 0) continue;
      if (deep > 120 ? (col ? odd % 2 !== (col < 0 ? 0 : 1) : odd !== 2 || k < 0.45) : deep > 46 && (col ? (n + col) % 3 === 0 : odd % 2 === 0))
        continue;
      const pick = noise(n, col + 3), torn = deep > 120 && pick > 0.62;
      const cell =
        deep < 30
          ? drift + 1 + Math.floor(clamp((deep + 6) / 36) * 3)
          : last < 0.16 || torn
            ? rag + Math.floor(noise(n, col + 7) * 3)
            : deep > 120 && pick < 0.3
              ? drift + 3
              : wall + Math.floor(pick * 4);
      low.sprite(STEAM, cell, cx + col * 13 + Math.round((k - 0.5) * 4), y + (col ? 0 : 6), 0, deep < 46 ? FIRELIT : HAZE);
    }
  }
  if (left > 0.8 && fx.random() < view.dt * 7) {
    const y = fx.random(top + 40, Math.max(top + 41, front - 12));
    fx.play(STEAM, cx + fx.random(-18, 18), y, {
      tag: [drift + 1, drift + 6],
      vx: fx.random(6, 16),
      vy: fx.random(-24, -10),
      speed: fx.random(0.8, 1.1),
      sea: true,
    });
  }
  for (const shot of view.game.bullets) {
    if (shot.dead || shot.y < c.y - 30) continue;
    const off = Math.abs(shot.x - c.x), next = Math.abs(shot.x + shot.vx * 0.05 - c.x);
    const side = off >= c.width / 2 && next < c.width / 2,
      lid = Math.abs(shot.x - c.x) < c.width / 2 && shot.y < c.y - 24 && shot.y + shot.vy * 0.05 >= c.y - 24;
    if ((side || lid) && fx.random() < 0.5) fx.play(STEAM, view.px(shot.x), view.px(shot.y), { tag: [0, 2], speed: 2.4, vy: -12, flags: LIT });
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
  const telling = live && s.told.includes('t'), turn = TAP.dir(s.aim, telling ? 'tell' : 'dir'), a = ((turn % 16) / 16) * TAU;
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
    const turn = TAP.dir(s.aim), [mx, my] = TAP.point('muzzle', turn), a = ((turn % 16) / 16) * TAU;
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
  if (open > 0) {
    if (fx.random() < dt * (5 + rage * 40))
      fx.particle(
        x + tx + fx.random(-6, 6),
        y + ty + fx.random(-6, 6),
        fx.random(-14, 22),
        fx.random(-50, -16) * (1 + rage),
        fx.random(0.4, 0.8),
        GOLD,
        { drag: 1.2 },
      );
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
  const { fx } = view,
    at = (name, f) => {
      const [px, py] = HULL.point(name, f);
      return [x + px, y + py];
    };
  s.phase++;
  s.turned = b.age;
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
    blast(view, ...at('smoke_1', 1), 1);
    debris(view, ...at('smoke_1', 1), 7, 110);
    fx.after(0.14, v => {
      const [tx, ty] = HULL.point('torch');
      blast(v, s.x + tx, s.y + ty, 0);
      v.fx.burst(s.x + tx, s.y + ty, 16, 150, 0.5, FIRE, { drag: 2 });
    });
  } else {
    const [sx, sy] = at('stack_3', 0);
    blast(view, sx, sy, 1);
    debris(view, sx, sy, 8, 120);
    fx.burst(sx, sy, 14, 70, 0.9, SMOKE, { drag: 1.4 });
    fx.after(0.12, v => {
      const [px, py] = HULL.point('smoke_3', 2);
      blast(v, s.x + px, s.y + py, 1);
    });
    fx.after(0.26, v => {
      const [px, py] = HULL.point('smoke_4', 2);
      blast(v, s.x + px, s.y + py, 0);
      v.fx.burst(s.x + px, s.y + py, 18, 120, 0.6, GOLD, { drag: 2, fall: 120 });
      v.light.flash(s.x + px, s.y + py, 120, MOLTEN, 0.5, 1.2);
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
    view.sky?.pass(hull, state, b, hx, hy, low, LIT);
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
        fx.play(STEAM, hx + tx + fx.random(-7, 7), hy + ty + fx.random(-7, 7), {
          tag: 'rise',
          vx: fx.random(4, 12),
          vy: fx.random(-20, -8),
          speed: fx.random(0.7, 1.1),
          flags: LIT,
        });
    }
  }
}

function hull(s, b, view, x, y, frame, lift, flash) {
  const { air } = view;
  flanks(s, b, view, x, y, frame, lift, flash);
  stands(view, HULL, frame, x, y, lift);
  view.sky?.pass(HULL, frame, b, x, y, lift, LIT);
  put(air, HULL, frame, x, y, flash);
}

function bank(view) {
  const { fx, low, dt } = view, [thick] = BANK.tag('thick'), [torn] = BANK.tag('torn'), [rags] = BANK.tag('rags');
  if (Math.abs(view.time - hissed) > 0.5) vapours.length = 0;
  hissed = view.time;
  for (let i = vapours.length - 1; i >= 0; i--) {
    const v = vapours[i], k = (v.age += dt) / v.life;
    if (k >= 1) {
      vapours.splice(i, 1);
      continue;
    }
    v.vx *= 1 - Math.min(1, 1.3 * dt);
    v.x += view.drift + v.vx * dt;
    v.y += view.slide;
    low.sprite(BANK, (v.age < 0.1 || k > 0.74 ? rags : v.age < 0.22 || k > 0.46 ? torn : thick) + v.kind, Math.round(v.x), Math.round(v.y), LIT);
  }
  return fx;
}

function pour(view, t) {
  const { air, low, light, sea, dt } = view, [x, y] = STRIKES, cut = POUR.frames[view.reduced ? 0 : POUR.at(t, 'pour')];
  const head = clamp((t - 0.35) / 0.4), tail = clamp((t - BOSS_WARNING_LEAD) / 0.4), fx = bank(view);
  if (head <= 0 || tail >= 1) return;
  air.frame(POUR, crop(cut, 0, Math.round(tail * POUR.h), POUR.w, Math.round((head - tail) * POUR.h)), x, y);
  if (head < 1) return;
  light.add(x, y, 84, MOLTEN, tail > 0 ? 0.6 * (1 - tail) : 0.5 + 0.1 * Math.sin(t * 23));
  if (view.reduced) {
    for (const [dx, dy, kind] of LYING) low.sprite(BANK, BANK.tag('thick')[0] + kind, x + dx, y + dy, LIT);
    return;
  }
  sea.splat(x, y, 7, 5, { up: 2.4 * dt, foam: 7 * dt, air: 15 * dt });
  if (fx.random() < dt * 11) {
    const side = vapours.length % 2 ? 1 : -1;
    vapours.push({ x: x + side * fx.random(2, 9), y: y + fx.random(-3, 4), vx: side * fx.random(16, 46), age: 0, life: fx.random(2, 3), kind: Math.floor(fx.random(3)) });
  }
  if (fx.random() < dt * 12) fx.particle(x + fx.random(-3, 3), y, fx.random(-44, 44), fx.random(-70, -14), fx.random(0.2, 0.45), GOLD, { fall: 170, sea: true });
}

actor('herald:2', (t, view) => {
  heralded = view.time;
  pour(view, t);
});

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
  if (b.age < 3.6 && Math.abs(view.time - b.age - heralded) < 0.5) pour(view, BOSS_WARNING_LEAD + b.age);
  hull(s, b, view, x, y, frame, lift, flare(b));
  furnace(s, b, view, x, y, frame);
  crowns(s, b, view, x, y);
  tap(s, b, view, x, y, true);
  vessels(s, b, view, x, y, frame);
  const set = frame + 1;
  air.whole(LAMPS, LAMPS.at(view.time, 'idle_' + set), x, y);
  if (/[lr]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_crown_' + set), x, y);
  if (/[tf]/.test(s.told)) air.whole(LAMPS, LAMPS.at(b.age, 'warn_tap_' + set), x, y);
  view.mounts.set(b.id, { x, y });
  s.x = x;
  s.y = y;
  s.reactor = b.reactor;
});

function cloud(view, x, y, count, wide, tall, life) {
  const { fx } = view, puffs = [];
  for (let i = 0; i < count; i++) {
    const a = ((i + fx.random(0.8)) / count) * TAU, far = fx.random(0.8, 1.3);
    puffs.push({
      x: Math.cos(a) * wide * far,
      y: Math.sin(a) * tall * far,
      at: fx.random(0, life * 0.3),
      vx: Math.cos(a) * 5 + fx.random(2, 7),
      vy: Math.sin(a) * 4 - fx.random(2, 8),
      kind: Math.floor(fx.random(4)),
      last: life * fx.random(0.6, 1),
    });
  }
  puffs.sort((a, b) => a.y - b.y);
  fx.wreck({
    x,
    y,
    sea: true,
    draw(w, v) {
      const [wall] = STEAM.tag('wall'), [rag] = STEAM.tag('rag'), [drift] = STEAM.tag('drift');
      for (const p of puffs) {
        const t = w.age - p.at;
        if (t < 0 || t > p.last) continue;
        const k = t / p.last, cell = t < 0.24 ? drift + 1 + Math.floor(t / 0.08) : k > 0.72 ? rag + (p.kind % 3) : wall + p.kind;
        v.low.sprite(STEAM, cell, Math.round(w.x + p.x + p.vx * t), Math.round(w.y + p.y + p.vy * t), LIT);
      }
      return w.age < life;
    },
  });
}

function hearth(view, x, y) {
  const FALL = 0.5, HOT = 0.9, STEP = 0.34, SINK = 1.5, [first, last] = SPILL.tag('cool'), [lx, ly] = SPILL.point('lip');
  view.fx.wreck({
    x,
    y,
    draw(w, v) {
      const { fx, sea, light } = v, r = (a, b) => fx.random(a, b), k = Math.min(1, w.age / FALL), since = w.age - FALL - HOT,
        cell = since < 0 ? SPILL.at(w.age, 'full') : Math.min(last, first + Math.floor(since / STEP)),
        heat = since < 0 ? 1 : clamp(1 - since / (STEP * (last - first)));
      if (k < 1) {
        w.x += ((LIFT * 0.62) / FALL) * v.dt;
        w.y += (LIFT / FALL) * v.dt;
        const px = Math.round(w.x), py = Math.round(w.y), lift = Math.round(LIFT * (1 - k));
        if (v.sector.sea) sea.shadow(SPILL, cell, px, py, lift);
        put(lift > 9 ? v.air : v.low, SPILL, cell, px, py);
        light.add(px, py + lift, 120, MOLTEN, 0.8);
        return true;
      }
      const px = Math.round(w.x), py = Math.round(w.y), afloat = wet(v, px, py);
      if (!w.sea) {
        w.sea = true;
        quench(v, px, py, 1);
        if (afloat) fx.after(0, (q, sx, sy) => cloud(q, sx, sy, 14, 30, 26, 2.4), px, py);
      }
      light.add(px, py, 150, MOLTEN, 0.85 * heat + 0.1 * (cell < last), 0.8);
      if (heat > 0 && fx.random() < v.dt * 16 * heat)
        fx.particle(px + r(-12, 12), py + r(-16, 16), r(-30, 30), r(-90, -30), r(0.3, 0.6), GOLD, { fall: 200, sea: true });
      if (!afloat) {
        put(v.low, SPILL, cell, px, py);
        if (heat > 0 && fx.random() < v.dt * 5) smoulder(v, px + r(-10, 10), py + r(-14, 10), false, true);
        return py < 520;
      }
      const gone = (since - STEP * (last - first - 2)) / SINK;
      if (gone >= 1) return false;
      if (gone > 0) plunge(v, SPILL, cell, px, py, gone, MURK);
      else sea.vessel(SPILL, cell, px, py, { wake: 0, reach: 0.4 });
      if (fx.random() < v.dt * (4 + 14 * heat + (gone > 0 ? 8 : 0)))
        fx.play(STEAM, px + (heat > 0.5 ? lx + r(-3, 5) : r(-14, 14)), py + (heat > 0.5 ? ly + r(-2, 5) : r(-18, 18)), {
          tag: 'rise',
          sea: true,
          vx: r(4, 12),
          vy: r(-20, -8),
          speed: r(0.8, 1.2),
          flags: LIT,
          layer: 'low',
        });
      return true;
    },
  });
}

function tumble(p, v) {
  const { sea, fx } = v, r = (a, b) => fx.random(a, b), sprite = p.sprite, [mx, my] = sprite.point('mass'),
    k = Math.min(1, p.age / p.fall);
  if (k < 1) {
    p.x += p.vx * v.dt;
    p.y += p.vy * v.dt;
    const px = Math.round(p.x), py = Math.round(p.y), lift = Math.round(LIFT * (1 - k * k));
    if (v.sector.sea) sea.shadow(sprite, 0, px, py, lift);
    dropping(v, sprite, px, py, lift);
    v.light.add(px + mx, py + my + lift, 70, GOLDEN, 0.4);
    if (r(0, 1) < v.dt * 12) smoulder(v, px + mx + r(-6, 6), py + my + r(-6, 6), r(0, 1) < 0.4);
    if (r(0, 1) < v.dt * 10) fx.particle(px + mx + r(-8, 8), py + my + r(-8, 8), r(-20, 20), r(10, 60), r(0.3, 0.6), GOLD, { fall: 140 });
    return true;
  }
  const px = Math.round(p.x), py = Math.round(p.y), afloat = wet(v, px + mx, py + my), since = p.age - p.fall;
  if (!p.sea) {
    p.sea = true;
    quench(v, px + mx, py + my, 1);
    if (afloat) for (let i = 0; i < 2; i++) fx.after(0.06 + i * 0.1, (q, sx, sy) => quench(q, sx + r(-18, 18), sy + r(-12, 12), 0), px + mx, py + my);
  }
  const flicker = 0.3 + 0.12 * Math.sin(p.age * 17 + mx);
  if (!afloat) {
    v.low.sprite(sprite, 0, px, py, LIT);
    v.low.frame(sprite, sprite.glow[0], px, py, 0, WHITE, 0, 255 * clamp(1.4 - since * 0.25, 0.35, 1));
    v.light.add(px + mx, py + my, 60, '#ff8a3c', flicker);
    if (r(0, 1) < v.dt * 5) smoulder(v, px + mx + r(-10, 10), py + my + r(-8, 4), r(0, 1) < 0.4, true);
    return py < 520;
  }
  if (since < p.burn) {
    sea.vessel(sprite, 0, px, py, { wake: 0, reach: 0.4 });
    v.light.add(px + mx, py + my, 70, '#ff9a48', flicker + 0.15);
    if (r(0, 1) < v.dt * 9)
      fx.play(STEAM, px + mx + r(-16, 16), py + my + r(-12, 12), {
        tag: 'rise',
        sea: true,
        vx: r(4, 12),
        vy: r(-20, -8),
        speed: r(0.8, 1.2),
        flags: LIT,
        layer: 'low',
      });
    if (r(0, 1) < v.dt * 4) smoulder(v, px + mx + r(-8, 8), py + my + r(-8, 4), false, true);
    return true;
  }
  const gone = (since - p.burn) / p.sink;
  if (gone >= 1) return false;
  plunge(v, sprite, 0, px, py, gone, MURK);
  v.light.add(px + mx, py + my, 60, '#ff9a48', flicker * (1 - gone));
  if (r(0, 1) < v.dt * 12)
    fx.play(STEAM, px + mx + r(-16, 16), py + my + r(-10, 10), {
      tag: 'rise',
      sea: true,
      vx: r(4, 12),
      vy: r(-20, -8),
      speed: r(0.8, 1.2),
      flags: LIT,
      layer: 'low',
    });
  return true;
}

effect('bossDown', (e, view) => {
  if (e.value !== 2 || !ship) return;
  const s = ship, { fx } = view, still = { age: 99, phase: 3, flash: 0, fireAt: 0, guard: false, reactor: s.reactor }, HOLD = 1.5;
  const parts = BREAKUP.map(p => ({ ...p, x: s.x + p.dx, y: s.y + p.dy, age: 0 }));
  ship = null;
  s.told = s.fired = '';
  s.lit = true;
  fx.wreck({
    x: s.x,
    y: s.y,
    draw(w, v) {
      if (w.age < HOLD) {
        const k = w.age / HOLD, x = s.x + (Math.sin(w.age * 67) > 0.3 ? 1 : 0), y = s.y + Math.round(k * 6),
          lift = Math.round(LIFT - k * 8);
        still.failed = w.age > 0.8 ? 2 : w.age > 0.3 ? 1 : 0;
        hull(s, still, v, x, y, 2, lift, 0);
        furnace(s, still, v, x, y, 2, k * k);
        crowns(s, still, v, x, y);
        tap(s, still, v, x, y, false);
        for (const pot of s.pots) if (pot.state === 'home') [pot.x, pot.y] = seat(s, x, y, pot.side);
        vessels(s, still, v, x, y, 2);
        for (const [name, f] of [['smoke_4', 2], ['throat', 2]])
          if (v.fx.random() < v.dt * 26 * k) {
            const [px, py] = HULL.point(name, f);
            v.fx.particle(x + px, y + py, v.fx.random(-90, 90), v.fx.random(-120, 20), v.fx.random(0.4, 0.8), GOLD, { fall: 180, drag: 0.8 });
          }
        for (const p of parts) {
          p.x = x + p.dx;
          p.y = y + p.dy;
        }
        return true;
      }
      if (!w.broke) {
        w.broke = true;
        const [tx, ty] = HULL.point('throat'), x = parts[0].x - parts[0].dx, y = parts[0].y - parts[0].dy;
        v.light.flash(x, y, 300, WHITE_HOT, 0.8, 2);
        v.fx.burst(x + tx, y + ty, 60, 230, 1.1, GOLD, { drag: 1.2, fall: 170 });
        v.fx.burst(x + tx, y + ty, 24, 150, 0.8, FIRE, { drag: 1.6, fall: 90 });
        v.fx.after(0, hearth, x + tx, y + ty + 8);
        for (const pot of s.pots)
          if (pot.state !== 'gone')
            v.fx.after(0, (q, px, py) => drop(q, POT, POT.at(0, 'hurt'), px, py, pot.side * 34, 6, pot.state === 'home' ? LIFT : HANG), pot.x, pot.y);
        for (const side of SIDES) {
          const [cx, cy] = HULL.point(side < 0 ? 'crown_l' : 'crown_r');
          v.fx.play(CROWN, x + cx, y + cy, {
            tag: 'spin',
            vx: side * 60,
            vy: v.fx.random(-10, 50),
            drag: 1,
            life: v.fx.random(0.6, 0.9),
            speed: 3,
            flags: LIT,
            then: (q, px, py) => splash(q, px, py, 0),
          });
        }
      }
      let left = false;
      for (const p of parts) {
        p.age = w.age - HOLD;
        if (falling(p, v, tumble)) left = true;
      }
      return left;
    },
  });
});
