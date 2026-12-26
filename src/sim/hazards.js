export const FLAK_WARN = 1;
const FLAK_GAP = 80, FLAK_STEP = 26, FLAK_SPEED = 120, FLAK_TTL = 0.55;
export const LASER_WARN = 0.9;
const LASER_ON = 0.8, LASER_WIDTH = 9;
const EMP_TIME = 2, EMP_SHOW = 0.35;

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
    let write = 0;
    for (const hz of this.hazards) {
      hz.age += h;
      let keep = true;
      if (hz.kind === 'lane') keep = this._updateLane(hz);
      else if (hz.kind === 'flakBand') {
        if (hz.state === 'mark' && hz.age >= hz.warn) this._burstFlakBand(hz);
        else if (hz.state === 'burst' && hz.age >= hz.warn + 0.5) keep = false;
      } else if (hz.kind === 'laser') {
        if (hz.rotating && hz.state === 'fire') hz.angle = hz.angle0 + hz.sweep * Math.min(hz.on, hz.age - hz.warn);
        if (hz.state === 'off' || (hz.ownerId && this._ownerGone(hz.ownerId))) keep = false;
        else if (hz.state === 'warn' && hz.age >= hz.warn) {
          hz.state = 'fire';
          if (hz.lead)
            this.events.push({
              type: 'laserFire',
              x: hz.orient === 'v' ? hz.pos : hz.rotating ? hz.pivotX : 270,
              y: hz.orient === 'h' ? hz.pos : hz.rotating ? hz.pivotY : 450,
              count: hz.count || 1,
              value: hz.void,
              ...(hz.rotating ? { rotating: true } : hz.mirror ? { mirror: true } : {}),
            });
        } else if (hz.state === 'fire' && hz.age >= hz.warn + hz.on) hz.state = 'off';
      } else if (hz.kind === 'emp') {
        hz.charge = Math.min(1, hz.age / hz.chargeTime);
        if (hz.state === 'charge' && hz.age >= hz.chargeTime) this._empPulse(hz);
        else if (hz.state === 'pulse' && hz.age >= hz.chargeTime + EMP_SHOW) keep = false;
      }
      if (keep) this.hazards[write++] = hz;
    }
    this.hazards.length = write;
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
      const dx = p.x - bar.pivotX, dy = p.y - bar.pivotY, c = Math.cos(bar.angle), sn = Math.sin(bar.angle);
      const along = dx * c + dy * sn;
      return along > 0 && along < bar.len && Math.abs(dx * sn - dy * c) < bar.width + p.r;
    }
    const along = bar.orient === 'h' ? p.x : p.y, across = bar.orient === 'h' ? p.y : p.x;
    return Math.abs(across - bar.pos) < bar.width + p.r && along > bar.from - p.r && along < bar.to + p.r;
  },
  _mirrorRail(x, top, warn, on, ownerId = 0, frame = 0) {
    const bar = this._laserBar(frame || ++this._hazardId, 'v', this._clamp(x, 24, 516), top, 900, { warn, on });
    bar.width = 6;
    bar.mirror = true;
    bar.ownerId = ownerId;
    if (!frame) {
      bar.lead = true;
      bar.count = 1;
      this.events.push({
        type: 'laserWarn',
        x: bar.pos,
        y: 450,
        orient: 'v',
        pos: bar.pos,
        value: false,
        mirror: true,
        count: 1,
        bars: [{ orient: 'v', pos: bar.pos, from: bar.from, to: bar.to }],
      });
    }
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
    let w = 0;
    for (const hz of this.hazards) if (hz.ownerId !== id) this.hazards[w++] = hz;
    this.hazards.length = w;
  },
};
