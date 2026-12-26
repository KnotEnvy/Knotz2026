import { ACT_TWO_STAGE } from './constants.js';
import { RESCUE_THREAT } from './threat.js';

export const ACT_ONE_BEATS = [
  [
    [1.2, 'vee'],
    [3.2, 'split', { rescue: 1 }],
    [7, 'drift'],
    [10, 'wing', { lead: 'power' }],
    [14.5, 'bomber', { lead: 'shield' }],
    [21.5, 'file', { lead: 'escort' }],
    [25, 'wing', { rescue: 1 }],
    [29, 'flank'],
    [32.5, 'swarm', { recover: 1 }],
    [37.5, 'flotilla', { lead: 'sidewinder', heavy: ['power'], wraith: { lead: 'signature' } }],
    [42.5, 'mini', { heavy: ['power'] }],
    [47, 'ace', { recover: 1 }],
    [50.5, 'drift', { lead: 'signature', wraith: { lead: 'sidewinder' } }],
    [52.5, 'cross', { heavy: ['power'] }],
    [55.5, 'file', { recover: 1 }],
  ],
  [
    [1.2, 'vee'],
    [3, 'wing', { heavy: ['power'], wraith: { heavy: ['signature'] } }],
    [7, 'file', { rescue: 1 }],
    [10.5, 'turret', { heavy: ['signature'], wraith: { heavy: ['power'] } }],
    [15, 'mini', { heavy: ['power'] }],
    [20.5, 'ace', { recover: 1 }],
    [24, 'bomber', { lead: 'escort' }],
    [28.5, 'relay', { lead: 'power' }],
    [33, 'flank'],
    [36, 'turret', { rescue: 1 }],
    [40.5, 'swarm', { lead: 'sidewinder', recover: 1 }],
    [44, 'twins', { heavy: ['power'] }],
    [51, 'pincer', { recover: 1 }],
    [55, 'wing', { recover: 1 }],
    [59.5, 'relay', { heavy: ['bomb'] }],
    [63, 'turret', { recover: 1 }],
    [66, 'file', { recover: 1 }],
  ],
  [
    [1.2, 'curtain'],
    [3.6, 'route'],
    [6, 'pincer', { rescue: 1 }],
    [8.6, 'wheel'],
    [10.5, 'file', { lead: 'shield' }],
    [13.2, 'relay', { recover: 1 }],
    [16.4, 'colonnade'],
    [18, 'climb'],
    [22, 'curtain', { lead: 'signature' }],
    [24, 'fork'],
    [26.5, 'mini'],
    [32, 'ace', { recover: 1 }],
    [36, 'wing', { lead: 'escort', heavy: ['power'] }],
    [38.6, 'colonnade'],
    [41, 'relay', { recover: 1 }],
    [43.4, 'wheel'],
    [45.5, 'flank', { recover: 1 }],
    [49, 'pincer', { lead: 'reflector', rescue: 1 }],
    [51.4, 'route'],
    [53.5, 'twins', { heavy: ['power'] }],
    [59, 'turret', { recover: 1 }],
    [62.5, 'gate'],
    [64.5, 'drift', { recover: 1 }],
    [69.5, 'ace', { lead: 'bomb' }],
    [72.5, 'climb'],
    [74, 'wing', { recover: 1 }],
    [76, 'fork'],
  ],
];
export const ACT_ONE_LANES = [
  [[19, 150], [35.5, 390], [49, 175]],
  [[9, 385], [23, 155], [49, 365], [57, 185]],
  [[20.5, 380], [39.5, 180], [56.5, 360]],
];
export const ACT_ONE_HP = {
  scout: [18, 36, 60],
  wing: [26, 50, 84],
  ace: [50, 85, 150],
  bomber: [85, 250, 600],
  turret: [115, 420, 760],
  carrier: [150, 650, 1100],
  mini: [450, 2000, 3200],
};
const part = (x, y, w, h) => [x, y, w, h];
export const MID_BOSS = [
  null,
  {
    r: 46,
    guns: [[-79, 62], [79, 62]],
    heavy: [0, -13],
    shapes: [
      part(0, 2, 26, 94),
      part(0, -84, 66, 22),
      part(-40, 68, 40, 22),
      part(40, 68, 40, 22),
      part(-78, 30, 24, 38),
      part(78, 30, 24, 38),
      part(-100, -24, 14, 40),
      part(100, -24, 14, 40),
    ],
  },
  {
    r: 44,
    guns: [[-63, -31], [63, -31]],
    heavy: [0, 65],
    shapes: [
      part(0, -72, 50, 30),
      part(-63, -76, 14, 28),
      part(63, -76, 14, 28),
      part(0, -20, 20, 18),
      part(0, 72, 46, 20),
      part(-30, -24, 18, 26),
      part(30, -24, 18, 26),
      part(-48, 20, 18, 26),
      part(48, 20, 18, 26),
      part(-62, 64, 18, 26),
      part(62, 64, 18, 26),
    ],
  },
  {
    r: 40,
    guns: [[-31, -57], [31, -57]],
    heavy: [0, 21],
    shapes: [part(0, -48, 14, 56), part(0, -88, 38, 14), part(0, 32, 50, 44), part(0, 88, 14, 28)],
  },
];
const MID_BOSS_ECHO = 0.3;
const EDGE = 26, FLANK_LEAD = 0.7, HOVER = 0.06;
const LANE_OPEN = 68, LANE_WARN = 0.8, GATE_BEAT = 1.05;
const ACT_ONE_STAGE_PACE = [0, 1.15, 1.1, 1];
const ACT_ONE_PACE_BASE = 1.45, ACT_ONE_PACE_K = 1.3, ACT_ONE_SPEED = 0.12;
const ACT_ONE_GATES = { ace: 0.4, carrier: 0.45, wing: 0.5, turret: 0.5, mini: 0.5, bomber: 0.55, scout: 0.6 };
const ACT_ONE_SMALL = 0.12;
export const ACT_ONE_DROP_CHANCE = { scout: 0.008, wing: 0.01, bomber: 0.08, ace: 0.04, turret: 0.06, carrier: 0, mini: 0 };
export const ACT_ONE_FLAVOUR = [['reflector', 60], ['power', 40]];
export const ACT_ONE_SQUAD_FLAVOUR = [['reflector', 1]];
export const ACT_ONE_SQUAD_ITEM = 0.3;
export const ACT_ONE_SQUAD_POINTS = 150;
export const ACT_ONE_SPOILS = [null, ['power', 'shield'], ['power', 'sidewinder'], ['power', 'power', 'power', 'power', 'sidewinder', 'signature']];
const ACT_ONE_ENTRY = [
  null,
  { power: 2, escort: 0, sidewinder: 0, signature: 0 },
  { power: 9, escort: 1, sidewinder: 1, signature: 1 },
  { power: 16, escort: 2, sidewinder: 3, signature: 2 },
];
const ACT_ONE_RECOVER_SLACK = 3, ACT_ONE_RECOVER_STEP = 2, ACT_ONE_RECOVER_MAX = 4;
const ACT_ONE_RECOVER_ORDER = ['escort', 'signature', 'sidewinder'];
const ACT_ONE_RECOVER_ORDER_WRAITH = ['signature', 'escort', 'sidewinder'];
const ACT_ONE_MERCY_PER_LEVEL = 0.045, ACT_ONE_MERCY_FLOOR = 0.4;

