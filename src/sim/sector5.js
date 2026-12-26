import { FLAK_WARN } from './hazards.js';
import { LOW_THREAT } from './threat.js';

export const SECTOR_FIVE_BEATS = [
  [1.3, 'loopL', { lead: 'sidewinder' }],
  [2.7, 'shoeR'],
  [5, 'riseL'],
  [7.2, 'sweepL', { lead: 'signature' }],
  [10, 'acePair'],
  [14, 'boxClimb'],
  [15.5, 'sweepR', { lead: 'shield' }],
  [18.5, 'riseR'],
  [20.8, 'scissor'],
  [23.4, 'flakCorridor'],
  [26.4, 'route'],
  [26.6, 'hush', { lasts: 2.6 }],
  [29.5, 'sweepR', { lead: 'power' }],
  [31, 'acePair'],
  [34, 'foundry1', { heavy: ['power', 'power'], bays: ['power', 'signature', 'power'] }],
  [37, 'hookL'],
  [39.6, 'loopR', { lead: 'reflector' }],
  [41, 'flakPair'],
  [43.4, 'riseR'],
  [45.2, 'hookL'],
  [45.5, 'boxClimb'],
  [48, 'aceWing', { rescue: 1 }],
  [54.5, 'sweepL', { lead: 'signature' }],
  [56.4, 'fork'],
  [56.6, 'hush', { lasts: 2.4 }],
  [58.6, 'foundry2', { heavy: ['power', 'power'], bays: ['power', 'shield', 'power', 'sidewinder'] }],
  [60.8, 'boxClimb4'],
  [65.5, 'boxDive'],
  [69.5, 'chase'],
  [72, 'skimR'],
  [72.5, 'flakPair'],
  [75, 'braid', { lead: 'shield' }],
  [77.6, 'hush', { lasts: 3 }],
  [79.4, 'boxWest'],
  [80.8, 'boxEast'],
  [82.2, 'boxCore'],
  [84, 'flakPair'],
  [86.5, 'acePair'],
  [89.4, 'scissor'],
  [91, 'pincerSweep'],
  [92.6, 'riseBoth', { lead: 'power' }],
  [94.4, 'herald'],
];
const BOX_BOMBER_HP = 1600, TAIL_GUNNER_HP = 420, SKY_ACE_HP = 1000, DRONE_HP = 30;
export const SECTOR_FIVE_SPECS = {
  boxBomber: [BOX_BOMBER_HP, 30, 0, 1400],
  tailGunner: [TAIL_GUNNER_HP, 10, 0, 500],
  skyAce: [SKY_ACE_HP, 16, 0, 900],
  foundryBay: [900, 18, 0, 1800],
  drone: [DRONE_HP, 9, 0, 120],
};
export const FOUNDRY_CLASSES = {
  small: { hp: 9000, w: 112, h: 62, vy: 34, value: 14000, bayHp: 1100, turretHp: 1400 },
  large: { hp: 11000, w: 150, h: 84, vy: 30, value: 26000, bayHp: 1300, turretHp: 1600 },
};
const BAY_CYCLE = 3;
const BAY_OPEN = 0.45;
const BOX_LEAD = 1.2;
const BOMBER_CLIMB_SPEED = 170, BOMBER_DIVE_SPEED = 120;
const ACE_DODGE_RANGE = 40, ACE_DODGE_TIME = 0.42, ACE_DODGE_SPEED = 360, ACE_DODGE_COOL = 1.2;
const ACE_LEVEL = [[0, 0, 30, 28]], ACE_ROLLING = [[-2, 0, 14, 30]];
const MAIN_GUN_SHOTS = new Set(['shot', 'lance', 'pierce']);
const ACE_WIDE_THREAT = 0.7;
export const VOID_BATTERY_WIDE_THREAT_S5 = 0.75;

const FLAK_ROWS = [[-120, FLAK_WARN], [0, FLAK_WARN + 0.35], [120, FLAK_WARN + 0.7]];
export const ACE_PAIR = [150, 390],
  ACE_WING = [80, 175, 270, 365, 460];
const BOX_SLOTS = [[0, 0], [-74, 56], [74, 56], [0, 112]];

