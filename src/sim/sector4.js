import { SALVAGE_GRACE } from './pickups.js';
import { LOW_THREAT } from './threat.js';
import { VOID_BATTERY_WIDE_THREAT_S5 } from './sector5.js';

export const SECTOR_FOUR_BEATS = [
  [1.3, 'loopL'], [2.2, 'route'], [4.2, 'loopR'], [7.2, 'riseL'], [9.5, 'sweepL'], [12, 'destroyer'], [15, 'loopR'], [18.5, 'sweepR'],
  [24, 'scavCurtain'], [27.6, 'helix'], [30.5, 'loopL'], [33.5, 'boatLines'], [39, 'riseR'], [42.6, 'helix'], [45, 'fork'], [46, 'minefield'],
  [50, 'sweepL'], [52.5, 'minefield'], [56.5, 'loopR'], [57.4, 'route'], [60, 'cruiser'], [65, 'riseL'], [69, 'sweepR'], [74.6, 'helix'],
  [77.4, 'fork'], [80, 'pincerSweep'], [82.5, 'riseBoth'], [84.6, 'route'], [86, 'pincerLoop'], [89.5, 'pincerSweep'], [92, 'riseBoth'],
];
export const SECTOR_FOUR_LANES = [[19, 150], [43, 385], [71, 165], [84, 375], [90, 170]];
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
export const HULL_ARMOR = 0.35;
const HELIX = { hp: 190, time: 5.4, depth: 500, reach: 128 };
const SCAVENGER_CAP = 4;
const SCAVENGER_SPEED = 330;
const CRUISER_TORPEDO_CYCLE = 3.2;
const SECOND_BURST_THREAT = 0.65;
const SIDE_LEAD = 0.45;

