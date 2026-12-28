import { PATH_HZ } from './echoes.js';

const SHADE = { rises: 0.7, passes: 0.5, looks: 0.42, ahead: 190 };
const LEAP = 3600, LAG = 0.14, WALL = 54, FLOOR = 780, SWITCH = 7;
const FLIGHTS = {
  one: { copies: 1.5, apart: 0, wings: [[1]], reach: [150], low: 14 },
  four: { copies: 0.32, apart: 1, wings: [[-1, 1], [-1, 1]], reach: [128, 140], low: 40 },
};

export const shades = {
  _callShades(name) {
    const { copies, apart, wings, reach, low } = FLIGHTS[name], p = this.player, turned = p.x > 270 ? -1 : 1, parts = copies + SHADE.rises;
    this.shades = wings.flatMap((wing, w) =>
      wing.map((way, i) => {
        const wingman = { side: way * turned, reach: reach[w], paired: wing.length > 1 }, ox = this._shadeLane(wingman, p.x);
        return {
          ...wingman,
          id: 'shade' + (w * 2 + i),
          ship: p.shipId,
          ox,
          oy: low,
          age: -w * apart - i * 0.06,
          parts,
          x: this._clamp(p.x + ox, WALL, 540 - WALL),
          y: 960,
          turn: 0,
          whole: false,
        };
      }),
    );
    this._event('shades', this.shades[0].x, 800, this.shades.length);
  },
  _shadeLane({ side, reach, paired }, px) {
    const fits = way => Math.abs(px + way * reach - 270) <= 270 - WALL;
    if (!fits(side)) return -side * reach;
    return paired && !fits(-side) ? 2 * side * reach : side * reach;
  },
  _updateShades(h) {
    const list = this.shades;
    if (!list.length) return;
    let kept = 0;
    for (let idx = 0; idx < list.length; idx++) {
      const s = list[idx];
      s.age += h;
      const was = s.x, i = this._pathIndex(Math.round(LAG * PATH_HZ)), left = s.age - s.parts;
      if (left <= 0) {
        const k = this._clamp(s.age / SHADE.rises, 0, 1), eased = 1 - (1 - k) ** 3, lane = this._shadeLane(s, this.path.x[i]);
        s.ox += (lane - s.ox) * (k ? Math.min(1, h * SWITCH) : 1);
        const x = this._clamp(this.path.x[i] + s.ox, WALL, 540 - WALL), y = Math.min(FLOOR, this.path.y[i] + s.oy);
        s.x = x;
        s.y = 960 + (y - 960) * eased;
        s.top = s.y - SHADE.ahead - s.oy;
        s.from = s.y;
      } else {
        const k = Math.min(1, left / SHADE.passes), going = left - SHADE.passes - SHADE.looks;
        s.y = s.from + (s.top - s.from) * k * k * (3 - 2 * k);
        s.turn = this._clamp((left - SHADE.passes * 0.45) / 0.3, 0, 1) - this._clamp(going / 0.12, 0, 1);
        s.whole = k === 1;
        if (going > 0) s.y -= (LEAP * going * going) / 2;
      }
      s.vx = (s.x - was) / h;
      if (s.y > -60) list[kept++] = s;
    }
    list.length = kept;
  },
};
