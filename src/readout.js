import { flightTime } from './progress.js';
import { interludeProgress } from './timeline.js';
import { sectorAt } from './campaign.js';

const REWARDS = { life: 'EXTRA LIFE', shield: 'HULL REPAIRED', bomb: 'EXTRA SPECIAL' };
const BEST = '2026-high-score';
const COUNTERS = {
  level: ['POWER', 'stronger guns'],
  escorts: ['ESCORTS', 'fly beside you'],
  sidewinder: ['SIDEWINDER', 'homing missiles'],
  signature: ['SIGNATURE', 'your own second gun'],
  shield: ['SHIELD', 'each stops one hit'],
  reflector: ['REFLECTOR', 'seconds of turning shots'],
  bombs: ['SPECIALS', 'one clears the sky'],
  lives: ['LIVES', 'aircraft left'],
};
const NAMED = 2.4;

function stored() {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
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

const TALLY_TIME = 3.1, STAMP_AT = 1.7, BEAT = 1.8;

export class Readout {
  constructor() {
    this.best = stored();
    this.named = new Set();
    this.reset();
  }

  reset() {
    this.record = this.best;
    Object.assign(this, {
      strip: null,
      slip: null,
      beat: null,
      naming: null,
      stores: null,
      unnamed: [],
      stamped: false,
      hurt: 0,
      hurtFor: 0,
      hull: 0,
      lives: 0,
      unsaved: 0,
      batch: null,
      since: null,
      signal: '',
      salvage: 0,
      told: new Set(),
    });
  }

  saveHighScore(score = this.best) {
    this.best = Math.max(this.best, Number(score) || 0, stored());
    try {
      localStorage.setItem(BEST, String(this.best));
    } catch {}
    this.unsaved = 0;
  }

  teach(key, ...rest) {
    if (this.told.has(key)) return;
    this.told.add(key);
    this.say(...rest);
  }

  say(text, seconds, { tone, note, rank = 1 } = {}) {
    if (this.strip && this.strip.rank > rank) return;
    this.strip = { text, tone, note, rank, age: 0, left: seconds };
  }

  update(game, dt) {
    const { strip, slip, beat } = this, p = game.player;
    if (strip) {
      strip.age += dt;
      strip.left -= dt;
      if (strip.left <= 0) this.strip = null;
    }
    if (beat) {
      beat.age += dt;
      if (beat.age >= BEAT) this.beat = null;
    }
    this.stamped = false;
    if (slip) {
      const { age } = slip;
      slip.rows[0] = this.account(game).rows[0];
      if (game._transition <= TALLY_TIME) slip.age += dt;
      this.stamped = age < slip.stampAt && slip.age >= slip.stampAt;
      if (interludeProgress(game) < 0) this.slip = null;
    }
    if (game.events !== this.batch) {
      this.batch = game.events;
      for (const event of game.events) this.hear(event, game);
    }
    if (!this.since) this.open(game);
    this.watchHull(game, p, dt);
    this.watchStores(p, dt);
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
      this.hurtFor = 0.4;
      if (p.hp === 1) this.say('HULL CRITICAL', 1.4, { tone: 'alert', rank: 2 });
    }
    this.hurtFor = Math.max(0, this.hurtFor - dt);
    if (!this.hurtFor) this.hurt = 0;
    this.hull = p.hp;
    this.lives = p.lives;
  }

  watchStores(p, dt) {
    const { stores, naming, unnamed, named } = this, now = {};
    for (const key of Object.keys(COUNTERS)) {
      now[key] = Math.ceil(p[key] || 0);
      if (!stores || stores[key] === now[key] || named.has(key)) continue;
      named.add(key);
      unnamed.push(key);
    }
    this.stores = now;
    if (naming) {
      naming.age += dt;
      if (naming.age >= NAMED) this.naming = null;
    } else if (unnamed.length && !this.strip && !this.beat && !this.slip) {
      const key = unnamed.shift(), [text, note] = COUNTERS[key];
      this.naming = { key, text, note, age: 0 };
    }
  }

  hear(event, game) {
    const sector = sectorAt(game.stage), { type, value } = event;
    if (type === 'stage') {
      this.open(game);
      this.slip = null;
      this.beat = this.quiet || game.practiceStage ? null : { stage: game.stage, age: 0 };
    } else if (type === 'bossEnter') {
      if (game.practiceStage) this.say(sector.flagship, 2, { tone: 'alert', note: 'Flagship drill', rank: 2 });
    } else if (type === 'bossDown') {
      this.strip = null;
      this.slip = this.account(game);
    } else if (game._transition > 0) return;
    else if (type === 'bossGuard') {
      if (game.boss?.plate) this.teach('plate', 'ARMOUR UP', 2, { tone: 'gain', note: 'Keep firing to break it' });
    } else if (type === 'reactorOpen')
      this.teach('reactor' + value, value < 0 ? 'LEFT REACTOR OPEN' : 'RIGHT REACTOR OPEN', 2.3, {
        tone: 'gain',
        note: value < 0 ? 'Break it for cover' : 'Break it to cut the spiral',
        rank: 2,
      });
    else if (type === 'extend')
      this.say(REWARDS[game.events.find(e => e.type === 'pickup' && REWARDS[e.value])?.value] || 'SCORE BONUS', 2, { tone: 'prize', rank: 2 });
    else if (type === 'arsenalScatter') this.teach('scatter', 'ARSENAL LOST', 2.4, { tone: 'alert', note: 'Catch it before it is gone', rank: 2 });
    else if (type === 'lifeLost' && game.player.lives > 0)
      this.say('AIRCRAFT LOST', 1.8, { tone: 'alert', note: game.player.lives === 1 ? 'Last life' : game.player.lives + ' lives left', rank: 3 });
  }

  account(game) {
    const from = this.since || { score: 0, grazes: 0, hits: 0, time: 0 }, { stats } = game;
    return {
      age: 0,
      stampAt: STAMP_AT,
      rows: [
        ['SCORE', Math.floor(game.score - from.score)],
        ['GRAZES', stats.grazes - from.grazes],
        ['HITS TAKEN', stats.hitsTaken - from.hits],
        ['TIME', flightTime(game.time - from.time).split('.')[0]],
      ],
    };
  }

  describe(game) {
    const critical = game.player.hp <= 1, lance = lanceCue(game.boss);
    if (lance) return (critical ? 'CRITICAL. ' : '') + lance;
    if (critical) return 'HULL CRITICAL, EVADE';
    return reactorCue(game.boss) || (this.salvage ? 'RECOVER SALVAGE, ' + this.salvage : '') || this.strip?.text || (this.beat ? sectorAt(this.beat.stage).name : '');
  }
}
