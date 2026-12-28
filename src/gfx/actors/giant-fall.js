import { art } from '../core/atlas.js';
import { LIT, WHITE, crop, rgba } from '../core/batch.js';
import { clamp } from '../core/math.js';
import { actor, death, effect } from '../registry.js';
import { CREW, HIGH, airframe, bank, droop, look, rig, seat, shade } from './giant.js';
import { blast, debris, embers, flotsam, smoulder, splash, wet } from '../fx/combat.js';
import { WRECK } from '../../sim/giant.js';

const FORE = art('enemies/giant_fore'), AFT = art('enemies/giant_aft'), ADRIFT = art('enemies/giant_panel_loose'), LOOSE = art('enemies/giant_engine_loose');
const COLUMN = art('fx/splash_large'), FLAME = art('enemies/mini_fire');
const LOW = 8, STAGGERS = 0.5, RIPS = [[0.15, 5, 0], [0.55, 2, 3]], SNAPS = 0.4, TIP = 96, CHORD = -22, WALL = 7, STEP = 12, CREST = 15;
const HATCHES = [[0, -43], [-3, -17], [2, -16], [-2, 38], [3, 22]], LEAVES = 0.3, JUMPS = 0.75;
const LEVEL = 4, MOST = 4, DRIFTS = 3, PARTS = 3.2;
const FIRES = [[-22, -24, 0], [20, -20, 0], [-4, -40, 0], [3, 30, 1], [-14, 58, 1], [-40, -18, 0]];
const NOSE_DOWN = 0.55, DIPS = 0.45, SETTLES = 0.12, NOSE = 34, REARS = 0.18, STANDS = 0.38, SLIDES = 0.72, UNDER = 0.97, STAYS = 2.6, SINKS = 1.3, HEAVE = 26, SUNK = rgba(70, 104, 124);
const RAFTS = [[0.1, -18, 4, -7], [0.5, 16, 26, 8], [1.0, -6, 52, -4]];

const told = new WeakMap();
function cue(e, name) {
  let done = told.get(e);
  if (!done) told.set(e, (done = new Set()));
  if (done.has(name)) return false;
  done.add(name);
  return true;
}

function rip(view, e, slot, frame, x, y, lift) {
  const part = e.parts[slot], [px, py] = seat(frame, x, y, part), way = Math.sign(part.ox);
  look(e).torn.add(slot);
  blast(view, px, py, 0);
  view.fx.wreck({
    x: px,
    y: py,
    vx: way * view.fx.random(12, 30),
    vy: view.fx.random(24, 44),
    draw(w, v) {
      const drop = Math.min(1, w.age / 1.05);
      w.x += w.vx * v.dt;
      w.y += (w.vy += 70 * v.dt) * v.dt;
      const ex = Math.round(w.x), ey = Math.round(w.y), turn = LOOSE.at(w.age, 'tumble');
      v.sea.shadow(LOOSE, turn, ex, ey, Math.round(lift * (1 - drop)));
      v.low.sprite(LOOSE, turn, ex, ey, LIT);
      if (v.fx.random() < v.dt * 12) smoulder(v, ex, ey - 2);
      if (drop < 1) return true;
      if (wet(v, ex, ey)) {
        splash(v, ex, ey, 1);
        flotsam(v, ex, ey, 1, 5);
      } else blast(v, ex, ey, 0, true);
      return false;
    },
  });
}

function jump(view, x, y, n) {
  const way = n & 1 ? 1 : -1;
  view.fx.wreck({
    x,
    y,
    draw(w, v) {
      w.x += way * 26 * v.dt;
      w.y += (14 + w.age * 60) * v.dt;
      const mx = Math.round(w.x), my = Math.round(w.y);
      if (w.age < 0.7) {
        v.low.sprite(CREW, CREW.at(w.age + n * 0.1, 'fall'), mx, my, LIT);
        return true;
      }
      if (wet(v, mx, my)) splash(v, mx, my, 0);
      return false;
    },
  });
}

function adrift(view, way, x, y, folds) {
  const [first] = ADRIFT.tag(way < 0 ? 'left' : 'right'), mid = x + way * 76, tail = y + CHORD;
  if (!wet(view, mid, tail)) {
    blast(view, mid, tail, 1, true);
    debris(view, mid, tail, 10, 130, 'oxblood');
    return;
  }
  view.fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      const sunk = (w.age - STAYS) / SINKS, px = Math.round(w.x), py = Math.round(w.y);
      if (sunk >= 1) return false;
      v.sea.vessel(ADRIFT, first + (folds ? Math.min(2, Math.floor(w.age / 0.2)) : 0), px, py, { wash: 0.8, wake: 0, reach: 0.4, sunk: Math.max(0, sunk) });
      if (v.fx.random() < v.dt * 7) v.sea.splat(px + way * v.fx.random(54, 96), py + CHORD + v.fx.random(-8, 8), 5, 4, { foam: 0.6, air: 0.5, up: 0.05 });
      if (sunk < 0 && v.fx.random() < v.dt * 4) smoulder(v, px + way * 58, py + CHORD - 4, true, true);
      return true;
    },
  });
}

