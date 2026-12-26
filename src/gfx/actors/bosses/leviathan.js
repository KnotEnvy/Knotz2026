import { art } from '../../core/atlas.js';
import { rgba, color } from '../../core/batch.js';
import { noise } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { FOAM, SPARK, CYAN } from '../../fx/effects.js';
import { blast, smoulder, splash, debris } from '../../fx/combat.js';
import { lightningAt } from '../../../timeline.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { CELL } from '../../core/atlas.js';
import { hot } from '../common.js';
import { LEVIATHAN_BERTHS } from '../../../sim/bosses/leviathan.js';

const STEAM = 60;
const LENGTH = 1060;
const PARTS = [
  ['stern', 0, -14, 232],
  ['aft', 233, 232, 490],
  ['cross', 491, 490, 562],
  ['fore', 563, 562, 736],
  ['bow', 737, 736, 1066],
].map(([name, anchor, from, to]) => ({ name, sprite: art('bosses/leviathan_' + name), anchor, from, to }));
const HEART = art('bosses/leviathan_heart');
const ARC = art('bosses/leviathan_arc');
const STORM_GLOW = art('bosses/leviathan_storm');
const RUIN = art('bosses/leviathan_ruin');
const FLAME = art('bosses/leviathan_fire');
const RADAR = art('bosses/leviathan_radar');
const ROLLS = [0, 1, 2, 3].map(n => art('bosses/leviathan_sink_' + n));
const PLUNGE = art('bosses/leviathan_plunge');
const ADRIFT = art('bosses/leviathan_adrift');
const WORK = art('bosses/leviathan_work');
const EACH = 16;
const ASTERN = -105;

const HEART_AT = 778;
const PIVOT = 880;
const CRACK = 0.6;
const ROLL = 5.6;
const HOLD = 1;
const SLIDE = 290;
const SHADE = 9;
const QUAY = 802;
const BRIDGE = 500;
const FUNNELS = [[-30, 176], [-30, 199]];
const LENSES = [[-74, 127], [78, 127]];
const TUBES = [[-48, 494], [48, 494]];
const AERIALS = [[38, 172, 1], [41, 839, 3]];
const EARTHS = [[-48, -16], [48, -16], [-51, 13], [51, 13]];
const SCREWS = [-52, -20, 20, 52];
const BAYS = [...Array(17).keys()].filter(bay => bay % 5 !== 3 && bay !== 8);
const SIDES = [[0, 50], [5, 64], [14, 74], [26, 80], [118, 80], [130, 100], [498, 100], [502, 140], [540, 140], [554, 100], [880, 100], [930, 96], [975, 84],
  [1012, 64], [1038, 42], [1052, 22], [1060, 5]];
