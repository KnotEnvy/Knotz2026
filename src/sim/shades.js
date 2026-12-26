import { keep } from './lists.js';
import { PATH_HZ } from './echoes.js';

export const SHADE = { rises: 0.8, passes: 0.5, looks: 0.42, ahead: 190 };
const LEAP = 3600;
const FLIGHTS = {
  one: { copies: 1.4, slots: [[150, 14, 0.3]] },
  four: { copies: 1.05, slots: [[-140, 40, 0.18], [140, 40, 0.18], [-212, 104, 0.36], [212, 104, 0.36]] },
};

export const shades = {
  _callShades(name) {
    const { copies, slots } = FLIGHTS[name], p = this.player, turned = p.x > 270 ? -1 : 1;
    this.shades = slots.map(([ox, oy, lag], i) => ({
      id: 'shade' + i,
      ship: p.shipId,
      ox: ox * turned,
      oy,
      lag,
      age: -i * 0.06,
      parts: copies + SHADE.rises + (i >> 1) * 0.16,
      x: this._clamp(p.x + ox * turned, 34, 506),
      y: 960,
      turn: 0,
      whole: false,
    }));
    this._event('shades', this.shades[0].x, 800, slots.length);
  },
  _updateShades(h) {
    if (!this.shades.length) return;
    keep(this.shades, s => {
      s.age += h;
      const was = s.x, i = this._pathIndex(Math.round(s.lag * PATH_HZ)), left = s.age - s.parts;
      if (left <= 0) {
        const k = this._clamp(s.age / SHADE.rises, 0, 1), eased = 1 - (1 - k) ** 3;
        const x = this._clamp(this.path.x[i] + s.ox, 34, 506), y = Math.min(840, this.path.y[i] + s.oy);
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
      return s.y > -60;
    });
  },
};
