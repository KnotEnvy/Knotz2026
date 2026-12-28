import { SECTORS as BOOK, STAGES } from '../campaign.js';
import { CAST_CUES } from './cast.js';
import { CHEERS, collapse } from './downfall.js';
import { CRAFT } from './passes.js';
import { panOf } from './voices.js';
import { MIDBOSS } from './tells.js';
import { SALUTE, inKey } from './wings.js';

const LARGE = new Set(['bomber', 'carrier', 'hull', 'boxBomber', 'puffer']), HUGE = new Set(['mini', 'station', 'foundry']),
  MEDIUM = new Set(['ace', 'turret', 'fireboat', 'periscope', 'hullTurret', 'skyAce', 'tailGunner', 'mirrorEscort', 'foundryBay', 'stationTurret', 'wing', 'tug', 'balloonist', 'copycat']);
const GUN_RATES = { bay: 0.68, nose: 0.8, back: 0.9, waist: 1.08, tail: 1.25 };
const LIDS = new Set(['hullTurret', 'tailGunner', 'foundryBay', 'stationTurret']);
const SINKS = new Set(['turret', 'fireboat', 'periscope', 'tug']), quench = (c, e) => c.play('hull.quench', { x: e.x, delay: 1.5 });
const SLAM = { 1: { gain: -4.5, rate: 1.14 }, 2: { gain: -8, rate: 0.72 } };
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16], step = n => 2 ** (LADDER[Math.max(0, n) % 8] / 12);
const HEAVY_WAVE = new Set(['bomber', 'mini', 'turret', 'destroyer', 'cruiser', 'foundry1', 'foundry2', 'gate']);
const p = (name, extra) => (c, e) => c.play(name, { x: e.x, ...extra });

const LITTER = [null, ['fall.wood', 'water.small'], ['fall.metal', 'water.small', 'fall.wood'], ['fall.metal', 'water.small'], ['fall.metal', 'water.small'], ['fall.away']], DROPS = { 5: 0.35 };
function remains(c, e, stage, size) {
  const litter = LITTER[stage], x = e.x + (e.vx || 0) * 0.3;
  if (!litter) return;
  if (size === 'small') {
    if (c.random() < (DROPS[stage] ?? 0.6)) c.play(litter[Math.floor(c.random() * litter.length)], { x, delay: (stage > 4 ? 0.2 : 0.55) + c.random() * 0.25, gain: -1.5 });
    return;
  }
  if (stage > 4) {
    c.play('fall.away', { x, delay: 0.3, rate: size === 'medium' ? 0.85 : 0.62, gain: 2 });
    return;
  }
  if (size !== 'medium') c.play('water.large', { x, delay: size === 'huge' ? 0.5 : 0.28 });
  else c.play(SINKS.has(e.value) ? 'water.small' : 'fall.heavy', { x, delay: 0.32 });
}
function explode(c, e, g) {
  if (e.value === 'boss' || e.value === 'giant' || e.value === 'giantPart') return;
  if (e.value === 'hunter') return c.power.seize(e, g);
  const middle = e.value === 'mini' && MIDBOSS[g.stage];
  if (middle) {
    c.play('boom.huge', { x: e.x, gain: -2 });
    c.play(middle + '.down', { x: e.x });
    c.wrecks.guest(e, g.stage);
    return;
  }
  if (c.wrecks.takes(e)) {
    c.wrecks.doom(e, g);
    if (!e.wreck) remains(c, e, g.stage, 'small');
    return;
  }
  const size = HUGE.has(e.value) ? 'huge' : LARGE.has(e.value) ? 'large' : MEDIUM.has(e.value) ? 'medium' : 'small';
  if (size === 'small') c.wrecks.crack(e.x, 0, 1);
  else c.play('boom.' + size, { x: e.x });
  if (e.value === 'turret') c.wrecks.boat(e);
  else remains(c, e, g.stage, size);
  if (LIDS.has(e.value)) c.wrecks.lid(e, g);
  if (SINKS.has(e.value) && e.value !== 'turret') quench(c, e);
}
const SQUEALS = [1.3, 0.98, 1.52, 1.14];
const FRESH = 0.7;
const struck = (name, grip, every, first) => (c, e, g, t) => {
  c.trigger.touch(t, grip);
  const fresh = first && t - (c.touched.get(name) ?? -9) > FRESH;
  c.touched.set(name, t);
  if (fresh) {
    c.due.set(name, t + 1.6 * every);
    c.play(name, { x: e.x, ...first });
    return;
  }
  if (t < (c.due.get(name) ?? 0)) return;
  const worn = c.tire('hit', 0.18, 1.1);
  c.due.set(name, t + every * (0.6 + 1.6 * c.random() + worn));
  c.play(name, { x: e.x, gain: -7 * worn });
};
const steel = struck('hit.armour', 0.6, 0.17), deflect = struck('leviathan.deflect', 0.6, 0.2, { gain: 2.5, vary: 0 }),
  hurt = struck('hit.core', 0.75, 0.17, { gain: 2.5, vary: 0, rate: 0.8 }), bites = other => (c, e, g, t) => (e.value === 'hullTurret' && g.stage === 4 && g.boss ? hurt : other)(c, e, g, t);
