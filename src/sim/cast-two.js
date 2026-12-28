import { SMALL_SHOTS } from './projectiles.js';

export const TUG = {
  young: 5, tow: 0.42, row: 118, pace: 120, dash: 1.45, wide: 180, sink: [7, 30, 3.4], spring: [15, 3.2], lit: 0.4, par: 25, leap: 0.65, blast: 74, burn: 50, power: 700, toot: 0.5, run: 330, stray: 46, fuse: [3.4, 0.45], blink: 0.9, shards: 9, shot: 135, jumps: 2, medals: 4, brood: 2,
};
export const BALLOONIST = {
  stock: ['sandbag', 'sandbag', 'scope', 'stove', 'chair', 'trousers'], from: -50, row: 236, high: 122, lift: 44, sink: 7, room: [90, 450], gust: 190, calm: 2.2, wind: 26, grip: 0.75, item: 380, bare: 700, calls: 1.7, every: 3.6, point: 0.7, aside: 120, stays: 14, climb: 210, medals: 6,
};
const FALLS = {
  sandbag: { speed: 350, r: 7 }, scope: { speed: 265, r: 5.5 }, stove: { speed: 215, r: 10 }, chair: { speed: 185, r: 8 }, trousers: { speed: 92, r: 7, sway: 74 },
};
export const COPYCAT = {
  top: -46, enter: 1.5, high: 150, tilt: 0.2, lag: 9, every: 0.95, shot: 250, late: 0.16, roll: 0.42, throw: 210, dizzy: 1.9, more: 0.5, shake: 0.45, whip: 150, reversal: 0.15, settle: 0.2, stays: 15, climb: 520, medals: 6, hp: 3200, chrome: 0.35,
};
export const CAST_TWO = {
  tug: { update: '_updateTug', hurt: '_castOff', fall: '_scuttle' },
  duckling: { update: '_updateDuckling', fall: '_popDuckling', stays: true },
  balloonist: { update: '_updateBalloonist', hurt: '_jettison', fall: '_brolly' },
  copycat: { update: '_updateCopycat', hurt: '_glance', fall: '_unmask' },
};
export const CAST_TWO_SPECS = { tug: [3600, 20, 0, 3200], duckling: [1500, 13, 0, 420], balloonist: [BALLOONIST.item, 24, 0, 2600], copycat: [COPYCAT.hp, 17, 0, 4200] };

