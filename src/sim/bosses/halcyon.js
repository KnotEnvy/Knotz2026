import { LASER_ON, LASER_WARN } from '../hazards.js';
import { part, standing } from '../shapes.js';

export const HALCYON_HP = 240000;
const HALCYON_BAY_HP = 1800, HALCYON_SWAY = 24;
const HALCYON_BAY_RANK = 2.6, HALCYON_BAY_RANK_FROM = 0.7, HALCYON_BAY_RANK_FULL = 0.84;
const HALCYON_LAUNCH = 6;
const HALCYON_LATTICE_CYCLE = 2.9;
const HALCYON_HANGAR = 4.2;
const LASER_GAP = 56, LATTICE_STEP = 128, LANE_SPARE = 0.35, LATTICE_WAIT = 1.6;
const EMP_CHARGE = 1.2, EMP_RADIUS = 120;
const EMP_RADIUS_FULL = 170, EMP_RANK_FROM = 0.6, EMP_RANK_FULL = 0.84;
const EMP_LEAD = 0.6;
const AIMED_FAN = 0.18;

const HALCYON_TAIL = 76;
const HALCYON_BAYS = [[-123, 10], [0, 42], [123, 10]];
const HALCYON_TIPS = [[240, 20], [232, 48], [216, 68], [198, 76], [178, 70]];
const HALCYON_PARTS = [
  part(0, -4, 30, 128), part(-90, -36, 80, 44), part(90, -36, 80, 44), part(-148, -44, 34, 34), part(148, -44, 34, 34),
  part(-90, 10, 58, 24, 3), part(90, 10, 58, 24, 3), part(-182, -28, 34, 38, 3), part(182, -28, 34, 38, 2), part(-198, 22, 40, 48, 3), part(198, 22, 40, 48, 2),
];

