const GROUND = 120;
const ANGLER = { wake: 250, near: 170, scramble: 0.55, run: 0.85, speed: 330, steer: 1.7, turn: 5, low: 800, lane: 75, apart: 190, wide: 132, ahead: 260, aim: 0.3, rounds: 3 };
export const CAST = { angler: '_updateAngler' };
export const CAST_SPECS = { angler: [70, 17, GROUND, 420] };
export const CAST_HP = { angler: [70, 70, 70] };

export const cast = {
  _moorAnglers(n) {
    return this._berths(n, GROUND).xs.map((x, i) =>
      Object.assign(this._enemy('angler', x, -44 - i * ANGLER.apart, { fireAt: Infinity }), { state: 'moored', afloat: true, since: 0 }),
    );
  },
  _anglerTurns(e, state) {
    e.state = state;
    e.since = e.age;
    this._event('angler', e.x, e.y, state);
  },
  _updateAngler(e, h, p) {
    const A = ANGLER, t = e.age - e.since;
    if (e.state === 'moored') {
      e.y += GROUND * h;
      if (e.y > A.wake || e.hp < e.maxHp || (e.y > 40 && Math.hypot(p.x - e.x, p.y - e.y) < A.near)) this._anglerTurns(e, 'scramble');
    } else if (e.state === 'scramble') {
      e.y += GROUND * h;
      if (t >= A.scramble) this._anglerTurns(e, 'run');
    } else if (e.state === 'run') {
      const k = Math.min(1, t / A.run);
      e.vy = GROUND + (A.speed - GROUND) * k * k;
      e.y += e.vy * h;
      if (k < 1) return;
      const near = Math.abs(e.x - p.x) > 40 ? Math.sign(e.x - p.x) : e.x < 270 ? 1 : -1, reach = A.lane + A.wide;
      const side = p.x + near * reach > 40 && p.x + near * reach < 500 ? near : -near;
      Object.assign(e, { afloat: false, course: Math.PI / 2, lane: this._clamp(p.x + side * A.lane, 40, 500), swing: -side });
      this._anglerTurns(e, 'out');
    } else this._flyAngler(e, h, p);
  },
  _flyAngler(e, h, p) {
    const A = ANGLER;
    if (e.state === 'out') {
      e.course = this._turnTowards(e.course, e, { x: e.lane, y: A.low + 120 }, A.steer * h);
      if (e.y > A.low) this._anglerTurns(e, 'round');
    } else if (e.state === 'round') {
      e.course += e.swing * A.turn * h;
      if (Math.sin(e.course) < -0.96) {
        e.fireAt = e.age + A.aim;
        this._anglerTurns(e, 'pass');
      }
    } else {
      e.course = this._turnTowards(e.course, e, { x: p.x, y: Math.min(e.y - 120, p.y - A.ahead) }, A.steer * h);
      if (e.age >= e.fireAt && e.y > p.y - 60 && this._mayFire(e, p)) {
        this._load(e, A.rounds);
        e.fireAt = Infinity;
      }
      this._runBurst(e, h, 0.16, () => this._aimed(e.x, e.y - 16, p.x, p.y, 196, 'amber', 4.5));
      if (e.y < -50) e.dead = true;
    }
    e.vx = Math.cos(e.course) * A.speed;
    e.vy = Math.sin(e.course) * A.speed;
    e.x += e.vx * h;
    e.y += e.vy * h;
  },
};