function aloft(view, e, x, y, t, k) {
  const { fx, dt } = view, way = e.roll, frame = bank(e.lean), { off } = look(e), layer = e.step ? view.low : view.air;
  const lift = Math.round(e.step ? LOW * (1 - k) : HIGH - (HIGH - LOW) * k), px = x + (!e.step && t < STAGGERS ? Math.round(Math.sin(t * 40) * 1.4) : 0);
  shade(view, e, frame, px, y, lift, 255);
  airframe(view, layer, e, frame, px, y);
  rig(view, layer, e, frame, px, y, null);
  if (fx.random() < dt * 14) smoulder(view, px + fx.random(-60, 60), y + fx.random(-34, 20));
  HATCHES.forEach(([hx, hy], n) => {
    const out = (e.step ? WRECK[0][1] + t : t) - LEAVES - n * 0.14;
    if (out > JUMPS && cue(e, 'jump' + n)) jump(view, px + hx, y + hy, n);
    else if (out > 0 && out <= JUMPS) layer.sprite(CREW, CREW.at(view.time + n * 0.2, 'wave'), px + hx, y + hy, LIT);
  });
  if (!e.step) {
    RIPS.forEach(([at, low, high], n) => {
      const slot = way > 0 ? low : 5 - low, other = way > 0 ? high : 5 - high;
      if (t >= at && cue(e, 'rip' + n)) rip(view, e, n ? other : slot, frame, px, y, lift);
    });
    return;
  }
  const tipX = px + way * TIP, tipY = y + CHORD + droop(frame, way * TIP * 2), bites = wet(view, tipX, tipY);
  if (cue(e, 'bite')) {
    view.camera.kick(way, 1, 3);
    for (let i = 0; i < WALL && bites; i++) {
      const wx = tipX - way * i * STEP;
      const wy = y + CHORD + droop(frame, (wx - px) * 2) + 5;
      fx.play(COLUMN, wx, wy, { layer: 'low', sea: true, delay: i * 0.07, speed: fx.random(0.6, 0.72) });
      if (i % 2) fx.play(COLUMN, wx + way * 5, wy - CREST, { layer: 'low', sea: true, delay: 0.1 + i * 0.07, speed: fx.random(0.56, 0.66) });
      view.sea.splat(wx, wy, 9, 7, { up: 0.5, foam: 1, air: 0.5 });
    }
    if (bites) fx.ring(tipX, tipY, { from: 10, to: 76, life: 1.1, foam: 0.7, up: 0.25, width: 5 });
    else {
      blast(view, tipX, tipY, 1, true);
      debris(view, tipX, tipY, 8, 120, 'oxblood');
    }
  }
  if (bites && fx.random() < dt * 26) splash(view, px + way * fx.random(50, 98), y + CHORD + fx.random(-6, 12), +(fx.random() < 0.3));
  if (t >= SNAPS && cue(e, 'snap')) {
    off[+(way > 0)] = true;
    view.camera.kick(-way, 0, 2);
    debris(view, px + way * 52, y + CHORD, 5, 100, 'oxblood');
    adrift(view, way, px, y + droop(frame, way * 104), true);
  }
}

function founder(view, sprite, index, x, y, under, wide = Infinity) {
  const f = sprite.frames[index], { sea, fx, dt } = view, span = Math.min(f ? f.w : 0, wide);
  if (!f || f.page < 0) return;
  const cut = Math.round(f.h * under), rest = crop(f, 0, f.oy + cut, sprite.w, sprite.h), top = y - sprite.py + f.oy + cut;
  if (under < 0.85) sea.under.frame(sprite, f, x + 2, y + 4 + Math.round(under * 6), 0, SUNK);
  if (!rest) return;
  sea.surface.frame(sprite, rest, x, y, 0, WHITE);
  sea.splat(x + fx.random(-span * 0.3, span * 0.3), top + fx.random(-2, 3), span * 0.22, 4, { foam: 12 * dt, air: 9 * dt, up: 0.6 * dt });
}

function raft(view, x, y, drift) {
  view.fx.wreck({
    x,
    y,
    sea: true,
    stays: true,
    draw(w, v) {
      w.x += drift * v.dt * Math.max(0, 1 - w.age / 5);
      const px = Math.round(w.x), py = Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y;
      v.sea.surface.sprite(CREW, CREW.at(w.age + drift, 'raft'), px, py, 0);
      return true;
    },
  });
}

