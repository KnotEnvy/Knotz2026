import { lightningAt } from '../timeline.js';
import { criesAt } from './flocks.js';
import { panOf } from './voices.js';
import { MIDBOSS, Tells } from './tells.js';

const LARGE = new Set(['bomber', 'carrier', 'hull', 'boxBomber', 'satellite']), HUGE = new Set(['mini', 'station', 'foundry']),
  MEDIUM = new Set(['ace', 'turret', 'gunboat', 'hullTurret', 'skyAce', 'tailGunner', 'mirrorEscort', 'foundryBay', 'stationTurret', 'wing']);
const PICKUP = {
  power: 'pick.power',
  shield: 'pick.shield',
  bomb: 'pick.bomb',
  life: 'pick.life',
  score: 'pick.score',
  escort: 'pick.weapon',
  sidewinder: 'pick.weapon',
  signature: 'pick.weapon',
  reflector: 'reflector.up',
};
const SHOT = {
  red: 'shot.small',
  amber: 'shot.fan',
  rose: 'shot.fan',
  cyan: 'shot.fast',
  magenta: 'shot.heavy',
  violet: 'shot.heavy',
  void: 'shot.heavy',
};
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16], step = n => 2 ** (LADDER[Math.max(0, n) % 8] / 12);
const HEAVY_WAVE = new Set(['bomber', 'mini', 'turret', 'destroyer', 'cruiser', 'foundry1', 'foundry2', 'gate']);
const p = (name, extra) => (c, e) => c.play(name, { x: e.x, ...extra });

