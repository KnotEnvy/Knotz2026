import { LOW_THREAT } from './threat.js';

export const SECTOR_SIX_BEATS = [
  [1.3, 'loopL', { lead: 'power' }],
  [4.2, 'loopR'],
  [7.2, 'sweepL', { lead: 'sidewinder' }],
  [9.5, 'riseR'],
  [14, 'echoPair'],
  [15.5, 'sweepR', { lead: 'shield' }],
  [18.5, 'riseL'],
  [21, 'loopR'],
  [24, 'satellites', { lead: 'power' }],
  [27.5, 'echoPair'],
  [29, 'sweepR', { lead: 'power' }],
  [31, 'riseL'],
  [34, 'shardCurtain'],
  [38, 'echoPair', { lead: 'signature' }],
  [40.5, 'riseR'],
  [43.5, 'loopL'],
  [44.5, 'satellite'],
  [48, 'echoWing', { rescue: 1 }],
  [49.5, 'acePair'],
  [53, 'sweepL', { lead: 'shield', band: [110, 430] }],
  [56.5, 'riseR'],
  [60, 'gate', { heavy: ['power', 'power'], turrets: ['power', 'signature', 'power', 'shield', 'power', 'sidewinder'] }],
  [64, 'satellite', { afterGate: 1 }],
  [66.5, 'echoPair'],
  [69, 'shardCurtainShort'],
  [72, 'sweepR'],
  [75, 'riseBoth'],
  [78.5, 'echoWing', { lead: 'reflector' }],
  [82, 'pincerLoop'],
  [84, 'remixAces'],
  [86.5, 'remixBox'],
  [90, 'flakPair'],
  [94.5, 'riseBoth', { lead: 'power' }],
  [97, 'echoPair'],
  [99.5, 'shardCurtainShort'],
];
const ECHO_HP = 40;
const SATELLITE_HP = 6000;
export const STATION_CLASS = { hp: 15000, w: 176, h: 74, vy: 44, holdY: 205, hold: 15, leaveVy: -32, value: 42000, turretHp: 1700 };
export const SECTOR_SIX_SPECS = {
  echo: [ECHO_HP, 14, 0, 320],
  satellite: [SATELLITE_HP, 22, 0, 2400],
  stationTurret: [STATION_CLASS.turretHp, 17, 0, 1600],
};
const SECTOR_SIX_FULL = 0.85;
const SECTOR_SIX_ELITE = 0.8;
export const PATH_HZ = 120,
  PATH_SIZE = 360;
const ECHO_DELAY = 2.5;
const ECHO_OFFSET = 410, ECHO_LIFE = 6.5, ECHO_ENTER = 0.8, ECHO_FIRE = 1.6;
const ECHO_RAIL_WARN = 0.75, ECHO_RAIL_ON = 0.2;
const SATELLITE_SPEED = 30, SAT_CYCLE = 3.6, SAT_WARN = 1.15, SAT_SWEEP = 0.58, SAT_SWEEP_LOW = 0.4, SAT_SPAN = 230,
  SAT_LEAD = 125;
const SAT_LASER_WIDTH = 8, SAT_LASER_LEN = 1100, SAT_GAP_MIN = 110;
const SHARD_SPEED = 140;
export const STATION_ARMOR = 0.35;

