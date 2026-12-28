import { SCROLL_RATE } from './constants.js';
import { CHILD_TYPES } from './enemies.js';

const LIGHT = {
  scout: { bail: 0.05, glide: 0.08, burn: 0.2, clip: 0.55, cut: 0.45, shred: 0.6 },
  wing: { bail: 0.06, glide: 0.1, burn: 0.26, clip: 0.6, cut: 0.6, shred: 0.6 },
  ace: { bail: 0.16, glide: 0.06, burn: 0.24, clip: 0.5, cut: 0.7, shred: 0.5 },
  interceptor: { bail: 0.05, glide: 0.07, burn: 0.22, clip: 0.55, cut: 0.5, shred: 0.6 },
  skyAce: { bail: 0.14, glide: 0.06, burn: 0.24, clip: 0.5, cut: 0.7, shred: 0.5 },
};
const LOOSE = { scavenger: 1, drone: 0.35, echo: 0.6 };
const HEAVY = { bomber: { life: 2.9, strikes: 2 }, carrier: { life: 3.5, strikes: 3 }, boxBomber: { life: 2.6, strikes: 2 } };
const TORN = new Set(['missile', 'torpedo', 'blast', 'bomb', 'flak', 'sidewinder']);
const FALLS = {
  clip: { life: 1.15, keep: 0.6, settle: 2.2, strikes: 1 },
  burn: { life: 1.35, keep: 1.12, settle: 0.35, strikes: 1 },
  bail: { life: 1.5, keep: 0.95, settle: 0.5, strikes: 1 },
  glide: { life: 2.1, keep: 0.8, settle: 0.45, strikes: 0 },
  knock: { life: 0.85, keep: 0, settle: 1.9, strikes: 1 },
  tumble: { life: 1, keep: 0.5, settle: 1.4, strikes: 1 },
  founder: { keep: 0.55, settle: 0.8 },
  break: { keep: 0.5, settle: 1.1 },
};
const CLOSE = 190, EDGE = 24, SIDE = 0.4, OVERKILL = 1.5, WOUNDED = 1.6;
const KNOCK = 340, SHOVE = 56, ARMED = 0.2, ALOFT = 0.72, REACH = 0.5;
const NEAR = 90, HURRY = 3, AIRLESS = 6, DRIFTS = 2;
const WRECKS = 14, WRECK_POWER = 0.8, WRECK_BONUS = 200, WRECK_CHAIN = 0.2, GENERATIONS = 2;
const SURFACE = new Set(['turret', 'fireboat', 'periscope', 'hull', 'mine']);
const WRECK_SNAP = [];
const WRECK_LIVE = [];

