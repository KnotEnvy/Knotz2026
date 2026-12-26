import { part, standing } from './shapes.js';

export const MID_BOSS = [
  null,
  {
    r: 46,
    arrive: 1.5,
    guns: [[-79, 62, 1], [79, 62, 2]],
    heavy: [0, -13],
    shapes: [
      part(0, 2, 26, 94),
      part(0, -84, 66, 22),
      part(-46, 62, 34, 16, 1),
      part(46, 62, 34, 16, 2),
      part(-78, 26, 14, 38, 1),
      part(78, 26, 14, 38, 2),
      part(-97, -24, 9, 34, 1),
      part(97, -24, 9, 34, 2),
    ],
  },
  {
    r: 44,
    arrive: 1.6,
    guns: [[-63, -31, 1], [63, -31]],
    heavy: [0, 65],
    shapes: [
      part(0, -72, 50, 30),
      part(-63, -76, 14, 28, 1),
      part(63, -76, 14, 28),
      part(0, -20, 20, 18),
      part(0, 72, 46, 20),
      part(-30, -24, 18, 26),
      part(30, -24, 18, 26),
      part(-48, 20, 18, 26),
      part(48, 20, 18, 26),
      part(-62, 64, 18, 26),
      part(62, 64, 18, 26, 2),
    ],
  },
  {
    r: 40,
    arrive: 1.3,
    guns: [[-31, -57, 1], [31, -57]],
    heavy: [0, 21],
    shapes: [
      part(0, -40, 13, 48),
      part(0, -88, 38, 12),
      part(0, 24, 21, 40),
      part(-40, 20, 20, 32, 1),
      part(40, 20, 20, 32, 2),
      part(0, 86, 9, 28),
    ],
  },
];
const MID_BOSS_ECHO = 0.3, REEL = 0.7, WINGS = [-110, 650], DROP = 480, LAND = 0.8;
const settle = k => 1 - (1 - k) ** 2;

export const midBoss = {
  _midBossSpawn(e) {
    const m = MID_BOSS[this.stage] || MID_BOSS[1];
    Object.assign(e, { r: m.r, shapes: standing(m.shapes, 0), volley: 1, hurt: 0, reel: 0, braced: 1, arrive: m.arrive, fromY: e.y, fromX: WINGS[+(e.baseX >= 270)] });
    if (!e.holdY) Object.assign(e, { holdY: 185, holdFor: 9 });
    e.fireAt = Math.max(e.fireAt, m.arrive + 0.2);
    if (this.stage === 1) e.phasing = true;
    this._midBossStep(e, 0);
  },
  _midBossStep(e, h) {
    if (e.age < e.arrive) {
      const t = e.age / e.arrive, k = settle(t);
      if (this.stage === 3) e.y = e.fromY + (e.holdY - e.fromY) * k;
      else e.y = e.holdY - (this.stage === 1 ? DROP * Math.max(0, 1 - (t / LAND) ** 2) : 0);
      if (this.stage === 2) e.x += (e.fromX - e.baseX) * (1 - k);
      return;
    }
    e.phasing = false;
    if (e.reel > 0) e.reel -= h;
    else if (e.hp <= e.maxHp * (1 - (e.hurt + 1) / 3) && e.hurt < 2) {
      e.shapes = standing((MID_BOSS[this.stage] || MID_BOSS[1]).shapes, ++e.hurt);
      e.reel = REEL;
    }
    e.braced = e.reel > 0 ? 1 : 0;
  },
  _midBossFire(e, p, speed, big, small) {
    const {
        guns,
        heavy: [hx, hy],
      } = MID_BOSS[this.stage] || MID_BOSS[1],
      x = e.x + hx,
      y = e.y + hy;
    e.volley = (e.volley || 0) + 1;
    if (e.volley % 2) {
      const left = [0, 1].filter(i => !(guns[i][2] <= e.hurt)), turn = (e.volley >> 1) % 2;
      const firing = big || this.stage > 1 || left.length < 2 ? left : [turn];
      e.gun = firing.reduce((mask, i) => mask | (1 << i), 0);
      for (const i of firing) this._spread(e.x + guns[i][0], e.y + guns[i][1], p.x, p.y, big ? 5 : 3, 0.12, speed + 25, 'red', 5);
      if (!firing.length) this._spread(x, y, p.x, p.y, 3, 0.12, speed + 25, 'red', 5);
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