const FIRES = [
  [],
  [[-30, 170, 0], [40, 176, 0], [-62, 108, 1], [20, 66, 1]],
  [[-52, 512, 0], [30, 516, 0], [-118, 520, 1], [122, 512, 0], [86, 524, 1]],
];
const WOUNDS = [[-46, 100, 0], [2, 100, 0], [58, 108, 1]];
const TOWER = ['intact', 'struck', 'gutted'];
const TOWER_LIGHTS = ['lights', 'fewer', 'least'];
const STRUCK = [[], [[-36, 520, 1], [15, 522, 1], [-13, 548, 1], [-84, 345, 1], [-80, 296, 1]], [[-2, 550, 2], [-13, 524, 1], [38, 514, 1], [-44, 504, 1], [18, 537, 1], [-82, 440, 1]]];
const ALIGHT = [[], [[-13, 547, 1], [15, 524, 1]], [[-4, 549, 0], [8, 547, 1], [-13, 526, 1], [38, 514, 1]]];
const DRIFT = [[-108, 8, 'baulk'], [-84, 46, 'float'], [-44, 62, 'hatch'], [-4, 76, 'boat'], [46, 58, 'drums'], [90, 40, 'baulk'], [112, 4, 'spar'], [-118, 52, 'drums'], [22, 98, 'hatch']];
const SWELLS = [[0, 22, 236, 2.8, 0.6, 9], [0.7, 12, 150, 2.2, 0.35, 6]];
const AFLOAT = 2.2;
const LIFT = [-84, 345];
const RAIL = [83, 270, 432];
const SCARS = [[1, -80, 296, 0], [2, -82, 440, 1], [2, 84, 352, 0]];
const HANDS = [[-72, 300, 336, 0], [-96, 352, 322, 3.1], [-73, 362, 410, 1.2], [-95, 420, 396, 5.5], [72, 262, 300, 2], [94, 330, 372, 4.4], [72, 380, 432, 0.7]];
const CAP = color('#fffae6'), COAT = color('#4e4a6a');
const HURTS = [[0.26, 41, 840, 0], [0.2, -84, 786, 0], [0.14, -40, 824, 1], [0.09, 86, 700, 0], [0.05, 84, 770, 1]];
const SODIUM = color('#ffa860'), COLD = color('#cfe0e8'), BEAM = color('#cfe8da'), STORM = color('#8ff0c4'), VOID = color('#8a3cff'), RED = color('#ff5548'),
  REFLECT = color('#e88a3a');
const memo = new WeakMap();

const beam = s => {
  for (let i = 1; i < SIDES.length; i++)
    if (s <= SIDES[i][0]) {
      const [a, wa] = SIDES[i - 1], [b, wb] = SIDES[i];
      return wa + ((wb - wa) * (s - a)) / (b - a);
    }
  return 0;
};

let heralded = -9, ran = 0;
const CRESTS = [color('#f8fae6'), color('#c6d4c6'), color('#93b5a2')];

function recall(b, view) {
  let m = memo.get(b);
  if (!m) memo.set(b, (m = { phase: 1, since: -9, bursts: [], crew: new Map(), arc: null, arcAt: 0, along: b.along / 2, rate: 0, fired: { [-1]: -9, 1: -9 }, hurt: false, tower: 0, gantry: RAIL[1], laden: true }));
  if (m.phase !== b.phase) {
    m.phase = b.phase;
    m.since = view.time;
    FIRES[b.phase - 1].forEach(([dx, s, small], i) => m.bursts.push({ at: view.time + 0.1 + i * 0.16, dx, s, size: small ? 1 : 2 }));
  }
  const along = b.along / 2;
  if (view.dt > 0) m.rate = (along - m.along) / view.dt;
  m.along = along;
  return m;
}

const deckAt = (x, s) => {
  const ax = Math.abs(x);
  if (s < 0 || s > LENGTH || ax > beam(s)) return false;
  if ((s > 205 && s < 500) || (s > 530 && s < 742)) return ax > 63;
  return !(s >= 742 && s < 802 && ax < 58);
};
const FOOTING = (() => {
  const left = -150, top = -LENGTH - 6, cols = Math.ceil(300 / CELL), rows = Math.ceil((LENGTH + 20) / CELL), cells = new Uint8Array(cols * rows);
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) cells[row * cols + col] = deckAt(left + (col + 0.5) * CELL, -(top + (row + 0.5) * CELL)) ? 1 : 0;
  return { left, top, cols, rows, cells };
})();

