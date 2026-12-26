import { lightningAt } from '../timeline.js';

const LARGE = new Set(['bomber', 'carrier', 'hull', 'boxBomber', 'satellite']), HUGE = new Set(['mini', 'station', 'foundry']), MEDIUM = new Set(['ace', 'turret', 'gunboat', 'hullTurret', 'skyAce', 'tailGunner', 'mirrorEscort', 'foundryBay', 'stationTurret', 'wing']);
const PICKUP = { power: 'pick.power', shield: 'pick.shield', bomb: 'pick.bomb', life: 'pick.life', score: 'pick.score', escort: 'pick.weapon', sidewinder: 'pick.weapon', signature: 'pick.weapon', reflector: 'reflector.up' };
const SHOT = { red: 'shot.small', amber: 'shot.fan', rose: 'shot.fan', cyan: 'shot.fast', magenta: 'shot.heavy', violet: 'shot.heavy', void: 'shot.heavy' };
const LADDER = [0, 2, 4, 7, 9], step = n => 2 ** (LADDER[((n % 5) + 5) % 5] / 12);
const HEAVY_WAVE = new Set(['bomber', 'mini', 'turret', 'destroyer', 'cruiser', 'foundry1', 'foundry2', 'gate']);
const p = (name, extra) => (c, e) => c.play(name, { x: e.x, ...extra });

function explode(c, e, g) {
  if (e.value === 'boss') return;
  const size = HUGE.has(e.value) ? 'huge' : LARGE.has(e.value) ? 'large' : MEDIUM.has(e.value) ? 'medium' : 'small';
  c.play('boom.' + size, { x: e.x, gain: size === 'small' && c.batch.booms > 3 ? -2.5 : 0 });
  if (g.stage > 4) return;
  if (size === 'small') { if (c.random() < 0.45) c.play('water.small', { x: e.x, delay: 0.2 + c.random() * 0.12 }); }
  else c.play(size === 'medium' ? 'water.small' : 'water.large', { x: e.x, delay: size === 'huge' ? 0.5 : 0.28 });
}
function pickup(c, e) {
  c.play(PICKUP[e.value] ?? 'pick.score', { x: e.x });
}
const LET_GO = 0.17, SETTLE = 4;
class Trigger {
  constructor(sounds) { this.sounds = sounds; this.voice = null; this.last = -9; this.since = 0; }
  pull(e, player, t) {
    const { voices, ships } = this.sounds, ship = ships.has(player.shipId) ? player.shipId : 'kestrel', loop = `gun.${ship}.loop${(player.level ?? 1) >= 8 ? '.hi' : ''}`;
    this.last = t; this.x = e.x;
    if (this.voice?.stopped) this.voice = null;
    if (!this.voice) { this.ship = ship; this.since = t; voices.play('gun.' + ship, t, { x: e.x }); this.voice = voices.play(loop, t, { x: e.x, delay: 0.03, hold: 0.05 }); }
    else if (this.voice.name !== loop) { voices.stop(this.voice, t, 0.05); this.voice = voices.play(loop, t, { x: e.x, gain: -SETTLE, hold: 0.05 }); }
  }
  follow(player, t) {
    if (!this.voice) return;
    if (t - this.last > LET_GO) return this.release(t);
    const settled = 1 - Math.exp(-Math.max(0, t - this.since - 0.2) / 0.3); this.sounds.voices.steer(this.voice, t, { x: player?.x ?? this.x, gain: -SETTLE * settled });
  }
  release(t, quiet = false) { if (!this.voice) return; this.sounds.voices.stop(this.voice, t, 0.025); this.voice = null; if (!quiet) this.sounds.play('gun.' + this.ship + '.tail', { x: this.x }); }
}

const BOSS_SHOT = { 2: 'aurelia.shot', 3: 'crown.shot', 4: 'leviathan.shot', 5: 'halcyon.shot', 6: 'sovereign.shot' };
const opening = (c, e, g) => c.play(g.stage === 3 ? 'crown.gate' : 'boss.open', { x: e.x });

