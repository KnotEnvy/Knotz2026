import { art } from '../../core/atlas.js';
import { rgba } from '../../core/batch.js';
import { effect } from '../../registry.js';
import { blast, smoulder, splash } from '../../fx/combat.js';
import { CYAN, FOAM, SPARK } from '../../fx/effects.js';
import { lightningAt } from '../../../timeline.js';
import { ARC, COLD, EARTHS, FIRES, FLAME, FOOTING, HEART, HEART_AT, PARTS, SHADE, STEAM, STORM, STORM_GLOW } from './leviathan.js';

const ROLLS = [0, 1, 2, 3].map(n => art('bosses/leviathan_sink_' + n));
const PLUNGE = art('bosses/leviathan_plunge'), ADRIFT = art('bosses/leviathan_adrift');
const EACH = 16, PIVOT = 880, CRACK = 0.6, ROLL = 5.6, HOLD = 1, SLIDE = 290, AFLOAT = 2.2;
const DRIFT = [
  [-108, 8, 'baulk'], [-84, 46, 'float'], [-44, 62, 'hatch'], [-4, 76, 'boat'],
  [46, 58, 'drums'], [90, 40, 'baulk'], [112, 4, 'spar'], [-118, 52, 'drums'], [22, 98, 'hatch'],
];
const SWELLS = [[0, 22, 236, 2.8, 0.6, 9], [0.7, 12, 150, 2.2, 0.35, 6]];

function overload(view, x, hy, k) {
  const { sea, light, fx } = view, n = Math.floor(view.time * 24) % 8;
  sea.under.sprite(STORM_GLOW, 2, x, hy);
  sea.vessel(HEART, HEART.at(view.time * 2, 'open'), x, hy, { wake: 0, wash: 0.3, reach: 0.5 });
  sea.glow.frame(ARC, ARC.glow[n], x, hy);
  light.add(x, hy, 90 + 110 * k, STORM, 0.8 + k);
  if (fx.random() < view.dt * 30) fx.burst(x + EARTHS[n % 4][0], hy + EARTHS[n % 4][1], 4, 90, 0.3, SPARK);
}

function crack(view, x, hy) {
  const { fx, light } = view;
  blast(view, x, hy, 2);
  blast(view, x - 62, hy + 6, 1);
  blast(view, x + 62, hy - 4, 1);
  splash(view, x, hy, 2);
  light.flash(x, hy, 260, STORM, 1.1, 2);
  fx.ring(x, hy, { from: 14, to: 170, life: 1.6, foam: 0.8, up: 0.3, width: 6 });
  fx.burst(x, hy, 46, 300, 1, CYAN, { drag: 1.3 });
}

function release(view, x, hy, g) {
  const { sea, light, fx } = view;
  sea.under.sprite(STORM_GLOW, 0, x, hy + Math.round(g * 12), 0, rgba(255, 255, 255, 255 * (1 - g)));
  light.add(x, hy, 100 + 150 * g, STORM, 0.7 * (1 - g) * (Math.floor(view.time * 17) % 3 ? 1 : 0.5));
  if (fx.random() > view.dt * 10 * (1 - g)) return;
  const a = fx.random(6.28), r = 30 + 150 * g, ax = x + Math.cos(a) * r, ay = hy + Math.sin(a) * r * 0.8;
  light.flash(ax, ay, 30, STORM, 0.15, 0.5);
  fx.burst(ax, ay, 3, 60, 0.25, CYAN);
}

function afterpart(view, x, ahead, t) {
  const { sea, fx } = view, broke = t >= CRACK, k = Math.max(0, Math.min(1, (t - CRACK - 0.1) / 2.8)), front = broke ? 420 + 330 * k * k * (3 - 2 * k) : -99;
  const apart = Math.min(1, Math.max(0, t - CRACK) / 1.6), astern = Math.round(38 * apart * (2 - apart)), at = s => ahead(s) + astern;
  for (const part of PARTS) {
    const top = at(part.to), low = at(part.from);
    if ((broke && part.name === 'bow') || low < -4 || top > 454) continue;
    const frame = part.sprite.tag(part.name === 'cross' ? 'wreck' : broke && part.name === 'fore' ? 'torn' : 'intact')[0], y = at(part.anchor);
    if (front <= part.from) {
      sea.shadow(part.sprite, frame, x, y, SHADE);
      sea.vessel(part.sprite, frame, x, y, { wake: 0, reach: 0, wash: 0.8 });
      continue;
    }
    const cut = part.sprite.frames[frame], dry = Math.max(0, Math.min(cut.h, at(front) - top)), deep = Math.max(0, Math.min(1, (front - part.from) / 260));
    sea.under.frame(part.sprite, cut, x + 2, y + Math.round(deep * 10), 0, rgba(120, 150, 170, 255 * (1 - deep)));
    if (dry > 1) sea.surface.frame(part.sprite, { ...cut, h: dry }, x, y, 0, rgba(190, 180, 176));
  }
  if (!broke || k >= 1) return;
  const line = at(front), n = view.dt * 30, gap = at(736);
  if (apart < 1)
    for (let i = 0; i < 4; i++) sea.splat(x + fx.random(-96, 96), gap - fx.random(0, astern + 40), fx.random(5, 10), fx.random(3, 6), { foam: 0.8 * n, up: 0.3 * n, air: 0.8 * n });
  for (let i = 0; i < 5; i++)
    sea.splat(x + fx.random(-104, 104), line + fx.random(-3, 3), fx.random(4, 9), 3, { foam: 0.7 * n, up: 0.2 * n, air: 0.6 * n });
  if (line < 456 && fx.random() < view.dt * 40)
    fx.particle(x + fx.random(-100, 100), line, fx.random(-14, 14), fx.random(-50, -10), fx.random(0.3, 0.6), FOAM, { fall: 120, sea: true });
  FIRES[2].forEach(([dx, s], i) => {
    if (s > front + 4 && at(s) < 456) sea.glow.frame(FLAME, FLAME.glow[FLAME.at(view.time + i * 0.37, 'big')], x + dx, at(s));
  });
}

