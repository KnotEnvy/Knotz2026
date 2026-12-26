import { art } from '../../core/atlas.js';
import { rgba, color } from '../../core/batch.js';
import { actor, effect } from '../../registry.js';
import { FOAM, SPARK, FIRE as EMBERS } from '../../fx/effects.js';
import { blast, smoulder, splash, debris, flotsam, slick } from '../../fx/combat.js';
import { lost } from '../common.js';
import { lightningAt } from '../../../timeline.js';

const STEAM = 60;
const KEEL = -11;
const HULL = art('bosses/leviathan');
const LIGHTS = art('bosses/leviathan_lights');
const PORTS = art('bosses/leviathan_ports');
const GATE = art('bosses/leviathan_gate');
const HEART = art('bosses/leviathan_heart');
const ARC = art('bosses/leviathan_arc');
const STORM_GLOW = art('bosses/leviathan_storm');
const WRECK = art('bosses/leviathan_wreck');
const RUIN = art('bosses/leviathan_ruin');
const FLAME = art('bosses/leviathan_fire');
const RADAR = art('bosses/leviathan_radar');

const STATE = ['intact', 'hurt', 'ruin'];
const HEART_AT = [0, -11];
const STEM = [131, -11];
const FUNNELS = [[-124, -41], [-104, -41]];
const LENSES = [[-19, 11], [19, 11]];
const TUBES = [[-48, 34], [48, 34]];
const QUAY = [-44, -32, -20, -8, 4, 16, 28, 40];
const EARTHS = [[-48, -16], [48, -16], [-51, 13], [51, 13]];
const FIRES = [
  [],
  [[-124, -43, 0], [-74, 18, 0], [-121, 0, 1], [46, -52, 0], [72, 12, 1]],
  [
    [-124, -43, 0], [-74, 18, 0], [-121, 0, 1], [46, -52, 0], [72, 12, 1], [-10, -52, 0], [-104, -43, 0], [104, -8, 0], [-100, 14, 1], [114, -24, 1],
    [90, 12, 0],
  ],
];
const WOUNDS = [
  [],
  [[40, -56, 2], [-124, -41, 1], [-72, 27, 2], [-121, 2, 1], [72, 13, 0]],
  [[-8, -43, 2], [120, -18, 2], [-104, -41, 1], [104, -6, 1], [-100, 16, 0], [90, 14, 1]],
];
const PIECES = [
  ['west', -30, 26, -3, 6, 0.6, 1.5], ['east', 30, 26, 4, 7, 0.8, 1.5], ['north', 0, -31, 1, -5, 1.1, 1.8], ['stern', -110, 0, -9, 2, 1.5, 2],
  ['bow', 96, 0, 12, -2, 1.9, 2.1],
];
const INRUSH = [[0, 16, 0, -1], [-56, -15, 1, 0], [56, -15, -1, 0]];
const BAYS = [...Array(17).keys()].filter(bay => bay % 5 !== 3 && bay !== 8);
const SODIUM = color('#ffa860'), COLD = color('#cfe0e8'), BEAM = color('#cfe8da'), STORM = color('#8ff0c4'),
  VOID = color('#8a3cff'), RED = color('#ff5548'), REFLECT = color('#e88a3a');
const memo = new WeakMap();

const flank = sx => (sx <= 56 ? 31 : sx <= 78 ? 31 - (sx - 56) * 0.14 : sx <= 96 ? 28 - (sx - 78) * 0.44 : 20 - (sx - 96) * 0.75);
const ported = sx => Math.abs(sx) >= 26 && (sx < 28 || sx > 56) && (sx > -57 || sx < -29);

function recall(b, view) {
  let m = memo.get(b);
  if (!m) memo.set(b, (m = { phase: 1, since: -9, bursts: [], wave: 0, arc: null, arcAt: 0, strike: 0 }));
  if (m.phase !== b.phase) {
    m.phase = b.phase;
    m.since = view.time;
    WOUNDS[b.phase - 1].forEach(([dx, dy, size], i) => m.bursts.push({ at: view.time + i * 0.14, dx, dy, size }));
  }
  return m;
}