function explode(c, e, g) {
  if (e.value === 'boss') return;
  const middle = e.value === 'mini' && MIDBOSS[g.stage];
  if (middle) {
    c.play('boom.huge', { x: e.x, gain: -2 });
    c.play(middle + '.down', { x: e.x });
    return;
  }
  const size = HUGE.has(e.value) ? 'huge' : LARGE.has(e.value) ? 'large' : MEDIUM.has(e.value) ? 'medium' : 'small';
  c.play('boom.' + size, { x: e.x, gain: size === 'small' && c.batch.booms > 3 ? -2.5 : 0 });
  if (g.stage > 4) return;
  if (size === 'small') {
    if (c.random() < 0.45) c.play('water.small', { x: e.x, delay: 0.2 + c.random() * 0.12 });
  } else c.play(size === 'medium' ? 'water.small' : 'water.large', { x: e.x, delay: size === 'huge' ? 0.5 : 0.28 });
}
function pickup(c, e) {
  c.play(PICKUP[e.value] ?? 'pick.score', { x: e.x });
}
const LET_GO = 0.17, OPEN = 0.65, SETTLE = 0.4, FRESH = 1.1, decibels = v => Math.max(-60, 20 * Math.log10(Math.max(1e-3, v)));
class Trigger {
  constructor(sounds) {
    this.sounds = sounds;
    this.front = this.run = null;
    this.idle = 0;
    this.since = this.touched = this.contact = -9;
    this.grip = 0;
  }
  pull(e, player, t) {
    const { voices, ships } = this.sounds, ship = ships.has(player.shipId) ? player.shipId : 'kestrel',
      loop = `gun.${ship}.loop${(player.level ?? 1) >= 8 ? '.hi' : ''}`;
    this.idle = 0;
    this.x = e.x;
    if (this.front?.stopped) this.front = null;
    if (this.run?.stopped) this.run = null;
    if (!this.front) {
      this.ship = ship;
      this.since = this.began = t;
      this.contact = -9;
      voices.play('gun.' + ship, t, { x: e.x });
      this.front = voices.play(loop, t, { x: e.x, delay: 0.03, hold: 0.05 });
    } else if (this.front.name !== loop) {
      voices.stop(this.front, t, 0.05);
      this.since = t;
      this.front = voices.play(loop, t, { x: e.x, hold: 0.05 });
    }
    if (!this.run) this.run = voices.play(`gun.${ship}.run`, t, { x: e.x, gain: -60 });
  }
  touch(t, grip) {
    if (t - this.touched > FRESH) {
      this.contact = t;
      this.grip = grip;
    }
    this.touched = t;
  }
  rise(t) {
    this.since = t;
  }
  follow(player, t, dt) {
    if (!this.front) return;
    this.idle += dt;
    if (this.idle > LET_GO) return this.release(t);
    const { voices } = this.sounds, x = player?.x ?? this.x,
      open = Math.max(Math.exp(-Math.max(0, t - this.since - OPEN) / SETTLE), this.grip * Math.exp(-Math.max(0, t - this.contact - 0.12) / 0.25)),
      turn = (open * Math.PI) / 2;
    voices.steer(this.front, t, { x, gain: decibels(Math.sin(turn)) });
    if (this.run) voices.steer(this.run, t, { x, gain: decibels(Math.cos(turn)) - 2 * Math.min(1, (t - this.began) / 8) });
  }
  release(t, quiet = false) {
    if (!this.front) return;
    for (const v of [this.front, this.run]) this.sounds.voices.stop(v, t, 0.025);
    this.front = this.run = null;
    if (!quiet) this.sounds.play('gun.' + this.ship + '.tail', { x: this.x });
  }
}
const struck = (name, grip, every) => (c, e, g, t) => {
  c.trigger.touch(t, grip);
  if (t < (c.due.get(name) ?? 0)) return;
  const worn = c.tire('hit', 0.18, 1.1);
  c.due.set(name, t + every * (0.6 + 1.6 * c.random() + worn));
  c.play(name, { x: e.x, gain: -7 * worn });
};
const steel = struck('hit.armour', 0.6, 0.17);
function drain(c, e, g, t) {
  const plate = g.boss?.plate;
  if (!plate) return steel(c, e, g, t);
  c.trigger.touch(t, 0.6);
  if (t < (c.due.get('plate') ?? 0)) return;
  c.due.set('plate', t + 0.15 + 0.08 * c.random());
  c.play('plate.hit', { x: e.x, gain: -5 * c.tire('plate', 0.12, 1.2), rate: 1 + 0.35 * (1 - plate.left) });
}
const weary = name => (c, e) => c.play(name, { x: e.x, gain: -6 * c.tire('dart', 0.25, 2) });
const burst = (at, gain, side) => [at, 'boss.burst', gain, side],
  BURSTS = [0.12, 0.3, 0.52, 0.66, 0.9, 1.02].map((at, i) => burst(at, i - 6));
