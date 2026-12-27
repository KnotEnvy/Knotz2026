import { art } from '../../core/atlas.js';
import { LIT, color, crop } from '../../core/batch.js';
import { clamp, noise } from '../../core/math.js';
import { actor } from '../../registry.js';
import { blast, splash, wet } from '../../fx/combat.js';
import { FIRE, GOLD, SPARK } from '../../fx/effects.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { put } from '../common.js';
import { plunge } from './common.js';

const STEAM = art('bosses/aurelia_steam'), CURTAIN = art('bosses/aurelia_curtain');
const POUR = art('bosses/aurelia_pour'), BANK = art('bosses/aurelia_bank');
export const LIFT = 26, HANG = 13, MURK = [150, 170, 190], GOLDEN = '#ffb84a', MOLTEN = '#ffd060';
const HAZE = color('#e2e4ee'), FIRELIT = color('#f0d8b8');
const STRIKES = [112, 124], LYING = [[-24, 1, 0], [22, -1, 1], [-1, 5, 2]], vapours = [];

let heralded = -9, hissed = -9;

export const under = (x, y, lift) => [x + Math.round(lift * 0.62), y + lift];

export function rise({ fx }, x, y, slow, fast, rest) {
  const vx = fx.random(4, 12), vy = fx.random(-20, -8), speed = fx.random(slow, fast);
  fx.play(STEAM, x, y, { tag: 'rise', vx, vy, speed, sea: true, flags: LIT, layer: 'low', ...rest });
}

export function hiss(view, x, y, rate, reach = 6) {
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

export function quench(view, x, y, size) {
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
    rise(view, x + r(-12, 12) * (1 + size * 0.6), y + r(-9, 9) * (1 + size * 0.5), 0.7, 1.1, { delay: r(0, 0.35) });
}

export function drop(view, sprite, frame, x, y, vx, vy, lift) {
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
        v.sea.shadow(sprite, frame, px, py, Math.round(lift * (1 - k)));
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

export function breach(view, pot) {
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

export function spill(view, pot, b) {
  const { fx, sea, light, dt } = view, r = (a, c) => fx.random(a, c), [gx, gy] = under(pot.x, pot.y + 10, HANG);
  light.add(gx, gy, 120, MOLTEN, 0.9 + 0.15 * Math.sin(b.age * 23));
  light.add(gx, gy + 50, 120, GOLDEN, 0.25, 1.4);
  for (let i = 0; i < 2; i++) fx.particle(pot.x + r(-2, 2), pot.y + 10, r(-16, 16), r(40, 110), r(0.25, 0.5), GOLD, { fall: 220, drag: 0.4 });
  if (r(0, 1) < dt * 20) fx.particle(gx + r(-6, 6), gy, r(-70, 70), r(-90, -20), r(0.3, 0.6), FIRE, { fall: 200, drag: 0.8, sea: true });
  if (wet(view, gx, gy)) sea.splat(gx + r(-5, 5), gy + r(-3, 3), 9, 6, { up: 0.3 * dt * 20, foam: 0.5, air: 0.5 });
}

export function veil(b, view) {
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

function bank(view) {
  const { low, dt } = view, [thick] = BANK.tag('thick'), [torn] = BANK.tag('torn'), [rags] = BANK.tag('rags');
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
}

function pour(view, t) {
  const { air, low, light, sea, fx, dt } = view, [x, y] = STRIKES, cut = POUR.frames[view.reduced ? 0 : POUR.at(t, 'pour')];
  const head = clamp((t - 0.35) / 0.4), tail = clamp((t - BOSS_WARNING_LEAD) / 0.4);
  bank(view);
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
    vapours.push({
      x: x + side * fx.random(2, 9),
      y: y + fx.random(-3, 4),
      vx: side * fx.random(16, 46),
      age: 0,
      life: fx.random(2, 3),
      kind: Math.floor(fx.random(3)),
    });
  }
  if (fx.random() < dt * 12) fx.particle(x + fx.random(-3, 3), y, fx.random(-44, 44), fx.random(-70, -14), fx.random(0.2, 0.45), GOLD, { fall: 170, sea: true });
}

actor('herald:2', (t, view) => {
  heralded = view.time;
  pour(view, t);
});

export function runOut(b, view) {
  if (b.age < 3.6 && Math.abs(view.time - b.age - heralded) < 0.5) pour(view, BOSS_WARNING_LEAD + b.age);
}
