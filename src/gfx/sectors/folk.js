import { art } from '../core/atlas.js';
import { LIT, WHITE, color } from '../core/batch.js';
import { effect } from '../registry.js';
import { bossWarningProgress } from '../../timeline.js';

const NEAR = 46, GREET = 1.5, REST = 4, HOLD = 1.3, FLINCH = 0.3, HIDE = 4.5, CHEER = 6, FRESH = 0.25;
const FLIGHT = 30, STROLL = 9, WALK = 8;
const LANTERN = '#ffc866', LINE = color('#7089a0');
const MODES = ['idle', 'near', 'boom', 'joy', 'warn', 'run', 'walk'];

const CAST = {
  1: {
    fisher: [['fisher', 14, 24]],
    skiff: [['boy', 10, 18, { leans: true }]],
    skiff_moored: [['dog', 16, 13]],
    shallows_08w: [['keeper', 112, 200]],
  },
  2: {
    pier: [['docker', 58, 215, { flee: [-2, -34] }], ['docker', 64, 224, { flee: [-8, -40] }]],
    terminal: [['docker', 92, 195, { flee: [-22, -3] }], ['docker', 86, 415, { flee: [-18, -3] }]],
    arsenal: [['cat', 48, 262, { flee: [-26, 0] }]],
    mole_light: [['guard', 78, 150, { pace: [-6, 24], light: [3, -6] }]],
    barge: [['dog', 17, 9]],
  },
  3: {
    crown_03w: [['guard', 66, 152, { pace: [0, -26], light: [3, -6] }]],
    crown_15e: [['ringer', 108, 263]],
    crown_02w: [['seal', 22, 276, { flee: [-12, 7], splash: true }], ['seal', 33, 272, { flee: [-20, 9], splash: true }]],
    crown_01e: [['goat', 108, 106, { flee: [12, -16] }]],
  },
  4: {
    tanker: [['sailor', 51, 64], ['sailor', 25, 160]],
    freighter: [['sailor', 29, 30], ['sailor', 29, 183]],
    lightship: [['keeper', 16, 92, { light: [3, -6] }]],
    life_raft: [['castaway', 14, 15]],
    rig: [['hand', 120, 90, { flee: [-28, 8] }], ['hand', 129, 98, { flee: [-34, 4] }]],
  },
  5: {
    sky_balloon: [['family', 21, 68]],
    mooring_mast: [['signalman', 50, 98]],
    sky_town: [['kid', 84, 112, { flee: [-14, -6] }], ['lass', 98, 116, { flee: [14, 4] }], ['kid', 92, 100, { flee: [2, -14] }]],
    airship: [['rigger', 26, 42, { pace: [0, 28] }]],
  },
  6: {
    dead_satellite: [['astronaut', 49, 24, { tether: [-11, 9], every: 3 }]],
    dead_ferry: [['astronaut', 108, 118]],
    dead_quay: [['robot', 72, 114]],
    station_hub: [['window', 112, 35]],
  },
};

const SHEETS = [], ROLES = [];
for (const [stage, hosts] of Object.entries(CAST)) {
  SHEETS[stage] = art('world/folk' + stage);
  ROLES[stage] = new Map(
    Object.entries(hosts).map(([name, list]) => [
      art('world/' + name),
      list.map(([kind, sx, sy, o = {}]) => ({ kind, sx, sy, ...o, far: Math.hypot(...(o.flee || o.pace || [1, 0])), tags: null, hold: HOLD })),
    ]),
  );
}

const booms = Array.from({ length: 8 }, () => ({ x: 0, y: 0, reach: 0, at: -99 }));
const lives = new WeakMap();
let last = 0, cheer = -99;

function heard(reach) {
  return (e, view, x, y) => Object.assign(booms[last++ % booms.length], { x, y, reach, at: view.time });
}
effect('explode', heard(48));
effect(['wreckDown', 'wreckHit'], heard(84));
effect('bomb', heard(1e4));
effect(['bossDown', 'hullDown', 'foundryDown', 'stationDown'], (e, view) => {
  cheer = view.time;
});

function learn(role, sheet) {
  role.tags = Object.fromEntries(MODES.map(mode => [mode, sheet.tags[role.kind + '.' + mode] || null]));
  if (role.tags.boom && !role.flee) role.hold = Math.max(HOLD, sheet.seconds(role.tags.boom));
  return role.tags;
}

