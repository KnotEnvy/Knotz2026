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
  if (e.value === 'sidewinder' || e.value === 'signature') c.play('boss.open', { x: e.x, gain: -9, delay: 0.1, rate: 1.4 });
}
function shoot(c, e, g, t) {
  const player = g.player ?? {}, ship = c.ships.has(player.shipId) ? player.shipId : 'kestrel';
  c.heat = t - c.lastShot > 0.45 ? 0 : Math.min(1, c.heat + (t - c.lastShot) * 4); c.lastShot = t; c.wing = -c.wing;
  c.play('gun.' + ship + ((player.level ?? 1) >= 8 ? '.hi' : ''), { x: e.x + c.wing * 26, gain: -3.5 * c.heat - 1.4 * c.random(), rate: 1 - 0.03 * c.heat });
}

export const HANDLERS = {
  shoot, missileLaunch: p('missile'), sidewinderLaunch: p('sidewinder'), torpedoLaunch: p('torpedo'),
  reflect: p('reflect'), orbitalEat: p('intercept'), flakEat: p('intercept'),
  chipHit: p('hit.chip'), railHit: p('hit.rail'), missileHit: p('hit.missile'), bossArmorHit: p('hit.armour'), bossCoreHit: p('hit.core'), rollStrike: p('roll.strike'),
  explode, squadronBonus: p('squadron', { x: 270, delay: 0.09 }), drop: p('drop'), pickup,
  powerUp: (c, e) => c.play('power.up', { x: e.x, delay: c.has('pickup') ? 0.075 : 0, rate: step(Number(e.value) || 0) }),
  shieldUp: (c, e) => c.has('pickup') || c.play('shield.up', { x: e.x }), escortJoin: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }), signatureUp: (c, e) => c.has('pickup') || c.play('pick.weapon', { x: e.x }), reflectorUp: (c, e) => c.has('pickup') || c.play('reflector.up', { x: e.x }),
  reflectorDown: (c, e) => c.has('playerHit') || c.play('reflector.down', { x: e.x }), extend: p('extend', { x: 270 }),
  salvageRecover: (c, e) => c.once('salvage') && c.play('salvage.get', { x: e.x, rate: step(c.chain++) }), salvageExpire: p('salvage.lost'), arsenalScatter: p('scatter', { delay: 0.12 }),
  shieldHit: (c, e) => c.has('shieldBreak') || c.play('shield.hit', { x: e.x }), shieldBreak: p('shield.break'), shieldRestore: (c, e) => c.has('bomb') || c.play('shield.restore', { x: e.x }),
  playerHit: (c, e) => c.has('lifeLost') || c.play('player.hit', { x: e.x }), lifeLost: p('player.lost'),
  graze: p('graze'), wakeReady: p('wake.ready'), roll: (c, e) => c.has('wakeRoll') || c.play('roll', { x: e.x }), wakeRoll: p('roll.wake'), wakeConvert: (c, e) => c.play('convert', { x: e.x, rate: step(c.chain++) }),
  bomb: (c, e) => c.play('bomb.' + (e.value === 'barrier' || e.value === 'storm' ? e.value : 'nova'), { x: 270 }),
  wave: (c, e) => { const heavy = HEAVY_WAVE.has(e.value), name = heavy ? 'flyby.heavy' : 'flyby.light', side = c.wing; c.play(name, { delay: 0.35, sweep: [-0.7 * side, 0.6 * side] }); c.play('flyby.light', { delay: heavy ? 1 : 0.75, sweep: [0.7 * side, -0.5 * side], gain: -2, rate: 1.12 }); },
  flank: (c, e) => { c.play('alert.flank', { x: 270 }); for (const side of [-1, 1]) c.play('flyby.light', { sweep: [0.85 * side, 0], delay: side > 0 ? 0.3 : 0.06, gain: 3 }); void e; },
  lane: p('alert.lane', { x: 270 }), lanceLock: p('alert.lock'), laserWarn: p('alert.charge'), empCharge: p('alert.charge'), flakMark: p('alert.lane', { x: 270 }), lanceFire: p('beam.fire'), laserFire: p('beam.fire'), lanceCancel: p('boss.open'),
  bossEnter: p('boss.enter', { x: 270 }), bossPhase: p('boss.phase'), bossGuard: p('boss.guard'), bossGuardEnd: (c, e) => c.has('bossPhase') || c.play('boss.open', { x: e.x }), bossShot: p('boss.shot'), bossDown: p('boom.boss', { x: 270 }),
  reactorOpen: p('boss.open'), coreExposed: p('boss.open'), reactorBreak: p('boom.large'), broadside: p('boss.shot', { gain: 3 }), gunnerFire: p('shot.fan'), echoFire: p('shot.fast'), flakBurst: p('boom.small'), mineBurst: p('boom.medium'), empPulse: p('boss.phase', { gain: -3 }),
  hullEnter: p('flyby.heavy'), foundryEnter: p('flyby.heavy'), stationEnter: p('flyby.heavy'), satelliteEnter: p('flyby.heavy'), boxEnter: p('flyby.heavy'), squadronEnter: p('flyby.light'), skyAceDodge: p('flyby.light', { rate: 1.3 }), droneLaunch: p('sidewinder', { gain: -3 }),
  hullDown: p('boom.huge'), foundryDown: p('boom.huge'), stationDown: p('boom.huge'), wingBreak: p('boom.huge', { delay: 0.5 }), mirrorShatter: p('shield.break', { delay: 0.3 }), scavengerSteal: p('salvage.lost'), scavengerEscape: p('salvage.lost'), scavengerDrop: p('drop'), tetherLaunch: p('alert.flank'), tetherCut: p('salvage.get'), tetherLost: p('salvage.lost'), sovereignGrow: p('boss.guard'), mirrorCopy: p('shot.fast'), echoSpawn: p('shot.fast'), shardBreak: p('intercept'),
};
export const PRIORITY = new Set(['playerHit', 'lifeLost', 'bomb', 'shieldBreak', 'shieldHit', 'lane', 'flank', 'lanceLock', 'lanceFire', 'laserWarn', 'empCharge', 'flakMark', 'bossEnter', 'bossPhase', 'bossDown', 'pickup', 'powerUp', 'extend', 'squadronBonus', 'roll', 'wakeRoll', 'arsenalScatter', 'shoot']);
export const QUIET = new Set(['hit', 'enemyDown', 'special', 'shipSelect', 'stage', 'pause', 'summary', 'gameover', 'victory', 'actTwo', 'actTwoComplete', 'turretDown', 'bayDown', 'stationTurretDown', 'mirrorEscortDown', 'satelliteDown', 'empClear', 'shardCurtain']);

export class Events {
  constructor(voices) { this.voices = voices; this.ships = new Set(['kestrel', 'manta', 'wraith']); this.heat = 0; this.lastShot = -9; this.wing = 1; this.chain = 0; this.chainAt = -9; this.siren = null; this.batch = { types: new Set(), booms: 0, used: new Set() }; }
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
    if (!s.live) { this.voices.stop(this.siren, t, 0.02); this.siren = null; return; }
    if (s.warning >= 0 && s.warning < 0.95) { if (!this.siren) this.siren = this.play('alert.boss', { x: 270, offset: s.warning > 0.02 ? s.warning * 3.2 : 0 }); } else this.siren = null;
    if (s.critical) this.play('critical', { x: 270 });
    if (s.boss || !(dt > 0)) return;
    const seen = {};
    for (let i = game.bullets.length - 1; i >= 0 && i > game.bullets.length - 90; i--) { const b = game.bullets[i]; if (b.age > dt + 0.004 || b.dead) continue; const name = SHOT[b.kind]; if (name) { const k = seen[name] ||= { x: 0, n: 0 }; k.x += b.x; k.n++; } }
    if (this.has('lane')) return;
    for (const [name, k] of Object.entries(seen)) this.play(name, { x: k.x / k.n });
  }
}
