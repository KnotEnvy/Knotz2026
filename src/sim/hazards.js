import { keep } from './lists.js';

export const FLAK_WARN = 1;
const FLAK_GAP = 80, FLAK_STEP = 26, FLAK_SPEED = 120, FLAK_TTL = 0.55;
export const LASER_WARN = 0.9;
export const LASER_ON = 0.8;
const LASER_WIDTH = 9;
const EMP_TIME = 2, EMP_SHOW = 0.35;
const BAR_TRIG = new WeakMap();

export const hazards = {
  _updateHazards(h) {
    const p = this.player;
    if (p.empTime > 0) {
      p.empTime = Math.max(0, p.empTime - h);
      if (p.empTime <= 0) this._event('empClear', p.x, p.y);
    }
    while (this._flakQueue.length && this.stageTime >= this._flakQueue[0].at) {
      const q = this._flakQueue.shift();
      if (!this.boss && this._transition <= 0) this._spawnFlakBand(this._clamp(p.y + q.dy, 300, 800), q.gaps);
    }
    const list = this.hazards;
    if (!list.length) return;
    let kept = 0;
    for (let i = 0; i < list.length; i++) {
      const hz = list[i];
      hz.age += h;
      const alive =
        hz.kind === 'lane' ? this._updateLane(hz) : hz.kind === 'flakBand' ? this._updateFlakBand(hz) : hz.kind === 'laser' ? this._updateLaser(hz) : this._updateEmp(hz);
      if (alive) list[kept++] = hz;
    }
    list.length = kept;
  },
  _updateFlakBand(band) {
    if (band.state === 'mark' && band.age >= band.warn) this._burstFlakBand(band);
    return band.state !== 'burst' || band.age < band.warn + 0.5;
  },
  _updateLaser(bar) {
    if (bar.rotating && bar.state === 'fire') bar.angle = bar.angle0 + bar.sweep * Math.min(bar.on, bar.age - bar.warn);
    if (bar.state === 'off' || (bar.ownerId && this._ownerGone(bar.ownerId))) return false;
    if (bar.state === 'warn' && bar.age >= bar.warn) {
      bar.state = 'fire';
      if (bar.lead) this._laserCue(bar);
    } else if (bar.state === 'fire' && bar.age >= bar.warn + bar.on) bar.state = 'off';
    return true;
  },
  _laserCue(bar) {
    this.events.push({
      type: 'laserFire',
      x: bar.orient === 'v' ? bar.pos : bar.rotating ? bar.pivotX : 270,
      y: bar.orient === 'h' ? bar.pos : bar.rotating ? bar.pivotY : 450,
      count: bar.count || 1,
      value: bar.void,
      ...(bar.rotating ? { rotating: true } : bar.mirror ? { mirror: true } : {}),
    });
  },
  _updateEmp(emp) {
    emp.charge = Math.min(1, emp.age / emp.chargeTime);
    if (emp.state === 'charge' && emp.age >= emp.chargeTime) this._empPulse(emp);
    return emp.state !== 'pulse' || emp.age < emp.chargeTime + EMP_SHOW;
  },
  _tell(x, y, dx, dy, life = 0.9, spread = 0, wait = 0) {
    const tell = { x, y, dx, dy, age: -wait, life, spread };
    this.tells.push(tell);
    return tell;
  },
  _updateTells(h) {
    const list = this.tells;
    if (!list.length) return;
    let kept = 0;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if ((t.age += h) >= t.life) continue;
      if (t.crew) {
        let any = false;
        for (let j = 0; j < t.crew.length; j++) {
          if (this._flies(t.crew[j])) {
            any = true;
            break;
          }
        }
        if (!any) continue;
      }
      list[kept++] = t;
    }
    list.length = kept;
  },
  _flies(id) {
    const e = this._enemyById(id);
    return !!e && !e.dead;
  },
  _clearHazards() {
    this.hazards.length = 0;
    this.tells.length = 0;
    this._flakQueue.length = 0;
    this._resetEmp();
  },
  _queueFlak(list) {
    for (const [delay, dy, gaps] of list) this._flakQueue.push({ at: this.stageTime + delay, dy, gaps });
    this._flakQueue.sort((a, b) => a.at - b.at);
  },
  _spawnFlakSet(rows) {
    const p = this.player, dir = p.x < 270 ? 1 : -1, step = this._range(45, 75);
    let g = this._clamp(p.x + this._range(-50, 50), 70, 470);
    for (const [dy, warn] of rows) {
      this._spawnFlakBand(this._clamp(p.y + dy, 260, 810), 2, g, warn);
      g = this._clamp(g + dir * step, 70, 470);
    }
  },
  _spawnFlakBand(y, gapCount = 2, near = null, warn = FLAK_WARN) {
    const p = this.player;
    near ??= this._clamp(p.x + this._range(-150, 150), 60, 480);
    const gaps = [near];
    if (gapCount > 1) gaps.push(this._clamp(near + (near < 270 ? 1 : -1) * this._range(170, 260), 60, 480));
    const band = { id: ++this._hazardId, kind: 'flakBand', y, gaps, gapW: FLAK_GAP, warn, age: 0, state: 'mark' };
    this.hazards.push(band);
    this.events.push({ type: 'flakMark', x: 270, y, value: gaps.length, gaps: [...gaps], gapW: FLAK_GAP, warn });
    return band;
  },
  _burstFlakBand(band) {
    let n = 0;
    for (let x = 12, k = 0; x <= 528; x += FLAK_STEP, k++) {
      if (band.gaps.some(g => Math.abs(x - g) < band.gapW / 2)) continue;
      const tilt = k % 2 ? 0.22 : -0.22;
      for (const angle of [-Math.PI / 2 + tilt, Math.PI / 2 - tilt]) {
        const b = this._bullet(x, band.y, angle, FLAK_SPEED, 'amber', 4.4);
        if (b) {
          b.ttl = FLAK_TTL;
          n++;
        }
      }
    }
    band.state = 'burst';
    this.events.push({ type: 'flakBurst', x: 270, y: band.y, count: n });
  },
  _laserBar(frame, orient, pos, from, to, o = {}) {
    const bar = {
      id: ++this._hazardId,
      kind: 'laser',
      frame,
      orient,
      pos,
      from,
      to,
      width: LASER_WIDTH,
      warn: o.warn ?? LASER_WARN,
      on: o.on ?? LASER_ON,
      age: 0,
      state: 'warn',
      void: !!o.void,
    };
    this.hazards.push(bar);
    return bar;
  },
  _laserTouches(bar, p) {
    if (bar.rotating) {
      let trig = BAR_TRIG.get(bar);
      if (!trig || trig.angle !== bar.angle) {
        if (!trig) {
          trig = { angle: bar.angle, c: Math.cos(bar.angle), s: Math.sin(bar.angle) };
          BAR_TRIG.set(bar, trig);
        } else {
          trig.angle = bar.angle;
          trig.c = Math.cos(bar.angle);
          trig.s = Math.sin(bar.angle);
        }
      }
      const dx = p.x - bar.pivotX, dy = p.y - bar.pivotY, c = trig.c, sn = trig.s;
      const along = dx * c + dy * sn;
      return along > 0 && along < bar.len && Math.abs(dx * sn - dy * c) < bar.width + p.r;
    }
    const along = bar.orient === 'h' ? p.x : p.y, across = bar.orient === 'h' ? p.y : p.x;
    return Math.abs(across - bar.pos) < bar.width + p.r && along > bar.from - p.r && along < bar.to + p.r;
  },
  _warnLasers(bars) {
    const [first] = bars, { orient, pos, mirror } = first;
    Object.assign(first, { lead: true, count: bars.length });
    this.events.push({
      type: 'laserWarn',
      x: orient === 'v' ? pos : 270,
      y: orient === 'h' ? pos : 450,
      orient,
      pos,
      value: first.void,
      ...(mirror && { mirror }),
      count: bars.length,
      bars: bars.map(b => ({ orient: b.orient, pos: b.pos, from: b.from, to: b.to })),
    });
  },
  _mirrorRail(x, top, warn, on, ownerId = 0, frame = 0) {
    const bar = this._laserBar(frame || ++this._hazardId, 'v', this._clamp(x, 24, 516), top, 900, { warn, on });
    bar.width = 6;
    bar.mirror = true;
    bar.ownerId = ownerId;
    if (!frame) this._warnLasers([bar]);
    return bar;
  },
  _empPulse(emp) {
    const p = this.player;
    emp.state = 'pulse';
    emp.charge = 1;
    const hit = Math.hypot(p.x - emp.x, p.y - emp.y) < emp.r + p.r && p.roll <= 0 && p.escorts > 0;
    if (hit) p.empTime = Math.max(p.empTime, EMP_TIME);
    this._event('empPulse', emp.x, emp.y, hit);
  },
  _resetEmp() {
    const p = this.player;
    if (!(p.empTime > 0)) return;
    p.empTime = 0;
    this._event('empClear', p.x, p.y, 'reset');
  },
  _ownerGone(id) {
    const o = this._enemyById(id);
    return !o || o.dead;
  },
  _dropOwnedHazards(id) {
    keep(this.hazards, hz => hz.ownerId !== id);
  },
};