const within = (age, span) => age >= 0 && age < span;
const born = () => ({ scare: -99, greet: -99, close: false, gone: 0, clock: 0, wet: false });

export function folk(view, host, x, y, layer = view.sea.surface, glow = view.sea.glow, flags = 0, tint = WHITE) {
  const { stage, player } = view.game, roles = ROLES[stage]?.get(host.sprite);
  if (!roles) return;
  const sheet = SHEETS[stage], { sprite } = host, { time: now, dt } = view;
  if (!sheet.length) return;
  let all = lives.get(host);
  if (!all) lives.set(host, (all = roles.map(born)));
  const px = view.px(player.x), py = view.px(player.y), warned = bossWarningProgress(view.game) >= 0, glad = within(now - cheer, CHEER);
  for (let i = 0; i < roles.length; i++) {
    const role = roles[i], s = all[i], tags = role.tags || learn(role, sheet);
    let fx = x - sprite.px + role.sx, fy = y - sprite.py + role.sy;
    if (fy < -14 || fy > 464 || fx < -14 || fx > 284 || (role.every && (host.roll || 0) % role.every)) continue;
    for (const b of booms) if (within(now - b.at, FRESH) && Math.abs(b.x - fx) < b.reach && Math.abs(b.y - fy) < b.reach) s.scare = b.at;
    const fear = now - s.scare, afraid = within(fear, role.flee ? HIDE : role.hold);
    let tag = tags.idle, clock = now + role.sx * 0.37;
    if (role.flee) {
      const flinch = afraid && tags.boom && fear < FLINCH, goal = afraid && !flinch ? 1 : 0;
      s.gone = goal > s.gone ? Math.min(1, s.gone + (dt * FLIGHT) / role.far) : Math.max(goal, s.gone - (dt * STROLL) / role.far);
      if (s.gone >= 1) {
        if (role.splash && !s.wet) view.sea.splat(fx + role.flee[0], fy + role.flee[1], 5, 3, { foam: 0.5, up: 0.12, ring: 3 });
        s.wet = true;
        continue;
      }
      s.wet = false;
      fx += Math.round(role.flee[0] * s.gone);
      fy += Math.round(role.flee[1] * s.gone);
      if (flinch) tag = tags.boom;
      else if (s.gone > 0) tag = (goal ? tags.run : tags.walk) || tags.run;
    } else if (afraid && tags.boom) {
      tag = tags.boom;
      clock = fear;
    }
    if (tag === tags.idle) {
      const close = Math.abs(px - fx) < NEAR && Math.abs(py - fy) < NEAR;
      if (close && !s.close && !within(now - s.greet, GREET + REST)) s.greet = now;
      s.close = close;
      if (glad && tags.joy) tag = tags.joy;
      else if (warned && tags.warn) tag = tags.warn;
      else if (tags.near && within(now - s.greet, GREET)) tag = tags.near;
      else if (role.pace) {
        s.clock += dt;
        const turn = (s.clock * WALK) / (0.75 * role.far), at = Math.max(0, Math.min(1, 0.5 - 0.75 * Math.cos(turn)));
        if (at > 0 && at < 1 && tags.walk) tag = tags.walk;
        s.at = at;
      }
    }
    if (role.pace) {
      fx += Math.round(role.pace[0] * (s.at || 0));
      fy += Math.round(role.pace[1] * (s.at || 0));
    }
    const frame = sheet.at(clock, tag), lit = sheet.glow?.[frame];
    if (role.tether) for (let k = 1; k < 4; k++) layer.rect(fx + Math.round((role.tether[0] * k) / 4), fy - 4 + Math.round((role.tether[1] * k) / 4), 1, 1, LINE);
    if (role.leans) view.low.sprite(sheet, frame, fx, fy, LIT, tint);
    else layer.sprite(sheet, frame, fx, fy, flags, tint);
    if (lit) glow.frame(sheet, lit, fx, fy);
    if (role.light) view.light.add(fx + role.light[0], fy + role.light[1], 22, LANTERN, tag === tags.boom ? 0.3 + 0.2 * Math.sin(now * 31) : 0.5);
  }
}