function hull(b, m, ship, view) {
  const { sea } = view, lit = b.phase === 3 ? 'dim' : 'lights', since = view.time - m.since, flash = hot(b);
  let dark = b.age < 1.7 || (b.phase > 1 && since < 0.7 && Math.floor(since * 19) % 3 === 0);
  if (b.phase === 3 && since > 1.1 && Math.floor(view.time * 7.3) % 9 === 0) dark = true;
  sea.deck(FOOTING, ship.x, ship.y(0));
  for (const part of PARTS) {
    const top = ship.y(part.to), low = ship.y(part.from);
    if (low < -4 - SHADE || top > 454) continue;
    const y = ship.y(part.anchor), stern = part.name === 'stern', cross = part.name === 'cross';
    const look = cross ? (b.phase === 3 && since > 0.3 ? 'wreck' : TOWER[m.tower]) : stern && m.hurt ? 'hurt' : 'intact', frame = part.sprite.tag(look)[0];
    sea.shadow(part.sprite, frame, ship.x, y, SHADE);
    sea.vessel(part.sprite, frame, ship.x, y, { wake: 0, reach: 0, wash: 0.8, flash });
    if (dark || (stern && b.phase > 1)) continue;
    const guns = b.turretsAlive, waking = b.age < 2.5 || (b.phase === 1 && b.age < 2.9 && Math.floor(b.age * 22) % 2);
    const tag = waking ? 'dim' : cross ? (b.phase === 3 ? null : TOWER_LIGHTS[m.tower]) : !stern ? lit : guns > 2 ? 'lights' : guns > 0 ? 'dim' : null;
    if (tag) sea.glow.frame(part.sprite, part.sprite.glow[part.sprite.tag(tag)[0]], ship.x, y);
  }
}

function gallery(b, m, ship, view) {
  const part = PARTS[2], y = ship.y(part.anchor), { sea } = view;
  if (b.phase !== 2 || y < -60 || y > 500) return;
  const salvo = b.wallAt - b.age, second = b.wallRowAt - b.age;
  for (const side of [-1, 1]) {
    const mine = b.broadsideSide === side, lead = b.broadside < 1 ? 9 : mine ? second : salvo, since = view.time - m.fired[side];
    const step = since < 0.1 ? 4 : since < 0.75 || (lead > 0 && lead < 0.25) ? 3 : since < 0.9 || (lead > 0 && lead < 0.5) ? 2 : since < 1.05 || (lead > 0 && lead < 0.8) ? 1 : 0;
    if (!step) continue;
    const frame = part.sprite.tag(side < 0 ? 'west' : 'east')[0] + step - 1;
    sea.surface.sprite(part.sprite, frame, ship.x, y);
    sea.glow.frame(part.sprite, part.sprite.glow[frame], ship.x, y);
  }
}

function quarterdeck(b, m, ship, view) {
  if (b.phase !== 1 || m.hurt || b.turretsAlive > 2 || b.age < 4) return;
  m.hurt = true;
  for (const [dx, s, size] of [[-46, 100, 1], [0, 100, 1], [-60, 110, 0], [58, 108, 0]]) m.bursts.push({ at: view.time + (dx + 60) * 0.002, dx, s, size });
}

function tower(b, m, view) {
  const hp = b.hp / b.maxHp, want = b.phase > 2 || (b.phase === 2 && hp < 0.533) ? 2 : b.phase === 2 && hp < 0.667 ? 1 : 0;
  while (m.tower < want) {
    STRUCK[++m.tower].forEach(([dx, s, size], i) => m.bursts.push({ at: view.time + i * 0.12, dx, s, size }));
    if (m.tower === 2) m.bursts.push({ at: view.time + 0.3, dx: RAIL[0], s: m.gantry, size: 2 });
  }
}

function ablaze(view, x, y, small, i) {
  const { sea, fx, light } = view, t = view.time;
  if (y < -10 || y > 460) return;
  sea.glow.frame(FLAME, FLAME.glow[FLAME.at(t + i * 0.37, small ? 'small' : 'big')], x, y);
  if (!small) light.add(x, y, 26, SODIUM, 0.38 + 0.12 * Math.sin(t * 17 + i * 2));
  if (fx.random() < view.dt * (small ? 1.6 : 3.2)) smoulder(view, x + fx.random(-2, 2), y - 3, small, true);
}