export const HANDLERS = {
  shoot: (c, e, g, t) => c.trigger.pull(e, g.player ?? {}, t), missileLaunch: p('missile'), sidewinderLaunch: p('sidewinder'), torpedoLaunch: p('torpedo'),
  reflect: p('reflect'), orbitalEat: p('intercept'), flakEat: p('intercept'),
  chipHit: p('hit.chip'), railHit: p('hit.rail'), missileHit: p('hit.missile'), bossArmorHit: p('hit.armour'), bossCoreHit: p('hit.core'), rollStrike: p('roll.strike'),
  explode, squadronBonus: p('squadron', { x: 270, delay: 0.09 }), drop: p('drop'), pickup,
  powerUp: (c, e) => c.play('power.up', { x: e.x, delay: c.has('pickup') ? 0.075 : 0, rate: step(Number(e.value) || 0) }),
  shieldUp: (c, e) => c.has('pickup') || c.play('shield.up', { x: e.x }), escortJoin: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }), signatureUp: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }), reflectorUp: (c, e) => c.has('pickup') || c.play('reflector.up', { x: e.x }),
  reflectorDown: (c, e) => c.has('playerHit') || c.play('reflector.down', { x: e.x }), extend: p('extend', { x: 270 }),
  salvageRecover: (c, e) => c.once('salvage') && c.play('salvage.get', { x: e.x, rate: step(c.chain++) }), salvageExpire: p('salvage.lost'), arsenalScatter: p('scatter', { delay: 0.12 }),
  shieldHit: (c, e) => c.has('shieldBreak') || c.play('shield.hit', { x: e.x }), shieldBreak: p('shield.break'), shieldRestore: (c, e) => c.has('bomb') || c.play('shield.restore', { x: e.x }),
  playerHit: (c, e) => c.has('lifeLost') || c.play('player.hit', { x: e.x }), lifeLost: p('player.lost'),
  brush: (c, e) => c.once('brush') && c.play('graze', { x: e.x, gain: -7 * (1 - e.value), rate: 1 + e.value * 0.3 }), medal: (c, e) => c.once('medal') && c.play('pick.score', { x: e.x, gain: -5, rate: step(c.medals = ((c.medals ?? -1) + 1) % 10) }), wakeReady: p('wake.ready'), roll: (c, e) => c.has('wakeRoll') || c.play('roll', { x: e.x }), wakeRoll: p('roll.wake'), wakeConvert: (c, e) => c.play('convert', { x: e.x, rate: step(c.chain++) }),
  bomb: (c, e) => c.play('bomb.' + (e.value === 'barrier' || e.value === 'storm' ? e.value : 'nova'), { x: 270 }),
  wave: (c, e) => { const heavy = HEAVY_WAVE.has(e.value), name = heavy ? 'flyby.heavy' : 'flyby.light', side = c.wing = -c.wing; c.play(name, { delay: 0.35, sweep: [-0.7 * side, 0.6 * side] }); c.play('flyby.light', { delay: heavy ? 1 : 0.75, sweep: [0.7 * side, -0.5 * side], gain: -2, rate: 1.12 }); },
  flank: c => { for (const side of [-1, 1]) c.play('flyby.light', { sweep: [0.85 * side, 0], delay: side > 0 ? 0.3 : 0.06, gain: 3 }); },
  lane: p('alert.lane', { x: 270 }), lanceLock: p('alert.charge'), laserWarn: p('alert.charge'), empCharge: p('alert.charge'), flakMark: p('alert.lane', { x: 270 }), lanceFire: p('beam.fire'), laserFire: p('beam.fire'), lanceCancel: opening,
  bossEnter: p('boss.enter', { x: 270 }), bossPhase: p('boss.phase'), bossGuard: p('boss.guard'), bossGuardEnd: (c, e) => c.has('bossPhase') || c.play('boss.open', { x: e.x }), bossShot: (c, e, g) => c.play(BOSS_SHOT[g.stage] ?? 'boss.shot', { x: e.x }), bossDown: p('boom.boss', { x: 270 }),
  reactorOpen: p('reactor.open'), coreExposed: opening, reactorBreak: p('reactor.break'), broadside: p('leviathan.broadside'), turretDown: (c, e, g) => c.play(g.boss && g.stage === 4 ? 'leviathan.turret' : 'boom.medium', { x: e.x }), bayDown: (c, e) => c.play(e.value === 'boss' ? 'halcyon.bay' : 'boom.medium', { x: e.x }), gunnerFire: p('shot.fan'), echoFire: p('shot.fast'), flakBurst: p('boom.small'), mineBurst: p('boom.medium'), empPulse: p('halcyon.pulse'),
  hullEnter: p('flyby.heavy'), foundryEnter: p('flyby.heavy'), stationEnter: p('flyby.heavy'), satelliteEnter: p('flyby.heavy'), boxEnter: p('flyby.heavy'), squadronEnter: p('flyby.light'), skyAceDodge: p('flyby.light', { rate: 1.3 }), droneLaunch: p('sidewinder', { gain: -3 }),
  hullDown: p('boom.huge'), foundryDown: p('boom.huge'), stationDown: p('boom.huge'), wingBreak: p('boom.huge', { delay: 0.5 }), mirrorShatter: p('mirror.break', { delay: 0.3 }), scavengerSteal: p('salvage.lost'), scavengerEscape: p('salvage.lost'), scavengerDrop: p('drop'), tetherLaunch: p('flyby.light', { rate: 0.8 }), tetherCut: p('salvage.get'), tetherLost: p('salvage.lost'), sovereignGrow: p('boss.guard'), mirrorCopy: p('mirror.copy'), echoSpawn: p('shot.fast'), shardBreak: p('intercept'),
};
export const PRIORITY = new Set(['playerHit', 'lifeLost', 'bomb', 'shieldBreak', 'shieldHit', 'lane', 'flank', 'lanceLock', 'lanceFire', 'laserWarn', 'empCharge', 'flakMark', 'bossEnter', 'bossPhase', 'bossDown', 'pickup', 'powerUp', 'extend', 'squadronBonus', 'roll', 'wakeRoll', 'arsenalScatter', 'shoot']);
export const QUIET = new Set(['hit', 'graze', 'rollReady', 'enemyDown', 'special', 'shipSelect', 'stage', 'pause', 'summary', 'gameover', 'victory', 'actTwo', 'actTwoComplete', 'stationTurretDown', 'mirrorEscortDown', 'satelliteDown', 'empClear', 'shardCurtain']);

