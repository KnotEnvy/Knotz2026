import { CELL, art } from '../../core/atlas.js';
import { rgba, color } from '../../core/batch.js';
import { noise } from '../../core/math.js';
import { actor, effect } from '../../registry.js';
import { FOAM, SPARK } from '../../fx/effects.js';
import { blast, smoulder, splash, debris } from '../../fx/combat.js';
import { lightningAt } from '../../../timeline.js';
import { BOSS_WARNING_LEAD } from '../../../sim/constants.js';
import { hot } from '../common.js';
import { LEVIATHAN_BERTHS, leviathanAt } from '../../../sim/bosses/leviathan.js';

export const STEAM = 60;
const LENGTH = 1060;
export const PARTS = [
  ['stern', 0, -14, 232],
  ['aft', 233, 232, 490],
  ['cross', 491, 490, 562],
  ['fore', 563, 562, 736],
  ['bow', 737, 736, 1066],
].map(([name, anchor, from, to]) => ({ name, sprite: art('bosses/leviathan_' + name), anchor, from, to }));
export const HEART = art('bosses/leviathan_heart'), ARC = art('bosses/leviathan_arc'), STORM_GLOW = art('bosses/leviathan_storm');
export const FLAME = art('bosses/leviathan_fire');
const RUIN = art('bosses/leviathan_ruin'), RADAR = art('bosses/leviathan_radar'), WORK = art('bosses/leviathan_work');
const GLIMPSE = art('bosses/leviathan_glimpse');
const GUNS = [[-88, 71, 'triple'], [-42, 44, 'fan'], [42, 44, 'flak'], [84, 71, 'broadside']].map(([dx, s, gun]) => [dx, s, art('enemies/turret_' + gun)]);

export const HEART_AT = 778, SHADE = 9;
const BRIDGE = 500;
const FUNNELS = [[-30, 176], [-30, 199]];
const LENSES = [[-74, 127], [78, 127]];
const TUBES = [[-48, 494], [48, 494]];
const AERIALS = [[38, 172, 1], [41, 839, 3]];
export const EARTHS = [[-48, -16], [48, -16], [-51, 13], [51, 13]];
const SCREWS = [-52, -20, 20, 52];
const SIDES = [[0, 50], [5, 64], [14, 74], [26, 80], [118, 80], [130, 100], [498, 100], [502, 140], [540, 140], [554, 100], [880, 100], [930, 96], [975, 84],
  [1012, 64], [1038, 42], [1052, 22], [1060, 5]];
export const FIRES = [
  [],
  [[-30, 170, 0], [40, 176, 0], [-62, 108, 1], [20, 66, 1]],
  [[-52, 512, 0], [30, 516, 0], [-118, 520, 1], [122, 512, 0], [86, 524, 1]],
];
const WOUNDS = [[-46, 100, 0], [2, 100, 0], [58, 108, 1]];
const TOWER = ['intact', 'struck', 'gutted'];
const TOWER_LIGHTS = ['lights', 'fewer', 'least'];
const STRUCK = [[], [[-36, 520, 1], [15, 522, 1], [-13, 548, 1], [-84, 345, 1], [-80, 296, 1]], [[-2, 550, 2], [-13, 524, 1], [38, 514, 1], [-44, 504, 1], [18, 537, 1], [-82, 440, 1]]];
const ALIGHT = [[], [[-13, 547, 1], [15, 524, 1]], [[-4, 549, 0], [8, 547, 1], [-13, 526, 1], [38, 514, 1]]];
const LIFT = [-84, 345];
const RAIL = [83, 270, 432];
const SCARS = [[1, -80, 296, 0], [2, -82, 440, 1], [2, 84, 352, 0]];
const HANDS = [[-72, 300, 336, 0], [-96, 352, 322, 3.1], [-73, 362, 410, 1.2], [-95, 420, 396, 5.5], [72, 262, 300, 2], [94, 330, 372, 4.4], [72, 380, 432, 0.7]];
const CAP = color('#fffae6'), COAT = color('#4e4a6a');
const HURTS = [[0.26, 41, 840, 0], [0.2, -84, 786, 0], [0.14, -40, 824, 1], [0.09, 86, 700, 0], [0.05, 84, 770, 1]];
export const COLD = color('#cfe0e8'), STORM = color('#8ff0c4');
const SODIUM = color('#ffa860'), BEAM = color('#cfe8da'), VOID = color('#8a3cff'), RED = color('#ff5548'), RAIN = [color('#c6d4c6'), color('#93b5a2')];
const FLASHES = [[0.9, 0.5, 4], [2.2, 0.6, 2]];
const STROKE = [[0.05, 0, 1], [0.1, 2, 0.3], [0.17, 0, 0.85], [0.27, 1, 0.6], [0.37, 2, 0.42], [0.48, 3, 0.26], [0.6, 4, 0.12]];
const UNSEEN = { age: 0, phase: 1 }, ASLEEP = { tower: 0, since: 0, rate: 0, along: LEVIATHAN_BERTHS[1] / 2 };
const memo = new WeakMap();

const beam = s => {
  const i = Math.max(1, SIDES.findIndex(([at]) => s <= at)), [a, wa] = SIDES[i - 1], [b, wb] = SIDES[i];
  return wa + ((wb - wa) * (s - a)) / (b - a);
};

