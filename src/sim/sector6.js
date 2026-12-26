import { ACE_PAIR, ACE_WING } from './sector5.js';
import { ELITE_THREAT } from './threat.js';
import { ECHO_OFFSET } from './echoes.js';

export const SECTOR_SIX_BEATS = [
  [1.3, 'scissor', { lead: 'power' }],
  [3, 'riseR'],
  [5, 'hookR', { lead: 'sidewinder' }],
  [7.2, 'sweepL'],
  [9.6, 'route'],
  [9.8, 'hush', { lasts: 3 }],
  [10, 'shade'],
  [14, 'echoPair'],
  [15.5, 'sweepR', { lead: 'shield' }],
  [18.5, 'riseL'],
  [21, 'shoeR'],
  [24, 'satellites', { lead: 'power' }],
  [27.5, 'echoPair'],
  [29, 'sweepR', { lead: 'power' }],
  [31, 'chase'],
  [34, 'shardCurtain'],
  [38, 'echoPair', { lead: 'signature' }],
  [40.5, 'hookL'],
  [42.6, 'route'],
  [42.8, 'hush', { lasts: 2 }],
  [44.5, 'satellite'],
  [48, 'echoWing', { rescue: 1 }],
  [49.5, 'acePair'],
  [51.6, 'skimR'],
  [53, 'sweepL', { lead: 'shield', band: [110, 430] }],
  [56, 'fork'],
  [56.2, 'hush', { lasts: 3.4 }],
  [56.25, 'shades'],
  [60, 'gate', { heavy: ['power', 'power'], turrets: ['power', 'signature', 'power', 'shield', 'power', 'sidewinder'] }],
  [64, 'satellite', { afterGate: 1 }],
  [66.5, 'echoPair'],
  [69, 'shardCurtainShort'],
  [72, 'skimR'],
  [75, 'braid'],
  [78.5, 'echoWing', { lead: 'reflector' }],
  [80.8, 'remixBox'],
  [83.2, 'flakPair'],
  [84.4, 'remixAces'],
  [87.4, 'hush', { lasts: 2.4 }],
  [89.4, 'procession'],
  [93.4, 'shardCurtainShort'],
  [96, 'scissor'],
  [97.4, 'riseBoth', { lead: 'power' }],
  [99.4, 'herald'],
];
export const STATION_CLASS = { hp: 15000, w: 176, h: 74, vy: 44, holdY: 205, hold: 15, leaveVy: -32, value: 42000, turretHp: 1700 };
export const SECTOR_SIX_SPECS = {
  echo: [40, 14, 0, 320],
  satellite: [6000, 22, 0, 2400],
  stationTurret: [STATION_CLASS.turretHp, 17, 0, 1600],
};
const SHARD_SPEED = 140;

const ECHO_PAIR = [[-1, 0, ECHO_OFFSET], [1, 0, ECHO_OFFSET + 60]];
const ECHO_WING = [[-1, -70, 380], [-1, 70, 380], [1, -120, 470], [1, 120, 470]];
const PROCESSION = { hp: 1000, every: 2.6 };
const ECHO_PROCESSION = [-3, -2, -1, 0, 1, 2, 3].map(k => [1, k * 66, 380 + Math.abs(k) * 34, 0.15 + (k + 3) * 0.3]);
const ECHO_WING_ELITE = [[-1, 0, 520], [1, 0, 300]];