export const halcyon = {
  _rigHalcyon(boss) {
    const rank =
      1 + (HALCYON_BAY_RANK - 1) * this._clamp((this.threat - HALCYON_BAY_RANK_FROM) / (HALCYON_BAY_RANK_FULL - HALCYON_BAY_RANK_FROM), 0, 1);
    Object.assign(boss, {
      halcyon: true,
      shapes: standing(HALCYON_PARTS, 1),
      easeThreat: this.threat,
      bays: [],
      baysAlive: 0,
      bared: false,
      lattice: 0,
      eclipse: 0,
      latticeAt: 0,
      latticeKind: 0,
      aimAt: 0,
      rowAt: 0,
      empAt: 0,
      hangarAt: 0,
      curtainAt: 0,
      curtainGap: 150,
      rows: [],
      frame: 0,
      launches: 0,
    });
    HALCYON_BAYS.forEach(([ox, oy], i) =>
      this._enemy('foundryBay', boss.x + ox, boss.y + oy, {
        parent: boss,
        ox,
        oy,
        hp: HALCYON_BAY_HP * rank,
        launch: 1.2 + i * 1.8,
        drop: 'power',
        bonusDrops: 1,
        value: 3000,
      }),
    );
  },
  _halcyonFan(e, side, count, speed, offset, from, to) {
    const last = HALCYON_TIPS.length - 1, first = this.bullets.length;
    for (let i = 0; i < count; i++) {
      const k = Math.round((i / Math.max(1, count - 1)) * last), [tx, ty] = HALCYON_TIPS[side > 0 ? k : last - k];
      this._bullet(e.x + side * tx, e.y + ty, offset + from + (i / count) * (to - from), speed, 'amber', 4.6);
    }
    this._own(first);
  },
  _halcyonMove(e) {
    const entrance = Math.min(1, e.age / 3.4);
    e.y = -190 + (1 - (1 - entrance) ** 3) * 400;
    e.x = 270 + Math.sin(Math.max(0, e.age - 3.4) * 0.3) * HALCYON_SWAY;
    e.angle = Math.sin(e.age * 0.6) * 0.02;
  },
  _halcyonEnterPhase(e) {
    this._clearHazards();
    e.rows.length = 0;
    e.shapes = standing(HALCYON_PARTS, e.phase);
    e.hangarAt = e.age + 2;
    if (e.phase === 2) {
      e.latticeAt = e.age + 1.6;
      e.aimAt = e.age + 2.4;
      e.latticeKind = 0;
    } else if (e.phase === 3) {
      e.latticeAt = e.age + 2.2;
      e.rowAt = e.age + 1.4;
      e.empAt = e.age + 3;
      e.aimAt = e.age + 3.6;
      e.curtainAt = 0;
    }
  },
  _halcyonFire(e, h) {
    const p = this.player, pace = this._latePace(0.35, 0.08);
    if (e.phase >= 2) e.lattice = Math.min(1, e.lattice + h / 1.2);
    if (e.phase === 3) e.eclipse = Math.min(1, e.eclipse + h / 1.5);
    if (e.age < 3.6) return;
    if (e.phase === 1) {
      if (e.age >= e.fireAt) {
        const salvo = (e.salvo = (e.salvo || 0) + 1), bare = !e.baysAlive;
        const fan = 5 + Math.round(2 * this._volley());
        for (const side of [-1, 1])
          this._halcyonFan(e, side, fan, this._vel(175), side * 0.2 + Math.sin(e.age * 0.8) * 0.1, Math.PI * 0.22, Math.PI * 0.78);
        if (bare || salvo % 2 === 0) this._spread(e.x, e.y + HALCYON_TAIL, p.x, p.y, 3, AIMED_FAN, this._vel(255), 'red', 4.8);
        e.fireAt = e.age + (bare ? (e.bared ? 1.3 : 2.6) : 1.7) * pace;
        e.bared = bare;
        this._event('bossShot', e.x, e.y);
      }
    } else if (e.phase === 2) {
      this._halcyonHangar(e, pace);
      if (e.age >= e.fireAt) {
        for (const side of [-1, 1])
          this._halcyonFan(e, side, 5, this._vel(150), side * 0.25 + Math.sin(e.age * 0.7) * 0.12, Math.PI * 0.25, Math.PI * 0.75);
        e.fireAt = e.age + 2.4 * pace;
      }
      if (e.age >= e.latticeAt) {
        this._halcyonLattice(e, false);
        e.latticeAt = e.age + HALCYON_LATTICE_CYCLE * pace;
      }
      if (e.age >= e.aimAt) {
        this._spread(e.x, e.y + HALCYON_TAIL, p.x, p.y, 3, AIMED_FAN, this._vel(250), this._voidVolley(), 4.8);
        e.aimAt = e.age + 2.3 * pace;
        this._event('bossShot', e.x, e.y);
      }
    } else {
      const desperate = e.guard;
      this._halcyonHangar(e, pace);
      if (!desperate && e.age >= e.latticeAt && (e.age >= e.latticeAt + LATTICE_WAIT || this._halcyonLane(e, p) == null)) {
        this._halcyonLattice(e, true);
        e.latticeAt = e.age + (HALCYON_LATTICE_CYCLE + 0.5) * pace;
      }
      if (e.age >= e.rowAt) {
        this._halcyonVoidRow(e);
        e.rowAt = e.age + (desperate ? 3.6 : 3) * pace;
      }
      if (e.age >= e.empAt) {
        this._halcyonEmp(e);
        e.empAt = e.age + (desperate ? 6 : 5.2) * pace;
      }
      if (!desperate && e.age >= e.aimAt) {
        this._spread(e.x, e.y + HALCYON_TAIL, p.x, p.y, 3, 0.16, this._vel(215), 'void', 5.6);
        e.aimAt = e.age + 3.2 * pace;
        this._event('bossShot', e.x, e.y);
      }
      if (desperate && e.age >= e.curtainAt) {
        e.curtainGap = this._clamp(e.curtainGap + (this._rand() < 0.5 ? -1 : 1) * this._range(40, 80), 70, 230);
        const gaps = [e.curtainGap, e.curtainGap + 240];
        for (let x = 18; x <= 522; x += 23) if (gaps.every(g => Math.abs(x - g) > 46)) this._bullet(x, e.y + 66, Math.PI / 2, 170, 'rose', 5);
        e.curtainAt = e.age + 0.85;
        this._event('bossShot', e.x, e.y);
      }
    }
  },
  _halcyonLaunch(bay, boss) {
    const side = bay.ox < 0 ? 1 : bay.ox > 0 ? -1 : boss.launches % 2 ? 1 : -1;
    boss.launches++;
    this._spawnSquadron('launch', side, 3, { x0: bay.x, y0: bay.y + 8, stagger: 0.24, bonus: false });
    bay.launch = HALCYON_LAUNCH * this._latePace(0.35, 0.08);
  },
  _halcyonLattice(e, isVoid) {
    const p = this.player, frame = ++e.frame, kind = e.latticeKind++ % 3, bars = [], top = e.y + e.h * 0.7, lane = this._halcyonLane(e, p);
    const add = (orient, pos, from, to, warn) => bars.push(this._laserBar(frame, orient, pos, from, to, { void: isVoid, warn }));
    if (kind === 0) {
      const first = this._range(28, 100);
      for (let x = lane == null ? first : (lane + LATTICE_STEP / 2) % LATTICE_STEP; x <= 525; x += LATTICE_STEP) if (x >= 14) add('v', x, top, 900);
    } else if (kind === 1) {
      const y1 = this._clamp(p.y, 300, 800), y2 = this._clamp(y1 + (y1 > 560 ? -150 : 150), 300, 800);
      const g1 = this._clamp(lane ?? p.x + this._range(-130, 130), 70, 470),
        g2 = this._clamp(g1 + (g1 < 270 ? 1 : -1) * this._range(70, 120), 70, 470);
      for (const [y, g, warn] of [[y1, g1, LASER_WARN], [y2, g2, LASER_WARN + 0.35]]) {
        add('h', y, 0, g - LASER_GAP, warn);
        add('h', y, g + LASER_GAP, 540, warn);
      }
    } else {
      const y = this._clamp(p.y, 300, 800), g = this._clamp(lane ?? p.x + this._range(-110, 110), 90, 450);
      add('h', y, 0, g - LASER_GAP);
      add('h', y, g + LASER_GAP, 540);
      for (const x of [g - 175, g + 175]) if (x > 20 && x < 520) add('v', x, top, 900);
    }
    this._warnLasers(bars);
  },
  _halcyonHangar(e, pace) {
    if (e.age < e.hangarAt) return;
    for (const side of [-1, 1])
      this._enemy('drone', e.x + side * 34, e.y + 46, { vx: side * 90, vy: 120, dive: side > 0, rescue: side < 0, fireAt: 0.8 });
    e.hangarAt = e.age + HALCYON_HANGAR * pace;
    if (this._cueReady('droneLaunch', 0.25)) this.events.push({ type: 'droneLaunch', x: e.x, y: e.y + 46, count: 2 });
  },
  _halcyonLane(e, p) {
    const due = e.rows.find(row => {
      const wait = row.at + (p.y - row.y) / row.speed - e.age;
      return wait > LANE_SPARE && wait < LASER_WARN + LASER_ON + LANE_SPARE;
    });
    return due?.gap;
  },
  _halcyonVoidRow(e) {
    const g = this._clamp(this.player.x + this._range(-140, 140), 70, 470), speed = this._vel(140), y = e.y + 56;
    e.rows = [...e.rows.slice(-2), { at: e.age, y, speed, gap: g }];
    for (let x = 14; x <= 526; x += 26) if (Math.abs(x - g) > 58) this._bullet(x, y, Math.PI / 2, speed, 'void', 5);
    this._event('bossShot', e.x, e.y);
  },
  _empRadius() {
    const f = this._clamp((this.threat - EMP_RANK_FROM) / (EMP_RANK_FULL - EMP_RANK_FROM), 0, 1);
    return Math.round(EMP_RADIUS + (EMP_RADIUS_FULL - EMP_RADIUS) * f);
  },
  _halcyonEmp(e) {
    const p = this.player;
    const emp = {
      id: ++this._hazardId,
      kind: 'emp',
      x: this._clamp(p.x + p.vx * EMP_LEAD, 70, 470),
      y: this._clamp(p.y + p.vy * EMP_LEAD, 300, 780),
      r: this._empRadius(),
      charge: 0,
      chargeTime: EMP_CHARGE,
      age: 0,
      state: 'charge',
    };
    this.hazards.push(emp);
    this.events.push({ type: 'empCharge', x: emp.x, y: emp.y, r: emp.r });
  },
};