export const sectorSix = {
  _sectorSix(full) {
    if (this.stage !== 6 || this.boss) return 1;
    return 1 + (full - 1) * this._clamp((this.threat - LOW_THREAT * 0.5) / (SECTOR_SIX_FULL - LOW_THREAT * 0.5), 0, 1);
  },
  _spawnSectorSixBeat(pattern, drops) {
    const p = this.player, lead = drops?.lead, rescue = !!drops?.rescue;
    if (drops?.afterGate && this._gateHolding()) {
      this._heldBeat = [pattern, { ...drops, afterGate: 0 }];
      return true;
    }
    if (drops?.band) {
      const before = this._id, done = this._spawnSectorSixBeat(pattern, { ...drops, band: null });
      for (const e of this.enemies)
        if (e.id > before && e.tag) {
          e.dropBand = drops.band;
          if (e.path === 'sweep') e.turnX = drops.band[e.side > 0 ? 1 : 0];
        }
      return done;
    }
    if (pattern === 'echoPair')
      this._spawnEchoes([[-1, 0, ECHO_OFFSET], [1, 0, ECHO_OFFSET + 60]], lead, rescue);
    else if (pattern === 'echoWing')
      this._spawnEchoes(
        [[-1, -70, 380], [-1, 70, 380], [1, -120, 470], [1, 120, 470], ...(this.threat >= SECTOR_SIX_ELITE ? [[-1, 0, 520], [1, 0, 300]] : [])],
        lead,
        rescue,
        0.3,
      );
    else if (pattern === 'satellites') {
      this._spawnSatellite(1, 215, lead, 0);
      this._spawnSatellite(-1, 265, null, 1.8);
      this._spawnDroneDrift(6);
    } else if (pattern === 'satellite') this._spawnSatellite(p.x < 270 ? -1 : 1, 240, lead, 0);
    else if (pattern === 'shardCurtain') this._spawnShardCurtain(this.threat >= SECTOR_SIX_ELITE ? 6 : 5);
    else if (pattern === 'shardCurtainShort') this._spawnShardCurtain(this.threat >= SECTOR_SIX_ELITE ? 4 : 3);
    else if (pattern === 'gate') this._spawnStation(drops);
    else if (pattern === 'remixAces') this._spawnAces([150, 390], lead);
    else if (pattern === 'remixBox') this._spawnBox(true, p.x, 3, lead);
    else if (pattern === 'acePair' && this.threat >= SECTOR_SIX_ELITE) this._spawnAces([80, 175, 270, 365, 460], lead, 0.3, rescue);
    else return this._spawnSectorFiveBeat(pattern, drops);
    return true;
  },
  _gateHolding() {
    return this.enemies.some(e => e.type === 'station' && !e.dead && e.state !== 'leave');
  },
  _releaseHeldBeat() {
    if (this._gateHolding() && this.stageTime < 82) return;
    const [pattern, drops] = this._heldBeat;
    this._heldBeat = null;
    if (this.stageTime < 82) this._spawnSectorSixBeat(pattern, drops);
  },
  _initSectorSixEnemy(e, x, y, o) {
    if (e.type === 'echo') {
      Object.assign(e, {
        style: o.style || this.player.weaponType,
        ship: o.ship || this.player.shipId,
        mirror: o.mirror ?? -1,
        ox: o.ox || 0,
        oy: o.oy ?? ECHO_OFFSET,
        lag: o.lag ?? ECHO_DELAY,
        trail: -1,
        leaveAt: o.leaveAt ?? ECHO_LIFE,
        x0: x,
        y0: y,
        hidden: true,
        phasing: true,
        fireAt: o.fireAt ?? ECHO_ENTER + 0.1,
        fireRate: o.fireRate ?? ECHO_FIRE,
      });
    } else if (e.type === 'satellite') {
      Object.assign(e, { dir: o.dir || 1, laserId: 0, sweep: 0, fireAt: o.fireAt ?? 1.4, fireRate: o.fireRate ?? SAT_CYCLE, anchored: false });
    } else if (e.type === 'station') {
      Object.assign(e, { w: STATION_CLASS.w, h: STATION_CLASS.h, turrets: [], turretsAlive: 0, state: 'enter', holdUntil: 0 });
    } else if (e.type === 'stationTurret') {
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
    } else this._initSovereignEnemy(e, x, y, o);
  },
  _updateSectorSixEnemy(e, h, p) {
    const t = e.type;
    if (t === 'echo') this._updateEcho(e, h, p);
    else if (t === 'satellite') this._updateSatellite(e, h, p);
    else if (t === 'station') this._updateStation(e, h);
    else if (t === 'stationTurret') {
      const parent = this._enemyById(e.parentId);
      if (!parent || parent.dead) {
        this._loseChild(e, parent);
        return;
      }
      e.x = parent.x + e.ox;
      e.y = parent.y + e.oy;
      this._slewAim(e, p, h, 2.6);
      if (parent.state !== 'leave' && e.age >= e.fireAt && this._mayFire(e, p) && e.y < Math.min(640, p.y - 140)) {
        this._stationTurretFire(e, p);
        e.fireAt = e.age + e.fireRate * this._pace();
      }
    } else if (t === 'mirrorEscort') this._updateMirrorEscort(e, p);
    else if (t === 'tether') this._updateTether(e, h);
  },
  _recordPath() {
    const P = this.path, p = this.player;
    P.x[P.head] = p.x;
    P.y[P.head] = p.y;
    P.head = (P.head + 1) % P.size;
    if (P.count < P.size) P.count++;
  },
  _pathIndex(back) {
    const P = this.path;
    if (!P.count) return -1;
    return (((P.head - 1 - Math.min(back, P.count - 1)) % P.size) + P.size) % P.size;
  },
  _spawnEchoes(specs, lead = null, rescue = false, stagger = 0.25, o = {}) {
    const squad = o.bonus === false ? 0 : this._newSquad(), style = this.player.weaponType, ship = this.player.shipId, out = [];
    specs.forEach(([mirror, ox, oy, lag], i) => {
      const [tx] = this._echoTarget({ mirror, ox, oy, lag });
      const e = this._enemy('echo', o.x0 ?? tx, o.y0 ?? -30, {
        style,
        ship,
        mirror,
        ox,
        oy,
        lag,
        squad,
        delay: i * stagger,
        fireAt: ECHO_ENTER + 0.1 + i * 0.15,
        rescue: rescue && i === 0,
      });
      if (i === 0) this._tagDrop(e, lead);
      out.push(e);
    });
    this._event('echoSpawn', out[0].x, out[0].y, style);
    this.events[this.events.length - 1].count = out.length;
    return out;
  },
  _echoTarget(e) {
    const p = this.player, i = this._pathIndex(Math.round((e.lag ?? ECHO_DELAY) * PATH_HZ));
    const px = i < 0 ? p.x : this.path.x[i], py = i < 0 ? p.y : this.path.y[i];
    return [this._clamp(270 + e.mirror * (px - 270) + e.ox, 36, 504), Math.max(70, py - e.oy), i];
  },
  _updateEcho(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const ox = e.x, oy = e.y;
    if (e.age < e.leaveAt) {
      const [tx, ty, i] = this._echoTarget(e);
      e.trail = i;
      const k = Math.min(1, e.age / ECHO_ENTER), ease = 1 - (1 - k) ** 3;
      e.x = e.x0 + (tx - e.x0) * ease;
      e.y = e.y0 + (ty - e.y0) * ease;
      e.phasing = k < 1;
    } else {
      e.y -= 340 * h;
      e.trail = -1;
    }
    e.vx = (e.x - ox) / h;
    e.vy = (e.y - oy) / h;
    if (Math.hypot(e.vx, e.vy) > 8) e.angle = Math.atan2(-e.vx, e.vy);
    if (e.age < e.leaveAt && e.age >= e.fireAt && e.y < p.y - 140 && this._mayFire(e, p)) {
      this._echoFire(e, p);
      if (!this.boss && this.threat >= SECTOR_SIX_ELITE && !e.volley) {
        e.volley = 1;
        e.fireAt = e.age + 0.22;
      } else {
        e.volley = 0;
        e.fireAt = e.age + e.fireRate * this._pace();
      }
    }
  },
  _echoFire(e, p) {
    const speed = this._vel(240), lead = Math.hypot(p.x - e.x, p.y - e.y) / speed;
    const tx = this._clamp(p.x + (p.vx || 0) * lead, 20, 520), ty = p.y + this._clamp((p.vy || 0) * lead, -80, 80);
    if (e.style === 'spread') {
      const n = this.threat > 0.7 && !this.boss ? 5 : 3, a = Math.atan2(ty - e.y - 12, tx - e.x);
      for (let i = 0; i < n; i++) {
        const b = this._bullet(e.x, e.y + 12, a + (i - (n - 1) / 2) * 0.13, speed, 'mirror', 4.4);
        if (b) b.fragile = true;
      }
    } else if (e.style === 'missile') this._mirrorMissile(e.x, e.y + 12, Math.atan2(ty - e.y, tx - e.x), this._vel(160), 1.6);
    else this._mirrorRail(this._clamp(p.x + (p.vx || 0) * ECHO_RAIL_WARN * 0.6, 24, 516), e.y + 14, ECHO_RAIL_WARN, ECHO_RAIL_ON, e.id);
    this._eventCoalesced('echoFire', e.x, e.y, e.style);
  },
  _spawnShardCurtain(rows) {
    const studs = [], speed = this._vel(SHARD_SPEED), every = this.threat >= SECTOR_SIX_ELITE ? 4 : 5;
    for (let r = 0; r < rows; r++) {
      const y = -24 - r * 70, shift = r % 2 ? 13 : 0, stud = this._range(0, 5) | 0;
      for (let x = 14 + shift, k = 0; x <= 526; x += 27, k++) {
        if ((k + stud) % every === 0) {
          this._bullet(x, y, Math.PI / 2, speed, 'void', 5);
          studs.push(x);
        } else this._shard(x, y, Math.PI / 2, speed);
      }
    }
    this.events.push({ type: 'shardCurtain', x: 270, y: 0, value: rows, speed });
  },
  _spawnSatellite(dir, y, lead, delay) {
    const e = this._enemy('satellite', dir > 0 ? -30 : 570, y, { dir, vx: dir * SATELLITE_SPEED, vy: 0, delay, fireAt: 1.2 });
    e.baseY = y;
    this._tagDrop(e, lead);
    this._tell(dir > 0 ? 26 : 514, y, dir, 0, 1 + delay);
    this.events.push({ type: 'satelliteEnter', x: dir > 0 ? 0 : 540, y, value: dir, delay });
    return e;
  },
  _updateSatellite(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const laser = e.laserId ? this.hazards.find(hz => hz.id === e.laserId) : null;
    if (laser && laser.state !== 'off') e.anchored = true;
    else {
      if (laser && e.returnPass && this.threat >= SECTOR_SIX_ELITE && !this.boss) this._satelliteReturn(e, laser);
      else {
        e.anchored = false;
        e.laserId = 0;
        e.returnPass = false;
      }
    }
    const entering = e.dir > 0 ? e.x < 70 : e.x > 470;
    if (!e.anchored) {
      e.x += e.vx * (entering ? 3 : 1) * h;
      e.y = e.baseY + Math.sin(e.age * 0.9) * 6;
    }
    e.angle = Math.atan2(-e.vx, 0);
    if (
      !e.anchored &&
      e.age >= e.fireAt &&
      !this.hazards.some(hz => hz.rotating) &&
      e.x > 50 &&
      e.x < 490 &&
      Math.abs(p.x - e.x) < 240 &&
      p.y - e.y > 260
    ) {
      this._satelliteSweep(e, p);
      e.fireAt = e.age + e.fireRate * this._pace();
    }
  },
  _satelliteSweep(e, p) {
    const pivotX = e.x, pivotY = e.y + 14, dy = p.y - pivotY, edge = p.shipId === 'wraith' ? 62 : p.shipId === 'manta' ? 52 : 46;
    const sd = p.x > 270 ? -1 : 1;
    const startX = this._clamp(p.x - sd * SAT_LEAD, edge, 540 - edge);
    const clear = SAT_GAP_MIN + SAT_LASER_WIDTH + 9, limit = sd > 0 ? 540 - edge - clear : edge + clear;
    let endX = startX + sd * SAT_SPAN;
    endX = sd > 0 ? Math.min(endX, limit) : Math.max(endX, limit);
    const rate = SAT_SWEEP_LOW + (SAT_SWEEP - SAT_SWEEP_LOW) * this._clamp((this.threat - 0.6) / 0.24, 0, 1);
    let a0 = Math.atan2(dy, startX - pivotX), a1 = Math.atan2(dy, endX - pivotX);
    const yl = Math.min(860, p.y + 80);
    const xl = pivotX + ((yl - pivotY) * Math.cos(a1)) / Math.sin(a1);
    if (sd > 0 ? xl > limit : xl < limit) a1 = Math.atan2(yl - pivotY, limit - pivotX);
    const on = Math.max(0.5, Math.abs(a1 - a0) / rate), sweep = (a1 - a0) / on;
    const bar = {
      id: ++this._hazardId,
      kind: 'laser',
      rotating: true,
      orient: 'r',
      pos: 0,
      from: 0,
      to: SAT_LASER_LEN,
      len: SAT_LASER_LEN,
      width: SAT_LASER_WIDTH,
      warn: SAT_WARN,
      on,
      age: 0,
      state: 'warn',
      void: false,
      frame: this._hazardId,
      pivotX,
      pivotY,
      angle: a0,
      angle0: a0,
      angle1: a0 + sweep * on,
      sweep,
      ownerId: e.id,
      lead: true,
      count: 1,
    };
    this.hazards.push(bar);
    e.laserId = bar.id;
    e.sweep = sweep;
    e.anchored = true;
    e.returnPass = true;
    this.events.push({
      type: 'laserWarn',
      x: pivotX,
      y: pivotY,
      orient: 'r',
      pos: a0,
      value: false,
      count: 1,
      rotating: true,
      angle: a0,
      pivotX,
      pivotY,
      sweep,
      on,
      bars: [{ orient: 'r', pos: a0, from: 0, to: SAT_LASER_LEN }],
    });
  },
  _satelliteReturn(e, last) {
    const a0 = last.angle1, sweep = -last.sweep, on = last.on;
    const bar = {
      ...last,
      id: ++this._hazardId,
      frame: this._hazardId,
      age: 0,
      state: 'warn',
      angle: a0,
      angle0: a0,
      angle1: a0 + sweep * on,
      sweep,
    };
    this.hazards.push(bar);
    e.laserId = bar.id;
    e.sweep = sweep;
    e.anchored = true;
    e.returnPass = false;
    this.events.push({
      type: 'laserWarn',
      x: bar.pivotX,
      y: bar.pivotY,
      orient: 'r',
      pos: a0,
      value: false,
      count: 1,
      rotating: true,
      angle: a0,
      pivotX: bar.pivotX,
      pivotY: bar.pivotY,
      sweep,
      on,
      returnPass: true,
      bars: [{ orient: 'r', pos: a0, from: 0, to: SAT_LASER_LEN }],
    });
  },
  _spawnStation(drops) {
    const c = STATION_CLASS, st = this._enemy('station', 270, -c.h - 16, {});
    if (drops?.heavy) this._tagDrop(st, drops.heavy.length === 1 ? drops.heavy[0] : [...drops.heavy]);
    [[-140, 4, 'mix'], [-72, 36, 'shard'], [0, -28, 'void'], [72, 36, 'shard'], [140, 4, 'mix'], [0, 52, 'void']].forEach(([ox, oy, gun], i) => {
      const t = this._enemy('stationTurret', 270 + ox, st.y + oy, {
        parent: st,
        ox,
        oy,
        gun,
        fireAt: 1 + i * 0.33,
        fireRate: gun === 'mix' ? 2.8 : gun === 'void' ? 3 : 2,
      });
      this._tagDrop(t, drops?.turrets?.[i]);
    });
    this._event('stationEnter', 270, 0, 6);
    return st;
  },
  _updateStation(e, h) {
    const c = STATION_CLASS;
    if (e.state === 'enter') {
      e.y += c.vy * h;
      if (e.y >= c.holdY) {
        e.y = c.holdY;
        e.state = 'hold';
        e.holdUntil = e.age + c.hold;
      }
    } else if (e.state === 'hold') {
      if (e.age >= e.holdUntil) e.state = 'leave';
    } else e.y += c.leaveVy * h;
    e.x = 270 + Math.sin(e.age * 0.35) * 10;
  },
  _stationTurretFire(e, p) {
    const v = this._volley();
    if (e.gun === 'shard') this._spreadShards(e.x, e.y + 8, p.x, p.y, 7 + Math.round(2 * v), 0.12, this._vel(150));
    else if (e.gun === 'void') this._spread(e.x, e.y + 8, p.x, p.y, this.threat >= SECTOR_SIX_ELITE ? 5 : 3, 0.16, this._vel(195), 'void', 5.6);
    else {
      const n = 12 + Math.round(2 * v), off = e.age * 0.6;
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        if (i % 3 === 0) this._bullet(e.x, e.y, a, this._vel(125), 'void', 5);
        else this._shard(e.x, e.y, a, this._vel(125));
      }
    }
  },
};
