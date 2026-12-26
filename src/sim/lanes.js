const LANE_OPEN = 68, LANE_WARN = 0.8, GATE_BEAT = 1.05;

export const lanes = {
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
};