function walls(b, m, ship, view) {
  const { sea } = view, t = b.age, onto = (frame, dx, s) => {
    const y = ship.y(s);
    if (y < -20 || y > 470) return false;
    sea.surface.sprite(WORK, frame, ship.x + dx, y);
    if (WORK.glow) sea.glow.frame(WORK, WORK.glow[frame], ship.x + dx, y);
    return true;
  };
  for (const [stage, dx, s, n] of SCARS) if (m.tower >= stage) onto(WORK.tag('scar')[0] + n, dx, s);
  const beat = t % 10, down = beat < 3.5 ? 0 : beat < 4.7 ? (beat - 3.5) / 0.4 : beat < 7.3 ? 3 : beat < 8.5 ? 3 - (beat - 7.3) / 0.4 : 0;
  if (onto(m.tower ? WORK.tag('jam')[0] : WORK.tag('lift')[0] + Math.round(down), ...LIFT) && m.tower) ablaze(view, ship.x + LIFT[0], ship.y(LIFT[1]) - 2, true, 50);
  if (m.tower < 2) {
    const run = t % 16, k = Math.min(1, (run < 8 ? run : run - 8) / 6), e = k * k * (3 - 2 * k);
    m.gantry = Math.round(run < 8 ? RAIL[1] + (RAIL[2] - RAIL[1]) * e : RAIL[2] - (RAIL[2] - RAIL[1]) * e);
    m.laden = run < 7 || run >= 15;
  }
  if (onto(WORK.tag(m.tower > 1 ? 'broken' : m.laden ? 'gantry' : 'bare')[0], RAIL[0], m.gantry) && m.tower > 1) ablaze(view, ship.x + RAIL[0] + 4, ship.y(m.gantry), true, 51);
  HANDS.forEach(([dx, from, to, lag], n) => {
    if (m.tower > (n % 2 ? 0 : 1)) return;
    const u = (t * 0.11 + lag * 0.13) % 2, k = Math.min(1, Math.max(0, ((u < 1 ? u : 2 - u) - 0.1) / 0.8)), y = ship.y(Math.round(from + (to - from) * k));
    if (y < 0 || y > 452) return;
    sea.surface.rect(ship.x + dx, y, 1, 1, CAP);
    sea.surface.rect(ship.x + dx, y + 1, 1, 1, COAT);
  });
}

function lamps(b, ship, view) {
  const { light } = view;
  if (b.age < 2.5) return;
  const glow = (dx, s, radius, tint, power) => {
    const y = ship.y(s);
    if (y > -radius && y < 450 + radius) light.add(ship.x + dx, y, radius, tint, power);
  };
  if (b.phase === 1) {
    for (let dx = -84; dx <= 84; dx += 42) glow(dx, 199, 20, SODIUM, 0.3);
    for (const dx of [-60, 0, 60]) glow(dx, 122, 22, SODIUM, 0.26);
  }
  if (b.phase < 3) for (const dx of [-60, 60]) glow(dx, 528, 19, SODIUM, 0.32);
  for (let s = 250; s < 740; s += 56) {
    glow(-75, s, 15, COLD, 0.22);
    glow(75, s + 28, 15, COLD, 0.22);
  }
  if (b.phase === 3) return;
  for (let dx = -44; dx <= 44; dx += 22) glow(dx, QUAY - 4, 19, SODIUM, 0.34);
  glow(41, 826, 30, SODIUM, 0.3);
}

function aerials(b, ship, view) {
  for (const [dx, s, until] of AERIALS) {
    const y = ship.y(s);
    if (b.phase <= until && y > -12 && y < 462) view.sea.surface.sprite(RADAR, RADAR.at(view.time, 'turn'), ship.x + dx, y);
  }
}