export const sectorFour = {
  _spawnSectorFourBeat(pattern) {
    if (pattern === 'loopL') this._spawnSquadron('loop', 1);
    else if (pattern === 'loopR') this._spawnSquadron('loop', -1);
    else if (pattern === 'riseL') this._spawnSquadron('rise', 1);
    else if (pattern === 'riseR') this._spawnSquadron('rise', -1);
    else if (pattern === 'riseBoth') {
      this._spawnSquadron('rise', 1, 5);
      this._spawnSquadron('rise', -1, 5);
    } else if (pattern === 'sweepL') this._spawnSquadron('sweep', 1, 6, { y0: 150 });
    else if (pattern === 'sweepR') this._spawnSquadron('sweep', -1, 6, { y0: 190 });
    else if (pattern === 'pincerSweep') {
      this._spawnSquadron('sweep', 1, 6, { y0: 140 });
      this._spawnSquadron('sweep', -1, 6, { y0: 250 });
    } else if (pattern === 'pincerLoop') {
      this._spawnSquadron('loop', 1, 5);
      this._spawnSquadron('loop', -1, 5);
    } else if (pattern === 'destroyer') {
      this._spawnHull('destroyer', 185, [[0, -80, 'fan', 'sidewinder'], [0, -6, 'flak', null], [0, 72, 'triple', 'power']], ['power', 'escort']);
    } else if (pattern === 'cruiser') {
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
    } else if (pattern === 'scavCurtain') {
      this._spawnWave('curtain');
      this._launchScavengers(4, null, true);
    } else if (pattern === 'boatLines') {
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
    } else if (pattern === 'helix') {
      for (const side of [-1, 1])
        for (const [i, e] of this._spawnSquadron('helix', side, 7, { plain: true, rescue: false, hp: HELIX.hp }).entries()) if (i % 3) e.fired = 3;
    } else if (pattern === 'minefield') {
      const first = this.stageTime < 50;
      for (let row = 0; row < 3; row++)
        for (let k = 0; k < 4; k++) {
          if ((row + k) % 2 === (first ? 0 : 1) && k % 3 !== 0) continue;
          const x = 72 + k * 132 + this._range(-16, 16), y = -24 - row * 96;
          this._enemy('mine', x, y, { fuse: 3.5 + row * 0.6 + this._range(0, 0.3), amp: this._range(-14, 14), freq: 0.9, phase: this._rand() * 6 });
        }
    }
  },
  _spawnSquadron(path, side, count = 6, o = {}) {
    const squad = o.bonus === false ? 0 : this._newSquad(o.plain), stagger = o.stagger ?? (path === 'rise' ? 0.17 : 0.2);
    let x0, y0;
    if (path === 'loop') {
      x0 = side > 0 ? 118 : 422;
      y0 = -40;
    } else if (path === 'rise') {
      x0 = side > 0 ? 72 : 468;
      y0 = 1090;
    } else if (path === 'helix') {
      x0 = 270;
      y0 = -50;
    } else {
      x0 = side > 0 ? -40 : 580;
      y0 = o.y0 ?? 170;
    }
    if (o.x0 != null) x0 = o.x0;
    if (o.y0 != null && path !== 'sweep') y0 = o.y0;
    const craft = [], late = path === 'loop' || path === 'helix' ? 0 : SIDE_LEAD;
    if (path === 'rise') this._tell(this._clamp(x0, 20, 520), 874, 0, -1, 1);
    else if (path === 'sweep') this._tell(side > 0 ? 26 : 514, y0, side, 0, 0.9);
    for (let i = 0; i < count; i++)
      craft.push(
        this._enemy('interceptor', x0, y0, {
          path,
          side,
          squad,
          delay: late + i * stagger,
          speed: path === 'rise' ? 330 : path === 'sweep' ? 320 : 300,
          rescue: i === 0 && o.rescue !== false,
          loopY: o.loopY,
          loopR: o.loopR,
          hp: o.hp,
        }),
      );
    this.events.push({ type: 'squadronEnter', x: this._clamp(x0, 0, 540), y: this._clamp(y0, 0, 900), value: count, path, side });
    return craft;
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
  _launchScavengers(count, from, beat = false, flankY = null) {
    let live = 0;
    for (const e of this.enemies) if (e.type === 'scavenger' && !e.dead) live++;
    count = Math.min(count, SCAVENGER_CAP - live);
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      if (flankY != null) {
        this._enemy('scavenger', side > 0 ? 552 : -12, flankY - i * 40, {
          vx: -side * SCAVENGER_SPEED * 0.8,
          vy: 0,
          leaveAt: 8,
          fireAt: 1.4 + i * 0.3,
        });
        continue;
      }
      const x = from ? from.x + side * (70 + i * 18) : side > 0 ? 520 : 20, y = from ? from.y + 30 : -18 - i * 20;
      this._enemy('scavenger', x, y, { vx: -side * 60, vy: from ? 160 : 120, leaveAt: beat ? 11 : 8, fireAt: 1.4 + i * 0.3 });
    }
    return count;
  },
  _salvageHeight() {
    let sum = 0, n = 0;
    for (const item of this.pickups)
      if (item.salvage && !item.dead) {
        sum += item.y;
        n++;
      }
    return n ? this._clamp(sum / n - 40, 140, 720) : null;
  },
  _initSectorFourEnemy(e, x, y, o) {
    if (e.type === 'interceptor') {
      Object.assign(e, {
        path: o.path || 'loop',
        side: o.side || 1,
        x0: x,
        y0: y,
        speed: o.speed || 300,
        loopY: o.loopY ?? 300,
        loopR: o.loopR ?? 78,
        hidden: true,
        fired: 0,
        burstLeft: 0,
        burstClock: 0,
      });
    } else if (e.type === 'hull') {
      const c = HULL_CLASSES[o.hullClass] || HULL_CLASSES.destroyer;
      Object.assign(e, {
        hullClass: o.hullClass || 'destroyer',
        w: c.w,
        h: c.h,
        turrets: [],
        turretsAlive: 0,
        torpedoAt: o.torpedoes ? 3.5 : Infinity,
      });
    } else if (e.type === 'hullTurret') {
      Object.assign(e, {
        parentId: o.parent.id,
        ox: o.ox,
        oy: o.oy,
        gun: o.gun,
        aim: Math.PI / 2,
        burstLeft: 0,
        burstClock: 0,
        x: o.parent.x + o.ox,
        y: o.parent.y + o.oy,
      });
      o.parent.turrets.push(e.id);
      o.parent.turretsAlive++;
    } else if (e.type === 'scavenger') {
      Object.assign(e, { targetPickupId: null, carrying: null, leaveAt: o.leaveAt ?? 9, fireAt: o.fireAt ?? 1.6 });
    } else if (e.type === 'mine') {
      e.fuse = o.fuse ?? 5;
    } else if (e.type === 'torpedoEnemy') {
      e.heading = o.heading ?? Math.PI / 2;
      e.speed = o.speed ?? 80;
      e.angle = e.heading - Math.PI / 2;
    }
  },
  _updateSectorFourEnemy(e, h, p) {
    const ready = e.y > 12 && e.y < Math.min(640, p.y - 140);
    if (e.type === 'interceptor') {
      const [x, y, vx, vy] = this._interceptorPath(e);
      e.x = x;
      e.y = y;
      e.vx = vx;
      e.vy = vy;
      e.angle = Math.atan2(-vx, vy);
      e.hidden = e.age < 0 || y > 905 || x < -20 || x > 560;
      if (e.age < 0) return;
      if (e.fired === 0 && this.threat < LOW_THREAT) e.fired = 1;
      const early = this.threat >= SECOND_BURST_THREAT;
      const trigger =
        e.fired === 0
          ? e.path === 'rise'
            ? y < p.y - 170 && y < 600
            : e.path === 'loop'
              ? y > (early ? 20 : 40)
              : e.path === 'helix'
                ? y > 120
                : early
                  ? x > 0 && x < 540
                  : x > 40 && x < 500
          : e.fired === 1
            ? e.path === 'loop'
              ? e.y >= e.loopY - 4 && e.vy < 0
              : e.path === 'rise'
                ? y < 260
                : e.path === 'helix'
                  ? vy < 0 && y < 340
                  : e.side > 0
                    ? x > 330
                    : x < 210
            : e.fired === 2 && e.extraAt > 0 && e.age >= e.extraAt;
      if (trigger && !e.hidden && y < p.y - 120 && this._mayFire(e, p)) {
        e.fired++;
        e.burstLeft = 1 + Math.round(3 * this._volley());
        e.burstClock = 0;
        e.wide = e.fired === 1 && early;
        if (e.wide) e.burstLeft = Math.min(3, e.burstLeft);
        e.extraAt = e.fired === 2 && this.threat >= SECOND_BURST_THREAT ? e.age + 0.85 : 0;
      }
      if (e.burstLeft > 0 && (e.burstClock -= h) <= 0) {
        const round = e.burstLeft === 1 ? this._voidVolley() : 'red';
        this._spread(e.x, e.y + 10, p.x, p.y, e.wide ? 3 : 1, 0.07, this._vel(280), round, 4.4);
        e.burstLeft--;
        e.burstClock = 0.075;
      }
    } else if (e.type === 'gunboat') {
      e.y += e.vy * h;
      e.x = e.baseX + e.vx * e.age + e.amp * Math.sin(e.age * e.freq + e.phase);
      if (e.age >= e.fireAt && e.y < 560 && this._mayFire(e, p)) {
        e.burstLeft = 2 + Math.round(2 * this._volley());
        e.burstClock = 0;
        e.fireAt = e.age + e.fireRate * this._pace();
        e.followAt = this.threat >= SECOND_BURST_THREAT ? e.age + 0.9 : 0;
      }
      if (e.followAt > 0 && e.age >= e.followAt && e.y < 560) {
        e.followAt = 0;
        e.burstLeft = 2;
        e.burstClock = 0;
      }
      if (e.burstLeft > 0 && (e.burstClock -= h) <= 0) {
        this._spread(e.x, e.y + 12, p.x, p.y, 3, 0.1, this._vel(255), this._voidVolley(), 4.6);
        e.burstLeft--;
        e.burstClock = 0.14;
      }
    } else if (e.type === 'hull') {
      e.y += e.vy * h;
      if (e.age >= e.torpedoAt && e.y > 40 && e.y < 520) {
        for (const side of [-1, 1]) this._enemy('torpedoEnemy', e.x + side * 26, e.y + e.h * 0.72, { heading: Math.PI / 2 + side * 0.35, speed: 70 });
        e.torpedoAt = e.age + CRUISER_TORPEDO_CYCLE;
        this._eventCoalesced('torpedoLaunch', e.x, e.y + e.h * 0.7, 'enemy');
      }
    } else if (e.type === 'hullTurret') {
      const parent = this._enemyById(e.parentId);
      if (!parent || parent.dead) {
        this._killEnemy(e, false, true);
        return;
      }
      e.x = parent.x + e.ox;
      e.y = parent.y + e.oy;
      const want = Math.atan2(p.y - e.y, p.x - e.x);
      let diff = want - e.aim;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      e.aim += this._clamp(diff, -2.6 * h, 2.6 * h);
      const armed = parent.type === 'boss' ? parent.age > 3.6 : this._mayFire(e, p);
      if (armed && e.age >= e.fireAt && ready) {
        this._turretFire(e, p, parent.type === 'boss');
        e.fireAt = e.age + e.fireRate * this._pace();
      }
      if (e.burstLeft > 0 && (e.burstClock -= h) <= 0) {
        this._spread(e.x, e.y, p.x, p.y, this.threat > 0.55 ? 5 : 3, 0.1, this._vel(265), this._voidVolley(), 4.8);
        e.burstLeft--;
        e.burstClock = 0.15;
      }
    } else if (e.type === 'scavenger') this._updateScavenger(e, h, p);
    else if (e.type === 'mine') {
      e.y += e.vy * h;
      e.x = e.baseX + e.amp * Math.sin(e.age * e.freq + e.phase);
      e.fuse -= h;
      if (e.fuse <= 0) {
        this._radial(e.x, e.y, 12 + Math.round(6 * this._volley()), this._vel(145), e.seed * Math.PI * 2, 'magenta', 4.6);
        this._eventCoalesced('mineBurst', e.x, e.y);
        e.dead = true;
      }
    } else if (e.type === 'torpedoEnemy') {
      e.speed = Math.min(185, e.speed + h * 70);
      if (e.age < 5.5) {
        let diff = Math.atan2(p.y - e.y, p.x - e.x) - e.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        e.heading += this._clamp(diff, -1.05 * h, 1.05 * h);
      }
      e.vx = Math.cos(e.heading) * e.speed;
      e.vy = Math.sin(e.heading) * e.speed;
      e.x += e.vx * h;
      e.y += e.vy * h;
      e.angle = e.heading - Math.PI / 2;
    }
  },
  _interceptorPath(e) {
    const t = Math.max(0, e.age), s = e.side, v = e.speed;
    if (e.path === 'loop') {
      const yL = e.loopY, R = e.loopR, dive = (yL - e.y0) / v, w = v / R, turn = 3 * Math.PI;
      if (t < dive) return [e.x0, e.y0 + v * t, 0, v];
      const phi = (t - dive) * w;
      if (phi < turn) {
        const cx = e.x0 + s * R;
        return [cx - s * R * Math.cos(phi), yL + R * Math.sin(phi), s * v * Math.sin(phi), v * Math.cos(phi)];
      }
      const climb = (phi - turn) / w;
      return [e.x0 + 2 * s * R, yL - v * 1.15 * climb, 0, -v * 1.15];
    }
    if (e.path === 'rise') {
      const drift = (150 * (1 - Math.cos(Math.min(Math.PI, t * 0.9)))) / 2;
      return [e.x0 + s * drift, e.y0 - v * t, s * 150 * 0.45 * Math.sin(Math.min(Math.PI, t * 0.9)), -v];
    }
    if (e.path === 'helix') {
      const w = Math.PI / HELIX.time, r = 2.3;
      return [
        e.x0 + s * HELIX.reach * Math.cos(r * t),
        e.y0 + HELIX.depth * Math.sin(w * t),
        -s * HELIX.reach * r * Math.sin(r * t),
        HELIX.depth * w * Math.cos(w * t),
      ];
    }
    if (e.turnX != null) {
      const tt = ((e.turnX - e.x0) * s) / v;
      if (t > tt) {
        const ut = this._clamp(((e.turnX - e.x0) * s) / 620, 0, 1), yt = e.y0 + 150 * Math.sin(Math.PI * ut), R = 46,
          phi = ((t - tt) * v) / R;
        if (phi < Math.PI) return [e.turnX + s * R * Math.sin(phi), yt + R * (1 - Math.cos(phi)), s * v * Math.cos(phi), v * Math.sin(phi)];
        return [e.turnX - s * v * (t - tt - (Math.PI * R) / v), yt + 2 * R, -s * v, 0];
      }
    }
    const x = e.x0 + s * v * t, u = this._clamp(((x - e.x0) * s) / 620, 0, 1);
    return [x, e.y0 + 150 * Math.sin(Math.PI * u), s * v, (150 * Math.PI * Math.cos(Math.PI * u) * v) / 620];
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
  _updateScavenger(e, h, p) {
    if (e.carrying) {
      e.vy = Math.max(-390, e.vy - 620 * h);
      e.vx *= 1 - Math.min(1, h * 2);
      e.x += e.vx * h;
      e.y += e.vy * h;
      e.angle = Math.atan2(-e.vx, e.vy);
      if (e.y < -30) {
        this.stats.salvageLost += e.carrying.value || 1;
        this._event('scavengerEscape', e.x, 0, e.carrying.type);
        e.dead = true;
      }
      return;
    }
    let target = null;
    if (e.targetPickupId != null)
      for (const item of this.pickups)
        if (item.id === e.targetPickupId && !item.dead && item.salvage) {
          target = item;
          break;
        }
    if (!target) {
      let best = Infinity;
      for (const item of this.pickups) {
        if (item.dead || !item.salvage || item.age < SALVAGE_GRACE * 0.5) continue;
        const d = (item.x - e.x) ** 2 + (item.y - e.y) ** 2;
        if (d < best) {
          best = d;
          target = item;
        }
      }
      e.targetPickupId = target?.id ?? null;
    }
    let tx, ty, speed;
    if (target) {
      tx = target.x;
      ty = target.y;
      speed = SCAVENGER_SPEED;
    } else if (e.age < e.leaveAt) {
      tx = p.x + Math.sin(e.age * 1.1 + e.seed * 6) * 140;
      ty = Math.max(110, p.y - 330);
      speed = 210;
    } else {
      tx = e.x;
      ty = -80;
      speed = 300;
    }
    const dx = tx - e.x, dy = ty - e.y, len = Math.hypot(dx, dy) || 1, k = Math.min(1, h * 4);
    e.vx += ((dx / len) * speed - e.vx) * k;
    e.vy += ((dy / len) * speed - e.vy) * k;
    e.x += e.vx * h;
    e.y += e.vy * h;
    e.angle = Math.atan2(-e.vx, e.vy);
    if (target && Math.hypot(target.x - e.x, target.y - e.y) < 15) {
      target.dead = true;
      e.carrying = { type: target.type, value: target.value || 1, life: target.life };
      e.targetPickupId = null;
      e.vy = Math.min(e.vy, 0);
      this._event('scavengerSteal', e.x, e.y, target.type);
      return;
    }
    if (!target && e.age >= e.leaveAt && e.y < -40) {
      e.dead = true;
      return;
    }
    if (!target && e.age >= e.fireAt && e.y < p.y - 120 && this._mayFire(e, p)) {
      this._aimed(e.x, e.y + 8, p.x, p.y, this._vel(215), 'rose', 4.2);
      e.fireAt = e.age + 3 * this._pace();
    }
  },
};