function wounds(m, at, view) {
  m.bursts = m.bursts.filter(w => {
    if (view.time < w.at) return true;
    blast(view, at.x + w.dx, at.y + w.dy, w.size);
    debris(view, at.x + w.dx, at.y + w.dy, 3 + w.size * 3, 110);
    return false;
  });
}

function heart(b, m, at, view) {
  const x = at.x + HEART_AT[0], y = at.y + HEART_AT[1], t = view.time, { sea, light, fx } = view;
  if (b.phase < 3 || b.core < 0.12) {
    const beat = b.phase === 1 ? 2.6 : b.phase === 2 ? 1.4 : 0.3, k = (t % beat) / beat;
    const pulse = Math.max(0, 1 - k * 3.2) + Math.max(0, 1 - Math.abs(k - 0.2) * 8) * 0.6;
    sea.under.sprite(HEART, HEART.tag('deep')[0], x, y + 2, 0, rgba(255, 255, 255, 60 + 170 * Math.min(1, pulse)));
    light.add(x, y, 30 + pulse * 16, STORM, 0.1 + pulse * 0.34);
    return;
  }
  if (b.core < 1) {
    const [from, to] = HEART.tag('rise'),
      frame = from + Math.min(to - from, Math.floor(((b.core - 0.12) / 0.88) * (to - from + 1)));
    sea.under.sprite(STORM_GLOW, 0, x, y, 0, rgba(255, 255, 255, 255 * b.core));
    sea.vessel(HEART, frame, x, y, { wake: 0, wash: 0.3, reach: 0.5 });
    sea.splat(x, y, 18, 17, { ring: 4, foam: 0.5, up: 0.12, air: 0.4 });
    if (fx.random() < view.dt * 40)
      fx.particle(x + fx.random(-14, 14), y + fx.random(-12, 12), fx.random(-30, 30), fx.random(-60, -10), fx.random(0.3, 0.7), FOAM, {
        fall: 90,
        size: fx.random() < 0.3 ? 2 : 1,
      });
    light.add(x, y, 60, STORM, 0.5 + b.core * 0.4);
    return;
  }
  const struck = m.arc && t < m.arc.until;
  sea.under.sprite(STORM_GLOW, struck ? 2 : Math.floor(t * 9) % 5 ? 1 : 0, x, y);
  const frame = HEART.at(t, 'open'), bob = sea.vessel(HEART, frame, x, y, { wake: 0, wash: 0.3, reach: 0.5 }), hy = y + bob.y;
  const flicker = 0.82 + 0.18 * Math.sin(t * 31);
  light.add(x, hy, 96, STORM, 0.6 * flicker);
  light.add(x, hy, 34, STORM, 1.3);
  light.add(x, hy + 34, 56, STORM, 0.34 * flicker, 1.6);
  const strike = lightningAt(t, 4);
  if (t >= m.arcAt || (strike && strike.age < view.dt * 1.5)) {
    const earth = Math.floor(fx.random(4));
    m.arc = { frame: earth * 2 + Math.floor(fx.random(2)), earth, until: t + 0.12 };
    m.arcAt = t + fx.random(0.2, 0.55);
    light.flash(x + EARTHS[earth][0], hy + EARTHS[earth][1], 46, STORM, 0.16, 1.2);
    fx.burst(x + EARTHS[earth][0], hy + EARTHS[earth][1], 5, 70, 0.3, SPARK);
  }
  if (m.arc && t < m.arc.until) {
    sea.glow.frame(ARC, ARC.glow[m.arc.frame], x, hy);
    light.add(x + EARTHS[m.arc.earth][0] * 0.5, hy + EARTHS[m.arc.earth][1] * 0.5, 40, STORM, 0.6);
  }
}

function harbour(b, at, view) {
  if (b.phase === 3 || b.age < 2.9) return;
  const t = view.time, { glow } = view.sea;
  for (const bay of BAYS) {
    if (b.phase === 2 && bay > 11) continue;
    const x = at.x - 48 + bay * 6;
    for (let row = 0; row < 5; row++) {
      if ((bay * 7 + row * 3 + Math.floor(t * 5 + bay * 0.37)) % 4 > 1) continue;
      glow.rect(x + ((row + Math.floor(t * 3 + bay)) % 3) - 1, at.y - 24 + row * 2, row < 2 ? 2 : 1, 1, REFLECT, 190 - row * 34);
    }
  }
}