const DEATHS = {
  1: [[0.05, 'vesper.fail'], ...BURSTS, [1.34, 'boss.end', 2], [2, 'water.large', 3, -90], [2.35, 'water.large', 1, 110]],
  2: [
    ...BURSTS,
    [0.3, 'aurelia.cold', 1, -126],
    [0.8, 'aurelia.cold', 1, 126, 0.88],
    [1.34, 'boss.end', 2],
    [1.5, 'aurelia.pool', 0, 0],
    [2.28, 'water.large', 3, 60],
    [2.65, 'water.large', 1, -110],
  ],
  3: [
    ...Array.from({ length: 7 }, (_, i) => burst(0.12 + 0.16 * i, i - 8, (i % 2 ? 1 : -1) * (150 - 16 * i))),
    [0.1, 'crown.sunder'],
    [1.14, 'boss.end', 2],
    [2.3, 'crown.fall'],
  ],
  4: [
    burst(0.12, -6, 120),
    burst(0.26, -4, -90),
    [0.34, 'boss.end', 1],
    burst(0.6, -2, -170),
    burst(0.8, -3, 120),
    [0.9, 'leviathan.sink', 0, -80],
    burst(1.1, -3, -60),
    burst(1.5, -5, 170),
    [1.9, 'leviathan.sink', -2, 90, 0.86],
    burst(1.9, -6, 20),
  ],
  5: [
    burst(0.2, -2, -150),
    [0.2, 'halcyon.wing', 0, -170],
    burst(0.5, -2, 150),
    [0.5, 'halcyon.wing', -1, 170, 0.9],
    burst(0.8, -1),
    [1.14, 'boss.end', 2],
    burst(1.6, -7, 30),
  ],
  6: [
    ...Array.from({ length: 5 }, (_, i) => [0.2 + 0.28 * i, 'sovereign.crack', i * 0.7 - 1, (i % 2 ? 1 : -1) * 70]),
    [0.28, 'sovereign.strain'],
    [1.44, 'boss.end', 1],
    [1.6, 'mirror.break'],
    [2.1, 'sovereign.rain'],
  ],
};
const collapse = (x, stage) => ({ x, parts: [...(DEATHS[stage] ?? DEATHS[1])].sort((a, b) => a[0] - b[0]) });
const clip = v => Math.max(-1, Math.min(1, v));
function brush(c, e, g) {
  if (!c.once('brush')) return;
  const at = panOf(g.player?.x), side = e.x < (g.player?.x ?? 270) ? -1 : 1, near = Math.max(0, Math.min(1, e.value));
  c.play('brush', {
    sweep: [clip(at + side * 0.12), clip(at + side * 0.75)],
    gain: -6 * (1 - near) - 5 * c.tire('brush', 0.22, 0.7),
    rate: 0.92 + near * 0.22,
  });
}
const CHAIN = [0, 4, 2, 7, 4, 9, 7, 12, 9];
function medal(c, e, g, t) {
  if (!c.once('medal')) return;
  if (t - (c.medalAt ?? -9) > 0.7) c.medals = 0;
  c.medalAt = t;
  const k = c.medals++;
  c.play('medal', { x: e.x, gain: (Number(e.value) || 1) * 0.6 - Math.min(6, k * 0.6), rate: 2 ** (CHAIN[Math.min(k, 7 + (k % 2))] / 12) });
}

const BOSS_SHOT = { 2: 'aurelia.shot', 3: 'crown.shot', 4: 'leviathan.shot', 5: 'halcyon.shot', 6: 'sovereign.shot' };
const locking = (c, e) => c.play('alert.charge', { x: e.x, gain: -5 * c.tire('charge', 0.3, 5) }),
  home = (stage, name, other) => (c, e, g, t) => (g.boss && g.stage === stage ? c.play(name, { x: e.x }) : c.has('bossDown') || other(c, e, g, t));
const opening = (c, e, g) => c.play(g.stage === 3 ? 'crown.gate' : 'boss.open', { x: e.x });