export const sectorSix = {
  _spawnSectorSixBeat(pattern, drops) {
    const p = this.player, lead = drops?.lead, rescue = !!drops?.rescue;
    if (drops?.afterGate && this._gateHolding()) {
      this._heldBeat = [pattern, { ...drops, afterGate: 0 }];
      return;
    }
    if (drops?.band) {
      const before = this._id;
      this._spawnSectorSixBeat(pattern, { ...drops, band: null });
      for (const e of this.enemies)
        if (e.id > before && e.tag) {
          e.dropBand = drops.band;
          if (e.path === 'sweep') e.turnX = drops.band[e.side > 0 ? 1 : 0];
        }
      return;
    }
    const elite = this.threat >= ELITE_THREAT;
    switch (pattern) {
      case 'echoPair':
        this._spawnEchoes(ECHO_PAIR, lead, rescue);
        break;
      case 'echoWing':
        this._spawnEchoes(elite ? [...ECHO_WING, ...ECHO_WING_ELITE] : ECHO_WING, lead, rescue, 0.3);
        break;
      case 'shade':
        this._callShades('one');
        break;
      case 'shades':
        this._callShades('four');
        break;
      case 'procession':
        this._spawnEchoes(ECHO_PROCESSION, lead, rescue, 0.18, PROCESSION);
        break;
      case 'satellites':
        this._spawnSatellite(1, 215, lead, 0);
        this._spawnSatellite(-1, 265, null, 1.8);
        this._spawnDroneDrift(6);
        break;
      case 'satellite':
        this._spawnSatellite(p.x < 270 ? -1 : 1, 240, lead, 0);
        break;
      case 'shardCurtain':
        this._spawnShardCurtain(elite ? 6 : 5);
        break;
      case 'shardCurtainShort':
        this._spawnShardCurtain(elite ? 4 : 3);
        break;
      case 'gate':
        this._spawnStation(drops);
        break;
      case 'remixAces':
        this._spawnAces(ACE_PAIR, lead);
        break;
      case 'remixBox':
        this._spawnBox(true, p.x, 3, lead);
        break;
      case 'acePair':
        if (elite) this._spawnAces(ACE_WING, lead, 0.3, rescue);
        else this._spawnAces(ACE_PAIR, lead);
        break;
      default:
        this._spawnSectorFiveBeat(pattern, drops);
    }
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
    switch (e.type) {
      case 'echo':
        this._rigEcho(e, x, y, o);
        break;
      case 'satellite':
        this._rigSatellite(e, o);
        break;
      case 'station':
        Object.assign(e, { w: STATION_CLASS.w, h: STATION_CLASS.h, turrets: [], turretsAlive: 0, state: 'enter', holdUntil: 0 });
        break;
      case 'stationTurret':
        Object.assign(e, { gun: o.gun, aim: Math.PI / 2, burstLeft: 0, burstClock: 0 });
        this._board(e, o);
        break;
      default:
        this._initSovereignEnemy(e, x, y, o);
    }
  },
  _updateSectorSixEnemy(e, h, p) {
    switch (e.type) {
      case 'echo':
        return this._updateEcho(e, h, p);
      case 'satellite':
        return this._updateSatellite(e, h, p);
      case 'station':
        return this._updateStation(e, h);
      case 'stationTurret':
        return this._updateStationTurret(e, h, p);
      case 'mirrorEscort':
        return this._updateMirrorEscort(e, p);
      case 'tether':
        return this._updateTether(e, h);
    }
  },
  _spawnShardCurtain(rows) {
    const studs = [], speed = this._vel(SHARD_SPEED), every = this.threat >= ELITE_THREAT ? 4 : 5;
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
  _updateStationTurret(e, h, p) {
    const parent = this._aboard(e);
    if (!parent) return;
    e.aim = this._turnTowards(e.aim, e, p, 2.6 * h);
    if (parent.state === 'leave' || e.age < e.fireAt || !this._mayFire(e, p) || e.y >= Math.min(640, p.y - 140)) return;
    this._stationTurretFire(e, p);
    e.fireAt = e.age + e.fireRate * this._pace();
  },
  _stationTurretFire(e, p) {
    const v = this._volley();
    if (e.gun === 'shard') this._spreadShards(e.x, e.y + 8, p.x, p.y, 7 + Math.round(2 * v), 0.12, this._vel(150));
    else if (e.gun === 'void') this._spread(e.x, e.y + 8, p.x, p.y, this.threat >= ELITE_THREAT ? 5 : 3, 0.16, this._vel(195), 'void', 5.6);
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