function gate(b, at, view) {
  const { sea, light } = view, lead = (b.phase === 1 ? b.fireAt : b.voidAt) - b.age;
  let frame = GATE.tag('shut')[0];
  if (b.phase === 3) {
    const [from, to] = GATE.tag('open');
    frame = from + Math.min(to - from, Math.floor(b.core * (to - from + 1)));
  } else if (b.age > 3.4 && lead > 0 && lead < 0.6) frame = GATE.tag('hot')[0];
  sea.surface.sprite(GATE, frame, at.x, at.y);
  if (GATE.glow[frame]) sea.glow.frame(GATE, GATE.glow[frame], at.x, at.y);
  if (b.age > 3.4 && lead > 0 && lead < 0.6)
    light.add(at.x, at.y + (b.phase === 3 ? 20 : 33), 30 + (1 - lead / 0.6) * 22, b.phase === 1 ? SODIUM : VOID, 0.5 + (1 - lead / 0.6) * 0.5);
}

function ports(b, at, view) {
  const desperate = b.phase === 3 && b.guard, open = desperate ? 1 : b.broadside, { sea, light } = view;
  if (open < 0.05) return;
  for (const [tag, side] of [['west', -1], ['east', 1]]) {
    const [first] = PORTS.tag(tag), salvo = b.wallAt - b.age, second = b.wallRowAt - b.age, curtain = b.curtainAt - b.age;
    const hot =
      open >= 1 &&
      (desperate
        ? curtain < 0.4
        : (salvo > 0 && salvo < 0.75 && -b.broadsideSide === side) || (second > 0 && second < 0.5 && b.broadsideSide === side));
    const lead = desperate ? curtain : -b.broadsideSide === side ? salvo : second;
    const frame = first + (hot ? (lead < 0.3 ? 4 : 3) : open >= 1 ? 2 : open > 0.5 ? 1 : 0);
    sea.surface.sprite(PORTS, frame, at.x, at.y);
    if (PORTS.glow[frame]) sea.glow.frame(PORTS, PORTS.glow[frame], at.x, at.y);
    if (hot)
      for (let sx = side < 0 ? -126 : 34; sx <= (side < 0 ? -30 : 112); sx += 32)
        light.add(at.x + sx, at.y + flank(sx) + 6, 30, SODIUM, lead < 0.3 ? 1 : 0.6);
  }
}

function lights(b, m, at, view) {
  const t = view.time, since = t - m.since, { sea, light } = view;
  let tag = b.phase === 3 ? 'ruin' : b.phase === 2 ? 'hurt' : b.age < 1.7 ? null : b.age < 2.5 ? 'dim' : 'on';
  if (b.phase === 1 && b.age >= 2.5 && b.age < 2.9 && Math.floor(b.age * 22) % 2) tag = 'dim';
  if (b.phase > 1 && since < (b.phase === 3 ? 1.1 : 0.5) && ((b.phase === 3 && since < 0.7) || Math.floor(since * 19) % 3)) tag = null;
  if (b.phase === 3 && since > 1.1 && Math.floor(t * 7.3) % 9 === 0) tag = null;
  if (!tag) return;
  sea.glow.frame(LIGHTS, LIGHTS.glow[LIGHTS.tag(tag)[0]], at.x, at.y);
  if (tag === 'dim' || tag === 'ruin') return;
  for (const sx of QUAY) if (b.phase === 1 || sx < 24) light.add(at.x + sx, at.y - 26, 19, SODIUM, 0.36);
  for (let sx = -156; sx < 56; sx += 44) light.add(at.x + sx, at.y + 23, 17, COLD, 0.26);
  light.add(at.x + 40, at.y - 42, b.phase === 1 ? 34 : 20, SODIUM, 0.34);
  light.add(at.x - 140, at.y - 30, 44, SODIUM, 0.2);
  light.add(at.x + STEM[0] - 3, at.y + STEM[1], 13, COLD, 0.5);
  if (b.phase === 1 && t % 1.6 < 0.22) light.add(at.x + 40, at.y - 71, 14, RED, 0.9);
}

