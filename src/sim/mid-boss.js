const part = (x, y, w, h) => [x, y, w, h];
export const MID_BOSS = [
  null,
  {
    r: 46,
    guns: [[-79, 62], [79, 62]],
    heavy: [0, -13],
    shapes: [
      part(0, 2, 26, 94),
      part(0, -84, 66, 22),
      part(-40, 68, 40, 22),
      part(40, 68, 40, 22),
      part(-78, 30, 24, 38),
      part(78, 30, 24, 38),
      part(-100, -24, 14, 40),
      part(100, -24, 14, 40),
    ],
  },
  {
    r: 44,
    guns: [[-63, -31], [63, -31]],
    heavy: [0, 65],
    shapes: [
      part(0, -72, 50, 30),
      part(-63, -76, 14, 28),
      part(63, -76, 14, 28),
      part(0, -20, 20, 18),
      part(0, 72, 46, 20),
      part(-30, -24, 18, 26),
      part(30, -24, 18, 26),
      part(-48, 20, 18, 26),
      part(48, 20, 18, 26),
      part(-62, 64, 18, 26),
      part(62, 64, 18, 26),
    ],
  },
  {
    r: 40,
    guns: [[-31, -57], [31, -57]],
    heavy: [0, 21],
    shapes: [part(0, -48, 14, 56), part(0, -88, 38, 14), part(0, 32, 50, 44), part(0, 88, 14, 28)],
  },
];
const MID_BOSS_ECHO = 0.3;

export const midBoss = {
  _midBossFire(e, p, speed, big, small) {
    const {
        guns,
        heavy: [hx, hy],
      } = MID_BOSS[this.stage] || MID_BOSS[1],
      x = e.x + hx,
      y = e.y + hy;
    e.volley = (e.volley || 0) + 1;
    if (e.volley % 2) {
      const both = big || this.stage > 1;
      e.gun = both ? 2 : (e.volley >> 1) % 2;
      guns.forEach(([gx, gy], i) => {
        if (both || i === e.gun) this._spread(e.x + gx, e.y + gy, p.x, p.y, big ? 5 : 3, 0.12, speed + 25, 'red', 5);
      });
      return;
    }
    const count = big ? 16 : small ? 9 : 12, turn = e.age * 0.5, step = Math.PI / count;
    if (this.stage === 2) {
      const from = -0.15 * Math.PI, to = 1.15 * Math.PI, n = count - 1;
      this._radial(x, y, n, speed - 15, 0, 'amber', 5, from, to + (to - from) / (n - 1));
      e.echo = { at: e.age + MID_BOSS_ECHO, count: n - 1, speed: speed - 40, offset: (to - from) / (n - 1) / 2, kind: 'amber', from, to };
    } else if (this.stage === 3) {
      const way = e.volley % 4 ? 1 : -1;
      this._radial(x, y, count, speed - 15, way * turn, 'magenta', 5);
      e.echo = { at: e.age + MID_BOSS_ECHO, count, speed: speed - 50, offset: -way * turn + step, kind: 'rose', from: 0, to: Math.PI * 2 };
    } else {
      this._radial(x, y, count, speed - 15, turn, 'magenta', 5);
      e.echo = { at: e.age + MID_BOSS_ECHO, count, speed: speed - 15, offset: turn + step, kind: 'magenta', from: 0, to: Math.PI * 2 };
    }
  },
  _midBossEcho(e) {
    const o = e.echo, [hx, hy] = (MID_BOSS[this.stage] || MID_BOSS[1]).heavy;
    e.echo = null;
    this._radial(e.x + hx, e.y + hy, o.count, o.speed, o.offset, o.kind, 5, o.from, o.to);
  },
};