function forepart(view, state, x, at, t) {
  const { sea, fx } = view, u = (t - CRACK) / ROLL, y = at(PIVOT), n = view.dt * 30;
  if (u >= 1) return false;
  const since = t - CRACK, i = Math.min(ROLLS.length * EACH - 1, Math.floor(since < 4 ? since * 12 : 48 + (since - 4) * 10)), SINK = ROLLS[Math.floor(i / EACH)], frame = SINK.tag('roll')[0] + (i % EACH), cut = SINK.frames[frame];
  if (u < 0.5) sea.shadow(SINK, frame, x, y, SHADE);
  const bob = sea.vessel(SINK, frame, x, y, { wake: 0, reach: 0 });
  if (!view.reduced && lightningAt(view.time, 4)?.flash > 0.3) view.low.sprite(SINK, SINK.tag('flash')[0] + (i % EACH), x, y + bob.y);
  const left = x - SINK.px + cut.ox, top = y - SINK.py + cut.oy;
  state.spot = [left + cut.w / 2, top + cut.h / 2];
  for (let i = 0; i < 3; i++) {
    const side = fx.random() < 0.6;
    sea.splat(side ? left + cut.w + fx.random(-5, 2) : left + fx.random(cut.w), side ? top + fx.random(cut.h) : top + cut.h + fx.random(-3, 3), fx.random(3, 7), fx.random(3, 6), {
      foam: 0.6 * n,
      up: 0.15 * n,
      air: 0.7 * n,
    });
  }
  if (u > 0.2 && u < 0.8 && fx.random() < view.dt * 60)
    fx.particle(left + fx.random(cut.w * 0.5), top + fx.random(cut.h), fx.random(-34, -6), fx.random(10, 50), fx.random(0.3, 0.6), FOAM, { fall: 130, sea: true });
  if (u < 0.3 && fx.random() < view.dt * 8) smoulder(view, x + fx.random(-56, 56), at(HEART_AT + 8) + fx.random(-4, 4), false, true);
  if (u < 0.4 && fx.random() < view.dt * 3.5) blast(view, x + fx.random(-80, 80), at(fx.random(700, 860)), fx.random() < 0.3 ? 1 : 0);
  return true;
}

function wreckage(view, state, c) {
  const { sea } = view, [cx, cy] = (state.adrift ||= [...state.spot]);
  DRIFT.forEach(([dx, dy, tag], n) => {
    const since = c + AFLOAT - n * 0.22, far = Math.hypot(dx, dy / 0.86);
    if (since < 0) return;
    let lift = 0, out = Math.min(1, since / 3) * 4;
    SWELLS.forEach(([wait, from, to, life], swell) => {
      const k = Math.min(1, (c - 0.7 - wait) / life), past = from + (to - from) * (1 - (1 - k) ** 2) - far;
      if (k <= 0 || past < -8) return;
      const ride = Math.exp(-Math.max(0, past) / 36);
      lift += (past < 0 ? 1 + past / 8 : Math.cos(past / 8)) * ride * 3.6;
      out += (1 - ride) * 6;
      if (past >= 0 && !state['swell' + swell + n]) {
        state['swell' + swell + n] = true;
        if (!swell) splash(view, Math.round(cx + dx), Math.round(cy + dy) + 2, 0);
      }
    });
    const x = Math.round(cx + dx * (1 + out / far)), y = Math.round(cy + dy * (1 + out / far));
    if (!state['up' + n]) {
      state['up' + n] = true;
      splash(view, x, y, 0);
    }
    sea.vessel(ADRIFT, ADRIFT.tag(tag)[0], x, y - Math.round(lift), { wake: 0, wash: 0.6, reach: 0.7 });
  });
}