function searchlights(b, at, view) {
  if (b.phase === 3 || b.age < 2) return;
  const p = view.game.player, px = view.px(p.x), py = view.px(p.y);
  LENSES.forEach(([dx, dy], i) => {
    if (b.age < 2 + i * 0.45) return;
    const x = at.x + dx, y = at.y + dy, want = Math.atan2(py - y, px - x),
      angle = want + (i ? -1 : 1) * (0.3 + 0.26 * Math.sin(b.age * 0.7 + i * 2.4));
    const far = Math.min(250, Math.hypot(px - x, py - y) * 1.04);
    for (let n = 1; n <= 6; n++) view.light.add(x + (Math.cos(angle) * n * far) / 7.5, y + (Math.sin(angle) * n * far) / 7.5, 9 + n * 4, BEAM, 0.6);
    view.light.add(x + Math.cos(angle) * far, y + Math.sin(angle) * far, 40, BEAM, 0.9);
    view.light.add(x, y, 11, BEAM, 0.6);
  });
}

function ruins(b, at, view) {
  const { sea, fx, light } = view;
  let n = 0;
  for (const { x, y } of lost(b, at, view.game)) {
    const frame = n++ % RUIN.length;
    sea.surface.sprite(RUIN, frame, x, y);
    sea.glow.frame(RUIN, RUIN.glow[frame], x, y);
    light.add(x, y, 22, SODIUM, 0.3 + 0.1 * Math.sin(view.time * 13 + n));
    if (fx.random() < view.dt * 3.5) smoulder(view, x + fx.random(-4, 4), y - 2, fx.random() < 0.5, true);
  }
}

function burning(b, at, view) {
  const { sea, fx, light } = view, t = view.time;
  FIRES[b.phase - 1].forEach(([dx, dy, small], i) => {
    const frame = FLAME.at(t + i * 0.37, small ? 'small' : 'big');
    sea.glow.frame(FLAME, FLAME.glow[frame], at.x + dx, at.y + dy);
    if (!small) light.add(at.x + dx, at.y + dy, 26, SODIUM, 0.38 + 0.12 * Math.sin(t * 17 + i * 2));
    if (fx.random() < view.dt * (small ? 2.2 : 4.5)) smoulder(view, at.x + dx + fx.random(-2, 2), at.y + dy - 3, small, true);
  });
}

function funnels(b, at, view) {
  const { fx } = view;
  FUNNELS.forEach(([dx, dy], i) => {
    if (b.phase > 1 + i) return;
    if (fx.random() < view.dt * 7) smoulder(view, at.x + dx + fx.random(-3, 3), at.y + dy + fx.random(-2, 2), false, true);
  });
}

function bow(b, m, at, view) {
  const { sea, fx } = view, x = at.x + STEM[0], y = at.y + STEM[1], k = view.dt * 30;
  sea.splat(x + 3, y, 5, 6, { up: 0.26 * k, foam: 0.8 * k, air: 0.5 * k });
  for (const side of [-1, 1]) {
    const back = fx.random(4, 46);
    sea.splat(x - back, y + side * (4 + back * 0.58), 3, 3, { foam: 0.5 * k, up: 0.06 * k, air: 0.2 * k });
  }
  if (fx.random() < view.dt * 26)
    fx.particle(x - fx.random(0, 10), y + fx.random(-6, 6), fx.random(-60, -24), fx.random(-26, 26), fx.random(0.25, 0.6), FOAM, { drag: 1.2 });
  const aft = fx.random(-160, 110);
  sea.splat(at.x + aft, at.y + flank(Math.max(56, aft)) + fx.random(6, 12), fx.random(2, 5), 2, {
    air: 0.3 * k,
    foam: fx.random() < 0.3 ? 0.2 * k : 0,
    up: 0.03 * k,
  });
  const swell = sea.at(x, y).h;
  if (swell > m.wave + 0.25 && view.time > (m.broke || 0) + 1.3 && swell > 0.5) {
    m.broke = view.time;
    fx.breaker(x - 2, y + 1);
    for (let i = 0; i < 26; i++)
      fx.particle(x - fx.random(0, 12), y + fx.random(-9, 9), fx.random(-118, -30), fx.random(-46, 46), fx.random(0.45, 1), FOAM, {
        size: fx.random() < 0.35 ? 2 : 1,
        drag: 1.5,
      });
  }
  m.wave = swell;
}