function heart(b, m, ship, view) {
  const x = ship.x, y = ship.y(HEART_AT), t = view.time, { sea, light, fx } = view;
  if (y < -60 || y > 510) return;
  if (b.phase < 3 || b.core < 0.12) {
    const beat = b.phase === 1 ? 2.6 : b.phase === 2 ? 1.4 : 0.3, k = (t % beat) / beat;
    const pulse = Math.max(0, 1 - k * 3.2) + Math.max(0, 1 - Math.abs(k - 0.2) * 8) * 0.6;
    sea.under.sprite(HEART, HEART.tag('deep')[0], x, y + 2, 0, rgba(255, 255, 255, 60 + 170 * Math.min(1, pulse)));
    light.add(x, y, 30 + pulse * 16, STORM, 0.1 + pulse * 0.34);
    return;
  }
  if (b.core < 1) {
    const [from, to] = HEART.tag('rise'), frame = from + Math.min(to - from, Math.floor(((b.core - 0.12) / 0.88) * (to - from + 1)));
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

function harbour(b, ship, view) {
  const y = ship.y(QUAY) + 8;
  if (b.phase === 3 || b.age < 2.9 || y < 0 || y > 450) return;
  const t = view.time, { glow } = view.sea;
  for (const bay of BAYS)
    for (let row = 0; row < 5; row++) {
      if ((bay * 7 + row * 3 + Math.floor(t * 5 + bay * 0.37)) % 4 > 1) continue;
      glow.rect(ship.x - 48 + bay * 6 + ((row + Math.floor(t * 3 + bay)) % 3) - 1, y + row * 2, row < 2 ? 2 : 1, 1, REFLECT, 190 - row * 34);
    }
}

function tells(b, ship, view) {
  const { light, sea } = view;
  if (b.age < 3.4) return;
  if (b.phase === 1) {
    const lead = b.fireAt - b.age;
    if (lead > 0 && lead < 0.6) {
      const k = 1 - lead / 0.6;
      light.add(ship.x, ship.y(34), 26 + k * 20, SODIUM, 0.5 + k * 0.5);
      for (const dx of [-12, -4, 4, 12]) sea.glow.rect(ship.x + dx, ship.y(31), 1, 1, SODIUM);
    }
  } else {
    const lead = b.voidAt - b.age;
    if (lead > 0 && lead < 0.6) {
      const k = 1 - lead / 0.6;
      light.add(ship.x, b.phase === 2 ? ship.y(BRIDGE - 5) : ship.y(HEART_AT - 14), 30 + k * 22, VOID, 0.5 + k * 0.5);
    }
  }
  if (b.phase === 2) {
    const lead = b.torpedoAt - b.age;
    if (lead > 0 && lead < 0.75 && view.time % 0.14 > 0.07)
      for (const [dx, s] of TUBES) {
        sea.glow.rect(ship.x + dx - 1, ship.y(s), 3, 2, RED);
        light.add(ship.x + dx, ship.y(s), 20, RED, 0.8);
      }
  }
  if (b.phase === 3 && b.guard) {
    const lead = b.curtainAt - b.age;
    if (lead < 0.4) for (let dx = -120; dx <= 120; dx += 40) light.add(ship.x + dx, 30, 34, STORM, lead < 0.15 ? 0.9 : 0.5);
  }
}

function caught(view, cx, cy, rx, ry) {
  const { glow } = view.sea;
  for (let row = Math.floor((cy - ry - ran) / 5); row <= Math.floor((cy + ry - ran) / 5); row++)
    for (let col = Math.floor((cx - rx) / 9) - 1; col <= Math.floor((cx + rx) / 9); col++) {
      const n = noise(col, row);
      if (n < 0.42) continue;
      const long = 4 + Math.floor(noise(row, col + 7) * 7), x = col * 9 + Math.floor(noise(col + 3, row) * 6), y = Math.round(row * 5 + ran) + Math.floor(noise(col, row + 5) * 3);
      const q = 1 - Math.hypot((x + long / 2 - cx) / rx, (y - cy) / ry);
      if (q <= 0) continue;
      glow.rect(x, y, long, 1, q > 0.5 ? CRESTS[0] : q > 0.22 ? CRESTS[1] : CRESTS[2]);
      if (q > 0.5 && n > 0.78 && long > 4) glow.rect(x + 1, y - 1, long - 3, 1, CRESTS[1]);
    }
}

function shaft(view, x, y, i, age, most, hunting) {
  const p = view.game.player, still = hunting && view.reduced, px = still ? 135 + (i ? 34 : -34) : view.px(p.x), py = still ? 340 : view.px(p.y),
    gap = Math.hypot(px - x, py - y);
  const weave = (i ? -1 : 1) * (0.3 + 0.26 * Math.sin(age * 0.7 + i * 2.4)), cast = Math.max(0, Math.min(1, (-age - 0.3) / 1.4)) * Math.sin(age * 2.1 + i * 1.7) * 0.5;
  const angle = Math.atan2(py - y, px - x) + (still ? 0 : hunting ? (weave + cast) * Math.min(1, 320 / gap) : weave);
  const far = Math.min(most, gap * 1.04), steps = far > 250 ? Math.round(far / 36) : 6, ex = x + Math.cos(angle) * far, ey = y + Math.sin(angle) * far;
  for (let n = 1; n <= steps; n++)
    view.light.add(x + (Math.cos(angle) * n * far) / (steps * 1.25), y + (Math.sin(angle) * n * far) / (steps * 1.25), 9 + (n * 24) / steps, BEAM, 0.6);
  view.light.add(ex, ey, 40, BEAM, 0.9);
  view.light.add(ex, ey, 112, BEAM, 1.8, 0.64);
  view.light.add(x, y, 11, BEAM, 0.6);
  caught(view, Math.round(ex), Math.round(ey), 46, 29);
  const from = Math.max(0.55, -y / (ey - y)), drops = 26;
  for (let n = 0; n < drops; n++) {
    const u = from + (1 - from) * (view.reduced ? noise(n, i) : view.fx.random()), wide = 6 + u * 30, off = ((view.reduced ? noise(n, i + 9) : view.fx.random()) * 2 - 1) * wide;
    view.air.rect(Math.round(x + (ex - x) * u + off), Math.round(y + (ey - y) * u + off * 0.3), 1, Math.abs(off) < wide * 0.5 ? 3 : 2, Math.abs(off) < wide * 0.5 ? CRESTS[1] : CRESTS[2]);
  }
}

function searchlights(b, m, ship, view) {
  if (b.phase !== 1) return;
  const early = m.hunted && b.age < 2;
  LENSES.forEach(([dx, s], i) => {
    if (early || b.age >= 2 + i * 0.45) shaft(view, ship.x + dx, ship.y(s), i, b.age, m.hunted ? 250 + 400 * Math.max(0, Math.min(1, 1.5 - b.age / 2)) : 250, early);
  });
}

actor('herald:4', (t, view) => {
  heralded = view.time;
  ran += view.slide;
  const { sea, fx } = view, k = view.dt * 30, front = Math.min(470, (t - 0.2) * 190), age = t - BOSS_WARNING_LEAD;
  if (front > 0) {
    for (const dx of SCREWS)
      for (let n = 0; n < 2; n++)
        sea.splat(135 + dx + fx.random(-6, 6), fx.random(-10, front), fx.random(4, 7), fx.random(4, 8), { foam: 0.6 * k, air: 0.8 * k, up: 0.08 * k });
    for (const side of [-1, 1]) {
      const y = fx.random(-10, front);
      sea.splat(135 + side * (66 + y * 0.1 + fx.random(0, 8)), y, 3, 5, { foam: 0.4 * k, air: 0.3 * k, up: 0.05 * k });
    }
  }
  LENSES.forEach(([dx, s], i) => {
    if (t >= 1.3 + i * 0.4) shaft(view, 135 + dx, ASTERN - Math.round(s - LEVIATHAN_BERTHS[1] / 2), i, age, 650, true);
  });
});

function ruins(b, m, ship, view) {
  const { sea, fx, light } = view;
  for (const e of view.game.enemies) if (e.parentId === b.id && e.type === 'hullTurret') m.crew.set(e.id, e);
  let n = 0;
  for (const e of m.crew.values()) {
    const frame = n++ % RUIN.length, x = ship.x + Math.round(e.ox / 2), y = ship.y(LEVIATHAN_BERTHS[1] / 2 - e.home / 2);
    if (!e.dead || y < -20 || y > 470) continue;
    sea.surface.sprite(RUIN, frame, x, y);
    sea.glow.frame(RUIN, RUIN.glow[frame], x, y);
    light.add(x, y, 22, SODIUM, 0.3 + 0.1 * Math.sin(view.time * 13 + n));
    if (fx.random() < view.dt * 3.5) smoulder(view, x + fx.random(-4, 4), y - 2, fx.random() < 0.5, true);
  }
}

function burning(b, m, ship, view) {
  const t = view.time, hp = b.hp / b.maxHp, flame = (dx, s, small, i) => ablaze(view, ship.x + dx, ship.y(s), small, i);
  for (let phase = 1; phase < b.phase; phase++) FIRES[phase].forEach(([dx, s, small], i) => flame(dx, s, small, i + phase * 5));
  if (m.hurt) WOUNDS.forEach(([dx, s, small], i) => flame(dx, s, small, i + 30));
  if (b.phase === 2) for (let stage = 1; stage <= m.tower; stage++) ALIGHT[stage].forEach(([dx, s, small], i) => flame(dx, s, small, i + stage * 7 + 40));
  HURTS.forEach(([below, dx, s, small], i) => {
    if (hp >= below) return;
    if (!m['hurt' + i]) {
      m['hurt' + i] = true;
      m.bursts.push({ at: t, dx, s, size: small ? 1 : 2 });
    }
    flame(dx, s, small, i + 20);
  });
  m.bursts = m.bursts.filter(w => {
    if (t < w.at) return true;
    const x = ship.x + w.dx, y = ship.y(w.s);
    if (y > -30 && y < 480) {
      blast(view, x, y, w.size);
      debris(view, x, y, 3 + w.size * 3, 110);
    }
    return false;
  });
}

function funnels(b, ship, view) {
  const { fx } = view;
  if (b.phase > 1) return;
  for (const [dx, s] of FUNNELS) {
    const y = ship.y(s);
    if (y > -8 && y < 460 && fx.random() < view.dt * 7) smoulder(view, ship.x + dx + fx.random(-3, 3), y + fx.random(-2, 2), false, true);
  }
}

function wake(b, m, ship, view) {
  const { sea, fx } = view, k = view.dt * 30, stern = ship.y(0) + 8, way = Math.min(2.2, (STEAM + Math.max(0, m.rate)) / STEAM);
  if (stern > -30 && stern < 470) {
    for (const dx of SCREWS) {
      sea.splat(ship.x + dx + fx.random(-5, 5), stern + fx.random(0, 9), fx.random(4, 7), fx.random(3, 6), { foam: 0.55 * k * way, air: 0.6 * k, up: 0.1 * k });
      if (fx.random() < view.dt * 22 * way)
        fx.particle(ship.x + dx + fx.random(-6, 6), stern + fx.random(-1, 4), fx.random(-16, 16), fx.random(20, 70), fx.random(0.3, 0.7), FOAM, { drag: 1.4, sea: true });
    }
    for (const side of [-1, 1]) sea.splat(ship.x + side * (60 + fx.random(0, 10)), stern - 8 + fx.random(0, 6), 3, 4, { foam: 0.5 * k * way, up: 0.05 * k, air: 0.3 * k });
  }
  for (let i = 0; i < 6; i++) {
    const s = m.along - 327 + fx.random(0, 450);
    if (s < 4 || s > LENGTH - 2) continue;
    const side = fx.random() < 0.5 ? -1 : 1, bow = s > 880;
    sea.splat(ship.x + side * (beam(s) + 3 + fx.random(0, 3)), ship.y(s), bow ? 4 : 2, bow ? 4 : fx.random(2, 5), {
      foam: (bow ? 0.7 : fx.random() < 0.35 ? 0.3 : 0) * k * way,
      air: (bow ? 0.5 : 0.3) * k,
      up: (bow ? 0.14 : 0.03) * k,
    });
  }
  for (const side of [-1, 1]) {
    const y = ship.y(556);
    if (y > -10 && y < 460) sea.splat(ship.x + side * (112 + fx.random(0, 26)), y - fx.random(0, 4), 4, 3, { foam: 0.5 * k * way, air: 0.4 * k, up: 0.08 * k });
  }
  const stem = ship.y(LENGTH);
  if (stem > -20 && stem < 460) sea.splat(ship.x, stem - 3, 6, 5, { up: 0.26 * k, foam: 0.8 * k, air: 0.5 * k });
  if (b.phase > 1 && fx.random() < view.dt * 2.5) {
    const s = b.phase === 2 ? fx.random(20, 190) : fx.random(480, 560), y = ship.y(s);
    if (y > 0 && y < 450) sea.splat(ship.x + (fx.random() < 0.5 ? -1 : 1) * (beam(s) + fx.random(4, 14)), y, fx.random(5, 9), fx.random(6, 12), { oil: 0.7 });
  }
}

actor('boss:LEVIATHAN', (b, view) => {
  const m = recall(b, view), x = view.px(b.x), y = view.px(b.y), ship = { x, y: s => y - Math.round(s - m.along) };
  m.hunted ??= Math.abs(view.time - b.age - heralded) < 0.5;
  ran += view.slide;
  view.steer(STEAM + Math.max(0, m.rate), 0);
  view.mounts.set(b.id, { x, y });
  quarterdeck(b, m, ship, view);
  tower(b, m, view);
  hull(b, m, ship, view);
  walls(b, m, ship, view);
  gallery(b, m, ship, view);
  heart(b, m, ship, view);
  ruins(b, m, ship, view);
  aerials(b, ship, view);
  lamps(b, ship, view);
  harbour(b, ship, view);
  burning(b, m, ship, view);
  funnels(b, ship, view);
  searchlights(b, m, ship, view);
  tells(b, ship, view);
  wake(b, m, ship, view);
});

effect('broadside', (e, view) => {
  const b = view.game.boss, at = b && view.mounts.get(b.id);
  if (!at) return;
  memo.get(b).fired[e.value] = view.time;
  const y = at.y - (BRIDGE - 8 - b.along / 2);
  for (let dx = 61; dx <= 128; dx += 11) {
    view.fx.burst(at.x + e.value * dx, y, 2, 46, 0.22, SPARK);
    if (view.fx.random() < 0.4) smoulder(view, at.x + e.value * dx, y + 2, true, true);
  }
  view.light.flash(at.x + e.value * 70, y, 110, '#ffb070', 0.2, 1);
});

effect('torpedoLaunch', (e, view) => {
  const b = view.game.boss, at = b && b.leviathan && view.mounts.get(b.id);
  if (at) for (const [dx, s] of TUBES) splash(view, at.x + dx, at.y - (s - 6 - b.along / 2), 1);
});

effect('coreExposed', (e, view) => {
  view.fx.after(1.1, v => {
    const b = v.game.boss, at = b && b.leviathan && v.mounts.get(b.id);
    if (!at) return;
    const hy = at.y - (HEART_AT - b.along / 2);
    v.fx.ring(at.x, hy, { from: 6, to: 30, life: 1.1, foam: 1, up: 0.3, width: 5 });
    v.light.flash(at.x, hy, 150, STORM, 1.2, 1.4);
  });
});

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
    const sx = x - Math.round(26 * Math.min(1, t / 6)), at = s => y - Math.round(s - along) + shift, hy = at(HEART_AT), rain = v.sector.sea?.rain;
    state.way *= Math.exp(-v.dt / 1.4);
    v.steer(state.way, 0);
    if (rain) {
      const ease = Math.max(0.1, 1 - t / 6.5);
      rain[0] *= ease;
      rain[3] *= ease;
    }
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
