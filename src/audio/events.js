import { lightningAt } from '../timeline.js';
import { BOSS_WARNING_LEAD } from '../sim/constants.js';
import { sectorAt } from '../campaign.js';
import { CAMPAIGN_STAGES } from '../game.js';
import { ENTRY } from './score.js';
import { HANDLERS, PRIORITY } from './handlers.js';
import { Finds } from './finds.js';
import { Snores } from './cast.js';
import { Giant } from './giant.js';
import { Near } from './near.js';
import { Passes } from './passes.js';
import { Power } from './power.js';
import { Tells } from './tells.js';
import { Trigger } from './trigger.js';
import { Wings } from './wings.js';
import { Wrecks } from './wrecks.js';

const SHOT = {
  red: 'shot.small',
  amber: 'shot.fan',
  rose: 'shot.fan',
  cyan: 'shot.fast',
  magenta: 'shot.heavy',
  void: 'shot.heavy',
};
const SHOT_NAMES = ['shot.small', 'shot.fan', 'shot.fast', 'shot.heavy'];
const SPELL = 0.5, LETTER = 0.09;
const RESULTS = 7.35, NIGHT = 15, LIGHT = 4.6;
const HERALD = 1.8, FLASHES = [0.9, 2.2];
const ARRIVALS = { 1: ['vesper', HERALD], 2: ['aurelia', 0.75], 3: ['crown', HERALD + 0.05], 4: ['leviathan', FLASHES[1]], 5: ['halcyon', HERALD], 6: ['sovereign', HERALD] };
const ALONE = { music: [-20, 0.1, 0.3], gun: [-12, 0], enemy: [-12, 0], combat: [-9, 0], ambience: [-12, -0.1] };
const VOLLEY = 12, BRIGHT = /^(pick|heron|power\.up|extend|squadron|drop|medal|salvage|convert|route|wake|shield\.(up|restore)|reflector\.up)/, RARE = /^(pick\.life|extend)/,
  PRIZE = /^(pick\.(?!life|draw|missed)|power\.up|squadron|route|heron\.wiped|salvage\.(get|last)|shield\.(up|restore)|reflector\.up)/, GROUP = 1.1, BEAT = 0.12, FOLD = 0.3, AGAIN = 4, BONUS = /^(squadron|route|heron)/, SHARP = /shield/, EBB = 0.7, SPARKS = 2.4, PEAL = [0.4, 0.72, 1.02, 1.34, 1.64];

