import { flightTime } from './progress.js';
import { interludeProgress } from './timeline.js';
import { sectorAt, two } from './campaign.js';

const WAVES = { cross: 'CROSSCURRENT', pincer: 'PINCER', relay: 'RELAY STRIKE', curtain: 'STORM CURTAIN' };
const REWARDS = { life: 'One more life', shield: 'Hull repaired', bomb: 'One more special' };
const BEST = '2026-high-score';

function stored() {
  try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; }
}

function lanceCue(boss) {
  const lance = boss?.lance;
  if (!lance || lance.cancelled || boss.age < lance.startsAt || boss.age >= lance.endsAt) return '';
  return lance.active ? 'LANCE FIRING, KEEP CLEAR' : lance.locked ? 'LANCE LOCKED, LEAVE THE LANE' : 'LANCE TRACKING, BAIT THEN MOVE';
}

function reactorCue(boss) {
  const { reactor, cover, age } = boss || {}, left = cover ? cover.until - age : 0;
  if (left > 0) return 'COVER ' + left.toFixed(1);
  if (reactor && !reactor.broken) return reactor.side < 0 ? 'LEFT REACTOR, BREAK FOR COVER' : 'RIGHT REACTOR, CUT THE SPIRAL';
  return reactor?.phase === 3 && reactor.broken ? 'RIGHT SPIRAL OFFLINE' : '';
}

const TALLY_TIME = 2.6;

export class Readout {
  constructor() {
    this.best = stored();
    this.reset();
  }

  reset() {
    Object.assign(this, { strip: null, slip: null, hurt: 0, hurtFor: 0, hull: 0, lives: 0, unsaved: 0, batch: null, since: null, signal: '', salvage: 0, recovered: 0 });
  }

  saveHighScore(score = this.best) {
    this.best = Math.max(this.best, Number(score) || 0, stored());
    try { localStorage.setItem(BEST, String(this.best)); } catch {}
    this.unsaved = 0;
  }

  say(text, seconds, { tone, note, rank = 1 } = {}) {
    if (this.strip && this.strip.rank > rank) return;
    this.strip = { text, tone, note, rank, age: 0, left: seconds };
  }

  update(game, dt) {
    const { strip, slip } = this, p = game.player;
    if (strip) { strip.age += dt; strip.left -= dt; if (strip.left <= 0) this.strip = null; }
    if (slip) { if (game._transition <= TALLY_TIME) slip.age += dt; if (interludeProgress(game) < 0) this.slip = null; }
    if (game.events !== this.batch) { this.batch = game.events; for (const event of game.events) this.hear(event, game); }
    if (!this.since) this.open(game);
    this.watchHull(game, p, dt);
    this.salvage = game.pickups.reduce((n, item) => n + (item.salvage && !item.dead ? 1 : 0), 0);
    this.signal = this.describe(game);
    if (game.practiceStage) return;
    this.best = Math.max(this.best, Math.floor(game.score));
    this.unsaved += dt;
    if (this.unsaved > 2.5 && this.best > 0) this.saveHighScore();
  }

  open(game) {
    const { grazes, hitsTaken } = game.stats;
    this.since = { score: game.score, grazes, hits: hitsTaken, time: game.time };
  }

  watchHull(game, p, dt) {
    if (p.lives === this.lives && p.hp < this.hull) {
      this.hurt = this.hull - p.hp;
      this.hurtFor = .4;
      if (p.hp === 1) this.say('HULL CRITICAL', 1.4, { tone: 'alert', rank: 2 });
    }
    this.hurtFor = Math.max(0, this.hurtFor - dt);
    if (!this.hurtFor) this.hurt = 0;
    this.hull = p.hp;
    this.lives = p.lives;
  }

  hear(event, game) {
    const sector = sectorAt(game.stage), { type, value } = event;
    if (type === 'stage') { this.open(game); this.slip = null; if (!this.quiet) this.say(sector.name, 2.2, { note: 'Sector ' + two(game.stage) }); }
    else if (type === 'bossEnter') { if (game.practiceStage) this.say(sector.flagship, 2, { tone: 'alert', note: 'Flagship drill', rank: 2 }); }
    else if (type === 'bossPhase') this.say(sector.phases[value - 1].toUpperCase(), 1.6, { tone: 'alert', note: 'Phase ' + value + ' of 3', rank: 2 });
    else if (type === 'bossDown') this.slip = this.account(game);
    else if (type === 'bossGuard') this.say('ARMOUR CYCLING', 1.1);
    else if (type === 'bossGuardEnd') this.say('ARMOUR EXPOSED', 1, { tone: 'gain' });
    else if (type === 'reactorOpen') this.say(value < 0 ? 'LEFT REACTOR OPEN' : 'RIGHT REACTOR OPEN', 2.3, { tone: 'gain', note: value < 0 ? 'Break it for cover' : 'Break it to cut the spiral', rank: 2 });
    else if (type === 'reactorBreak') this.say(value < 0 ? 'COVER OPEN' : 'SPIRAL OFFLINE', 2, { tone: 'gain', rank: 2 });
    else if (type === 'lanceLock') this.say('LANCE LOCKED', .85, { tone: 'alert', note: 'Leave the lane', rank: 3 });
    else if (type === 'lanceCancel') this.say('LANCE VENTED', 1, { tone: 'gain', rank: 3 });
    else if (type === 'lane') this.say((Number(value) || 270) < (Number(event.x) || 270) ? 'CORRIDOR LEFT' : 'CORRIDOR RIGHT', 1.9);
    else if (type === 'wave' && WAVES[value]) this.say(WAVES[value], 1.65, { rank: 0 });
    else if (type === 'squadronBonus') this.say('SQUADRON BONUS', 1.5, { tone: 'prize' });
    else if (type === 'extend') this.say('SCORE EXTEND', 2.2, { tone: 'prize', note: REWARDS[game.events.find(e => e.type === 'pickup' && REWARDS[e.value])?.value], rank: 2 });
    else if (type === 'arsenalScatter') { this.recovered = 0; this.say('ARSENAL LOST', 2, { tone: 'alert', note: 'Catch it before it is gone', rank: 2 }); }
    else if (type === 'salvageRecover') { this.recovered += Math.max(1, Number(event.amount) || 1); this.strip = null; this.say('RECOVERED ' + this.recovered, .8, { tone: 'gain', rank: 2 }); }
    else if (type === 'lifeLost' && game.player.lives > 0) this.say('AIRCRAFT LOST', 1.8, { tone: 'alert', note: game.player.lives === 1 ? 'Last life' : game.player.lives + ' lives left', rank: 3 });
  }

  account(game) {
    const from = this.since || { score: 0, grazes: 0, hits: 0, time: 0 }, { stats } = game;
    return { age: 0, rows: [['SCORE', Math.floor(game.score - from.score)], ['GRAZES', stats.grazes - from.grazes], ['HITS TAKEN', stats.hitsTaken - from.hits], ['TIME', flightTime(game.time - from.time).split('.')[0]]] };
  }

  describe(game) {
    const critical = game.player.hp <= 1, lance = lanceCue(game.boss);
    if (lance) return (critical ? 'CRITICAL. ' : '') + lance;
    if (critical) return 'HULL CRITICAL, EVADE';
    return reactorCue(game.boss) || (this.salvage ? 'RECOVER SALVAGE, ' + this.salvage : '') || this.strip?.text || '';
  }
}
