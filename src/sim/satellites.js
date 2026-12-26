import { ELITE_THREAT } from './threat.js';

const SATELLITE_SPEED = 30, SAT_CYCLE = 3.6, SAT_WARN = 1.15, SAT_SWEEP = 0.58, SAT_SWEEP_LOW = 0.4, SAT_SPAN = 230,
  SAT_LEAD = 125, SAT_REST = 3.8, SAT_CORNERED = 70, SAT_WARN_CORNERED = 0.45;
const SAT_LASER_WIDTH = 8, SAT_LASER_LEN = 1100, SAT_GAP_MIN = 110;

export const satellites = {
  _spawnSatellite(dir, y, lead, delay) {
    const e = this._enemy('satellite', dir > 0 ? -30 : 570, y, { dir, vx: dir * SATELLITE_SPEED, vy: 0, delay, fireAt: 1.2 });
    e.baseY = y;
    this._tagDrop(e, lead);
    this._tell(dir > 0 ? 26 : 514, y, dir, 0, 1 + delay);
    this.events.push({ type: 'satelliteEnter', x: dir > 0 ? 0 : 540, y, value: dir, delay });
    return e;
  },
  _rigSatellite(e, o) {
    Object.assign(e, { dir: o.dir, laserId: 0, sweep: 0, fireRate: SAT_CYCLE, anchored: false });
  },
  _updateSatellite(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const laser = e.laserId ? this.hazards.find(hz => hz.id === e.laserId) : null;
    if (laser && laser.state !== 'off') e.anchored = true;
    else {
      if (laser && e.returnPass && this.threat >= ELITE_THREAT && !this.boss) this._satelliteReturn(e, laser);
      else {
        if (e.laserId) this._restSatellites();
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
  _restSatellites() {
    for (const e of this.enemies) if (e.type === 'satellite') e.fireAt = Math.max(e.fireAt, e.age + SAT_REST * this._pace());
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
    const warn = SAT_WARN + (Math.abs(startX - p.x) < SAT_CORNERED ? SAT_WARN_CORNERED : 0);
    this._openSweep(e, { pivotX, pivotY, angle: a0, on, sweep, warn });
    e.returnPass = true;
  },
  _satelliteReturn(e, last) {
    this._openSweep(e, { pivotX: last.pivotX, pivotY: last.pivotY, angle: last.angle1, on: last.on, sweep: -last.sweep }).returnPass = true;
    e.returnPass = false;
  },
  _openSweep(e, { pivotX, pivotY, angle, on, sweep, warn = SAT_WARN }) {
    const id = ++this._hazardId;
    this.hazards.push({
      id,
      kind: 'laser',
      rotating: true,
      orient: 'r',
      pos: 0,
      from: 0,
      to: SAT_LASER_LEN,
      len: SAT_LASER_LEN,
      width: SAT_LASER_WIDTH,
      warn,
      on,
      age: 0,
      state: 'warn',
      void: false,
      frame: id,
      pivotX,
      pivotY,
      angle,
      angle0: angle,
      angle1: angle + sweep * on,
      sweep,
      ownerId: e.id,
      lead: true,
      count: 1,
    });
    e.laserId = id;
    e.sweep = sweep;
    e.anchored = true;
    return Object.assign(this._event('laserWarn', pivotX, pivotY, false), {
      orient: 'r',
      pos: angle,
      count: 1,
      rotating: true,
      angle,
      pivotX,
      pivotY,
      sweep,
      on,
      bars: [{ orient: 'r', pos: angle, from: 0, to: SAT_LASER_LEN }],
    });
  },
};