export class Events {
  constructor(voices) {
    this.voices = voices;
    this.trigger = new Trigger(this);
    this.wing = 1;
    this.chain = 0;
    this.chainAt = -9;
    this.siren = null;
    this.spelt = 0;
    this.combo = 1;
    this.tired = new Map();
    this.due = new Map();
    this.prizes = [];
    this.awarded = -9;
    this.gained = {};
    this.touched = new Map();
    this.answers = 0;
    this.falling = null;
    this.reel = this.run = null;
    this.shore = null;
    this.laneAt = -9;
    this.landed = this.dealt = this.stamped = 0;
    this.tells = new Tells(this);
    this.finds = new Finds(this);
    this.near = new Near(this);
    this.passes = new Passes(this);
    this.power = new Power(this);
    this.wings = new Wings(this);
    this.wrecks = new Wrecks(this);
    this.giant = new Giant(this);
    this.snores = new Snores(this);
    this.queue = [];
    this._due = [];
    this.sparks = 0;
    this.shots = [];
    this.clock = this.stage = 0;
    this.batch = { types: new Set(), booms: 0, used: new Set() };
    this._seen = {
      'shot.small': { x: 0, n: 0 },
      'shot.fan': { x: 0, n: 0 },
      'shot.fast': { x: 0, n: 0 },
      'shot.heavy': { x: 0, n: 0 },
    };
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
    if (was) {
      was.level = Math.min(1, now + add);
      was.at = this.now;
    } else this.tired.set(key, { level: Math.min(1, now + add), at: this.now });
    return now;
  }
  play(name, options) {
    if ((this.falling || this.has('bossDown')) && BRIGHT.test(name)) {
      const held = !this.falling || this.falling.quiet > 0;
      if (held && !RARE.test(name)) return null;
      options = { ...options, gain: (options?.gain ?? 0) - (held ? 24 : 9) };
    }
    if (PRIZE.test(name) && !this.falling) {
      this.prizes.push({ delay: 0, gain: 0, ...options, name });
      return null;
    }
    return this.voices.play(name, this.now, options);
  }
  later(after, name, options) {
    this.queue.push({ at: this.clock + after, name, options });
  }
  keep(s) {
    if (s.time < this.clock || s.stage !== this.stage) this.queue.length = 0;
    this.clock = s.time;
    this.stage = s.stage;
    const queue = this.queue;
    if (!queue.length) return;
    const due = this._due;
    due.length = 0;
    let w = 0;
    for (let i = 0; i < queue.length; i++) {
      const o = queue[i];
      if (s.time >= o.at) due.push(o);
      else queue[w++] = o;
    }
    queue.length = w;
    for (let i = 0; i < due.length; i++) this.play(due[i].name, due[i].options);
    due.length = 0;
  }
  award() {
    if (!this.prizes.length) return;
    for (const { name, ...prize } of this.prizes.sort((a, b) => a.delay - b.delay)) {
      const kind = BONUS.test(name) ? 'bonus' : 'pickup', delay = Math.max(prize.delay, this.awarded + BEAT - this.now), group = this.now + delay - (this.gained[kind] ?? -9) < GROUP;
      if (delay > FOLD) continue;
      this.awarded = this.gained[kind] = this.now + delay;
      this.voices.play(name, this.now, { ...prize, delay, gain: prize.gain - (group ? AGAIN : 0), front: group && SHARP.test(name) ? AGAIN + 2 : 0 });
    }
    this.prizes.length = 0;
  }
  disarm(t) {
    for (const v of this.voices.live) if (v.bus === 'alert' && v.name !== 'critical') this.voices.stop(v, t, 0.02);
  }
  dispatch(events, game, t) {
    this.now = this.told = t;
    const batch = this.batch, types = batch.types;
    types.clear();
    batch.used.clear();
    let booms = 0;
    for (let i = 0; i < events.length; i++) {
      const type = events[i]?.type;
      types.add(type);
      if (type === 'explode') booms++;
    }
    batch.booms = booms;
    if (types.has('salvageRecover') || types.has('wakeConvert')) {
      if (t - this.chainAt > 1) this.chain = 0;
      this.chainAt = t;
    }
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e && PRIORITY.has(e.type)) HANDLERS[e.type]?.(this, e, game, t);
    }
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e && !PRIORITY.has(e.type)) HANDLERS[e.type]?.(this, e, game, t);
    }
    this.award();
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e?.type === 'explode' || e?.type === 'shoot') this.shots.push(e);
    }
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
    if (now > this.falling.quiet) this.falling.quiet = 0;
    while (parts.length && parts[0][0] <= now) {
      const [, name, gain = 0, side, rate] = parts.shift();
      if (name === 'hush') {
        for (const v of this.falling.voices) if (!v.name.endsWith('.end')) this.voices.stop(v, this.now, 0.03);
        this.voices.mixer.duck({ enemy: [-18, gain], combat: [-18, gain], ambience: [-18, gain, 0.6] }, this.now);
        continue;
      }
      const sweep = Array.isArray(side) ? side.map(d => d / 300) : null;
      const voice = this.play(name, { x: name === 'boss.end' ? 270 : x + (sweep ? 0 : side ?? 220 * (this.random() - 0.5)), sweep, gain, rate });
      if (name.endsWith('.end')) this.voices.stop(this.falling.voices.find(v => v.name.endsWith('.fail')), this.now, 0.05);
      if (voice) this.falling.voices.push(voice);
    }
  }
  ending(s, t) {
    if (s.screen !== 'end' || s.outcome !== 'victory') {
      this.shore = null;
      return;
    }
    this.shore ??= { cries: [1.6, 4.2], from: t, lamp: s.practice || s.stage < CAMPAIGN_STAGES ? Infinity : t + NIGHT + LIGHT };
    if (this.shore.lamp < Infinity && this.stamped > this.shore.from) this.shore.lamp = this.stamped + NIGHT + LIGHT - RESULTS;
    this.stamped = 0;
    if (t >= this.shore.lamp - EBB && !this.shore.ebbed) {
      this.voices.mixer.duck({ melody: [-16, EBB + 1.7, 1.6, EBB / 2.5] }, t);
      this.shore.ebbed = true;
    }
    if (t >= this.shore.lamp) {
      this.play('signal', { x: 270 });
      this.shore.lamp = Infinity;
    }
    if (t - this.shore.from >= this.shore.cries[0]) this.play('gull', { x: 60 + 420 * this.random(), gain: 1 - this.shore.cries.shift() / 4 });
  }
  arrive(game, s) {
    if (!s.card) this.dealt = 0;
    else if (s.still && this.dealt !== s.stage && this.play('card.' + s.stage, { x: 270, delay: Math.max(0.1, s.ringing - 0.4) })) this.dealt = s.stage;
    if (s.practice || (game.stageTime || 0) > 0.5 || (s.screen !== 'play' && s.screen !== 'pause')) this.landed = 0;
    else if (s.live && !s.card && !game._onDeck?.() && this.landed !== s.stage && this.play('place.' + s.stage, { x: 270, delay: game.deck ? 0.5 : 0.1 })) this.landed = s.stage;
  }
  ails({ player }, t) {
    if (!(player?.hp < 3) || this.falling) this.sparks = t + SPARKS;
    else if (t >= this.sparks) {
      this.sparks = t + SPARKS * (player.hp < 2 ? 0.7 : 1.7) * (0.6 + this.random());
      this.play('hull.spark', { x: player.x, gain: player.hp < 2 ? 0 : -3 });
    }
  }
  spell(game, s) {
    const typed = s.warning < 0 || game.steady ? 0 : Math.max(0, Math.floor((s.warning * BOSS_WARNING_LEAD - SPELL) / LETTER));
    if (typed > this.spelt && /\S/.test(sectorAt(s.stage).flagship[typed - 1] ?? ' ')) this.play('ui.tick', { x: 330, gain: 6, rate: 0.72 });
    this.spelt = typed;
  }
  herald(s) {
    if (s.warning < 0) {
      if (!s.boss) this.arrival = this.flashed = this.hushed = this.rung = null;
      return;
    }
    const now = s.warning * BOSS_WARNING_LEAD, [name, from] = ARRIVALS[s.stage] ?? [], late = now - from;
    if (!name) return;
    if (s.stage === 3 && !this.rung) {
      this.rung = true;
      for (const at of PEAL) this.later(at, 'folk.bell', { x: 440, gain: -2 * at });
    }
    if (this.arrival?.stopped && now < BOSS_WARNING_LEAD - 0.1) this.arrival = this.hushed = null;
    if (s.stage === 4 && now >= FLASHES[0] && !this.flashed) {
      this.play('thunder', { x: 270, gain: 15 });
      this.flashed = true;
      this.voices.mixer.duck({ alert: [-10, 0.6, 0.6], music: [-12, 0.6, 0.5] }, this.now);
    }
    if (now >= HERALD && !this.hushed) {
      const left = BOSS_WARNING_LEAD + (ENTRY[s.stage] ?? 0) - now;
      this.voices.mixer.duck(Object.fromEntries(Object.entries(ALONE).map(([bus, [db, early, release]]) => [bus, [db, left - early, release]])), this.now);
      this.hushed = true;
    }
    if (late >= 0 && !this.arrival) this.arrival = this.play(name + '.arrive', { x: 270, offset: late > 0.05 ? late : 0 });
  }
  watch(game, dt, s, t) {
    this.now = t;
    this.combo = game.combo;
    this.keep(s);
    if (dt > 0) this.arrive(game, s);
    this.power.watch(game, dt, s, t);
    this.fall(s);
    this.ending(s, t);
    this.near.idle(s, t);
    if (!s.live) {
      this.voices.stop(this.siren, t, 0.02);
      this.siren = null;
      this.trigger.release(t, true);
      this.wings.hush(t);
      this.wrecks.hush(t);
      this.giant.hush(t);
      return;
    }
    this.trigger.follow(game.player, t, dt * (game.tempo ?? 1), Boolean(game.dread?.struck));
    if (s.warning >= 0 && s.warning < 0.95) {
      if (!this.siren) this.siren = this.play('alert.boss', { x: 270, offset: s.warning > 0.02 ? s.warning * BOSS_WARNING_LEAD : 0 });
    } else this.siren = null;
    this.spell(game, s);
    this.herald(s);
    if (s.critical && !this.wasCritical) this.play('critical', { x: 270, delay: 0.35 });
    this.wasCritical = s.critical;
    const strike = lightningAt(s.time, s.stage);
    if (!strike) this.strike = null;
    else if (strike.id !== this.strike) {
      this.strike = strike.id;
      this.play('thunder', { x: strike.x * 540, delay: 0.15 + strike.distance * 1.7, gain: -8 * strike.distance, rate: 1.16 - 0.34 * strike.distance });
    }
    if (!(dt > 0)) return;
    this.ails(game, t);
    this.tells.watch(game, s);
    this.finds.watch(game, dt, s, t);
    this.passes.watch(game, dt, t);
    this.wings.watch(game, s, t);
    this.wrecks.watch(game, s, t);
    this.giant.watch(game, s, t);
    this.snores.watch(game, s, t);
    this.near.watch(game, s, t, this.shots);
    const seen = this._seen;
    for (let i = 0; i < SHOT_NAMES.length; i++) {
      const k = seen[SHOT_NAMES[i]];
      k.x = 0;
      k.n = 0;
    }
    let volleyX = 0, volleyN = 0;
    const bullets = game.bullets, lim = Math.max(0, bullets.length - 90), ageLim = dt + 0.004;
    for (let i = bullets.length - 1; i >= lim; i--) {
      const b = bullets[i];
      if (b.age > ageLim || b.dead) continue;
      volleyX += b.x;
      volleyN++;
      const name = SHOT[b.kind];
      if (name) {
        const k = seen[name];
        k.x += b.x;
        k.n++;
      }
    }
    if (this.has('lane')) this.laneAt = t;
    if (volleyN >= VOLLEY && t - this.laneAt > 1)
      this.play('shot.volley', { x: volleyX / volleyN, gain: Math.min(3, (volleyN - VOLLEY) / 6) - 4 * this.tire('volley', 0.3, 4) });
    if (s.boss || this.has('lane')) return;
    for (let i = 0; i < SHOT_NAMES.length; i++) {
      const name = SHOT_NAMES[i], k = seen[name];
      if (k.n) this.play(name, { x: k.x / k.n });
    }
  }
}