export const HANDLERS = {
  shoot: (c, e, g, t) => c.trigger.pull(e, g.player ?? {}, t),
  missileLaunch: p('missile'),
  sidewinderLaunch: weary('sidewinder'),
  torpedoLaunch: p('torpedo'),
  reflect: p('reflect'),
  orbitalEat: weary('intercept'),
  flakEat: weary('intercept'),
  chipHit: struck('hit.chip', 0.45, 0.16),
  railHit: struck('hit.rail', 0.45, 0.16),
  missileHit: p('hit.missile'),
  bossArmorHit: drain,
  bossCoreHit: struck('hit.core', 0.75, 0.17),
  rollStrike: p('roll.strike'),
  explode,
  squadronBonus: p('squadron', { x: 270, delay: 0.09 }),
  routeBonus: p('route'),
  drop: p('drop'),
  pickup,
  powerUp: (c, e, g, t) => (c.trigger.rise(t), c.play('power.up', { x: e.x, delay: c.has('pickup') ? 0.075 : 0, rate: step(Number(e.value) || 0) })),
  shieldUp: (c, e) => c.has('pickup') || c.play('shield.up', { x: e.x }),
  escortJoin: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }),
  signatureUp: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }),
  reflectorUp: (c, e) => c.has('pickup') || c.play('reflector.up', { x: e.x }),
  reflectorDown: (c, e) => c.has('playerHit') || c.play('reflector.down', { x: e.x }),
  extend: p('extend', { x: 270 }),
  salvageRecover: (c, e) => c.once('salvage') && c.play('salvage.get', { x: e.x, rate: step(c.chain++) }),
  salvageExpire: p('salvage.lost'),
  arsenalScatter: p('scatter', { delay: 0.12 }),
  shieldHit: (c, e) => c.has('shieldBreak') || c.play('shield.hit', { x: e.x }),
  shieldBreak: p('shield.break'),
  shieldRestore: (c, e) => c.has('bomb') || c.play('shield.restore', { x: e.x }),
  playerHit: (c, e) => c.has('lifeLost') || c.play('player.hit', { x: e.x }),
  lifeLost: p('player.lost'),
  brush,
  medal,
  wakeReady: p('wake.ready'),
  roll: (c, e) => c.has('wakeRoll') || c.play('roll', { x: e.x }),
  wakeRoll: p('roll.wake'),
  wakeConvert: (c, e) => c.play('convert', { x: e.x, rate: step(c.chain++) }),
  bomb: (c, e) => c.play('bomb.' + (e.value === 'barrier' || e.value === 'storm' ? e.value : 'nova'), { x: 270 }),
  wave: (c, e) => {
    const heavy = HEAVY_WAVE.has(e.value), name = heavy ? 'flyby.heavy' : 'flyby.light', side = (c.wing = -c.wing);
    c.play(name, { delay: 0.35, sweep: [-0.7 * side, 0.6 * side] });
    c.play('flyby.light', { delay: heavy ? 1 : 0.75, sweep: [0.7 * side, -0.5 * side], gain: -2, rate: 1.12 });
  },
  flank: c => {
    for (const side of [-1, 1]) c.play('flyby.light', { sweep: [0.85 * side, 0], delay: side > 0 ? 0.3 : 0.06, gain: 3 });
  },
  lane: p('alert.lane', { x: 270 }),
  lanceLock: home(3, 'crown.lock', locking),
  laserWarn: home(5, 'halcyon.lattice', locking),
  empCharge: home(5, 'halcyon.charge', locking),
  flakMark: p('alert.lane', { x: 270 }),
  lanceFire: home(3, 'crown.lance', p('beam.fire')),
  laserFire: home(5, 'halcyon.beam', p('beam.fire')),
  lanceCancel: opening,
  bossEnter: p('boss.enter', { x: 270 }),
  bossPhase: (c, e, g) => {
    const last = Number(e.value) > 2;
    c.play(last ? 'boss.last' : 'boss.phase', { x: 270 });
    if (g.stage === 6) c.play('mirror.break', { x: e.x, gain: -5, rate: last ? 0.9 : 1.15 });
  },
  bossGuard: home(2, 'aurelia.doors', p('boss.guard')),
  bossGuardEnd: (c, e) => c.has('bossPhase') || c.play('boss.open', { x: e.x }),
  bossShot: (c, e, g) => c.play(BOSS_SHOT[g.stage] ?? 'boss.shot', { x: e.x }),
  bossDown: (c, e, g) => {
    c.play('boom.boss', { x: e.x });
    c.falling = collapse(e.x, g.stage);
  },
  plateCrack: (c, e, g) => {
    const second = Number(e.value) > 1;
    c.play('plate.crack', { x: e.x, gain: second ? 1.5 : 0, rate: second ? 0.85 : 1 });
    if (g.stage === 2) c.play('aurelia.craze', { x: e.x, gain: second ? 1 : -1 });
  },
  plateBreak: (c, e) => c.has('bossDown') || c.play('plate.break', { x: e.x }),
  reactorOpen: (c, e) => {
    c.play('aurelia.crane', { x: e.x });
    c.play('reactor.open', { x: e.x, delay: 0.6 });
  },
  coreExposed: home(4, 'leviathan.open', opening),
  reactorBreak: (c, e) => {
    c.play('reactor.break', { x: e.x });
    c.play('aurelia.cold', { x: e.x, delay: 0.45 });
  },
  broadside: p('leviathan.broadside'),
  turretDown: (c, e, g) => c.play(g.boss && g.stage === 4 ? 'leviathan.turret' : 'boom.medium', { x: e.x }),
  bayDown: (c, e) => c.play(e.value === 'boss' ? 'halcyon.bay' : 'boom.medium', { x: e.x }),
  gunnerFire: p('shot.fan'),
  echoFire: p('shot.fast'),
  flakBurst: p('boom.small'),
  mineBurst: p('boom.medium'),
  empPulse: p('halcyon.pulse'),
  hullEnter: p('flyby.heavy'),
  foundryEnter: p('flyby.heavy'),
  stationEnter: p('flyby.heavy'),
  satelliteEnter: p('flyby.heavy'),
  boxEnter: p('flyby.heavy'),
  squadronEnter: p('flyby.light'),
  skyAceDodge: p('flyby.light', { rate: 1.3 }),
  droneLaunch: home(5, 'halcyon.hatch', p('sidewinder', { gain: -3 })),
  hullDown: p('boom.huge'),
  foundryDown: p('boom.huge'),
  stationDown: p('boom.huge'),
  scavengerSteal: p('salvage.lost'),
  scavengerEscape: p('salvage.lost'),
  scavengerDrop: p('drop'),
  tetherLaunch: (c, e) => {
    c.reel = c.play('sovereign.tether', { x: e.x }) ?? c.reel;
  },
  tetherCut: (c, e, g, t) => {
    c.unreel(g, t);
    c.play('salvage.get', { x: e.x });
  },
  tetherLost: (c, e, g, t) => {
    c.unreel(g, t);
    c.play('salvage.lost', { x: e.x });
  },
  sovereignGrow: p('sovereign.grow'),
  mirrorCopy: p('mirror.copy'),
  echoSpawn: p('shot.fast'),
  shardBreak: p('intercept'),
};
const VOLLEY = 12;
export const PRIORITY = new Set([
  'playerHit', 'lifeLost', 'bomb', 'shieldBreak', 'shieldHit', 'lane', 'flank', 'lanceLock', 'lanceFire', 'laserWarn', 'empCharge', 'flakMark',
  'bossEnter', 'bossPhase', 'bossDown', 'pickup', 'powerUp', 'extend', 'squadronBonus', 'roll', 'wakeRoll', 'arsenalScatter', 'shoot',
]);
export const QUIET = new Set([
  'hit', 'graze', 'rollReady', 'enemyDown', 'special', 'shipSelect', 'stage', 'pause', 'summary', 'gameover', 'victory', 'actTwo', 'actTwoComplete',
  'stationTurretDown', 'mirrorEscortDown', 'satelliteDown', 'empClear', 'shardCurtain', 'wingBreak', 'mirrorShatter',
]);

