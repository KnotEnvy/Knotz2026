import { SECOND_BURST_THREAT } from './squadrons.js';
import { VOID_BATTERY_WIDE_THREAT_S5 } from './sector5.js';

export const SECTOR_FOUR_BEATS = [
  [1.3, 'scissor'], [2.6, 'skimR'], [4.8, 'riseL'], [7, 'route'], [7.2, 'loopL'], [9.8, 'hookR'], [12, 'destroyer'], [15.4, 'shoeR'], [18.5, 'sweepL'],
  [21.4, 'hush', { lasts: 2.2 }], [23.6, 'scavCurtain'], [27.6, 'helix'], [30.8, 'chase'], [33.5, 'boatLines'], [38.6, 'hookL'], [42.4, 'loopR'],
  [44.6, 'fork'], [46, 'minefield'], [49.6, 'sweepL'], [52.2, 'minefield'], [54.6, 'riseR'], [57, 'route'], [57.2, 'hush', { lasts: 2.6 }],
  [58.2, 'cruiser'], [61.4, 'riseL'], [65.4, 'hookR'], [69.4, 'shoeL'], [73, 'skimL'], [75.6, 'hush', { lasts: 4 }], [79, 'eyewall'], [80.6, 'plumb'],
  [86.4, 'scissor'], [87.8, 'riseBoth'], [89.2, 'pincerSweep'], [89.6, 'herald'], [90.4, 'braid'],
];
export const SECTOR_FOUR_LANES = [[19.6, 150], [40.6, 385], [55.4, 210], [71, 165], [85, 375]];
export const SECTOR_FOUR_SPECS = {
  interceptor: [55, 14, 0, 260],
  gunboat: [900, 21, 52, 900],
  hullTurret: [1100, 16, 0, 1500],
  scavenger: [45, 11, 0, 450],
  mine: [120, 13, 50, 180],
  torpedoEnemy: [42, 9, 0, 160],
};
export const HULL_CLASSES = {
  destroyer: { hp: 5600, w: 46, h: 132, vy: 40, value: 9000, turretHp: 1100 },
  cruiser: { hp: 9000, w: 62, h: 176, vy: 38, value: 20000, turretHp: 1600 },
};
const CRUISER_TORPEDO_CYCLE = 3.2;