export const castTwo = {
  _towBrood() {
    const T = TUG, side = this.player.x < 270 ? -1 : 1, tug = this._enter('tug', 270, T.row, { side, state: 'tow', afloat: true, heading: 0 });
    [tug.x, tug.y] = this._course(side, 0);
    this._tell(side > 0 ? 26 : 514, T.row, side, 0, 0.9);
    const hp = CAST_TWO_SPECS.duckling[0] * this._mettle(T.par);
    for (let i = 1; i <= T.young; i++) {
      const [x, y] = this._course(side, -i * T.tow);
      this._enter('duckling', x, y, { hp, maxHp: hp, state: 'follow', tug: tug.id, rank: i, side, swing: 0, lit: 0, last: i === T.young });
    }
  },
  _course(side, t) {
    const T = TUG;
    const into = 315 / (T.pace * T.dash), s = Math.max(0, t - into), [a, b, c] = T.sink;
    return [270 + side * (t < into ? T.pace * T.dash * (t - into) : T.wide * Math.sin((T.pace / T.wide) * s)), T.row + a * Math.max(0, t) + (b + c * s) * s];
  },
  _brood(tug) {
    return this.enemies.filter(e => e.type === 'duckling' && !e.dead && e.tug === tug);
  },
  _updateTug(e, h) {
    const T = TUG, t = e.age - e.since, x = e.x, y = e.y;
    if (e.lit && (e.lit -= h) <= 0) {
      this._killEnemy(e);
      return;
    }
    if (e.state === 'tow' || e.state === 'panic') [e.x, e.y] = this._course(e.side, e.age);
    else if (e.state === 'toot') {
      e.y += 20 * h;
      if (t >= T.toot) this._turn(e, 'run');
    } else {
      const k = Math.min(1, t * 1.6);
      e.x += e.flee * T.run * k * h;
      e.y += 40 * h;
      if (e.x < -40 || e.x > 580) e.dead = true;
    }
    this._track(e, h, x, y);
  },
  _updateDuckling(e, h, p) {
    const T = TUG, x = e.x, y = e.y;
    if (e.lit && (e.lit -= h) <= 0) {
      this._killEnemy(e);
      return;
    }
    if (e.state === 'follow') {
      const [tx, ty] = this._course(e.side, e.age - e.rank * T.tow), [k, damp] = T.spring;
      e.y = ty;
      if (e.last) {
        e.swing += ((tx - e.x) * k - e.swing * damp) * h;
        e.x += e.swing * h;
      } else e.x = tx;
      if (e.y > 940) e.dead = true;
    } else {
      const t = e.age - e.since, a = e.seed * 6.3 + 1.7 * Math.sin(t * 1.1 + e.rank * 2);
      e.x = this._clamp(e.x + Math.cos(a) * T.stray * h, 24, 516);
      e.y += (52 + Math.sin(a) * T.stray) * h;
      if (e.y > 940) e.dead = true;
      else if (t >= e.fuse) {
        this._radial(e.x, e.y, T.shards, this._vel(T.shot), e.seed * 6.3, 'magenta', 4.6);
        this._eventCoalesced('mineBurst', e.x, e.y);
        e.dead = true;
      }
    }
    this._track(e, h, x, y);
  },
  _loosen(brood) {
    const [first, step] = TUG.fuse;
    brood.forEach((e, i) => {
      if (e.state !== 'follow') return;
      Object.assign(e, { fuse: first + i * step });
      this._turn(e, 'lost', false);
    });
  },
  _castOff(e, amount) {
    if (e.state === 'toot' || e.state === 'run') return 0;
    if (e.hp > amount || e.state === 'panic') return e.state === 'panic' ? 0 : amount;
    this._loosen(this._brood(e.id));
    Object.assign(e, { phasing: true, flee: e.x < 270 ? -1 : 1 });
    this._awardScore(Math.round((e.value / 2) * this.combo));
    this._growChain(0.2);
    this._payMedals(e, TUG.medals);
    this._turn(e, 'toot');
    return 0;
  },
  _popDuckling(e) {
    const T = TUG, p = this.player, reach = T.blast * T.blast, near = (o, r) => (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < r;
    this._event('duckling', e.x, e.y, 'pop').rank = e.rank;
    this._turnToMedals(b => near(b, reach));
    for (const o of this.enemies) {
      if (o === e || o.dead || o.hidden || o.phasing || o.type === 'boss' || o.type === 'tug' || o.type === 'duckling' || !near(o, reach)) continue;
      this._damageEnemy(o, T.power, 'blast', e.x, e.y);
      o.flash = 1;
      if (o.hp <= 0) this._killEnemy(o);
    }
    if (p.roll <= 0 && near(p, T.burn * T.burn)) this._hurtPlayer(e.x, e.y);
    if (e.state !== 'follow') return;
    const tug = this._enemyById(e.tug);
    for (const o of this._brood(e.tug)) if (o.state === 'follow' && Math.abs(o.rank - e.rank) === 1) o.lit ||= T.lit;
    if (!tug || tug.dead) return;
    if (tug.state === 'tow') this._turn(tug, 'panic');
    if (e.rank === 1) tug.lit = tug.adrift ? T.lit : T.leap;
    if (e.rank > T.jumps || tug.adrift) return;
    tug.adrift = true;
    this._event('tug', tug.x, tug.y, 'jump');
  },
  _scuttle(e) {
    this._payMedals(e, TUG.medals * TUG.brood);
  },

  _floatBalloonist() {
    const B = BALLOONIST, side = this.player.x < 270 ? -1 : 1;
    return this._enter('balloonist', side > 0 ? 400 : 140, B.from, { state: 'watch', thrown: 0, rest: B.row, gust: 0, tossed: -9, callAt: B.calls + 1.2, side });
  },
  _updateBalloonist(e, h, p) {
    const B = BALLOONIST, t = e.age - e.since, x = e.x, y = e.y, [left, right] = B.room;
    if (e.state === 'leave') {
      e.y -= B.climb * Math.min(1, t) * h;
      if (e.y < -60) e.dead = true;
      this._track(e, h, x, y);
      return;
    }
    e.rest = Math.min(B.row, e.rest + B.sink * h);
    e.gust *= Math.exp(-B.calm * h);
    e.x += (e.gust + B.wind * Math.cos(e.age * 0.7 + e.seed * 6)) * h;
    e.x += (this._clamp(e.x, left, right) - e.x) * Math.min(1, h * 3);
    e.y += (e.rest - e.y) * Math.min(1, h * (e.thrown ? 4.2 : 1.6));
    if (e.state === 'toss' && t >= B.grip * 0.7) this._turn(e, this._bareOf(e) ? 'bare' : 'watch', false);
    else if (e.age > B.stays && e.state !== 'toss') this._turn(e, 'leave');
    else if (e.state === 'point' && t >= B.point) {
      this._spawnFlakBand(this._clamp(p.y, 300, 800), 2, this._clamp(p.x + (p.x < 270 ? 1 : -1) * B.aside, 60, 480));
      this._turn(e, 'watch', false);
    } else if (e.state === 'watch' && e.age >= e.callAt && e.thrown < 3 && !this._heralding()) {
      e.callAt = e.age + B.every;
      this._turn(e, 'point');
    }
    this._track(e, h, x, y);
  },
  _bareOf(e) {
    return e.thrown >= BALLOONIST.stock.length;
  },
  _jettison(e, amount) {
    const B = BALLOONIST;
    if (this._bareOf(e)) return e.age - e.tossed < B.grip ? 0 : amount;
    if (e.hp > amount) return amount;
    if (e.age - e.tossed < B.grip || e.y < 70 || e.state === 'leave') {
      e.hp = 1;
      return 0;
    }
    const item = B.stock[e.thrown++], away = Math.sign(e.x - this.player.x) || e.side, room = e.x + away * 70;
    this._hurl(e, item);
    Object.assign(e, { hp: e.maxHp, tossed: e.age, gust: (room < B.room[0] || room > B.room[1] ? -away : away) * B.gust, rest: Math.max(B.high, e.rest - B.lift) });
    if (this._bareOf(e)) e.hp = e.maxHp *= B.bare / B.item;
    this._growChain(0.1);
    this._turn(e, 'toss', false);
    this._event('balloonist', e.x, e.y, item);
    return 0;
  },
  _hurl(e, item) {
    const p = this.player, { speed, r, sway } = FALLS[item], y = e.y + 26;
    if (this._heralding()) return;
    const b = this._bullet(e.x, y, Math.max(0.5, Math.min(Math.PI - 0.5, Math.atan2(p.y - y, p.x - e.x))), this._vel(speed), 'junk', r);
    if (!b) return;
    b.item = item;
    if (sway) b.sway = sway;
    if (item === 'stove') for (const side of [-2, -1, 1, 2]) this._bullet(e.x, y, Math.PI / 2 + side * 0.24, this._vel(150), 'amber', 4.4);
  },
  _brolly(e) {
    this._payMedals(e, BALLOONIST.medals);
    this._event('balloonist', e.x, e.y, 'down');
  },

  _sendCopycat() {
    const C = COPYCAT;
    return this._enter('copycat', 540 - this.player.x, C.top, { state: 'enter', rolls: 0, serial: this._rollSerial, giddy: 0, way: 0, spun: 0, fireAt: C.enter + 0.7 });
  },
  _updateCopycat(e, h, p) {
    const C = COPYCAT, t = e.age - e.since, x = e.x, y = e.y, wx = 540 - p.x, wy = C.high + (820 - p.y) * C.tilt;
    if (e.state === 'enter') {
      const k = Math.min(1, t / C.enter);
      e.x += (wx - e.x) * Math.min(1, h * C.lag * k);
      e.y = C.top + (wy - C.top) * (1 - (1 - k) ** 2);
      e.serial = this._rollSerial;
      if (k === 1) this._turn(e, 'copy', false);
    } else if (e.state === 'copy') {
      e.x += (wx - e.x) * Math.min(1, h * C.lag);
      e.y += (wy - e.y) * Math.min(1, h * C.lag * 0.6);
      this._shadowPilot(e, h, p);
      if (e.state === 'copy' && (e.age > C.stays || this._heralding())) this._turn(e, 'leave');
    } else if (e.state === 'try') {
      const k = (t % C.roll) / C.roll;
      e.x = this._clamp(e.x + e.throw * C.throw * (1.4 - 0.8 * k) * h, 40, 500);
      if (t >= C.roll * e.rolls) this._turn(e, 'dizzy');
    } else if (e.state === 'dizzy') {
      e.x = this._clamp(e.x + 34 * Math.cos(t * 3.4) * h, 40, 500);
      e.y += 16 * Math.sin(t * 5) * h;
      if (t >= C.dizzy + C.more * Math.max(0, e.rolls - 1)) this._turn(e, 'shake', false);
    } else if (e.state === 'shake') {
      if (t >= C.shake) this._turn(e, 'copy', false);
      Object.assign(e, { serial: this._rollSerial, giddy: 0 });
    } else {
      e.y -= C.climb * Math.min(1, t) * h;
      if (e.y < -50) e.dead = true;
    }
    this._track(e, h, x, y);
  },
  _shadowPilot(e, h, p) {
    const C = COPYCAT, way = Math.abs(p.vx) > C.whip ? Math.sign(p.vx) : 0;
    e.giddy = Math.max(0, e.giddy - C.settle * h);
    if (way && way !== e.way) {
      if (e.way) e.giddy += C.reversal;
      e.way = way;
    }
    if (e.serial !== this._rollSerial) {
      e.serial = this._rollSerial;
      e.rolls++;
      e.throw = -Math.sign(p.rollX) || (e.x < 270 ? 1 : -1);
      this._turn(e, 'try');
    } else if (e.giddy >= 1) {
      e.giddy = 0;
      this._turn(e, 'dizzy');
    } else if (e.age >= e.fireAt && p.firePulse > 0 && this._mayFire(e, p)) {
      e.fireAt = e.age + C.every;
      this._parrot(e, p.shipId);
    }
  },
  _parrot(e, ship) {
    const { shot } = COPYCAT, y = e.y + 14, down = Math.PI / 2;
    if (ship === 'kestrel') for (const k of [-1, 0, 1]) this._bullet(e.x, y, down + k * 0.13, this._vel(shot), 'cyan', 4.4);
    else if (ship === 'manta') for (const k of [-1, 1]) this._bullet(e.x + k * 13, y, down, this._vel(shot * 0.86), 'rose', 5.6);
    else for (const k of [0, 1, 2]) this._bullet(e.x, y - k * 17, down, this._vel(shot * 1.3), 'cyan', 4);
    this._event('copycat', e.x, y, 'fire');
  },
  _glance(e, amount) {
    if (e.state === 'dizzy') return amount;
    if (!SMALL_SHOTS.has(e.blow)) return amount * COPYCAT.chrome;
    if (this._cueReady('glance', 0.1)) this._event('copycat', e.x + (e.hx || 0), e.y + (e.hy || 0), 'glance');
    return 0;
  },
  _unmask(e) {
    this._payMedals(e, COPYCAT.medals);
    this._event('copycat', e.x, e.y, 'unmask');
  },
};