export class Events {
  constructor(voices) { this.voices = voices; this.ships = new Set(['kestrel', 'manta', 'wraith']); this.trigger = new Trigger(this); this.wing = 1; this.chain = 0; this.chainAt = -9; this.siren = null; this.batch = { types: new Set(), booms: 0, used: new Set() }; }
  random() { return this.voices.random(); }
  has(type) { return this.batch.types.has(type); }
  once(key) { if (this.batch.used.has(key)) return false; this.batch.used.add(key); return true; }
  play(name, options) { return this.voices.play(name, this.now, options); }
  dispatch(events, game, t) {
    this.now = t; this.batch = { types: new Set(events.map(e => e?.type)), booms: events.filter(e => e?.type === 'explode').length, used: new Set() };
    if (this.has('salvageRecover') || this.has('wakeConvert')) { if (t - this.chainAt > 1) this.chain = 0; this.chainAt = t; }
    for (const first of [true, false]) for (const e of events) if (e && PRIORITY.has(e.type) === first) HANDLERS[e.type]?.(this, e, game, t);
  }
  watch(game, dt, s, t) {
    this.now = t;
    if (!s.live) { this.voices.stop(this.siren, t, 0.02); this.siren = null; this.trigger.release(t, true); return; }
    this.trigger.follow(game.player, t);
    if (s.warning >= 0 && s.warning < 0.95) { if (!this.siren) this.siren = this.play('alert.boss', { x: 270, offset: s.warning > 0.02 ? s.warning * 3.2 : 0 }); } else this.siren = null;
    if (s.critical && !this.wasCritical) this.play('critical', { x: 270, delay: 0.35 }); this.wasCritical = s.critical;
    const strike = lightningAt(s.time, s.stage); if (!strike) this.strike = null; else if (strike.id !== this.strike) { this.strike = strike.id; this.play('thunder', { x: strike.x * 540, delay: 0.15 + strike.distance * 1.5, gain: -7 * strike.distance }); }
    if (s.boss || !(dt > 0)) return;
    const seen = {};
    for (let i = game.bullets.length - 1; i >= 0 && i > game.bullets.length - 90; i--) { const b = game.bullets[i]; if (b.age > dt + 0.004 || b.dead) continue; const name = SHOT[b.kind]; if (name) { const k = seen[name] ||= { x: 0, n: 0 }; k.x += b.x; k.n++; } }
    if (this.has('lane')) return;
    for (const [name, k] of Object.entries(seen)) this.play(name, { x: k.x / k.n });
  }
}
