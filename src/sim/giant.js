import { ACT_TWO_STAGE, GROUND, SCROLL_RATE } from './constants.js';

export const GIANT = {
  half: 200, long: 150, lead: 1.9, pass: 4.6, ease: 1.35, from: 1060, berth: 135, hang: 170, top: 214, holds: 13, extra: 0.5, leave: 150,
  sway: 12, sink: 8, slide: [44, 12], droop: 0.09, push: 300, opens: 4, bay: { first: 0.9, every: 1.5, fan: 7, step: 0.24, speed: 146, kind: 'magenta', r: 5, y: 40 }, blow: 0.35, chain: 1.5, purse: 16,
};
export const GIANT_RIG = [
  ['engine', -120, -58], ['engine', -82, -62], ['engine', -44, -66], ['engine', 44, -66], ['engine', 82, -62], ['engine', 120, -58],
  ['nose', 0, -124], ['back', 0, 14], ['waist', 34, 58], ['tail', 0, 130],
];
export const WRECK = [['tear', 1.3, 26], ['dip', 1.1, 74], ['break', 0.9, GROUND], ['float', 1.3, GROUND], ['sink', 1.5, GROUND]];
export const WRECK_TIME = WRECK.reduce((sum, [, lasts]) => sum + lasts, 0);
const GIANTS = [null, { side: 1, hull: 1400, engine: 470, gun: 630 }];
const GUNS = {
  nose: { home: -Math.PI / 2, arc: 2.7, turn: 0.9, first: 1.2, every: 1.1, rounds: 1, gap: 0, speed: 134, kind: 'rose', r: 6, fan: 1, step: 0 },
  back: { home: Math.PI / 2, arc: 3.2, turn: 1, first: 0.8, every: 1.35, rounds: 1, gap: 0, speed: 152, kind: 'magenta', r: 5, fan: 5, step: 0.17 },
  waist: { home: Math.PI / 2, arc: 1.7, turn: 1.3, first: 1.5, every: 1.3, rounds: 2, gap: 0.22, speed: 172, kind: 'red', r: 4.5, fan: 3, step: 0.15 },
  tail: { home: Math.PI / 2, arc: 1.5, turn: 1.5, first: 0.4, every: 1.05, rounds: 4, gap: 0.16, speed: 190, kind: 'amber', r: 4.5, fan: 1, step: 0 },
};
const SURE = 0.3, ABOVE = 60, SEAT = 84, GLIDE = 95;

export const GIANT_TYPES = {
  giant: { update: '_updateGiant', hurt: '_hurtGiant', fall: '_fellGiant', stays: true },
  giantPart: { update: '_updateGiantPart', hurt: '_hurtGiant', fall: '_fellGiantPart', stays: true },
  giantWreck: { update: '_updateGiantWreck', stays: true },
};
export const GIANT_SPECS = { giant: [900, 34, 0, 10000], giantPart: [200, 14, 0, 300], giantWreck: [1, 34, 0, 0] };

