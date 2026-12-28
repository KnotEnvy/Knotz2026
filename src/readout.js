import { flightTime } from './progress.js';
import { interludeProgress } from './timeline.js';
import { comma, sectorAt } from './campaign.js';
import { praiseOf } from './sim/tally.js';

const REWARDS = { life: 'EXTRA LIFE', shield: 'HULL REPAIRED', bomb: 'EXTRA SPECIAL' };
const BEST = '2026-high-score';
const COUNTERS = {
  level: ['POWER', 'stronger guns'],
  escorts: ['ESCORTS', 'fly beside you'],
  sidewinder: ['SIDEWINDER', 'homing missiles'],
  signature: ['SIGNATURE', 'your own second gun'],
  shield: ['SHIELD', 'each stops one hit'],
  reflector: ['REFLECTOR', 'turns shots back'],
  bombs: ['SPECIALS', 'one clears the sky'],
  lives: ['LIVES', 'aircraft left'],
};
const PRIZES = { escort: 'Catch their wingman', bomb: 'Catch their special', medals: 'Catch their purse' };
const NAMED = 2.4;
const COUNTER_KEYS = Object.keys(COUNTERS);
const PICKUPS = { power: 'level', escort: 'escorts', sidewinder: 'sidewinder', signature: 'signature', shield: 'shield', reflector: 'reflector', bomb: 'bombs' };
const WORD = 0.8, TURN = 0.3, LOSS = 1.1, FELT = 0.25, CHARGED = 0.7;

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
      word: null,
      next: null,
      loss: null,
      charged: -1,
      wake: 0,
      combo: 1,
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

  speak(text, key, value, life = WORD) {
    const word = { text, key, value, life, age: 0 }, now = this.word;
    if (!now || now.text === text || now.age >= TURN) this.word = word;
    else this.next = word;
  }

  watchWord(dt) {
    const { word, next } = this;
    if (!word) return;
    word.age += dt;
    if (next && word.age >= TURN) [this.word, this.next] = [next, null];
    else if (word.age >= word.life) this.word = null;
  }

  watchChain(game, dt) {
    const { combo, loss } = this;
    if (loss && (loss.age += dt) >= LOSS) this.loss = null;
    if (combo - game.combo > FELT) {
      this.loss = { from: combo, to: game.combo, age: 0 };
      this.next = null;
      this.word = { text: 'CHAIN', key: 'loss', value: '×' + game.combo.toFixed(1), life: LOSS, age: 0 };
    }
    this.combo = game.combo;
  }

  watchWake({ wake }, dt) {
    if (this.charged >= 0 && (this.charged += dt) >= CHARGED) this.charged = -1;
    if (wake >= 0.5 && this.wake < 0.5) this.charged = 0;
    if (wake < 0.5) this.charged = -1;
    this.wake = wake;
  }

  update(game, dt) {
    const { strip, slip, beat } = this, p = game.player;
    this.watchWord(dt);
    this.watchChain(game, dt);
    this.watchWake(p, dt);
    if (strip) {
      strip.age += dt;
      strip.left -= dt;
      if (strip.left <= 0) this.strip = null;
    }
    if (beat && !game._onDeck()) {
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
    this.watchHull(p, dt);
    this.watchStores(p);
    let salvage = 0;
    const pickups = game.pickups;
    for (let i = 0; i < pickups.length; i++) if (pickups[i].salvage && !pickups[i].dead) salvage++;
    this.salvage = salvage;
    this.signal = this.describe(game);
    if (game.practiceStage) return;
    this.best = Math.max(this.best, Math.floor(game.score));
  }

  open(game) {
    const { grazes, hitsTaken } = game.stats;
    this.since = { score: game.score, grazes, hits: hitsTaken, time: game.time };
  }

  watchHull(p, dt) {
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

  watchStores(p) {
    const { unnamed, named } = this;
    let stores = this.stores;
    if (!stores) {
      stores = this.stores = {};
      for (let i = 0; i < COUNTER_KEYS.length; i++) {
        const key = COUNTER_KEYS[i];
        stores[key] = Math.ceil(p[key] || 0);
      }
    } else {
      for (let i = 0; i < COUNTER_KEYS.length; i++) {
        const key = COUNTER_KEYS[i], val = Math.ceil(p[key] || 0);
        if (stores[key] !== val) {
          stores[key] = val;
          if (!named.has(key)) {
            named.add(key);
            unnamed.push(key);
          }
        }
      }
    }
    if (!unnamed.length || this.strip || this.beat || this.slip || this.word) return;
    const [text, note] = COUNTERS[unnamed.shift()];
    this.say(text, NAMED, { note, tone: 'prize', rank: 0 });
  }

  hear(event, game) {
    const { type, value } = event, key = PICKUPS[value];
    if (type === 'stage') {
      this.open(game);
      this.slip = null;
      this.beat = game.practiceStage ? null : { stage: game.stage, age: 0 };
    } else if (type === 'bossEnter') {
      if (game.practiceStage) this.say('FLAGSHIP DRILL', 2, { tone: 'alert', note: 'Unranked', rank: 2 });
    } else if (type === 'bossDown') {
      this.strip = null;
      this.slip = this.account(game);
    } else if (game._transition > 0) return;
    else if (type === 'pickup' || type === 'salvageRecover') {
      if (key && !game.boss) this.speak(COUNTERS[key][0], key, String(Math.ceil(game.player[key] || 0)));
    } else if (type === 'routeBonus') this.speak('MEDAL ROUTE', 'route', '', LOSS);
    else if (type === 'bossGuard') {
      if (game.boss?.plate) this.teach('plate', 'ARMOUR UP', 2, { tone: 'gain', note: 'Keep firing to break it' });
    } else if (type === 'flightEnter') this.teach('herons', 'HERON FLIGHT', 2.4, { tone: 'gain', note: 'Down all five for a prize' });
    else if (type === 'flightWiped') this.say('ALL FIVE HERONS', 2.2, { tone: 'prize', note: PRIZES[value], rank: 2 });
    else if (type === 'flightEscaped') {
      if (event.downed) this.say(value > 1 ? value + ' HERONS GOT AWAY' : 'ONE HERON GOT AWAY', 1.8, { note: 'All five pay a prize' });
    } else if (type === 'giantShadow') this.say('ALBATROSS', 2.6, { tone: 'alert', note: value > 0 ? 'From behind, on the right' : 'From behind, on the left', rank: 2 });
    else if (type === 'giantHurt') {
      if (value === 'hull') this.say('HULL OPEN', 1.8, { tone: 'gain', note: 'Bring her down', rank: 1 });
    } else if (type === 'giantDown') this.say('ALBATROSS DOWN', 2.6, { tone: 'prize', rank: 2 });
    else if (type === 'giantGone') this.say('ALBATROSS GOT AWAY', 2, { note: 'Shoot out her guns and engines', rank: 1 });
    else if (type === 'crane') {
      if (value === 'swing') this.teach('crane', 'CRANE', 2.4, { tone: 'gain', note: 'Shoot the cable, drop the box' });
    } else if (type === 'copycat') {
      if (value === 'glance') this.teach('copycat', 'COPYCAT', 2.6, { tone: 'alert', note: 'It does what you do. Roll' });
    } else if (type === 'reactorOpen')
      this.teach('reactor' + value, value < 0 ? 'LEFT REACTOR OPEN' : 'RIGHT REACTOR OPEN', 2.3, {
        tone: 'gain',
        note: value < 0 ? 'Break it for cover' : 'Break it, end a spiral',
        rank: 2,
      });
    else if (type === 'extend')
      this.say(REWARDS[game.events.find(e => e.type === 'pickup' && REWARDS[e.value])?.value] || 'SCORE BONUS', 2, { tone: 'prize', rank: 2 });
    else if (type === 'escortDown') {
      this.teach('escort', 'WINGMAN LOST', 2.2, { tone: 'alert', note: 'Each takes three hits', rank: 1 });
      this.speak(COUNTERS.escorts[0], 'escorts', String(value));
    } else if (type === 'fullPower') {
      if (value > 1) this.say('FULL POWER', 3, { tone: 'alert', note: 'The storm has seen you', rank: 3 });
      else this.say('FULL POWER', 1.2, { tone: 'gain', rank: 1 });
    } else if (type === 'hunters') {
      if (value === 'call') this.say('HUNTERS', 2.4, { tone: 'alert', note: 'Sent for you, from behind', rank: 2 });
      else if (value === 'down') this.say('BOTH HUNTERS DOWN', 2, { tone: 'prize', rank: 2 });
    } else if (type === 'arsenalScatter') this.teach('scatter', 'ARSENAL LOST', 2.4, { tone: 'alert', note: 'Catch it while it falls', rank: 2 });
    else if (type === 'lifeLost' && game.player.lives > 0)
      this.say('AIRCRAFT LOST', 1.8, { tone: 'alert', note: game.player.lives === 1 ? 'Last life' : game.player.lives + ' lives left', rank: 3 });
  }

  account(game) {
    const from = this.since || { score: 0, grazes: 0, hits: 0, time: 0 }, { stats, sector } = game, { entered, downed, bonus } = sector, [, praise] = praiseOf(sector);
    return {
      age: 0,
      stampAt: STAMP_AT,
      rows: [
        ['SCORE', Math.floor(game.score - from.score)],
        ...(entered ? [['SHOT DOWN', downed + ' OF ' + entered, Math.floor((100 * downed) / entered) + '%']] : []),
        ['GRAZES', stats.grazes - from.grazes],
        ['HITS TAKEN', stats.hitsTaken - from.hits],
        ['TIME', flightTime(game.time - from.time).split('.')[0]],
      ],
      praise: bonus ? [praise, '+' + comma(bonus)] : null,
    };
  }

  describe(game) {
    const critical = game.player.hp <= 1, lance = lanceCue(game.boss);
    if (lance) return (critical ? 'CRITICAL. ' : '') + lance;
    if (critical) return 'HULL CRITICAL, EVADE';
    return reactorCue(game.boss) || (this.salvage ? 'RECOVER SALVAGE, ' + this.salvage : '') || this.strip?.text || (this.beat ? sectorAt(this.beat.stage).name : '');
  }
}
