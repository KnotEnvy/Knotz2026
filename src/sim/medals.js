const BURST = 0.32, PULL = 2600, SPEED = 1150, REACH = 26, MOST = 16;
const POINTS = [0, 50, 100, 200, 400];
const ROUTE_SPEED = 165, ROUTE_GAP = 46, ROUTE_REACH = 62, ROUTE_TIER = 3, ROUTE_PRIZE = 150;
const CAPITAL_MEDALS = { mini: 4, hull: 8, foundry: 8, station: 8, boss: MOST };

export const medals = {
  _medalTier() {
    return this.combo >= 6 ? 4 : this.combo >= 4 ? 3 : this.combo >= 2 ? 2 : 1;
  },
  _payMedals(e, squad = 0) {
    const n = Math.min(MOST, Math.max(squad, CAPITAL_MEDALS[e.type] || 0)), tier = this._medalTier();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, speed = 110 + (i / n) * 190;
      this.medals.push({ x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40, age: -i * 0.035, tier });
    }
  },
  _layRoute(shape) {
    const lay = (n, at) => {
      const route = { total: n, left: n };
      for (let i = 0; i < n; i++)
        this.medals.push({ x: at(i), y: -30 - i * ROUTE_GAP, vx: 0, vy: ROUTE_SPEED, age: 0, tier: ROUTE_TIER, route, laid: true });
    };
    if (shape === 'fork') for (const side of [-1, 1]) lay(9, i => 270 + side * (26 + Math.min(i, 6) * 28));
    else {
      const side = this._rand() < 0.5 ? -1 : 1;
      lay(14, i => 270 + side * 158 * Math.sin(i * 0.5));
    }
  },
  _driftMedal(m, h) {
    const p = this.player;
    m.y += m.vy * h;
    if ((p.x - m.x) ** 2 + (p.y - m.y) ** 2 < ROUTE_REACH * ROUTE_REACH) {
      m.laid = false;
      m.age = BURST;
      m.tier = Math.max(ROUTE_TIER, this._medalTier());
    }
    return m.y < 930;
  },
  _updateMedals(h) {
    const p = this.player;
    let w = 0;
    for (const m of this.medals) {
      m.age += h;
      if (m.laid) {
        if (this._driftMedal(m, h)) this.medals[w++] = m;
        continue;
      }
      if (m.age < BURST) {
        const k = 1 - 3.4 * h;
        m.vx *= k;
        m.vy *= k;
      } else {
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        if (d < REACH) {
          this._awardScore(POINTS[m.tier]);
          this._event('medal', m.x, m.y, m.tier);
          if (m.route && --m.route.left === 0) {
            this._awardScore(ROUTE_PRIZE * m.route.total);
            this._event('routeBonus', m.x, m.y, m.route.total);
          }
          continue;
        }
        const speed = Math.min(SPEED, (m.age - BURST) * PULL + 120);
        m.vx = (dx / d) * speed;
        m.vy = (dy / d) * speed;
      }
      m.x += m.vx * h;
      m.y += m.vy * h;
      this.medals[w++] = m;
    }
    this.medals.length = w;
  },
};