function afloat(view, e, x, y, t, k) {
  const { fx, dt, sea, time, low, light } = view, way = e.roll, { off } = look(e), since = t + (e.step > 2 ? WRECK[2][1] : 0) + (e.step > 3 ? WRECK[3][1] : 0);
  const turn = clamp(since / PARTS, 0, 1), apart = Math.round(turn * 7), drift = Math.round(turn * DRIFTS), sinking = e.step === 4;
  const fore = LEVEL + Math.round(way * turn * MOST), aft = LEVEL - Math.round(way * turn * (MOST - 1)), fx0 = x - way * drift, ax = x + way * drift, fy = y - apart, ay = y + apart;
  if (cue(e, 'break')) {
    const high = +(way < 0);
    if (!off[high]) {
      off[high] = true;
      adrift(view, -way, x, y, false);
    }
    view.camera.kick(0, 1, 5);
    for (const [dx, wait] of [[-9, 0], [10, 0.06], [0, 0.14]]) fx.play(COLUMN, x + dx, y + 20, { layer: 'low', sea: true, delay: wait, speed: fx.random(0.7, 0.85) });
    embers(view, x, y + 14, 8, 16);
  }
  for (const [at, dx, dy, push] of RAFTS) if (since >= WRECK[2][1] + at && cue(e, 'raft' + at)) raft(view, x + dx - way * 30, y + dy, push - way * 5);
  const dips = e.step === 3 ? DIPS * clamp((k - SETTLES) / (1 - SETTLES), 0, 1) : 0, noseDown = sinking ? DIPS + (1 - DIPS) * Math.min(1, k / NOSE_DOWN) : dips;
  const heave = sinking ? clamp((k - REARS) / (STANDS - REARS), 0, 1) : 0;
  if (!noseDown) sea.vessel(FORE, fore, fx0, fy, { wash: 0.8, wake: 0, reach: 0.3 });
  else if (noseDown < 1) founder(view, FORE, fore, fx0, fy + Math.round(noseDown * 6), noseDown, noseDown < DIPS ? NOSE : Infinity);
  if (!sinking || k < REARS) sea.vessel(AFT, aft, ax, ay, { wash: 0.8, wake: 0, reach: 0.3 });
  else if (k < UNDER) {
    const [rear] = AFT.tag('rear'), frame = k < STANDS ? rear + Math.min(1, Math.floor(((k - REARS) / (STANDS - REARS)) * 2)) : AFT.at(time, 'up');
    founder(view, AFT, frame, ax, ay - Math.round(HEAVE * heave), k < SLIDES ? (k < STANDS ? 0.08 : 0.16) : 0.16 + (0.84 * (k - SLIDES)) / (UNDER - SLIDES));
  }
  FIRES.forEach(([dx, dy, half], n) => {
    const burns = half ? !sinking || k < REARS : noseDown < 0.25 + (dy + 60) / 160;
    if (!burns || since < 0.15 * n) return;
    const bx = (half ? ax : fx0) + dx, by = (half ? ay : fy) + dy;
    low.whole(FLAME, FLAME.at(time + n * 0.23, n & 1 ? 'lick' : 'flame'), bx, by);
    light.add(bx, by - 2, 16, '#ff8a3c', 0.3);
    if (fx.random() < dt * 2.5) smoulder(view, bx, by - 6, fx.random() < 0.6, true);
  });
  if (fx.random() < dt * 9) sea.splat(x + fx.random(-44, 44), y + fx.random(-40, 60), 6, 5, { foam: 0.5, air: 0.5, up: 0.06 });
  if (fx.random() < dt * 5) sea.splat(x + fx.random(-30, 30), y + fx.random(-20, 50), 9, 8, { oil: 0.3 });
  if (sinking && k > SLIDES && cue(e, 'cap')) {
    fx.wreck({ x: ax + 8, y: ay + 50 - HEAVE, sea: true, stays: true, draw: (w, v) => (v.sea.surface.sprite(CREW, CREW.at(w.age, 'cap'), Math.round(w.x), Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y, 0), true) });
    for (let i = 0; i < 9; i++) fx.after(i * 0.16, (v, bx, by) => v.sea.splat(bx + v.fx.random(-9, 9), by + v.fx.random(-7, 7), 9 - i * 0.6, 7 - i * 0.5, { foam: 0.5, air: 0.9, up: 0.12 }), ax, ay + 58 - HEAVE);
  }
}

actor('giantWreck', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), t = e.age - e.since, k = t / WRECK[e.step][1];
  if (e.step < 2) aloft(view, e, x, y, t, k);
  else afloat(view, e, x, y, t, k);
});

death('giant', (e, view, x, y) => {
  view.camera.kick(0, -1, 4);
  for (const [delay, dx, dy, size] of [[0, 0, -10, 1], [0.3, -48, -24, 0], [0.6, 40, -26, 1], [1, 4, 30, 1]]) view.fx.after(delay, v => blast(v, x + dx, y + dy, size));
});
effect('giantFall', (e, view, x, y) => {
  if (e.value === 'break') {
    splash(view, x, y + 16, 2);
    view.fx.ring(x, y + 10, { from: 20, to: 135, life: 1.5, foam: 0.7, up: 0.3, width: 6 });
  } else if (e.value === 'sink') flotsam(view, x, y, 5, 40);
});