export class Events {
  constructor(voices) {
    this.voices = voices;
    this.ships = new Set(['kestrel', 'manta', 'wraith']);
    this.trigger = new Trigger(this);
    this.wing = 1;
    this.chain = 0;
    this.chainAt = -9;
    this.siren = null;
    this.tired = new Map();
    this.due = new Map();
    this.falling = null;
    this.reel = null;
    this.cries = new Set();
    this.shore = null;
    this.laneAt = -9;
    this.tells = new Tells(this);
    this.batch = { types: new Set(), booms: 0, used: new Set() };
  }
  random() {
    return this.voices.random();
  }
  has(type) {
    return this.batch.types.has(type);
  }
  once(key) {
    if (this.batch.used.has(key)) return false;
    this.batch.used.add(key);
    return true;
  }
  tire(key, add, rest) {
    const was = this.tired.get(key), now = was ? was.level * Math.exp(-(this.now - was.at) / rest) : 0;
    this.tired.set(key, { level: Math.min(1, now + add), at: this.now });
    return now;
  }
  play(name, options) {
    return this.voices.play(name, this.now, options);
  }
  dispatch(events, game, t) {
    this.now = t;
    this.batch = { types: new Set(events.map(e => e?.type)), booms: events.filter(e => e?.type === 'explode').length, used: new Set() };
    if (this.has('salvageRecover') || this.has('wakeConvert')) {
      if (t - this.chainAt > 1) this.chain = 0;
      this.chainAt = t;
    }
    for (const first of [true, false]) for (const e of events) if (e && PRIORITY.has(e.type) === first) HANDLERS[e.type]?.(this, e, game, t);
  }
  unreel(g, t) {
    if (!g.enemies?.some(e => e.type === 'tether' && !e.dead)) this.voices.stop(this.reel, t, 0.03);
  }
  fall(s) {
    if (!this.falling) return;
    if (s.interlude < 0) {
      this.falling = null;
      return;
    }
    const { x, parts } = this.falling, now = s.interlude * s.interludeLength;
    while (parts.length && parts[0][0] <= now) {
      const [, name, gain = 0, side, rate] = parts.shift();
      this.play(name, { x: name === 'boss.end' ? 270 : x + (side ?? 220 * (this.random() - 0.5)), gain, rate });
    }
  }
  flocks(game, s) {
    if (s.time < this.criedAt) this.cries.clear();
    this.criedAt = s.time;
    for (const cry of criesAt(s.stage, game.scroll || 0))
      if (!this.cries.has(cry.id)) {
        this.cries.add(cry.id);
        this.play('gull', { x: cry.x });
      }
  }
  ending(s, t) {
    if (s.screen !== 'end' || s.outcome !== 'victory') {
      this.shore = null;
      return;
    }
    this.shore ??= { from: t, cries: [1.6, 4.2, 8.5, 12.4] };
    if (t - this.shore.from >= this.shore.cries[0]) this.play('gull', { x: 60 + 420 * this.random(), gain: 1 - this.shore.cries.shift() / 4 });
  }
  watch(game, dt, s, t) {
    this.now = t;
    this.fall(s);
    this.ending(s, t);
    if (!s.live) {
      this.voices.stop(this.siren, t, 0.02);
      this.siren = null;
      this.trigger.release(t, true);
      return;
    }
    this.trigger.follow(game.player, t, dt * (game.tempo ?? 1));
    if (s.warning >= 0 && s.warning < 0.95) {
      if (!this.siren) this.siren = this.play('alert.boss', { x: 270, offset: s.warning > 0.02 ? s.warning * 3.2 : 0 });
    } else this.siren = null;
    if (s.critical && !this.wasCritical) this.play('critical', { x: 270, delay: 0.35 });
    this.wasCritical = s.critical;
    const strike = lightningAt(s.time, s.stage);
    if (!strike) this.strike = null;
    else if (strike.id !== this.strike) {
      this.strike = strike.id;
      this.play('thunder', { x: strike.x * 540, delay: 0.15 + strike.distance * 1.5, gain: -7 * strike.distance });
    }
    if (!(dt > 0)) return;
    this.tells.watch(game, s);
    this.flocks(game, s);
    const seen = {}, volley = { x: 0, n: 0 };
    for (let i = game.bullets.length - 1; i >= 0 && i > game.bullets.length - 90; i--) {
      const b = game.bullets[i];
      if (b.age > dt + 0.004 || b.dead) continue;
      volley.x += b.x;
      volley.n++;
      const name = SHOT[b.kind];
      if (name) {
        const k = (seen[name] ||= { x: 0, n: 0 });
        k.x += b.x;
        k.n++;
      }
    }
    if (this.has('lane')) this.laneAt = t;
    if (volley.n >= VOLLEY && t - this.laneAt > 1)
      this.play('shot.volley', { x: volley.x / volley.n, gain: Math.min(3, (volley.n - VOLLEY) / 6) - 4 * this.tire('volley', 0.3, 4) });
    if (s.boss || this.has('lane')) return;
    for (const [name, k] of Object.entries(seen)) this.play(name, { x: k.x / k.n });
  }
}