export const sectorFive = {
  _spawnSectorFiveBeat(pattern, drops) {
    const p = this.player, lead = drops?.lead;
    if (this._spawnSquads(pattern, lead)) return;
    switch (pattern) {
      case 'acePair':
        this._spawnAces(ACE_PAIR, lead);
        break;
      case 'aceWing':
        this._spawnAces(ACE_WING, lead, 0.3, !!drops?.rescue);
        this._queueFlak([[1.6, 0, 2]]);
        break;
      case 'boxClimb':
        this._spawnBox(true, p.x, 3, lead);
        break;
      case 'boxClimb4':
        this._spawnBox(true, p.x, 4, lead);
        break;
      case 'boxWest':
        this._spawnBox(true, 130, 3, lead);
        break;
      case 'boxEast':
        this._spawnBox(true, 410, 3, lead);
        break;
      case 'boxCore':
        this._spawnBox(true, 270, 4, lead);
        break;
      case 'boxDive':
        this._spawnBox(false, p.x, 3, lead);
        break;
      case 'flakCorridor':
        this._spawnFlakSet(FLAK_ROWS);
        this._spawnDroneDrift(6);
        break;
      case 'flakGauntlet':
        this._spawnFlakSet(FLAK_ROWS);
        break;
      case 'flakPair':
        this._queueFlak([[0, 0, 2], [1.2, -125, 2]]);
        break;
      case 'foundry1':
        this._spawnFoundry('small', 200, [[-74, 6], [0, 32], [74, 6]], [], drops);
        break;
      case 'foundry2':
        this._spawnFoundry('large', 270, [[-104, 0], [-36, 36], [36, 36], [104, 0]], [[-62, -46, 'void'], [62, -46, 'void']], drops);
    }
  },
  _spawnBox(climb, cx, count = 3, lead = null) {
    const box = this._newSquad(), xs = [];
    cx = this._clamp(cx, 130, 410);
    this._tell(cx, climb ? 874 : 26, 0, climb ? -1 : 1, BOX_LEAD, 120);
    const slots = BOX_SLOTS.slice(0, count);
    slots.forEach(([dx, dy], i) => {
      const x = cx + dx, y = climb ? 925 + dy : -40 - dy, oy = climb ? 24 : -24;
      const e = this._enemy('boxBomber', x, y, {
        box,
        climb,
        squad: box,
        lead: i === 0,
        delay: BOX_LEAD,
        vy: climb ? -BOMBER_CLIMB_SPEED : BOMBER_DIVE_SPEED,
        rescue: i === 0,
      });
      if (i === 0) this._tagDrop(e, lead);
      for (const ox of i === 0 ? [-13, 13] : [0])
        this._enemy('tailGunner', x + ox, y + oy, { parent: e, ox, oy, delay: BOX_LEAD, fireAt: 0.45 + i * 0.3, fireRate: 1.15 });
      xs.push(x);
    });
    this.events.push({ type: 'boxEnter', x: cx, y: climb ? 900 : 0, value: climb ? 'climb' : 'dive', count: slots.length, xs, lead: BOX_LEAD });
  },
  _spawnAces(lanes, lead, stagger = 0.25, rescue = false) {
    const squad = this._newSquad();
    lanes.forEach((x, i) => {
      const e = this._enemy('skyAce', x, -30, {
        squad,
        delay: i * stagger,
        hoverY: 285 + (i % 2) * 50,
        leaveAt: 7.5,
        amp: 34,
        freq: 1.3,
        phase: i * 1.7,
        fireAt: 1.1 + i * 0.15,
        fireRate: 1.5,
        rescue: rescue && i === 0,
      });
      if (i === 0) this._tagDrop(e, lead);
    });
  },
  _spawnDroneDrift(n) {
    for (let i = 0; i < n; i++)
      this._enemy('drone', 60 + i * (420 / (n - 1)), -20 - (i % 2) * 44, { vx: 0, vy: 72, drift: true, fireAt: 1.2 + i * 0.12 });
  },
  _spawnFoundry(cls, x, bays, guns, drops) {
    const c = FOUNDRY_CLASSES[cls];
    const f = this._enemy('foundry', x, -c.h - 14, { foundryClass: cls });
    if (drops?.heavy) this._tagDrop(f, drops.heavy.length === 1 ? drops.heavy[0] : [...drops.heavy]);
    bays.forEach(([ox, oy], i) => {
      const bay = this._enemy('foundryBay', x + ox, f.y + oy, { parent: f, ox, oy, hp: c.bayHp, launch: 1.4 + i * 0.6 });
      this._tagDrop(bay, drops?.bays?.[i]);
    });
    guns.forEach(([ox, oy, gun], i) =>
      this._enemy('hullTurret', x + ox, f.y + oy, { parent: f, ox, oy, gun, hp: c.turretHp, fireAt: 1.6 + i * 0.5 }),
    );
    this._event('foundryEnter', x, 0, cls);
    return f;
  },
  _launchDrones(bay, n) {
    for (let i = 0; i < n; i++) {
      const dive = this._droneSerial++ % 2 === 1 && this.threat >= LOW_THREAT, spread = i - (n - 1) / 2;
      this._enemy('drone', bay.x + spread * 10, bay.y + 8, { vx: spread * 120 + Math.sign(bay.ox) * 30, vy: 130, dive, fireAt: 0.7 + i * 0.08 });
    }
    bay.open = 1;
    if (this._cueReady('droneLaunch', 0.25)) this.events.push({ type: 'droneLaunch', x: bay.x, y: bay.y, count: n });
  },
  _initSectorFiveEnemy(e, x, y, o) {
    switch (e.type) {
      case 'boxBomber':
        Object.assign(e, { box: o.box, climb: !!o.climb, gunners: [], gunnersAlive: 0, hidden: true, lead: !!o.lead, angle: o.climb ? Math.PI : 0 });
        break;
      case 'tailGunner':
        Object.assign(e, { angle: o.parent.angle || 0, aim: Math.PI / 2, burstLeft: 0, burstClock: 0, hidden: true });
        this._board(e, o);
        break;
      case 'foundryBay':
        Object.assign(e, { angle: o.parent.angle || 0, launch: o.launch ?? 2, open: 0 });
        this._board(e, o);
        break;
      case 'skyAce':
        Object.assign(e, {
          lane: x,
          hoverY: o.hoverY ?? 220,
          leaveAt: o.leaveAt ?? 7,
          dodge: 0,
          dodgeDir: 1,
          dodgeCool: o.dodgeCool ?? 0.6,
          burstLeft: 0,
          burstClock: 0,
          fireAt: o.fireAt ?? 1.1,
          fireRate: o.fireRate ?? 1.7,
        });
        break;
      case 'foundry': {
        const { w, h } = FOUNDRY_CLASSES[o.foundryClass];
        Object.assign(e, {
          foundryClass: o.foundryClass,
          large: o.foundryClass === 'large',
          w,
          h,
          bays: [],
          baysAlive: 0,
          turrets: [],
          turretsAlive: 0,
        });
        break;
      }
      case 'drone':
        Object.assign(e, { dive: !!o.dive, drift: !!o.drift, fireAt: o.fireAt ?? 0.75, fired: false });
    }
  },
  _updateSectorFiveEnemy(e, h, p) {
    switch (e.type) {
      case 'boxBomber':
        return this._updateBoxBomber(e, h);
      case 'tailGunner':
        return this._updateTailGunner(e, h, p);
      case 'skyAce':
        return this._updateAce(e, h, p);
      case 'foundry':
        e.y += e.vy * h;
        return;
      case 'foundryBay':
        return this._updateFoundryBay(e, h);
      case 'drone':
        return this._updateDrone(e, h, p);
    }
  },
  _updateBoxBomber(e, h) {
    if (e.age < 0) return;
    e.y += e.vy * h;
    e.hidden = e.climb ? e.y > 905 : e.y < -34;
  },
  _updateTailGunner(e, h, p) {
    const parent = this._aboard(e);
    if (!parent) return;
    e.hidden = parent.hidden;
    e.angle = parent.angle;
    if (e.age < 0 || e.hidden) return;
    e.aim = this._turnTowards(e.aim, e, p, 3 * h);
    if (e.age >= e.fireAt && e.y < p.y - 90 && this._mayFire(e, p)) {
      this._load(e, 2 + Math.round(this._volley()));
      e.round = this._voidVolley();
      e.fireAt = e.age + e.fireRate * this._pace();
      this._event('gunnerFire', e.x, e.y, e.burstLeft);
    }
    this._runBurst(e, h, 0.12, () => this._spread(e.x, e.y, p.x, p.y, this.threat > 0.55 ? 2 : 1, 0.12, this._vel(270), e.round || 'red', 4.6));
  },
  _updateAce(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    e.dodgeCool = Math.max(0, e.dodgeCool - h);
    const leaving = e.age >= e.leaveAt;
    if (e.dodge > 0) {
      e.dodge = Math.max(0, e.dodge - h);
      e.lane = this._clamp(e.lane + e.dodgeDir * ACE_DODGE_SPEED * h, 50, 490);
    } else if (e.dodgeCool <= 0 && e.y > 30 && !leaving) this._aceLook(e);
    e.shapes = e.dodge > 0 ? ACE_ROLLING : ACE_LEVEL;
    const ox = e.x, oy = e.y;
    e.y = leaving ? e.y - 300 * h : e.y + this._clamp(e.hoverY - e.y, -250 * h, 250 * h);
    e.x += (e.lane + e.amp * Math.sin(e.age * e.freq + e.phase) - e.x) * Math.min(1, h * (e.dodge > 0 ? 14 : 6));
    e.vx = (e.x - ox) / h;
    e.vy = (e.y - oy) / h;
    e.angle = leaving ? Math.PI + this._clamp(e.vx / 500, -0.5, 0.5) : this._clamp(-e.vx / 500, -0.6, 0.6);
    if (!leaving && e.dodge <= 0 && e.age >= e.fireAt && e.y < p.y - 150 && this._mayFire(e, p)) {
      this._load(e, 2 + Math.round(2 * this._volley()));
      e.bursts = (e.bursts || 0) + 1;
      e.fireAt = e.age + e.fireRate * this._pace();
    }
    this._runBurst(e, h, 0.09, () => {
      const speed = this._vel(310), [tx, ty] = this._leadPlayer(e, speed),
        round = e.burstLeft === 1 && this._aceVoid(e) ? 'void' : 'cyan';
      this._spread(e.x, e.y + 12, tx, ty, this.threat > ACE_WIDE_THREAT ? 3 : 1, 0.07, speed, round, 4.4);
    });
  },
  _aceVoid(e) {
    return this._voidAware() && (this.player.shipId !== 'wraith' || e.bursts % 3 === 2);
  },
  _updateFoundryBay(e, h) {
    const parent = this._aboard(e);
    if (!parent) return;
    const deck = parent.type === 'boss';
    e.angle = parent.angle || 0;
    if (deck && parent.age < 3.6) return;
    e.launch -= h;
    e.open = e.launch < BAY_OPEN ? Math.min(1, 1 - e.launch / BAY_OPEN) : Math.max(0, e.open - h * 2.5);
    if (e.launch > 0) return;
    if (deck) this._halcyonLaunch(e, parent);
    else if (e.y > 20 && e.y < 600) {
      this._launchDrones(e, 2 + (this._volley() > 0.7 ? 1 : 0));
      e.launch = BAY_CYCLE * this._pace();
    } else e.launch = 0.25;
  },
  _updateDrone(e, h, p) {
    const k = Math.min(1, h * 2.4);
    if (e.dive && e.age >= 0.42) {
      e.heading ??= Math.atan2(p.y - e.y, p.x - e.x);
      e.speed = Math.min(380, (e.speed || 120) + h * 560);
      e.vx = Math.cos(e.heading) * e.speed;
      e.vy = Math.sin(e.heading) * e.speed;
    } else if (e.dive) {
      e.vx += (0 - e.vx) * k;
      e.vy += (40 - e.vy) * k;
    } else if (!e.fired || e.drift || e.age < e.peelAt) {
      e.vx += (0 - e.vx) * k * 0.5;
      e.vy += ((e.drift ? 72 : 60) - e.vy) * k;
    } else {
      e.vx += ((e.x < 270 ? -1 : 1) * 240 - e.vx) * k;
      e.vy += (-30 - e.vy) * k;
    }
    if (!e.dive && !e.fired && e.age >= e.fireAt && e.y < p.y - 140 && this._mayFire(e, p)) {
      e.fired = true;
      e.peelAt = e.age + 0.45;
      this._aimed(e.x, e.y + 6, p.x, p.y, this._vel(240), 'rose', 4.2);
    }
    e.x += e.vx * h;
    e.y += e.vy * h;
    e.angle = Math.atan2(-e.vx, e.vy);
  },
  _aceLook(e) {
    for (const s of this.shots) {
      if (s.dead || !MAIN_GUN_SHOTS.has(s.kind) || s.y < e.y || s.y > e.y + 460 || Math.abs(s.x - e.x) >= ACE_DODGE_RANGE) continue;
      let dir = s.x < e.x ? 1 : -1;
      if (e.lane + dir * 150 > 490 || e.lane + dir * 150 < 50) dir = -dir;
      e.dodgeDir = dir;
      e.dodge = ACE_DODGE_TIME;
      e.dodgeCool = ACE_DODGE_COOL;
      if (this._cueReady('skyAceDodge', 0.3)) this._event('skyAceDodge', e.x, e.y, dir);
      return;
    }
  },
};