export const sectorFour = {
  _spawnSectorFourBeat(pattern) {
    if (this._spawnSquads(pattern)) return;
    switch (pattern) {
      case 'destroyer':
        this._spawnHull('destroyer', 185, [[0, -80, 'fan', 'sidewinder'], [0, -6, 'flak', null], [0, 72, 'triple', 'power']], ['power', 'escort']);
        break;
      case 'cruiser':
        this._spawnHull(
          'cruiser',
          270,
          [
            [-30, -128, 'broadside', 'power'], [30, -128, 'broadside', 'reflector'], [-32, -40, 'void', 'power'], [32, -40, 'void', 'signature'],
            [0, 46, 'fan', 'shield'], [0, 124, 'triple', 'power'],
          ],
          ['power', 'power', 'escort'],
          { torpedoes: true },
        );
        break;
      case 'scavCurtain':
        this._spawnWave('curtain');
        this._launchScavengers(4, null, true);
        break;
      case 'boatLines':
        this._spawnBoatLines();
        break;
      case 'helix':
        this._spawnHelix();
        break;
      case 'eyewall':
        this._spawnEyewall();
        break;
      case 'minefield':
        this._spawnMinefield();
    }
  },
  _spawnBoatLines() {
    const berths = this._berths(2, 52, 125).xs;
    for (let i = 0; i < 3; i++)
      for (const side of [-1, 1])
        this._enemy('gunboat', berths[side < 0 ? 0 : 1], -30 - i * 125, {
          vx: side * -3,
          amp: side * 14,
          freq: 0.8,
          phase: i,
          fireAt: 0.9 + i * 0.3 + (side > 0 ? 0.45 : 0),
          fireRate: 1.8,
          rescue: true,
          drop: i === 2 && side < 0 ? 'power' : null,
        });
  },
  _spawnMinefield() {
    const first = this.stageTime < 50;
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 4; k++) {
        if ((row + k) % 2 === (first ? 0 : 1) && k % 3 !== 0) continue;
        const x = 72 + k * 132 + this._range(-16, 16), y = -24 - row * 96;
        this._enemy('mine', x, y, { fuse: 3.5 + row * 0.6 + this._range(0, 0.3), amp: this._range(-14, 14), freq: 0.9, phase: this._rand() * 6 });
      }
  },
  _spawnHull(hullClass, x, turrets, drop, o = {}) {
    const c = HULL_CLASSES[hullClass];
    const hull = this._enemy('hull', x, -c.h - 12, { hullClass, drop, torpedoes: o.torpedoes });
    turrets.forEach(([ox, oy, gun, turretDrop], i) =>
      this._enemy('hullTurret', x + ox, hull.y + oy, { parent: hull, ox, oy, gun, hp: c.turretHp, fireAt: 1.5 + i * 0.4, drop: turretDrop }),
    );
    this._event('hullEnter', x, 0, hullClass);
    return hull;
  },
  _initSectorFourEnemy(e, x, y, o) {
    switch (e.type) {
      case 'interceptor':
        this._rigInterceptor(e, x, y, o);
        break;
      case 'hull': {
        const { w, h } = HULL_CLASSES[o.hullClass];
        Object.assign(e, { hullClass: o.hullClass, w, h, turrets: [], turretsAlive: 0, torpedoAt: o.torpedoes ? 3.5 : Infinity });
        break;
      }
      case 'hullTurret':
        Object.assign(e, { gun: o.gun, aim: Math.PI / 2, burstLeft: 0, burstClock: 0 });
        this._board(e, o);
        break;
      case 'scavenger':
        Object.assign(e, { targetPickupId: null, carrying: null, leaveAt: o.leaveAt ?? 9, fireAt: o.fireAt ?? 1.6 });
        break;
      case 'mine':
        e.fuse = o.fuse ?? 5;
        break;
      case 'torpedoEnemy':
        e.heading = o.heading ?? Math.PI / 2;
        e.speed = o.speed ?? 80;
        e.pen = o.pen || 0;
        e.angle = e.heading - Math.PI / 2;
    }
  },
  _updateSectorFourEnemy(e, h, p) {
    switch (e.type) {
      case 'interceptor':
        return this._updateInterceptor(e, h, p);
      case 'gunboat':
        return this._updateGunboat(e, h, p);
      case 'hull':
        return this._updateHull(e, h);
      case 'hullTurret':
        return this._updateHullTurret(e, h, p);
      case 'scavenger':
        return this._updateScavenger(e, h, p);
      case 'mine':
        return this._updateMine(e, h);
      case 'torpedoEnemy':
        return this._updateTorpedo(e, h, p);
    }
  },
  _updateGunboat(e, h, p) {
    e.y += e.vy * h;
    e.x = e.baseX + e.vx * e.age + e.amp * Math.sin(e.age * e.freq + e.phase);
    if (e.age >= e.fireAt && e.y < 560 && this._mayFire(e, p)) {
      this._load(e, 2 + Math.round(2 * this._volley()));
      e.fireAt = e.age + e.fireRate * this._pace();
      e.followAt = this.threat >= SECOND_BURST_THREAT ? e.age + 0.9 : 0;
    }
    if (e.followAt > 0 && e.age >= e.followAt && e.y < 560) {
      e.followAt = 0;
      this._load(e, 2);
    }
    this._runBurst(e, h, 0.14, () => this._spread(e.x, e.y + 12, p.x, p.y, 3, 0.1, this._vel(255), this._voidVolley(), 4.6));
  },
  _updateHull(e, h) {
    e.y += e.vy * h;
    if (e.age < e.torpedoAt || e.y <= 40 || e.y >= 520) return;
    for (const side of [-1, 1]) this._enemy('torpedoEnemy', e.x + side * 26, e.y + e.h * 0.72, { heading: Math.PI / 2 + side * 0.35, speed: 70 });
    e.torpedoAt = e.age + CRUISER_TORPEDO_CYCLE;
    this._eventCoalesced('torpedoLaunch', e.x, e.y + e.h * 0.7, 'enemy');
  },
  _updateHullTurret(e, h, p) {
    const ready = e.y > 12 && e.y < Math.min(640, p.y - 140);
    const parent = this._aboard(e);
    if (!parent) return;
    const deck = parent.type === 'boss';
    e.aim = this._turnTowards(e.aim, e, p, 2.6 * h);
    if ((deck ? parent.age > 3.6 : this._mayFire(e, p)) && e.age >= e.fireAt && ready) {
      this._turretFire(e, p, deck);
      e.fireAt = e.age + e.fireRate * this._pace();
    }
    this._runBurst(e, h, 0.15, () => this._spread(e.x, e.y, p.x, p.y, this.threat > 0.55 ? 5 : 3, 0.1, this._vel(265), this._voidVolley(), 4.8));
  },
  _updateMine(e, h) {
    e.y += e.vy * h;
    e.x = e.baseX + e.amp * Math.sin(e.age * e.freq + e.phase);
    e.fuse -= h;
    if (e.fuse > 0) return;
    this._radial(e.x, e.y, 12 + Math.round(6 * this._volley()), this._vel(145), e.seed * Math.PI * 2, 'magenta', 4.6);
    this._eventCoalesced('mineBurst', e.x, e.y);
    e.dead = true;
  },
  _updateTorpedo(e, h, p) {
    e.speed = Math.min(185, e.speed + h * 70);
    if (e.age < 5.5) e.heading = this._turnTowards(e.heading, e, p, 1.05 * h);
    e.vx = Math.cos(e.heading) * e.speed;
    e.vy = Math.sin(e.heading) * e.speed;
    e.x += e.vx * h;
    e.y += e.vy * h;
    if (e.pen && this.boss) e.x = this._clamp(e.x, this.boss.x - e.pen, this.boss.x + e.pen);
    e.angle = e.heading - Math.PI / 2;
  },
  _turretFire(e, p, deck) {
    const x = e.x, y = e.y, pace = deck ? 0.85 : 1;
    const t = this.threat, v = this._volley();
    if (e.gun === 'triple') {
      this._spread(x, y, p.x, p.y, t > 0.55 ? 5 : 3, 0.1, this._vel(265), 'red', 4.8);
      e.burstLeft = 1;
      e.burstClock = 0.15;
      e.fireRate = 1.8 * pace;
    } else if (e.gun === 'fan') {
      this._radial(x, y, 9 + Math.round(3 * v), this._vel(178), Math.sin(e.age * 1.3) * 0.45, 'cyan', 4.6, Math.PI * 0.12, Math.PI * 0.88);
      e.fireRate = 1.1 * pace;
    } else if (e.gun === 'flak') {
      const speed = this._vel(205), dist = Math.hypot(p.x - x, p.y - y),
        shell = this._bullet(x, y, Math.atan2(p.y - y, p.x - x), speed, 'amber', 7);
      if (shell) {
        shell.fuse = Math.max(0.45, (dist - 130) / speed);
        shell.burst = { count: 10 + Math.round(5 * v), speed: 125, kind: 'amber', r: 4.4, offset: e.seed * 6 };
      }
      e.fireRate = 2.3 * pace;
    } else if (e.gun === 'void') {
      this._spread(x, y, p.x, p.y, t > (this.stage === 5 ? VOID_BATTERY_WIDE_THREAT_S5 : 0.65) ? 5 : 3, 0.17, this._vel(205), 'void', 5.6);
      e.fireRate = 2.1 * pace;
    } else if (e.gun === 'broadside') {
      const side = Math.sign(e.ox) || 1, angle = Math.PI / 2 - side * 0.5;
      for (let i = 0; i < 6; i++) this._bullet(x, y + (i - 2.5) * 21, angle, this._vel(150), 'rose', 5);
      e.fireRate = 2.6 * pace;
    }
  },
};