function tubes(b, at, view) {
  const lead = b.torpedoAt - b.age;
  if (b.phase !== 2 || lead < 0 || lead > 0.75 || view.time % 0.14 < 0.07) return;
  for (const [dx, dy] of TUBES) {
    view.sea.glow.rect(at.x + dx - 1, at.y + dy, 3, 2, RED);
    view.light.add(at.x + dx, at.y + dy, 20, RED, 0.8);
  }
}

actor('boss:LEVIATHAN', (b, view) => {
  view.steer(0, STEAM);
  const m = recall(b, view), x = view.px(b.x), y = view.px(b.y), frame = HULL.tag(STATE[b.phase - 1])[0];
  const flash = b.flash > 0.04 ? rgba(255, 250, 232, Math.min(1, b.flash) * 30) : 0;
  const bob = view.sea.vessel(HULL, frame, x, y + KEEL, { wake: 0, reach: 0.25, flash });
  const at = { x, y: y + bob.y };
  view.mounts.set(b.id, at);
  heart(b, m, at, view);
  gate(b, at, view);
  ports(b, at, view);
  ruins(b, at, view);
  if (b.phase < 3) view.sea.surface.sprite(RADAR, RADAR.at(view.time, 'turn'), at.x - 45, at.y - 58);
  lights(b, m, at, view);
  harbour(b, at, view);
  burning(b, at, view);
  funnels(b, at, view);
  searchlights(b, at, view);
  tubes(b, at, view);
  bow(b, m, at, view);
  wounds(m, at, view);
});

effect('broadside', (e, view) => {
  const b = view.game.boss, at = b && view.mounts.get(b.id);
  if (!at) return;
  for (let sx = -159; sx <= 112; sx += 11) {
    if (!ported(sx) || sx * e.value < 0) continue;
    const x = at.x + sx, y = at.y + flank(sx) + 9;
    view.fx.burst(x, y, 2, 46, 0.22, SPARK);
    if (view.fx.random() < 0.4) smoulder(view, x, y + 2, true, true);
  }
  view.light.flash(at.x + e.value * 70, at.y + 34, 110, '#ffb070', 0.2, 1);
});

effect('torpedoLaunch', (e, view) => {
  const b = view.game.boss, at = b && b.leviathan && view.mounts.get(b.id);
  if (at) for (const [dx, dy] of TUBES) splash(view, at.x + dx, at.y + dy + 4, 1);
});

effect('coreExposed', (e, view, x, y) => {
  const hx = x + HEART_AT[0], hy = y + HEART_AT[1];
  view.fx.ring(hx, hy, { from: 6, to: 30, life: 1.1, foam: 1, up: 0.3, width: 5 });
  view.light.flash(hx, hy, 150, STORM, 1.2, 1.4);
});