function closing(view, state, x, y, c) {
  const { sea, fx, light } = view, [cx, cy] = state.spot, n = view.dt * 30;
  if (c < 0.7) {
    const r = 30 * (1 - c / 0.7) + 6;
    sea.under.frame(ROLLS[3], ROLLS[3].frames[ROLLS[3].tag('roll')[1]], x + 2, y + 6 + Math.round(c * 14), 0, rgba(120, 150, 170, 255 * (1 - c / 0.7)));
    sea.splat(cx + fx.random(-6, 6), cy + fx.random(-5, 5), r, r * 0.8, { up: 0.5 * n, foam: 0.9 * n, air: n });
    return;
  }
  if (!state.closed) {
    state.closed = true;
    fx.play(PLUNGE, cx, cy + 10, { tag: 'wall', layer: 'low', sea: true });
    for (const [wait, from, to, life, foam, width] of SWELLS)
      fx.after(wait, (v, sx, sy) => v.fx.ring(sx, sy, { from, to, life, foam, up: 0.5 * foam, width }), cx, cy);
    sea.splat(cx, cy + 6, 96, 22, { up: 1, foam: 1, air: 1 });
    light.flash(cx, cy - 30, 250, COLD, 0.9, 1.3);
  }
  const after = c - 0.7, fall = Math.max(0, 1 - Math.abs(after - 0.9) / 0.5), boil = Math.max(0, 1 - after / 3.2) ** 2;
  for (let i = 0; i < 4 && after < 1.1; i++)
    sea.splat(cx + fx.random(-94, 94), cy + 12 + fx.random(-5, 8), fx.random(8, 16), fx.random(4, 8), { foam: 0.9 * n, up: 0.3 * n, air: 0.7 * n });
  for (let i = 0; i < 3 && fall > 0; i++) {
    const px = cx + fx.random(-100, 100), py = cy + fx.random(-4, 22);
    sea.splat(px, py, fx.random(4, 9), fx.random(3, 6), { foam: 0.8 * n * fall, up: 0.25 * n * fall, air: 0.6 * n * fall });
    if (fx.random() < fall * 0.5) fx.particle(px, py - fx.random(10, 50), fx.random(-8, 8), fx.random(30, 80), fx.random(0.25, 0.5), FOAM, { fall: 160, sea: true });
  }
  if (boil > 0.02) {
    sea.splat(cx + fx.random(-4, 4), cy + fx.random(-3, 3), 8 + 26 * boil, 6 + 18 * boil, { ring: 3, up: 0.3 * n * boil, foam: 0.5 * n * boil, air: 0.8 * n * boil });
    if (fx.random() < view.dt * 26 * boil) {
      const r = fx.random(5, 13) * (0.5 + 0.5 * boil);
      sea.splat(cx + fx.random(-56, 56) * (0.4 + 0.6 * boil), cy + fx.random(-22, 26), r, r * 0.8, { up: 0.6 * boil, foam: 0.6 * boil, air: 0.9 });
    }
  }
  if (fx.random() < view.dt * 10 * Math.max(0.06, 1 - after / 3)) {
    const r = fx.random(1.5, 4);
    sea.splat(cx + fx.random(-34, 30), cy + fx.random(-26, 30), r, r, { air: 0.9, up: 0.06, foam: 0.3 });
  }
  if (after < 3 && fx.random() < view.dt * 5) sea.splat(cx + fx.random(-46, 40), cy + fx.random(-30, 40), fx.random(6, 12), fx.random(5, 10), { oil: 0.6 });
}

effect('bossDown', (e, view, x, y) => {
  if (e.value !== 4) return;
  const state = { age: 0, way: STEAM, broke: false, closed: false, spot: [x, y] }, along = e.along / 2;
  const sink = v => {
    if (v.game.stage !== 4) return;
    const t = (state.age += v.dt), pan = Math.max(0, Math.min(1, (t - CRACK - HOLD) / 2.6)), shift = Math.round(SLIDE * pan * pan * (3 - 2 * pan));
    const sx = x - Math.round(26 * Math.min(1, t / 6)), at = s => y - Math.round(s - along) + shift, hy = at(HEART_AT);
    state.way *= Math.exp(-v.dt / 1.4);
    v.steer(state.way, 0);
    if (t < CRACK + HOLD) v.sea.deck(FOOTING, sx, at(0));
    afterpart(v, sx, at, t);
    if (t < CRACK) overload(v, sx, hy, t / CRACK);
    else {
      if (!state.broke) {
        state.broke = true;
        crack(v, sx, hy);
      }
      if (t < CRACK + 2.5) release(v, sx, hy, (t - CRACK) / 2.5);
      if (!forepart(v, state, sx, at, t)) closing(v, state, sx, at(PIVOT), t - CRACK - ROLL);
      if (t > CRACK + ROLL - AFLOAT) wreckage(v, state, t - CRACK - ROLL);
    }
    v.fx.after(0, sink);
  };
  view.light.flash(x, y - (HEART_AT - along), 210, STORM, 0.9, 1.8);
  view.fx.after(0, sink);
});