const lot = (id, salt) => {
  let n = Math.imul(id + salt * 977, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
};

export const fates = {
  _struck(e, by, x, y) {
    e.blow = by;
    e.hx = this._clamp(x - e.x, -e.r, e.r);
    e.hy = this._clamp(y - e.y, -e.r, e.r);
  },
  _fateOf(e, by, over) {
    const { type } = e, torn = TORN.has(by);
    if (HEAVY[type]) return torn || over > 0.5 || lot(e.id, 1) < 0.3 ? 'break' : 'founder';
    if (type === 'turret') return torn || by === 'pierce' || lot(e.id, 1) < 0.4 ? 'broke' : 'founder';
    const odds = LIGHT[type], loose = LOOSE[type];
    if (!odds && !loose) return type === 'mini' ? 'founder' : 'burst';
    const p = this.player;
    if (by === 'ram' || e.x < EDGE || e.x > 540 - EDGE || e.y < EDGE) return 'burst';
    if (by === 'roll') return 'knock';
    if (e.y > p.y - CLOSE && Math.abs(e.x - p.x) < CLOSE) return 'burst';
    if (by === 'wreck') return 'knock';
    if (loose) return lot(e.id, 6) < loose ? 'tumble' : 'burst';
    if (over > OVERKILL || (torn && lot(e.id, 2) < odds.shred)) return 'shred';
    if (by === 'pierce' && lot(e.id, 3) < odds.cut) return 'cut';
    const wounded = e.wounded ? WOUNDED : 1;
    let roll = lot(e.id, 4);
    if ((roll -= odds.bail) < 0) return 'bail';
    if ((roll -= odds.glide) < 0) return 'glide';
    if ((roll -= odds.burn * wounded) < 0) return 'burn';
    return !torn && Math.abs(e.hx || 0) > e.r * SIDE && lot(e.id, 5) < odds.clip ? 'clip' : 'burst';
  },
  _doom(e) {
    const by = e.blow || 'blast', over = Math.max(0, -e.hp) / e.maxHp, fate = this._fateOf(e, by, over), heavy = HEAVY[e.type];
    const hx = e.hx || 0, hy = e.hy || 0, side = hx < 0 ? -1 : 1, fall = FALLS[fate];
    const told = { by, hx, hy, over: Math.min(9, over), fate, side, wreck: 0 };
    if (e.gun) told.gun = e.gun;
    if (e.carrying) told.cargo = e.carrying.type;
    if (!fall || (e.gen || 0) >= GENERATIONS) return told;
    const knocked = fate === 'knock', adrift = this.stage === AIRLESS, from = by === 'wreck' ? { x: e.x + hx, y: e.y + hy } : this.player;
    const far = Math.hypot(e.x - from.x, e.y - from.y) || 1;
    const wreck = {
      id: ++this._id,
      type: e.type,
      fate,
      side,
      x: e.x,
      y: e.y,
      vx: knocked ? ((e.x - from.x) / far) * KNOCK : (e.vx || 0) * fall.keep - (fate === 'clip' ? side * SHOVE : 0),
      vy: knocked ? ((e.y - from.y) / far) * KNOCK : (e.vy || 0) * fall.keep,
      settle: adrift ? 0 : fall.settle,
      age: 0,
      life: (heavy ? (fate === 'break' ? heavy.life * 0.6 : heavy.life) : fall.life || 0) * (adrift ? DRIFTS : 1),
      r: e.r,
      power: e.maxHp * WRECK_POWER,
      strikes: heavy ? heavy.strikes : fall.strikes,
      gen: (e.gen || 0) + 1,
      struck: [],
    };
    if (this.wrecks.length >= WRECKS) this._wreckDown(this.wrecks.shift(), true);
    this.wrecks.push(wreck);
    told.wreck = wreck.id;
    return told;
  },
  _updateWrecks(h) {
    const wrecks = this.wrecks;
    if (!wrecks.length) return;
    const rest = SCROLL_RATE(this.stage), p = this.player;
    for (let i = 0; i < wrecks.length; i++) WRECK_SNAP.push(wrecks[i]);
    try {
      for (let i = 0; i < WRECK_SNAP.length; i++) {
        const w = WRECK_SNAP[i];
        const ease = Math.min(1, w.settle * h);
        w.age += h * (Math.abs(w.x - p.x) < NEAR && Math.abs(w.y - p.y) < NEAR ? HURRY : 1);
        w.vx -= w.vx * ease;
        w.vy += (rest - w.vy) * ease;
        w.x += w.vx * h;
        w.y += w.vy * h;
        if (w.strikes > 0 && w.age > ARMED && w.age < w.life * ALOFT) this._wreckStrikes(w, false);
      }
      for (let i = 0; i < wrecks.length; i++) WRECK_LIVE.push(wrecks[i]);
      wrecks.length = 0;
      for (let i = 0; i < WRECK_LIVE.length; i++) {
        const w = WRECK_LIVE[i];
        if (w.spent) continue;
        if (w.age < w.life && w.y < 960 && w.x > -60 && w.x < 600) wrecks.push(w);
        else this._wreckDown(w, false);
      }
    } finally {
      WRECK_SNAP.length = 0;
      WRECK_LIVE.length = 0;
    }
  },
  _wreckStrikes(w, landing) {
    for (const e of this.enemies) {
      if (e.dead || e.hidden || e.phasing || e.type === 'boss' || CHILD_TYPES.has(e.type) || !this._inSight(e)) continue;
      if ((SURFACE.has(e.type) || !!e.afloat) !== landing || w.struck.includes(e.id)) continue;
      const reach = (w.r + e.r) * REACH;
      if ((e.x - w.x) * (e.x - w.x) + (e.y - w.y) * (e.y - w.y) > reach * reach) continue;
      w.struck.push(e.id);
      this._damageEnemy(e, w.power, 'wreck', w.x, w.y);
      e.flash = 1;
      this._awardScore(Math.round(WRECK_BONUS * this.combo));
      this._growChain(WRECK_CHAIN);
      Object.assign(this._event('wreckHit', w.x, w.y, e.type), { wreck: w.id, craft: w.type, fate: w.fate, landing, fells: e.hp <= 0 });
      if (e.hp <= 0) {
        e.gen = w.gen;
        this._killEnemy(e);
      }
      if (--w.strikes <= 0) {
        w.spent = !landing;
        return;
      }
    }
  },
  _wreckDown(w, early) {
    if (!early && w.strikes > 0) this._wreckStrikes(w, true);
    Object.assign(this._event('wreckDown', w.x, w.y, w.type), { wreck: w.id, fate: w.fate, early });
  },
};