function drain(c, e, g, t) {
  const plate = g.boss?.plate;
  if (!plate) return (g.stage === 4 ? deflect : steel)(c, e, g, t);
  c.trigger.touch(t, 0.6);
  if (t < (c.due.get('plate') ?? 0)) return;
  c.due.set('plate', t + 0.15 + 0.08 * c.random());
  c.play('plate.hit', { x: e.x, gain: -5 * c.tire('plate', 0.12, 1.2), rate: 1 + 0.35 * (1 - plate.left) });
}
const weary = name => (c, e) => c.play(name, { x: e.x, gain: -6 * c.tire('dart', 0.25, 2) });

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
const FELT = 0.25, SLIP = [2, -3, -10];
function slip(c, g) {
  if (c.combo - g.combo > FELT) SLIP.forEach((k, i) => c.play('medal', { x: 270, delay: 0.16 + 0.15 * i, gain: 4, rate: 2 ** (k / 12) }));
}

const BOSS_SHOT = Object.fromEntries(STAGES.slice(1).map(stage => [stage, BOOK[stage].badge + '.shot']));
const locking = (c, e) => {
    c.play('alert.lines', { x: e.x, rate: 0.7 });
    c.play('alert.charge', { x: e.x, gain: -5 * c.tire('charge', 0.3, 5) });
  },
  home = (stage, name, other) => (c, e, g, t) => {
    if (c.falling || c.has('bossDown')) return;
    if (g.boss && g.stage === stage) c.play(name, { x: e.x });
    else other(c, e, g, t);
  };
const ANSWERS = [[0, 0], [1, -2.5], [2, -1], [1, -4], [3, -1.5], [2, -3.5]], UNBROKEN = [[0, 0], [1, -2.5], [3, -1.5], [1, -4]], CYCLE = 7;
const answer = name => (c, e, g, t) => {
  if (!c.once('answer')) return;
  if (t - (c.answered ?? -9) > CYCLE) c.answers = 0;
  c.answered = t;
  if (g.stage === 6 && e.count > 3) {
    c.play(name, { x: e.x, take: 0, gain: -1, cut: 0.13 });
    c.play(name, { x: e.x, take: 3, gain: 0.5, delay: 0.11 });
    return;
  }
  const turns = g.stage === 6 && g.boss.phase < 2 ? UNBROKEN : ANSWERS, [take, gain] = turns[c.answers++ % turns.length];
  c.play(name, { x: e.x, take, gain });
};
const BEAMS = { 5: answer('halcyon.beam'), 6: answer('sovereign.beam') };
const opening = (c, e, g) => c.play(g.stage === 3 ? 'crown.gate' : 'boss.open', { x: e.x });