function recall(b, view) {
  let m = memo.get(b);
  if (!m) {
    m = { phase: 1, since: -9, along: b.along / 2, rate: 0, bursts: [], crew: new Map(), fired: { [-1]: -9, 1: -9 }, arc: null, arcAt: 0 };
    memo.set(b, Object.assign(m, { hurt: false, tower: 0, gantry: RAIL[1], laden: true }));
  }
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
export const FOOTING = (() => {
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

function quarterdeck(b, m, view) {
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
}

function aerials(b, ship, view) {
  for (const [dx, s, until] of AERIALS) {
    const y = ship.y(s);
    if (b.phase <= until && y > -12 && y < 462) view.sea.surface.sprite(RADAR, RADAR.at(view.time, 'turn'), ship.x + dx, y);
  }
}

function heart(b, m, ship, view) {
  const x = ship.x, y = ship.y(HEART_AT), t = view.time, { sea, light, fx } = view;
  if (y < -60) return;
  if (b.core < 0.12) {
    const k = (t % 0.3) / 0.3;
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

function searchlights(b, ship, view) {
  if (b.phase !== 1 || b.age < 2) return;
  const p = view.game.player, px = view.px(p.x), py = view.px(p.y), chance = n => (view.reduced ? noise(n, 3) : view.fx.random());
  LENSES.forEach(([dx, s], i) => {
    if (b.age < 2 + i * 0.45) return;
    const x = ship.x + dx, y = ship.y(s), want = Math.atan2(py - y, px - x), angle = want + (i ? -1 : 1) * (0.3 + 0.26 * Math.sin(b.age * 0.7 + i * 2.4));
    const far = Math.min(250, Math.hypot(px - x, py - y) * 1.04), ex = x + Math.cos(angle) * far, ey = y + Math.sin(angle) * far;
    for (let n = 1; n <= 6; n++) view.light.add(x + (Math.cos(angle) * n * far) / 7.5, y + (Math.sin(angle) * n * far) / 7.5, 9 + n * 4, BEAM, 0.6);
    view.light.add(ex, ey, 40, BEAM, 0.9);
    view.light.add(x, y, 11, BEAM, 0.6);
    for (let n = 0; n < 26; n++) {
      const u = 0.45 + 0.55 * chance(n + i * 40), wide = 4 + u * 26, off = (chance(n + i * 40 + 90) * 2 - 1) * wide, near = Math.abs(off) < wide * 0.5;
      view.air.rect(Math.round(x + (ex - x) * u + off), Math.round(y + (ey - y) * u + off * 0.3), 1, near ? 3 : 2, RAIN[near ? 0 : 1]);
    }
  });
}

function lying(view, ship) {
  hull(UNSEEN, ASLEEP, ship, view);
  for (const [dx, s, gun] of GUNS) {
    const frame = gun.dir(Math.PI);
    view.sea.surface.sprite(gun, frame, ship.x + dx, ship.y(s));
    view.sea.glow.frame(gun, gun.glow[frame], ship.x + dx, ship.y(s));
  }
  wake(UNSEEN, ASLEEP, ship, view);
}

function struck(view, ship, age, power, last) {
  const stroke = STROKE.find(([until]) => age < until);
  if (age < 0 || !stroke) return;
  const [, step, light] = stroke, keel = ship.y(0);
  view.blaze = Math.max(view.blaze, light * power);
  view.sea.shadow(PARTS[0].sprite, 0, ship.x, keel, 24);
  if (step <= last) view.low.sprite(GLIMPSE, GLIMPSE.tag('strike')[0] + step, ship.x, keel);
  for (let n = step ? 0 : 44; n > 0; n--) view.air.rect(Math.round(view.fx.random(0, 270)), Math.round(view.fx.random(16, keel + 40)), 1, n % 3 ? 3 : 2, RAIN[n % 2]);
}

actor('herald:4', (t, view) => {
  const y = view.px(leviathanAt(t - BOSS_WARNING_LEAD)), ship = { x: 135, y: s => y - Math.round(s - ASLEEP.along) };
  if (view.reduced || t >= FLASHES[1][0]) lying(view, ship);
  if (!view.reduced) for (const [at, power, last] of FLASHES) struck(view, ship, t - at, power, last);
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
  if (b.phase > 1 && fx.random() < view.dt * 2.5) {
    const s = b.phase === 2 ? fx.random(20, 190) : fx.random(480, 560), y = ship.y(s);
    if (y > 0 && y < 450) sea.splat(ship.x + (fx.random() < 0.5 ? -1 : 1) * (beam(s) + fx.random(4, 14)), y, fx.random(5, 9), fx.random(6, 12), { oil: 0.7 });
  }
}

actor('boss:LEVIATHAN', (b, view) => {
  const m = recall(b, view), x = view.px(b.x), y = view.px(b.y), ship = { x, y: s => y - Math.round(s - m.along) };
  view.steer(STEAM + Math.max(0, m.rate), 0);
  view.mounts.set(b.id, { x, y });
  quarterdeck(b, m, view);
  tower(b, m, view);
  hull(b, m, ship, view);
  walls(b, m, ship, view);
  gallery(b, m, ship, view);
  heart(b, m, ship, view);
  ruins(b, m, ship, view);
  aerials(b, ship, view);
  lamps(b, ship, view);
  burning(b, m, ship, view);
  funnels(b, ship, view);
  searchlights(b, ship, view);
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