effect('bossDown', (e, view, x, y) => {
  if (e.value !== 4) return;
  const cored = e.core > 0.5;
  view.light.flash(x + HEART_AT[0], y + HEART_AT[1], 210, STORM, 0.9, 1.8);
  view.fx.wreck({
    x,
    y: y + KEEL,
    way: STEAM,
    blown: new Set(),
    draw(w, v) {
      const t = w.age, { sea, fx, light } = v, r = (a, b) => fx.random(a, b);
      w.way *= Math.exp(-v.dt / 1.6);
      v.steer(0, w.way);
      const ox = w.x, oy = w.y, broken = t > 0.5, ease = 1 - (1 - Math.min(1, Math.max(0, t - 0.5) / 2)) ** 2;
      const hx = ox + HEART_AT[0], hy = oy + HEART_AT[1] - KEEL;
      if (broken && t < 3.6) {
        const fade = Math.max(0, 1 - (t - 0.5) / 3);
        sea.under.sprite(HEART, HEART.tag('deep')[0], hx, hy + Math.round((t - 0.5) * 4), 0, rgba(255, 255, 255, 220 * fade));
        light.add(hx, hy + (t - 0.5) * 4, 44, STORM, 0.4 * fade);
      }
      let afloat = false;
      for (const [tag, cx, cy, vx, vy, start, seconds] of PIECES) {
        const [first, last] = WRECK.tag(tag), going = (t - start) / seconds;
        if (going >= 1) continue;
        afloat = true;
        const stage = Math.max(0, Math.min(last - first, Math.floor(going * (last - first + 1))));
        const slide = tag === 'bow' && going > 0.55 ? Math.round((going - 0.55) * 22) : 0;
        const px = ox + Math.round(vx * ease) - slide, py = oy + Math.round(vy * ease);
        if (going > 0)
          sea.under.sprite(WRECK, first, px + Math.round(going * 3), py + Math.round(going * 6), 0, rgba(120, 150, 170, 200 * (1 - going)));
        sea.vessel(WRECK, first + stage, px, py, { wake: 0, wash: 0.5, reach: 0.25 });
        light.add(px + cx, py + cy - KEEL, 40, SODIUM, 0.4 * (1 - Math.max(0, going)) * (0.8 + 0.2 * Math.sin(t * 15 + cx)));
        if (going > 0 && !w.blown.has(tag)) {
          w.blown.add(tag);
          blast(v, px + cx, py + cy - KEEL, 1);
          flotsam(v, px + cx, py + cy - KEEL, 4, 28);
          slick(v, px + cx, py + cy - KEEL, 2, 5);
        }
        if (fx.random() < v.dt * 1.5 * (1 - Math.max(0, going))) blast(v, px + cx + r(-30, 30), py + cy - KEEL + r(-10, 10), 0);
        if (going > 0) {
          if (fx.random() < v.dt * 16)
            sea.splat(px + cx + r(-34, 34), py + cy - KEEL + r(-12, 12), r(2, 4), 2, { air: 0.5, foam: fx.random() < 0.35 ? 0.3 : 0, up: 0.08 });
          if (fx.random() < v.dt * 5) smoulder(v, px + cx + r(-28, 28), py + cy - KEEL + r(-12, 6), fx.random() < 0.5, true);
          if (fx.random() < v.dt * 8)
            fx.particle(px + cx + r(-28, 28), py + cy - KEEL + r(-10, 10), r(-20, 20), r(-50, -14), r(0.3, 0.7), EMBERS, { size: 2 });
        }
      }
      if (!broken) {
        if (cored) {
          sea.under.sprite(STORM_GLOW, 2, hx, hy);
          sea.vessel(HEART, HEART.at(t * 2.2, 'open'), hx, hy, { wake: 0, wash: 0.3, reach: 0.5 });
          for (let i = 0; i < 4; i++) if (fx.random() < 0.5) sea.glow.frame(ARC, ARC.glow[i * 2 + Math.floor(r(0, 2))], hx, hy);
          light.add(hx, hy, 120, STORM, 1);
        }
      } else if (!w.burst) {
        w.burst = true;
        blast(v, hx, hy, 2);
        splash(v, hx, hy, 2);
        fx.ring(hx, hy, { from: 10, to: 84, life: 1.4, foam: 0.3, up: 0.3, width: 5 });
        light.flash(hx, hy, 240, STORM, 1.1, 2, true);
      } else if (t < 2.6) {
        for (const [dx, dy, ax, ay] of INRUSH) {
          if (fx.random() > v.dt * 46) continue;
          const spread = r(-7, 7), speed = r(50, 95);
          fx.particle(hx + dx - ay * spread, hy + dy + ax * spread, ax * speed, ay * speed, r(0.3, 0.6), FOAM, {
            size: fx.random() < 0.4 ? 2 : 1,
            drag: 2,
          });
          sea.splat(hx + dx + ax * r(4, 30), hy + dy + ay * r(4, 22), 3, 2, { air: 0.5, foam: 0.2, up: 0.1 });
        }
      }
      return afloat || t < 3.6;
    },
  });
});
