import { COURSES, courseAt } from './courses.js';
import { RINGS } from './rings.js';
import { SCROLL_RATE } from './constants.js';

const EDGE = 26, WHEEL = 104, FLANK_LEAD = 0.7;
const GROUND = 120, LIGHT = 4103, MAELSTROM = 3240, MOORED_HP = 3, RIBBON_HP = 11, WHIRL_HP = 11;
const AMBUSH = { 1: [[2592, 218, 170, 110], [2738, 245, 180, 76]], 3: [[3800, 226, 158, 96], [3700, 62, 122, 150], [4120, 216, 146, 110], [4166, 58, 124, 90]] };
const QUAY_FUSE = 0.42;
const both = [-1, 1];
const files = (type, course, sides, n, o) =>
  function (s) {
    const squad = this._newSquad();
    return [sides.map(side => this._courseFile(type, course, side, n + (s > 1 ? 1 : 0), { squad, ...o }))[0].at(-1), null];
  };

const WAVES = {
  file(s) {
    const squad = this._newSquad(), side = this.wave % 2 ? 1 : -1, gap = 40, vy = 150, freq = 1.35;
    let lead = null;
    for (let i = 0; i < 6 + s; i++) {
      const e = this._enemy('scout', 270 - side * 20, -24 - i * gap, {
        vy,
        amp: side * 165,
        freq,
        phase: ((-i * gap) / vy) * freq,
        fireAt: i % 3 === 1 ? 1.3 + i * 0.12 : 99,
        fireRate: 3.4,
        squad,
      });
      if (!i) lead = e;
    }
    return [lead, null];
  },
  vee(s) {
    const squad = this._newSquad(), n = 5 + 2 * (s > 1);
    let lead = null;
    for (let i = 0; i < n; i++) {
      const off = i - (n - 1) / 2;
      const e = this._enemy(s > 1 ? 'wing' : 'scout', 270 + off * 46, -24 - Math.abs(off) * 34, {
        vy: 205,
        vx: off * 7,
        fireAt: Math.abs(off) === 1 ? 0.95 : 99,
        squad,
      });
      if (!off) lead = e;
    }
    return [lead, null];
  },
  swarm(s) {
    const squad = this._newSquad(), n = 13 + s;
    let lead = null;
    for (let i = 0; i < n; i++) {
      const e = this._enemy('scout', 54 + ((i * 173) % 432), -20 - i * 24, {
        vy: 165,
        amp: 34,
        freq: 1.9,
        phase: i * 1.3,
        fireAt: i % 5 === 2 ? 1.5 : 99,
        squad,
      });
      if (i === n >> 1) lead = e;
    }
    return [lead, null];
  },
  climb() {
    const squad = this._newSquad();
    let lead = null;
    for (const side of [-1, 1]) {
      const x = side < 0 ? 68 : 472;
      this._tell(x, 900 - EDGE, 0, -1, 1.1);
      for (let i = 0; i < 4; i++) {
        const e = this._enemy('scout', x, 1130 + i * 52, {
          vy: -290,
          vx: -side * 16,
          amp: side * 20,
          freq: 1.6,
          fireAt: 2.1 + i * 0.12,
          fireRate: 9,
          squad,
        });
        if (!i && side < 0) lead = e;
      }
    }
    return [lead, null];
  },
  flotilla(s) {
    const { xs, step } = this._berths(3), boats = [];
    for (let i = 0; i < 3; i++) boats.push(this._enemy('turret', xs[i], -50 - i * step, { fireAt: 1.2 + i * 0.35, fireRate: 2.2 }));
    const squad = this._newSquad();
    let lead = null;
    for (let i = 0; i < 8 + s; i++) {
      const side = i % 2 ? 1 : -1,
        e = this._enemy('scout', 270 + side * (58 + (i >> 1) * 36), -150 - (i >> 1) * 46, {
          amp: side * 26,
          phase: i * 0.4,
          fireAt: i % 4 ? 99 : 1.9,
          squad,
        });
      if (!i) lead = e;
    }
    return [lead, boats[1]];
  },
  wheel() {
    const hub = this._enemy('carrier', 270, -150, { vy: 120, fireAt: 2.4, fireRate: 2.6, hold: [215, 4] }),
      squad = this._newSquad(), n = 9;
    let lead = null;
    for (let i = 0; i < n; i++) {
      const e = this._enemy('scout', 270, -150, { fireAt: i % 3 ? 99 : 1.9 + i * 0.2, fireRate: 2.4, squad });
      e.wheel = { hub: hub.id, turn: (i / n) * Math.PI * 2, rate: this.wave % 2 ? 1.15 : -1.15 };
      this._rideWheel(e, 0);
      if (!i) lead = e;
    }
    return [lead, hub];
  },
  colonnade(s) {
    const squad = this._newSquad();
    let lead = null;
    for (const side of [-1, 1]) {
      this._tell(270 + side * 206, EDGE, 0, 1, 1);
      for (let i = 0; i < 4 + (s > 2); i++) {
        const e = this._enemy('wing', 270 + side * 206, -40 - i * 96 - (side > 0 ? 48 : 0), {
          vy: 175,
          amp: -side * 16,
          freq: 1.3,
          phase: i * 0.5,
          fireAt: 1.1 + i * 0.55 + (side > 0 ? 0.28 : 0),
          fireRate: 9,
          squad,
        });
        if (i === 1 && side < 0) lead = e;
      }
    }
    return [lead, null];
  },
  twins(s) {
    const pair = [-1, 1].map(side =>
      this._enemy('mini', 270 + side * 128, -85 + side * 34, {
        amp: side * 26,
        freq: 0.9,
        fireAt: 2.1 + (side > 0 ? 0.7 : 0),
        fireRate: 1.9,
        hold: [190 + side * 22, 8],
      }),
    );
    const squad = this._newSquad();
    let lead = null;
    for (let i = 0; i < 4 + s; i++) {
      const e = this._enemy('scout', 270 + (i % 2 ? 1 : -1) * (i >> 1) * 24, -190 - i * 38, { fireAt: i % 3 ? 99 : 1.9, squad });
      if (!i) lead = e;
    }
    return [lead, pair[0]];
  },
  split(s) {
    const squad = this._newSquad();
    for (let i = 0; i < 8 + s; i++) {
      const x = 46 + i * (448 / (7 + s));
      this._enemy('scout', x, -25 - Math.abs(i - (7 + s) / 2) * 32, {
        amp: (x < 270 ? 1 : -1) * 27,
        phase: i * 0.28,
        fireAt: 1.35 + i * 0.065,
        squad,
      });
    }
    const lead = this._enemy('wing', 100, -115, { vx: 55, amp: 20, fireAt: 1.65, squad });
    this._enemy('wing', 440, -115, { vx: -55, amp: -20, fireAt: 1.65, squad });
    return [lead, null];
  },
  wing(s) {
    let lead;
    const squad = this._newSquad(), centre = Math.floor((6 + s) / 2);
    for (let i = 0; i < 6 + s; i++) {
      const x = 70 + i * (400 / (5 + s));
      const e = this._enemy('wing', x, -28 - Math.abs(i - (5 + s) / 2) * 24, {
        vx: (270 - x) * 0.11,
        amp: 22,
        phase: i * 0.54,
        fireAt: 1.4,
        squad,
      });
      if (i === centre) lead = e;
    }
    const heavy = this._enemy('carrier', 270, -125, { fireAt: 1.75, hold: [170, 5] });
    return [lead, heavy];
  },
  bomber(s) {
    const squad = this._newSquad();
    const lead = this._enemy('bomber', 132, -42, { amp: 42, fireRate: 2.05, fireAt: 1.35, squad, hold: [250, 3] });
    const heavy = this._enemy('bomber', 408, -88, { amp: -42, phase: 2, fireRate: 2.05, fireAt: 1.6, squad, hold: [180, 4] });
    for (let i = 0; i < 5 + s; i++)
      this._enemy('scout', 58 + i * (424 / (4 + s)), -80 - i * 21, { amp: i % 2 ? 32 : -32, phase: i * 0.7, fireAt: 1.55, squad });
    return [lead, heavy];
  },
  ace(s) {
    const squad = this._newSquad();
    const lead = this._enemy('ace', 80, -42, { vx: 90, turnAt: 2.2, turnVx: -145, amp: 24, fireRate: 1.38, squad });
    this._enemy('ace', 460, -76, { vx: -90, turnAt: 2.2, turnVx: 145, amp: -24, phase: 2, fireRate: 1.38, squad });
    for (let i = 0; i < 5 + s; i++) this._enemy('wing', 65 + i * (410 / (4 + s)), -90 - i * 24, { fireAt: 1.6, squad });
    return [lead, null];
  },
  turret(s) {
    let lead, heavy;
    const { xs, step } = this._berths(3);
    for (let i = 0; i < 3; i++) {
      const e = this._enemy('turret', xs[i], -45 - i * step, { fireRate: 1.9 });
      if (i === 1) heavy = e;
    }
    for (let i = 0; i < 6 + s; i++) {
      const e = this._enemy('scout', 45 + i * (450 / (5 + s)), -138 - i * 26, { amp: 55, phase: i * 0.48 });
      if (!i) lead = e;
    }
    return [lead, heavy];
  },
  mini() {
    const heavy = this._enemy('mini', 270, -85, { fireRate: 1.35, amp: 36, freq: 0.8, hold: [185, 9] });
    for (const side of both) this._courseFile('scout', 'hook', side, 4, { squad: this._newSquad(), wait: side > 0 ? 4.6 : 2.4, y: side * 40, fireAt: 1 });
    return [null, heavy];
  },
  cross(s) {
    let lead;
    const squad = this._newSquad();
    for (let i = 0; i < 9 + s; i++) {
      const side = i % 2 ? 1 : -1;
      const e = this._enemy('wing', side > 0 ? 485 : 55, -22 - i * 31, {
        vx: -side * 95,
        turnAt: 2,
        turnVx: side * 135,
        amp: side * 23,
        fireAt: 1.55 + i * 0.08,
        squad,
      });
      if (!i) lead = e;
    }
    const heavy = this._enemy('carrier', 270, -205, { hold: [160, 5] });
    return [lead, heavy];
  },
  skimL: files('scout', 'skim', [1], 6),
  skimR: files('scout', 'skim', [-1], 6),
  hookL: files('wing', 'hook', [1], 4, { gap: 0.24, fireAt: 1.1, every: 2 }),
  hookR: files('wing', 'hook', [-1], 4, { gap: 0.24, fireAt: 1.1, every: 2 }),
  shoeL: files('scout', 'shoe', [1], 7, { fireAt: 0.8 }),
  shoeR: files('scout', 'shoe', [-1], 7, { fireAt: 0.8 }),
  scissor: files('scout', 'scissor', both, 5, { gap: 0.2, fireAt: 0.7 }),
  chase: files('scout', 'chase', both, 4, { fireAt: 2 }),
  flush() {
    const squad = this._newSquad();
    let lead = null;
    [[1, 130, 0], [1, 330, 0.9], [1, 210, 1.7], [1, 440, 2.4]].forEach(([side, y, wait], i) => {
      const craft = this._courseFile(i % 2 ? 'wing' : 'scout', 'flush', side, 4, { squad, y, wait, gap: 0.12, fireAt: 0.9, every: 4 });
      if (i === 1) lead = craft[3];
    });
    return [lead, null];
  },
  lighthouse(s) {
    const squad = this._newSquad(), n = 19 + s, y0 = GROUND * this.stageTime - LIGHT;
    return [this._ringOf('light', n, i => i / n, { squad, y0, hp: RIBBON_HP * this._mettle(5), fireAt: 2.9, every: 5 })[0], null];
  },
  point(s) {
    const boat = this._enemy('turret', this._berths(1).xs[0], -50, { fireAt: 1.2, fireRate: 2.2 });
    const wake = this._courseFile('scout', 'shoe', -1, 6 + s, { squad: this._newSquad(), wait: 1.6, fireAt: 0.8 });
    return [wake[1], boat];
  },
  ambush() {
    for (const [row, from, to, out] of AMBUSH[this.stage]) this._lurk(row, from, to, { out });
  },
  traffic(s) {
    const squad = this._newSquad(), up = this._courseFile('scout', 'chase', 1, 5, { squad, wait: 1.1, fireAt: 2 });
    let lead = null;
    for (let i = 0; i < 4 + s; i++) {
      const e = this._enemy('wing', 350, -30 - i * 78, { vy: 190, amp: 10, freq: 1.1, phase: i * 0.6, fireAt: 1 + i * 0.35, fireRate: 9, squad });
      if (!i) lead = e;
    }
    return [lead, up[0]];
  },
  lock() {
    const squad = this._newSquad(), art = (this.scroll * GROUND) / SCROLL_RATE(this.stage) + 900;
    let post = null;
    for (const [i, row] of [3520, 3600, 3680, 3760].entries()) {
      const [left, right] = this._channel(row - 45, row + 45);
      for (const x of [left + 14, right - 14]) {
        post = this._enemy('turret', x * 2, art - row * 2, { vy: GROUND, fireAt: 1 + i * 0.3 + (x > 135 ? 0.9 : 0), fireRate: 2.6, squad });
        post.hp = post.maxHp *= MOORED_HP;
        post.quay = x < 135 ? -1 : 1;
        post.bare = true;
      }
    }
    const craft = this._courseFile('scout', 'chase', -1, 6, { squad: this._newSquad(), wait: 3.2, fireAt: 2 });
    return [craft.at(-1), post];
  },
  sluice() {
    this._tell(270, EDGE, 0, 1, 1.3);
    const wedge = [0, 1, -1, 2, -2].map(k =>
      this._enemy('turret', 270 + k * 46, -300 - Math.abs(k) * 84, { vy: 270, fireAt: 1.7 + Math.abs(k) * 0.25, fireRate: 1.5 }),
    );
    for (const e of wedge) Object.assign(e, { surf: e === wedge[0] ? 2 : 1, bare: true });
    this._event('sluice', 270, 0, 0);
    return [wedge[0], null];
  },
  maelstrom() {
    const squad = this._newSquad(), y0 = GROUND * this.stageTime - MAELSTROM, n = 13;
    return [this._ringOf('whirl', n * 2, i => (i % n) / n + Math.floor(i / n), { squad, y0, hp: WHIRL_HP * this._mettle(21), fireAt: 2.6, every: 4 })[n - 1], null];
  },
  gate() {
    const start = 270 + (this.wave % 2 ? 60 : -60);
    this._markLane([start, start - 70, start + 10, start + 85, start + 20, start - 60, start]);
  },
  pincer() {
    let lead;
    for (const side of [-1, 1]) this._tell(side < 0 ? EDGE : 540 - EDGE, 60, -side, 1);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const e = this._enemy('ace', side < 0 ? -25 : 565, -30 - i * 70, {
          vx: -side * (94 + i * 9),
          vy: 105,
          turnAt: 2.5,
          turnVx: side * 125,
          fireAt: 1.55 + i * 0.2,
          fireRate: 2.15,
        });
        if (i === 1 && side < 0) lead = e;
      }
    return [lead, null];
  },
  relay() {
    let lead;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? -1 : 1;
      const e = this._enemy('wing', side > 0 ? 425 : 115, -30 - i * 59, {
        vx: -side * 38,
        amp: side * 26,
        fireAt: 1.45 + i * 0.13,
        fireRate: 2.75,
      });
      if (!i) lead = e;
    }
    const heavy = this._enemy('carrier', 270, -440, { fireAt: 2.3, fireRate: 3.2, hold: [170, 5] });
    return [lead, heavy];
  },
  curtain() {
    let lead;
    for (let i = 0; i < 7; i++) {
      const e = this._enemy('wing', 55 + i * 72, -28 - i * 57, { amp: i % 2 ? 18 : -18, fireAt: 1.35 + i * 0.12, fireRate: 2.65 });
      if (i === 3) lead = e;
    }
    const heavy = this._enemy('turret', this._berths(1).xs[0], -500, { fireAt: 2.2, fireRate: 2.8 });
    return [lead, heavy];
  },
};

