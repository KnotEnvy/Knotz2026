const TURN = Math.PI * 2;
const CLOSE_RATE = 5, CLOSE_MOST = 0.4, PIERCED = 1.5;
const ease = k => 1 - (1 - Math.min(1, k)) ** 2;

export const RINGS = {
  light: { x: 150, r: 95, spin: -3.065, holds: 4.4 },
  whirl: { x: 270, near: 70, far: 205, wrap: 1.3 * Math.PI, spin: 1.6, holds: 5.7, fling: 0.8, arms: 2 },
  eye: { x: 270, y: 425, rx: 214, ry: 372, spin: 1.05, holds: 5.2, wide: 1.85, closes: 1.3 },
};

export function ringAt(kind, slot, age) {
  const ring = RINGS[kind], { spin } = ring;
  if (kind === 'light') {
    const a = spin * age + slot * TURN;
    return [ring.r * Math.cos(a), ring.r * Math.sin(a)];
  }
  if (kind === 'whirl') {
    const arm = Math.floor(slot), back = slot - arm, r = Math.sqrt(ring.near ** 2 + (ring.far ** 2 - ring.near ** 2) * back);
    const a = spin * age + arm * Math.PI - (ring.wrap * (r - ring.near)) / (ring.far - ring.near);
    return [r * Math.cos(a), r * Math.sin(a)];
  }
  const { rx, ry, wide, closes, holds } = ring, out = Math.max(0, age - holds), a = spin * age + slot * TURN;
  const k = wide - (wide - 1) * ease(age / closes) + 0.7 * out * out;
  return [k * rx * Math.cos(a), k * ry * Math.sin(a)];
}

const PEEL = { step: 0.11, turn: 3, speed: 240, rise: 0.22 };

export const rings = {
  _mettle(par) {
    const { level, weaponType } = this.player;
    const root = Math.sqrt(level / par);
    return this._clamp(root * Math.max(1, Math.sqrt(root)), 0.5, 2.1) * (weaponType === 'pierce' ? PIERCED : 1);
  },
  _closeRanks(h) {
    const packs = new Map();
    for (const e of this.enemies) {
      if (!e.ring || e.dead || e.loose) continue;
      const key = e.ring + (RINGS[e.ring].arms ? Math.floor(e.slot) : '');
      if (!packs.has(key)) packs.set(key, []);
      packs.get(key).push(e);
    }
    for (const pack of packs.values()) {
      const n = pack.length, { arms } = RINGS[pack[0].ring], arm = Math.floor(pack[0].slot), most = CLOSE_MOST * h;
      pack.sort((a, b) => a.slot - b.slot);
      const lead = pack.reduce((sum, e, k) => sum + e.slot - k / n, 0) / n;
      pack.forEach((e, k) => {
        const want = arms ? arm + (n > 1 ? (0.999 * k) / (n - 1) : 0.5) : lead + k / n;
        e.slot += this._clamp((want - e.slot) * CLOSE_RATE * h, -most, most);
      });
    }
  },
  _breakArm(leader) {
    const arm = Math.floor(leader.slot), left = this.enemies.filter(e => e.ring === leader.ring && !e.dead && Math.floor(e.slot) === arm);
    left.sort((a, b) => a.slot - b.slot).forEach((e, k) => Object.assign(e, { fireAt: Infinity, peelAt: e.age + k * PEEL.step, hp: Math.min(e.hp, e.plain), maxHp: e.plain }));
  },
  _peelOff(e, h) {
    if (!e.peel) {
      const side = e.x < RINGS.whirl.x ? -1 : 1;
      Object.assign(e, { ring: null, peel: { side, course: Math.atan2(e.vy, e.vx), speed: Math.hypot(e.vx, e.vy) } });
    }
    const { peel } = e, out = { x: e.x + 100 * peel.side, y: e.y - 100 * PEEL.rise };
    peel.course = this._turnTowards(peel.course, e, out, PEEL.turn * h);
    peel.speed += (PEEL.speed - peel.speed) * Math.min(1, h * 3);
    const vx = Math.cos(peel.course) * peel.speed, vy = Math.sin(peel.course) * peel.speed;
    Object.assign(e, { x: e.x + vx * h, y: e.y + vy * h, vx, vy, angle: Math.atan2(vx, vy) * 0.35 });
  },
  _ringPath(e, h) {
    const { x: cx, y: cy = 0 } = RINGS[e.ring], [dx, dy] = ringAt(e.ring, e.slot, e.age);
    const x = cx + dx, y = cy + dy + (e.y0 || 0) + (e.fall || 0) * e.age;
    const [vx, vy] = e.at ? [(x - e.at[0]) / h, (y - e.at[1]) / h] : [0, 0];
    e.at = [x, y];
    return [x, y, vx, vy];
  },
};