export const actOne = {
  _spawnWave(pattern, drops) {
    this.wave++;
    const s = this.stage;
    let lead = null, heavy = null;
    const patrol = this._spawnPatrol(pattern);
    if (patrol) [lead, heavy] = patrol;
    else if (pattern === 'split') {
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
      lead = this._enemy('wing', 100, -115, { vx: 55, amp: 20, fireAt: 1.65, squad });
      this._enemy('wing', 440, -115, { vx: -55, amp: -20, fireAt: 1.65, squad });
    } else if (pattern === 'wing') {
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
      heavy = this._enemy('carrier', 270, -125, { fireAt: 1.75, hold: [170, 5] });
    } else if (pattern === 'bomber') {
      const squad = this._newSquad();
      lead = this._enemy('bomber', 132, -42, { amp: 42, fireRate: 2.05, fireAt: 1.35, squad, hold: [250, 3] });
      heavy = this._enemy('bomber', 408, -88, { amp: -42, phase: 2, fireRate: 2.05, fireAt: 1.6, squad, hold: [180, 4] });
      for (let i = 0; i < 5 + s; i++)
        this._enemy('scout', 58 + i * (424 / (4 + s)), -80 - i * 21, { amp: i % 2 ? 32 : -32, phase: i * 0.7, fireAt: 1.55, squad });
    } else if (pattern === 'ace') {
      const squad = this._newSquad();
      lead = this._enemy('ace', 80, -42, { vx: 90, turnAt: 2.2, turnVx: -145, amp: 24, fireRate: 1.38, squad });
      this._enemy('ace', 460, -76, { vx: -90, turnAt: 2.2, turnVx: 145, amp: -24, phase: 2, fireRate: 1.38, squad });
      for (let i = 0; i < 5 + s; i++) this._enemy('wing', 65 + i * (410 / (4 + s)), -90 - i * 24, { fireAt: 1.6, squad });
    } else if (pattern === 'turret') {
      const { xs, step } = this._berths(3);
      for (let i = 0; i < 3; i++) {
        const e = this._enemy('turret', xs[i], -45 - i * step, { fireRate: 1.9 });
        if (i === 1) heavy = e;
      }
      for (let i = 0; i < 6 + s; i++) {
        const e = this._enemy('scout', 45 + i * (450 / (5 + s)), -138 - i * 26, { amp: 55, phase: i * 0.48 });
        if (!i) lead = e;
      }
    } else if (pattern === 'mini') {
      heavy = this._enemy('mini', this._range(170, 370), -85, { fireRate: 1.35, amp: 36, freq: 0.8, hold: [185, 9] });
      for (let i = 0; i < 6 + s; i++) this._enemy('scout', 50 + i * (440 / (5 + s)), -45 - i * 27, { amp: i % 2 ? 33 : -33, fireAt: 1.6 });
    } else if (pattern === 'cross') {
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
      heavy = this._enemy('carrier', 270, -205, { hold: [160, 5] });
    } else if (pattern === 'gate') {
      const start = 270 + (this.wave % 2 ? 60 : -60);
      this._markLane([start, start - 70, start + 10, start + 85, start + 20, start - 60, start]);
    } else if (pattern === 'pincer') {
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
    } else if (pattern === 'relay') {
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
      heavy = this._enemy('carrier', 270, -440, { fireAt: 2.3, fireRate: 3.2, hold: [170, 5] });
    } else if (pattern === 'curtain') {
      for (let i = 0; i < 7; i++) {
        const e = this._enemy('wing', 55 + i * 72, -28 - i * 57, { amp: i % 2 ? 18 : -18, fireAt: 1.35 + i * 0.12, fireRate: 2.65 });
        if (i === 3) lead = e;
      }
      heavy = this._enemy('turret', this._berths(1).xs[0], -500, { fireAt: 2.2, fireRate: 2.8 });
    }
    this._authorDrops(lead, heavy, drops);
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
  _markLane(gaps) {
    this.hazards.push({ id: ++this._hazardId, kind: 'lane', state: 'mark', age: 0, warn: LANE_WARN, gaps, sent: 0, open: LANE_OPEN });
  },
  _updateLane(lane) {
    if (lane.age < lane.warn + lane.sent * GATE_BEAT) return true;
    if (lane.gaps.length === 1) {
      this._spawnLaneSweep(lane.gaps[0]);
      return false;
    }
    const gap = lane.gaps[lane.sent++];
    this._laneRow(gap, -20);
    this.events.push({ type: 'lane', x: gap, y: -20, value: lane.gaps[lane.sent] ?? gap, speed: this._laneSpeed(), rows: [{ x: gap, y: -20 }] });
    return lane.sent < lane.gaps.length;
  },
  _laneSpeed() {
    return 138 + this.stage * 11;
  },
  _laneRow(gap, y) {
    const color = this.stage === 1 ? 'amber' : this.stage === 3 ? 'magenta' : 'rose', speed = this._laneSpeed();
    for (let x = 24; x <= 516; x += 28) if (Math.abs(x - gap) > LANE_OPEN) this._bullet(x, y, Math.PI / 2, speed, color, 5.2);
  },
  _spawnLaneSweep(gap) {
    const speed = this._laneSpeed();
    const next = this._clamp(gap + (gap < 270 ? 90 : -90), 95, 445);
    this._laneRow(gap, -40);
    this._laneRow(next, -165);
    this.events.push({
      type: 'lane',
      x: gap,
      y: -40,
      value: next,
      speed,
      rows: [{ x: gap, y: -40 }, { x: next, y: -165 }],
    });
  },
  _authorDrops(lead, heavy, drops) {
    if (!drops) return;
    if (lead && drops.lead) lead.drop = drops.lead;
    if (lead && drops.rescue) lead.rescue = true;
    if (lead && drops.recover) lead.recover = true;
    if (heavy && drops.heavy) heavy.drop = drops.heavy.length === 1 ? drops.heavy[0] : [...drops.heavy];
  },
  _updateActOneEnemy(e, h, p) {
    if (e.wheel) this._rideWheel(e, h);
    if (!e.wheel) {
      e.x = e.baseX + e.vx * e.age + e.turnVx * Math.max(0, e.age - e.turnAt) + e.amp * Math.sin(e.age * e.freq + e.phase);
      const hovering = e.holdFor > 0 && e.y >= e.holdY;
      if (hovering) e.holdFor -= h;
      e.y += e.vy * h * (hovering ? HOVER : 1);
      e.angle = Math.atan2(e.vx + (e.age > e.turnAt ? e.turnVx : 0) + e.amp * e.freq * Math.cos(e.age * e.freq + e.phase), e.vy) * 0.35;
    }
    if (e.echo && e.age >= e.echo.at) this._midBossEcho(e);
    if (e.age >= e.fireAt && e.y < 680 && this._mayFire(e, p)) {
      this._enemyFire(e, p);
      e.fireAt =
        e.age + e.fireRate * (this.stage < ACT_TWO_STAGE ? ACT_ONE_STAGE_PACE[this.stage] * this._actOnePace() : 1 - (this.stage - 1) * 0.08);
    }
  },
  _enemyFire(e, p) {
    const actOne = this.stage < ACT_TWO_STAGE, t = actOne ? this.threat : 0;
    const speed = (160 + this.stage * 18) * (1 + ACT_ONE_SPEED * t);
    const big = actOne && t >= (ACT_ONE_GATES[e.type] ?? 9), small = actOne && t < ACT_ONE_SMALL;
    if (e.type === 'scout') {
      if (big) this._spread(e.x, e.y + 14, p.x, p.y, 2, 0.09, speed, 'red', 4.5);
      else this._aimed(e.x, e.y + 14, p.x, p.y, speed, 'red', 4.5);
    } else if (e.type === 'wing')
      this._spread(e.x, e.y + 15, p.x, p.y, big ? 7 : small ? 3 : 5, big ? 0.1 : small ? 0.14 : 0.115, speed + 5, 'amber', 4.5);
    else if (e.type === 'bomber') this._spread(e.x, e.y + 20, p.x, p.y, big ? 9 : small ? 5 : 7, big ? 0.105 : 0.12, speed - 20, 'rose', 5);
    else if (e.type === 'ace') this._spread(e.x, e.y + 20, p.x, p.y, big ? 5 : 3, big ? 0.085 : 0.1, speed + 75, 'cyan', 4);
    else if (e.type === 'turret') this._spread(e.x, e.y + 15, p.x, p.y, big ? 7 : small ? 3 : 5, big ? 0.18 : 0.22, speed - 35, 'magenta', 5);
    else if (e.type === 'carrier') this._radial(e.x, e.y, big ? 12 : small ? 7 : 9, speed - 35, e.age * 0.7, 'amber', 5);
    else if (e.type === 'mini') this._midBossFire(e, p, speed, big, small);
  },
  _midBossFire(e, p, speed, big, small) {
    const {
        guns,
        heavy: [hx, hy],
      } = MID_BOSS[this.stage] || MID_BOSS[1],
      x = e.x + hx,
      y = e.y + hy;
    e.volley = (e.volley || 0) + 1;
    if (e.volley % 2) {
      const both = big || this.stage > 1;
      e.gun = both ? 2 : (e.volley >> 1) % 2;
      guns.forEach(([gx, gy], i) => {
        if (both || i === e.gun) this._spread(e.x + gx, e.y + gy, p.x, p.y, big ? 5 : 3, 0.12, speed + 25, 'red', 5);
      });
      return;
    }
    const count = big ? 16 : small ? 9 : 12, turn = e.age * 0.5, step = Math.PI / count;
    if (this.stage === 2) {
      const from = -0.15 * Math.PI, to = 1.15 * Math.PI, n = count - 1;
      this._radial(x, y, n, speed - 15, 0, 'amber', 5, from, to + (to - from) / (n - 1));
      e.echo = { at: e.age + MID_BOSS_ECHO, count: n - 1, speed: speed - 40, offset: (to - from) / (n - 1) / 2, kind: 'amber', from, to };
    } else if (this.stage === 3) {
      const way = e.volley % 4 ? 1 : -1;
      this._radial(x, y, count, speed - 15, way * turn, 'magenta', 5);
      e.echo = { at: e.age + MID_BOSS_ECHO, count, speed: speed - 50, offset: -way * turn + step, kind: 'rose', from: 0, to: Math.PI * 2 };
    } else {
      this._radial(x, y, count, speed - 15, turn, 'magenta', 5);
      e.echo = { at: e.age + MID_BOSS_ECHO, count, speed: speed - 15, offset: turn + step, kind: 'magenta', from: 0, to: Math.PI * 2 };
    }
  },
  _midBossEcho(e) {
    const o = e.echo, [hx, hy] = (MID_BOSS[this.stage] || MID_BOSS[1]).heavy;
    e.echo = null;
    this._radial(e.x + hx, e.y + hy, o.count, o.speed, o.offset, o.kind, 5, o.from, o.to);
  },
  _actOnePace() {
    return ACT_ONE_PACE_BASE / (1 + ACT_ONE_PACE_K * this.threat);
  },
  _beatDrops(drops) {
    return drops?.wraith && this.player.shipId === 'wraith' ? { ...drops, ...drops.wraith } : drops;
  },
  _actOneOwed(wholeSector = false) {
    const owed = { ...ACT_ONE_ENTRY[this.stage] }, beats = this._stageBeats();
    for (let i = 0; i < (wholeSector ? beats.length : this._beatIndex) && i < beats.length; i++) {
      const d = this._beatDrops(beats[i][2]);
      if (!d) continue;
      for (const type of [].concat(d.lead || [], d.heavy || [])) if (type in owed) owed[type]++;
      if (d.rescue) owed.power++;
    }
    return owed;
  },
  _actOneHeld(pending = []) {
    const p = this.player, held = { power: p.level, escort: p.escorts / 2, sidewinder: p.sidewinder, signature: p.signature };
    const add = (type, n) => {
      if (type in held) held[type] += n;
    };
    for (const item of this.pickups) if (!item.dead) add(item.type, Math.max(1, Math.floor(item.value || 1)));
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.drop) for (const type of [].concat(e.drop)) add(type, 1);
      if (e.rescue && this.threat < RESCUE_THREAT) add('power', 1);
    }
    for (const entry of pending) add(entry.type || entry, entry.value || 1);
    return held;
  },
  _actOneMercy(wholeSector = false) {
    if (!ACT_ONE_ENTRY[this.stage]) return 1;
    const owed = this._actOneOwed(wholeSector), held = this._actOneHeld();
    const level = k => k.power + 2 * k.escort + 1.5 * k.sidewinder + 1.5 * k.signature;
    return Math.max(ACT_ONE_MERCY_FLOOR, 1 - ACT_ONE_MERCY_PER_LEVEL * Math.max(0, level(owed) - level(held)));
  },
  _actOneRecovery(e, pending) {
    if (this.practiceStage || !ACT_ONE_ENTRY[this.stage]) return [];
    const owed = this._actOneOwed(), held = this._actOneHeld(pending), out = [];
    const order = this.player.shipId === 'wraith' ? ACT_ONE_RECOVER_ORDER_WRAITH : ACT_ONE_RECOVER_ORDER;
    const type = order.find(t => held[t] < owed[t]);
    if (type) out.push({ type, recovery: true });
    const short = owed.power - held.power;
    if (short > ACT_ONE_RECOVER_SLACK)
      out.push({
        type: 'power',
        value: Math.min(ACT_ONE_RECOVER_MAX, Math.ceil((short - ACT_ONE_RECOVER_SLACK) / ACT_ONE_RECOVER_STEP)),
        recovery: true,
      });
    return out;
  },
};