export const waves = {
  _spawnWave(pattern, drops) {
    this.wave++;
    const [lead, heavy] = this._spawnPattern(pattern) || [];
    this._authorDrops(lead, heavy, drops);
  },
  _spawnPattern(pattern) {
    return WAVES[pattern].call(this, this.stage);
  },
  _spawnDrift(drops) {
    const left = this._range(75, 175), right = 540 - left, squad = this._newSquad();
    this._enemy('scout', left, -26, { amp: 24, phase: this._rand() * 3, fireAt: 99, squad });
    const lead = this._enemy('scout', 270, -72, { amp: this._range(-22, 22), fireAt: 1.85, fireRate: 3.6, squad });
    this._enemy('scout', right, -46, { amp: -24, phase: this._rand() * 3, fireAt: 99, squad });
    this._authorDrops(lead, null, drops);
  },
  _spawnFlank(drops) {
    const y = 310 + this._range(-30, 35);
    this._tell(EDGE, y + 30, 1, 0, 1);
    this._tell(540 - EDGE, y + 65, -1, 0, 1);
    const lead = this._enemy('ace', -28 - FLANK_LEAD * 126, y - FLANK_LEAD * 92, {
      vy: 92,
      vx: 126,
      turnAt: 2.5 + FLANK_LEAD,
      turnVx: -165,
      amp: 10,
      fireAt: 1.65 + FLANK_LEAD,
      fireRate: 3.5,
    });
    this._enemy('ace', 568 + FLANK_LEAD * 126, y + 35 - FLANK_LEAD * 92, {
      vy: 92,
      vx: -126,
      turnAt: 2.5 + FLANK_LEAD,
      turnVx: 165,
      amp: -10,
      fireAt: 1.85 + FLANK_LEAD,
      fireRate: 3.5,
    });
    this._authorDrops(lead, null, drops);
    this._event('flank', 270, y, 0);
  },
  _authorDrops(lead, heavy, drops) {
    if (!drops) return;
    if (lead && drops.lead) lead.drop = drops.lead;
    if (lead && drops.rescue) lead.rescue = true;
    if (lead && drops.recover) lead.recover = true;
    if (heavy && drops.heavy) heavy.drop = drops.heavy.length === 1 ? drops.heavy[0] : [...drops.heavy];
  },
  _courseFile(type, course, side, n, { squad = 0, gap = 0.17, wait = null, y = 0, fall = 0, fireAt = 1.2, every = 3, fireRate = 2.8 } = {}) {
    const { x: x0, y: y0 } = COURSES[course], x = side > 0 ? x0 : 540 - x0, low = y0 > 900, beside = x0 < 0 && y0 >= 0;
    const lead = wait ?? (low || beside ? 0.7 : 0);
    if (low) this._tell(x, 874, 0, -1, lead + 0.4);
    else if (beside && !fall) this._tell(side > 0 ? EDGE : 540 - EDGE, y0 + y, side, 0, lead + 0.3);
    return Array.from({ length: n }, (_, i) => {
      const e = this._enemy(type, x, y0 + y, { delay: lead + i * gap, fireAt: i % every === 1 ? fireAt + i * 0.05 : 99, fireRate, squad });
      return Object.assign(e, { course, side, y0: y, fall, hidden: true });
    });
  },
  _ringOf(ring, n, slot, { squad, y0, hp, fireAt, every }) {
    return Array.from({ length: n }, (_, i) => {
      const type = RINGS[ring].arms && slot(i) < 1 ? 'wing' : 'scout';
      const e = this._enemy(type, RINGS[ring].x, -90, { fireAt: i % every === 1 ? fireAt + i * 0.06 : 99, fireRate: 2.4, squad });
      e.hp = e.maxHp *= hp;
      return Object.assign(e, { ring, slot: slot(i), y0, fall: GROUND, amp: 0 });
    });
  },
  _lightQuay(e) {
    const moored = this.enemies.filter(o => o.quay === e.quay && !o.dead && !o.burns && o.y > 0);
    for (const way of both) {
      const next = moored.filter(o => (o.y - e.y) * way > 0).sort((a, b) => (a.y - b.y) * way)[0];
      if (!next) continue;
      next.burns = QUAY_FUSE;
      Object.assign(this._event('fuse', e.x, e.y, QUAY_FUSE), { dx: next.x - e.x, dy: next.y - e.y });
    }
  },
  _rideRing(e, h) {
    const { holds, spin, fling } = RINGS[e.ring], [x, y, vx, vy] = this._ringPath(e, h);
    Object.assign(e, { x, y, vx, vy, angle: Math.atan2(vx, vy) * 0.35 });
    if (fling) {
      if (e.age < holds + fling * (1 - (e.slot % 1))) return;
      Object.assign(e, { ring: null, baseX: x - vx * e.age });
      return;
    }
    const lap = Math.floor((spin * e.age) / (2 * Math.PI) + e.slot - 0.25);
    if (e.age > holds && lap !== e.lap) Object.assign(e, { ring: null, course: 'unspool', side: 1, y0: y, since: e.age });
    e.lap = lap;
  },
  _flyCourse(e) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const age = e.age - (e.since || 0), [x, y, vx, vy] = courseAt(COURSES[e.course], e.side, age);
    Object.assign(e, { x, y: y + e.y0 + e.fall * age, vx, vy: vy + e.fall, angle: Math.atan2(vx, vy + e.fall) * 0.35 });
  },
  _rideWheel(e, h) {
    const w = e.wheel, hub = this._enemyById(w.hub), turn = (w.turn += w.rate * h), reach = Math.min(WHEEL, 40 + e.age * 70);
    if (!hub || hub.dead || hub.y > 560) {
      const vx = -Math.sin(turn) * w.rate * WHEEL;
      Object.assign(e, { wheel: null, vx, vy: Math.max(120, Math.cos(turn) * w.rate * WHEEL + 150), baseX: e.x - vx * e.age, amp: 0 });
      return;
    }
    const x = hub.x + Math.cos(turn) * reach;
    e.angle = Math.sin(turn) * (w.rate < 0 ? 0.35 : -0.35);
    e.x = x;
    e.y = hub.y + Math.sin(turn) * reach;
  },
};
