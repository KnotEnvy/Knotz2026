import { ACT_TWO_STAGE } from './constants.js';

const LANE_OPEN = 68, LANE_WARN = 0.8, GATE_BEAT = 1.05, SWEEP_BEAT = 0.84;
const LAYER_SPEED = 620, LAYER_HEIGHT = 66, LAYER_EDGE = 34, LAYER_HP = 180;
const LAYS = [null, 'amber', 'rose', 'magenta', 'rose'];
const across = (from, step) => Array.from({ length: Math.floor((526 - from) / step) + 1 }, (_, i) => from + i * step);

export const lanes = {
  _markLane(gaps) {
    const [gap] = gaps, gate = gaps.length > 1;
    const rows = gate ? gaps : [gap, this._clamp(gap + (gap < 270 ? 90 : -90), 95, 445)];
    this._callLayers(rows.map(open => ({ gap: open, drops: this._lanePosts(open) })), {
      beat: gate ? GATE_BEAT : SWEEP_BEAT,
      side: gap < 270 ? 1 : -1,
      speed: 138 + this.stage * 11,
    });
  },
  _lanePosts(gap) {
    return across(24, 28).filter(x => Math.abs(x - gap) > LANE_OPEN).map(x => ({ x, kind: LAYS[this.stage] }));
  },
  _callLayers(rows, { beat, side, speed }) {
    this.hazards.push({ id: ++this._hazardId, kind: 'lane', state: 'mark', age: 0, warn: LANE_WARN, rows, beat, side, speed, sent: 0, open: LANE_OPEN });
  },
  _updateLane(lane) {
    if (lane.age < lane.warn + lane.sent * lane.beat) return true;
    const row = lane.rows[lane.sent++];
    this._sendLayer(row, lane);
    if (row.gap) this.events.push({ type: 'lane', x: row.gap, y: LAYER_HEIGHT, value: lane.rows[lane.sent]?.gap ?? row.gap });
    return lane.sent < lane.rows.length;
  },
  _sendLayer({ drops }, { side, speed }) {
    const type = this.stage < ACT_TWO_STAGE ? 'ace' : 'interceptor', x = side > 0 ? -LAYER_EDGE : 540 + LAYER_EDGE;
    const craft = this._enemy(type, x, LAYER_HEIGHT, { fireAt: 999, hp: LAYER_HP });
    const lays = { drops: side > 0 ? drops : [...drops].reverse(), at: 0, side, speed };
    return Object.assign(craft, { lays, vx: side * LAYER_SPEED, vy: 0, angle: (-side * Math.PI) / 2, hidden: false });
  },
  _layRow(e, h) {
    const { drops, side, speed } = e.lays;
    e.x += e.vx * h;
    for (let drop; (drop = drops[e.lays.at]) && (e.x - drop.x) * side >= 0; e.lays.at++)
      if (drop.kind === 'shard') this._shard(drop.x, e.y + 14, Math.PI / 2, speed);
      else this._bullet(drop.x, e.y + 14, Math.PI / 2, speed, drop.kind, 5.2);
    if ((e.x - 270) * side > 270 + LAYER_EDGE) e.dead = true;
  },
};