export const giants = {
  _callGiant() {
    const G = GIANT, { side, hull, engine, gun } = GIANTS[this.stage], x = side > 0 ? 540 - G.berth : G.berth, hp = hull * this._hpScale;
    const e = this._enter('giant', x, G.from, {
      side, hp, maxHp: hp, w: 180, h: G.long, state: 'shadow', phasing: true, braced: 1, partsAlive: 0, lost: 0, lean: 0, slide: 0, purse: G.purse,
    });
    e.parts = GIANT_RIG.map(([kind, ox, oy], slot) => {
      const at = kind === 'waist' ? -side * ox : ox, health = (kind === 'engine' ? engine : gun) * this._hpScale, guns = GUNS[kind];
      const part = this._enter('giantPart', x + at, G.from + oy, { kind, slot, hp: health, maxHp: health, phasing: true, aim: guns?.home, purse: guns ? 2 : 1 });
      this._board(part, { parent: e, ox: at, oy });
      return { kind, ox: at, oy, id: part.id, lost: 0 };
    });
    this._tell(x, 874, 0, -1, G.lead + 0.5, 130);
    Object.assign(this._event('giantShadow', x, 900, side), { lead: G.lead });
    return [e];
  },
  _updateGiant(e, h, p) {
    const G = GIANT, t = e.age - e.since, { x, y } = e, way = e.side, off = e.lost && this._deadEngines(e);
    if (e.state !== 'leave') this._comboClock = Math.max(this._comboClock, e.state === 'hang' ? 0 : G.chain);
    if (e.state === 'shadow') {
      if (t < G.lead) return;
      this._turn(e, 'pass', false);
      e.phasing = false;
    } else if (e.state === 'pass') {
      const k = Math.min(1, t / G.pass);
      e.y = G.top + (G.from - G.top) * (1 - k) ** G.ease;
      if (k === 1) this._turn(e, 'hang', false);
    } else if (e.state === 'hang') {
      const lean = off ? this._clamp(off[1] - off[0], -2, 2) / 2 : 0, room = lean * way < 0 ? G.slide[0] : G.slide[1], in3 = Math.min(1, t / 3);
      const goal = (way > 0 ? 540 : 0) - way * (G.berth + (G.hang - G.berth) * in3) + lean * room + G.sway * Math.sin(t * 0.7) * in3;
      e.lean += (lean - e.lean) * Math.min(1, h * 1.6);
      e.x += this._clamp((goal - e.x) * 1.5, -46, 46) * h;
      e.y += this._clamp(G.top + G.sink * (off ? off[0] + off[1] : 0) - e.y, -24, 24) * h;
      this._openBay(e, p);
      if (t >= G.holds + G.extra * e.lost) this._turn(e, 'leave', false);
    } else {
      e.climb = Math.min(260, (e.climb || 0) + G.leave * (1 - 0.1 * (off ? off[0] + off[1] : 0)) * h);
      e.y -= e.climb * h;
      if (e.y < -G.long) {
        this._loseGiant(e);
        return;
      }
    }
    this._track(e, h, x, y);
    if (!this._craftTouches(e)) return;
    p.x = this._clamp(p.x - way * G.push * h, 46, 494);
  },
  _openBay(e, p) {
    const B = GIANT.bay, y = e.y + B.y;
    if (e.parts.some(o => !o.lost && GUNS[o.kind])) return;
    e.bayAt ??= e.age + B.first;
    if (e.age < e.bayAt || y > p.y - ABOVE || !this._mayFire(e, p)) return;
    e.bayAt = e.age + B.every * this._actOnePace();
    for (let i = 0; i < B.fan; i++) this._bullet(e.x, y, Math.PI / 2 + (i - (B.fan - 1) / 2) * B.step, B.speed, B.kind, B.r);
    this._event('giantFire', e.x, y, 'bay');
  },
  _deadEngines(e) {
    return e.parts.reduce((n, { kind, ox, lost }) => {
      if (lost && kind === 'engine') n[+(ox > 0)]++;
      return n;
    }, [0, 0]);
  },
  _loseGiant(e) {
    e.dead = true;
    this._emptyGiant(e);
    this._event('giantGone', this._clamp(e.x, 0, 540), 0, e.lost);
  },
  _emptyGiant(e) {
    for (const t of this.enemies) if (t.type === 'giantPart' && t.parentId === e.id) t.dead = true;
  },
  _updateGiantPart(e, h, p) {
    const parent = this._enemyById(e.parentId);
    if (!parent || parent.dead) {
      e.dead = true;
      return;
    }
    Object.assign(e, { x: parent.x + e.ox, y: parent.y + e.oy + e.ox * GIANT.droop * parent.lean, vx: parent.vx, vy: parent.vy, phasing: parent.phasing });
    const gun = GUNS[e.kind];
    if (!gun || e.phasing) return;
    const want = this._turnTowards(e.aim, e, p, gun.turn * h), off = Math.atan2(Math.sin(want - gun.home), Math.cos(want - gun.home));
    if (Math.abs(off) <= gun.arc) e.aim = want;
    const clear = e.y < p.y - ABOVE && this._mayFire(e, p);
    if (e.fireAt === Infinity) {
      if (clear) e.fireAt = e.age + gun.first;
    } else if (e.age >= e.fireAt && clear && parent.state !== 'leave' && Math.abs(this._turnTowards(e.aim, e, p, 9) - e.aim) < SURE) {
      this._load(e, gun.rounds);
      e.fireAt = e.age + gun.every * (this.stage < ACT_TWO_STAGE ? this._actOnePace() : this._pace());
      this._event('giantFire', e.x, e.y, e.kind);
    }
    this._runBurst(e, h, gun.gap, () => {
      if (!clear) return;
      for (let i = 0; i < gun.fan; i++) this._bullet(e.x, e.y, e.aim + (i - (gun.fan - 1) / 2) * gun.step, gun.speed, gun.kind, gun.r);
    });
  },
  _hurtGiant(e, amount) {
    this._comboClock = Math.max(this._comboClock, GIANT.chain);
    return Math.min(amount, e.maxHp * GIANT.blow);
  },
  _fellGiantPart(e) {
    const parent = this._childLost(e), part = parent.parts[e.slot];
    part.lost = parent.age;
    parent.lost++;
    Object.assign(this._event('giantHurt', e.x, e.y, e.kind), { slot: e.slot, left: parent.partsAlive });
    if (parent.lost === GIANT.opens) {
      parent.braced = 0;
      Object.assign(this._event('giantHurt', parent.x, parent.y, 'hull'), { slot: -1, left: parent.partsAlive });
    }
    if (parent.parts.every(o => o.lost || o.kind !== 'engine')) this._killEnemy(parent);
  },
  _fellGiant(e) {
    this._emptyGiant(e);
    const at = (row, ahead) => ((this.scroll / SCROLL_RATE(this.stage) + ahead) * GROUND + 900 - row) / 2;
    const touch = at(e.y + 60, WRECK[0][1] + 0.4), [left, right] = this._channel(touch - 60, touch + 60);
    const low = left > 45 ? left * 2 + SEAT : 0, high = right < 225 ? right * 2 - SEAT : 540, seat = low < high ? this._clamp(e.x, low, high) : left + right;
    const roll = Math.abs(e.lean) > 0.2 ? Math.sign(e.lean) : -e.side;
    this._enter('giantWreck', e.x, e.y, { side: e.side, roll, lean: e.lean, seat, parts: e.parts, phasing: true, afloat: true, step: 0, state: 'tear', vx: 0, vy: e.vy, value: 0 });
    Object.assign(this._event('giantDown', e.x, e.y, WRECK_TIME), { side: e.side, roll, seat });
  },
  _updateGiantWreck(e, h) {
    let [, lasts, speed] = WRECK[e.step];
    this._comboClock = Math.max(this._comboClock, GIANT.chain);
    if (e.age - e.since >= lasts) {
      if (++e.step === WRECK.length) {
        e.dead = true;
        return;
      }
      e.state = WRECK[e.step][0];
      e.since = e.age;
      [, lasts, speed] = WRECK[e.step];
      this._event('giantFall', e.x, e.y, e.state);
    }
    const goal = e.step < 2 ? this._clamp(e.seat - e.x, -GLIDE, GLIDE) : 0;
    e.vx += (goal - e.vx) * Math.min(1, h * (e.step < 2 ? 2 : 5));
    e.vy += (speed - e.vy) * Math.min(1, h * 5);
    e.lean += ((e.step < 2 ? e.roll : 0) - e.lean) * Math.min(1, h * 1.8);
    e.x += e.vx * h;
    e.y += e.vy * h;
  },
};