export const HANDLERS = {
  shoot: (c, e, g, t) => c.trigger.pull(e, g.player ?? {}, t),
  missileLaunch: p('missile'),
  sidewinderLaunch: weary('sidewinder'),
  torpedoLaunch: (c, e) => {
    c.play('torpedo', { x: e.x });
    if (e.value === 'enemy') c.play('water.small', { x: e.x, delay: 0.14 });
  },
  reflect: p('reflect'),
  orbitalEat: weary('intercept'),
  flakEat: weary('intercept'),
  chipHit: bites(struck('hit.chip', 0.45, 0.16)),
  railHit: bites(struck('hit.rail', 0.45, 0.16)),
  missileHit: p('hit.missile'),
  bossArmorHit: drain,
  bossCoreHit: hurt,
  rollStrike: p('roll.strike'),
  explode,
  squadronBonus: p('squadron', { x: 270, delay: 0.09 }),
  routeBonus: (c, e) => {
    c.play('route', { x: e.x });
    c.play('medal.pour', { x: e.x, delay: 0.3, gain: 2, rate: 1.12 });
  },
  drop: p('drop'),
  pickup: (c, e) => c.finds.picked(e.value, e.x),
  powerUp: (c, e, g, t) => (c.trigger.rise(t), c.has('fullPower') || c.play('power.up', { x: e.x, delay: c.has('pickup') ? 0.075 : 0, rate: step(Number(e.value) || 0) })),
  fullPower: (c, e) => c.play(e.value < 2 ? 'power.again' : 'power.dread', { x: e.x }),
  fullStrike: p('power.strike', { x: 270 }),
  powerFade: (c, e) => c.has('playerHit') || c.play('power.fade', { x: e.x }),
  shieldUp: (c, e) => c.has('pickup') || c.play('shield.up', { x: e.x }),
  escortJoin: (c, e) => c.has('pickup') || c.has('salvageRecover') || c.finds.picked('escort', e.x),
  escortHit: (c, e) => c.has('escortDown') || c.wings.hit(e),
  escortDown: (c, e, g) => c.wings.down(e, g),
  signatureUp: (c, e) => c.has('pickup') || c.has('salvageRecover') || c.play('pick.signature', { x: e.x }),
  reflectorUp: (c, e) => c.has('pickup') || c.play('reflector.up', { x: e.x }),
  reflectorDown: (c, e) => c.has('playerHit') || c.play('reflector.down', { x: e.x }),
  extend: p('extend', { x: 270 }),
  salvageRecover: (c, e) => c.once('salvage') && c.finds.salvaged(e, step(c.chain++)),
  salvageExpire: p('salvage.lost'),
  arsenalScatter: p('scatter', { delay: 0.12 }),
  shieldHit(c, e, g) {
    if (!c.has('shieldBreak')) c.play('shield.hit', { x: e.x });
    slip(c, g);
  },
  shieldBreak: p('shield.break'),
  shieldRestore: (c, e) => c.has('bomb') || c.play('shield.restore', { x: e.x }),
  playerHit(c, e, g) {
    if (c.has('lifeLost')) return;
    c.play('player.hit', { x: e.x });
    slip(c, g);
  },
  lifeLost: p('player.lost'),
  brush,
  medal: (c, e, g, t) => c.finds.medal(e, t),
  wakeReady: p('wake.ready'),
  roll: (c, e) => c.has('wakeRoll') || c.play('roll', { x: e.x }),
  wakeRoll: p('roll.wake'),
  wakeConvert: (c, e) => c.play('convert', { x: e.x, gain: c.chain ? -3.5 : 0, rate: step(c.chain++) }),
  ceasefire: p('convert', { x: 270 }),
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
  laserFire: (c, e, g, t) => (g.boss && BEAMS[g.stage] ? BEAMS[g.stage](c, e, g, t) : c.play('beam.fire', { x: e.x })),
  lanceCancel: opening,
  bossEnter: c => c.arrival || c.play('boss.enter', { x: 270 }),
  bossPhase: (c, e, g) => {
    c.answers = 0;
    const last = Number(e.value) > 2;
    c.play(last ? 'boss.last' : 'boss.phase', { x: 270 });
    if (g.stage === 4) c.play('leviathan.pass', { x: 270, rate: last ? 1.3 : 1 });
    if (g.stage === 6) c.play('mirror.break', { x: e.x, gain: -5, rate: last ? 0.9 : 1.15 });
  },
  bossGuard: home(2, 'aurelia.doors', p('boss.guard')),
  bossGuardEnd: (c, e) => c.has('bossPhase') || c.play('boss.open', { x: e.x }),
  bossShot: (c, e, g) => c.play(BOSS_SHOT[g.stage] ?? 'boss.shot', { x: e.x }),
  bossDown: (c, e, g, t) => {
    c.disarm(t);
    c.play('boom.boss', { x: e.x, ...SLAM[g.stage] });
    c.falling = collapse(e.x, g.stage);
    c.wings.salutes = g.time + SALUTE;
    if (CHEERS[g.stage]) c.later(CHEERS[g.stage], 'folk.cheer', { x: 270 });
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
    c.play('hull.quench', { x: e.x, delay: 0.5, gain: 6 });
  },
  broadside: p('leviathan.broadside'),
  turretDown: (c, e, g) => {
    const deck = g.boss && g.stage === 4;
    c.play(deck ? 'leviathan.turret' : 'boom.medium', { x: e.x });
    if (deck && g.boss.turretsAlive === 2) c.play('boom.large', { x: g.boss.x, delay: 0.22, gain: -1 });
  },
  bayDown: (c, e, g) => c.play(e.value !== 'boss' ? 'boom.medium' : g.boss?.baysAlive ? 'halcyon.bay' : 'halcyon.tear', { x: e.x }),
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
  flightEnter: (c, e, g) => c.play('heron.enter', { sweep: [panOf(e.x), -0.4 * panOf(e.x)], rate: inKey(g.stage) }),
  flightWiped: (c, e, g) => c.play('heron.wiped', { x: (e.x + 270) / 2, delay: 0.1, rate: inKey(g.stage) }),
  flightEscaped: (c, e, g) => c.play('heron.escaped', { x: e.x, gain: e.downed ? 0 : -5, rate: inKey(g.stage) }),
  surfRise: (c, e, g, t) => {
    c.launched = t - (c.launchedAt ?? -9) < 1.2 ? c.launched + 1 : 0;
    c.launchedAt = t;
    c.play('alert.surf', { x: e.x, rate: 0.84 * 2 ** (LADDER[c.launched % LADDER.length] / 24) });
  },
  deckReady: (c, e, g) => c.play('deck.ready', { x: e.x, rate: CRAFT[g.player?.shipId] }),
  deckRun: (c, e, g) => {
    c.run = c.play('deck.run', { x: e.x, rate: 0.5 + 0.5 * (CRAFT[g.player?.shipId] ?? 1) });
    c.later(0.6, 'near.startle', { x: e.x, gain: 1 });
  },
  deckAway: (c, e, g, t) => {
    c.voices.stop(c.run, t, 0.05);
    c.play('deck.away', { x: e.x, rate: 0.5 + 0.5 * (CRAFT[g.player?.shipId] ?? 1) });
  },
  giantShadow: (c, e) => c.giant.comes(e),
  giantFire: (c, e) => c.play('giant.fire', { x: e.x, rate: GUN_RATES[e.value], gain: -4 * c.tire('giant', 0.3, 2) }),
  giantHurt: (c, e) => c.giant.hurt(e),
  giantDown: (c, e) => c.giant.breaks(e),
  giantFall: (c, e) => c.giant.falls(e),
  giantGone: p('giant.loom', { offset: 2.9, edge: 0.5, gain: -9, rate: 1.15 }),
  hunters: (c, e) => c.power.pack(e),
  hunter: (c, e) => c.power.hunter(e),
  sluice: p('sluice', { x: 270 }),
  fuse: (c, e) => c.play('fuse', { sweep: [e.x, e.x + (e.dx || 0)].map(x => panOf(x)) }),
  skyAceDodge: p('flyby.light', { rate: 1.3 }),
  droneLaunch: home(5, 'halcyon.hatch', p('sidewinder', { gain: -3 })),
  hullDown: (c, e) => {
    c.play('boom.huge', { x: e.x });
    quench(c, e);
    c.wrecks.hull(e);
  },
  foundryDown: (c, e) => {
    c.play('boom.huge', { x: e.x });
    c.later(1.75, 'fate.below', { x: e.x, gain: 5, rate: 0.58 });
  },
  stationDown: (c, e) => {
    c.play('boom.huge', { x: e.x });
    c.wrecks.station(e);
  },
  satelliteDown: (c, e) => c.wrecks.satellite(e),
  wreckHit: (c, e) => c.wrecks.hit(e),
  wreckDown: (c, e, g, t) => c.wrecks.down(e, g, t),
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
  shades: (c, e) => c.play('shades', { x: 270, gain: Number(e.value) > 1 ? 1.5 : 0 }),
  mirrorMemory: (c, e) => {
    c.play('mirror.wipe', { x: 270 });
    c.play('place.' + e.value, { x: 270, delay: 0.3, gain: -4 });
  },
  mirrorEscortDown: p('mirror.break', { delay: 0.05, gain: -7, rate: 1.35 }),
  echoSpawn: p('shot.fast'),
  shardBreak: p('intercept'),
  torch: (c, e) => (e.value === 'doused' ? c.play('hull.quench', { x: e.x, delay: 0.5 }) : c.play(e.value === 'lit' ? 'fuse' : 'flyby.light', { x: e.x, rate: 1.3 })),
  hermit: (c, e) =>
    e.value === 'adrift' ||
    c.play(e.value === 'start' ? 'mirror.break' : e.value === 'home' ? 'plate.hit' : 'plate.crack', { x: e.x, ...(e.value === 'start' ? { rate: 1.2 } : e.value === 'home' ? { rate: 0.7, gain: -2 } : { rate: 1.5, gain: -8 }) }),
  puffer: (c, e) => {
    if (e.value === 'sigh') c.play('hull.quench', { x: e.x, gain: -8 });
    else if (e.value === 'strain') {
      c.play('alert.climb', { x: e.x, rate: 1.5 });
      c.play('fuse', { x: e.x, rate: 0.7 });
    } else if (e.value !== 'burst') c.play('plate.hit', { x: e.x, rate: 0.45 + (e.size || 1) * 0.15 });
  },
  fireboat: (c, e) =>
    e.value === 'hiss' ? c.play('water.small', { x: e.x, gain: -5, rate: 1.4 }) : c.play(e.value === 'hose' ? 'water.large' : e.value === 'dry' ? 'hull.quench' : 'plate.hit', { x: e.x, ...(e.value === 'hose' ? { gain: -3 } : { rate: 0.8 }) }),
  periscope: (c, e) =>
    c.play(e.value === 'beat' ? 'alert.dive' : e.value === 'lie' ? 'water.small' : 'water.large', { x: e.x, ...(e.value === 'beat' ? { rate: SQUEALS[(c.squeals = (c.squeals ?? -1) + 1) % SQUEALS.length], gain: -1 } : e.value === 'dive' ? { rate: 0.75, gain: -3 } : { gain: -1 }) }),
  ...CAST_CUES,
  angler: (c, e) => c.play(e.value === 'scramble' ? 'water.small' : 'flyby.light', { x: e.x, ...(e.value === 'run' ? { rate: 0.85, gain: -4 } : { rate: 1.2 }) }),
};

export const PRIORITY = new Set([
  'playerHit', 'lifeLost', 'bomb', 'shieldBreak', 'shieldHit', 'lane', 'flank', 'lanceLock', 'lanceFire', 'laserWarn', 'empCharge', 'flakMark',
  'bossEnter', 'bossPhase', 'bossDown', 'pickup', 'powerUp', 'extend', 'squadronBonus', 'roll', 'wakeRoll', 'arsenalScatter', 'shoot',
]);
