import { keep } from './lists.js';

const BURST = 0.32, TURNED = 0.12, PULL = 2600, SPEED = 1150, REACH = 26, MOST = 16;
const POINTS = [0, 50, 100, 200, 400];
const ROUTE_SPEED = 165, ROUTE_GAP = 46, ROUTE_REACH = 62, ROUTE_TIER = 3, ROUTE_PRIZE = 150, FLUTTER = 58;
const HERALD_SPEED = 235, HERALD_TOP = -30;
const oval = (n, w, h) => Array.from({ length: n }, (_, i) => [w * Math.sin((i / n) * 2 * Math.PI), h * (1 - Math.cos((i / n) * 2 * Math.PI))]);
const mirrored = points => points.flatMap(([x, y]) => (x ? [[-x, y], [x, y]] : [[x, y]]));
const HERALDS = [
  null,
  mirrored([[0, 0], [38, 30], [76, 60], [114, 90], [150, 126]]),
  [...oval(12, 92, 92), [0, 92]],
  mirrored([[0, 0], [44, 8], [88, 26], [132, 0], [132, 54], [88, 74], [44, 52], [0, 78]]),
  mirrored([[0, 0], [40, 42], [56, 90], [56, 138], [56, 186], [40, 234], [0, 270]]),
  mirrored([[0, 0], [36, 30], [74, 48], [114, 52], [154, 40], [192, 12]]),
  oval(16, 76, 118),
];
const CAPITAL_MEDALS = { mini: 4, hull: 8, foundry: 8, station: 8, fireboat: 4, periscope: 3, boss: MOST };

export const medals = {
  _medalTier() {
    return this.combo >= 6 ? 4 : this.combo >= 4 ? 3 : this.combo >= 2 ? 2 : 1;
  },
  _payMedals(e, squad = 0) {
    const n = Math.min(MOST, Math.max(squad, e.purse || 0, CAPITAL_MEDALS[e.type] || 0)), tier = this._medalTier();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, speed = 110 + (i / n) * 190;
      this.medals.push({ x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40, age: -i * 0.035, tier });
    }
  },
  _layMedals(points, vy) {
    const route = { total: points.length, left: points.length };
    for (const [x, y] of points) this.medals.push({ x, y, vx: 0, vy, age: 0, tier: ROUTE_TIER, route, laid: true });
  },
  _ceaseFire() {
    if (this.hazards.length || this._flakQueue.length) this._clearHazards();
    if (!this.bullets.length) return;
    for (const e of this.enemies) if (e.burstLeft) e.burstLeft = 0;
    this._event('ceasefire', 270, 300, this.bullets.length).shots = this.bullets.map(({ x, y }) => [x, y]);
    this._turnToMedals(() => true);
  },
  _turnToMedals(which) {
    keep(this.bullets, b => {
      if (!which(b)) return true;
      this.medals.push({ x: b.x, y: b.y, vx: 0, vy: 0, age: TURNED, tier: 1 });
      return false;
    });
  },
  _routeOut() {
    return this.medals.some(m => m.laid && !m.flutter);
  },
  _layRoute(shape) {
    if (shape === 'herald') {
      this._layMedals(HERALDS[this.stage].map(([x, y]) => [270 + x, HERALD_TOP - y]), HERALD_SPEED);
      return;
    }
    const lay = (n, at) => this._layMedals(Array.from({ length: n }, (_, i) => [at(i), -30 - i * ROUTE_GAP]), ROUTE_SPEED);
    if (shape === 'plumb') lay(12, i => 270 + (i % 2 ? 22 : -22));
    else if (shape === 'fork') for (const side of [-1, 1]) lay(9, i => 270 + side * (26 + Math.min(i, 6) * 28));
    else {
      const side = this._rand() < 0.5 ? -1 : 1;
      lay(14, i => 270 + side * 158 * Math.sin(i * 0.5));
    }
  },
  _driftMedal(m, h) {
    const p = this.player;
    m.y += m.vy * h;
    if (m.flutter) {
      m.vx -= m.vx * Math.min(1, 2.2 * h);
      m.x = this._clamp(m.x + (m.vx + FLUTTER * Math.cos(m.age * 3.1 + m.flutter)) * h, 20, 520);
    }
    if ((p.x - m.x) ** 2 + (p.y - m.y) ** 2 < ROUTE_REACH * ROUTE_REACH || (m.flutter && this._heralding())) {
      m.laid = false;
      m.age = BURST;
      m.tier = Math.max(ROUTE_TIER, this._medalTier());
    }
    return m.y < 930;
  },
  _updateMedals(h) {
    const list = this.medals;
    if (!list.length) return;
    let kept = 0;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      m.age += h;
      if (m.laid ? this._driftMedal(m, h) : this._pullMedal(m, h)) list[kept++] = m;
    }
    list.length = kept;
  },
  _pullMedal(m, h) {
    const p = this.player;
    if (m.age < BURST) {
      const k = 1 - 3.4 * h;
      m.vx *= k;
      m.vy *= k;
    } else {
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
      if (d < REACH) {
        this._takeMedal(m);
        return false;
      }
      const speed = Math.min(SPEED, (m.age - BURST) * PULL + 120);
      m.vx = (dx / d) * speed;
      m.vy = (dy / d) * speed;
    }
    m.x += m.vx * h;
    m.y += m.vy * h;
    return true;
  },
  _takeMedal(m) {
    this._awardScore(POINTS[m.tier]);
    this._event('medal', m.x, m.y, m.tier);
    if (m.route && --m.route.left === 0) {
      this._awardScore(ROUTE_PRIZE * m.route.total);
      this._event('routeBonus', m.x, m.y, m.route.total);
    }
  },
};
