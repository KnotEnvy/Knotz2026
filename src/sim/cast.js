const GROUND = 120;
const ANGLER = { seen: 44, wake: 170, near: 190, scramble: 0.45, run: 0.75, veer: 0.5, speed: 330, steer: 1.9, turn: 6, low: 800, apart: 190, ahead: 260, rounds: 3, gap: 0.16, shot: 196, past: 200 };
ANGLER.reach = (ANGLER.speed / ANGLER.steer) * (1 - Math.cos(ANGLER.veer)) + (2 * ANGLER.speed) / ANGLER.turn;
const TORCH = { top: -30, wait: 1.25, run: 1.5, high: 40, over: 14, climb: [215, -250], medals: 3 };
export const CAST = { angler: { update: '_updateAngler' }, torch: { update: '_updateTorch', fall: '_douse' } };
export const CAST_SPECS = { angler: [150, 17, GROUND, 1300], torch: [120, 14, GROUND, 700] };

export const cast = {
  _moorAnglers(n) {
    return this._berths(n, GROUND).xs.map((x, i) =>
      Object.assign(this._enemy('angler', x, -44 - i * ANGLER.apart, { fireAt: Infinity }), { state: 'moored', afloat: true, phasing: true, bare: true, since: 0 }),
    );
  },
  _turn(e, state, told = true) {
    e.state = state;
    e.since = e.age;
    if (told) this._event(e.type, e.x, e.y, state);
  },
  _updateAngler(e, h, p) {
    const A = ANGLER, t = e.age - e.since;
    if (e.state === 'moored') {
      e.y += GROUND * h;
      e.phasing = e.y < A.seen;
      if (!(e.y > A.wake || e.hp < e.maxHp || (e.y > 40 && Math.hypot(p.x - e.x, p.y - e.y) < A.near))) return;
      e.side = Math.sign(e.x - p.x) || (e.x < 270 ? 1 : -1);
      if (e.x + e.side * (A.reach + 50) < 30 || e.x + e.side * (A.reach + 50) > 510) e.side = -e.side;
      this._turn(e, 'scramble');
    } else if (e.state === 'scramble') {
      e.y += GROUND * h;
      if (t >= A.scramble) this._turn(e, 'run');
    } else if (e.state === 'run') {
      const k = Math.min(1, t / A.run), speed = GROUND + (A.speed - GROUND) * k * k, course = Math.PI / 2 - e.side * A.veer * k;
      this._fly(e, h, course, speed);
      if (k < 1) return;
      Object.assign(e, { afloat: false, course });
      this._tell(e.x + e.side * A.reach, 874, 0, -1, (A.low - e.y) / A.speed + Math.PI / A.turn);
      this._turn(e, 'out');
    } else this._flyAngler(e, h, p);
  },
  _flyAngler(e, h, p) {
    const A = ANGLER;
    if (e.state === 'out') {
      e.course = this._turnTowards(e.course, e, { x: e.x, y: e.y + 100 }, A.steer * h);
      if (e.y > A.low) {
        e.fireAt = e.age + Math.PI / A.turn;
        this._turn(e, 'round', false);
      }
    } else if (e.state === 'round') {
      e.course -= e.side * A.turn * h;
      if (Math.sin(e.course) < -0.96) this._turn(e, 'pass', false);
    } else {
      e.course = this._turnTowards(e.course, e, { x: p.x, y: Math.min(e.y - 120, p.y - A.ahead) }, A.steer * h);
      if (e.y < p.y - A.past) e.fireAt = Infinity;
      else if (e.age >= e.fireAt && this._mayFire(e, p)) {
        this._load(e, A.rounds);
        e.fireAt = Infinity;
      }
      this._runBurst(e, h, A.gap, () => this._aimed(e.x, e.y - 16, p.x, p.y, A.shot, 'amber', 4.5));
      if (e.y < -50) e.dead = true;
    }
    this._fly(e, h, e.course, A.speed);
  },
  _fly(e, h, course, speed) {
    e.vx = Math.cos(course) * speed;
    e.vy = Math.sin(course) * speed;
    e.x += e.vx * h;
    e.y += e.vy * h;
  },
  _runTorch() {
    const T = TORCH, side = this._rand() < 0.5 ? -1 : 1, e = this._enemy('torch', side < 0 ? -40 : 580, T.top - T.high - T.over, { fireAt: Infinity });
    this._tell(side < 0 ? 26 : 514, T.top + GROUND * T.wait - T.high, -side, 0, T.wait);
    this._garrison = 'dark';
    return Object.assign(e, { state: 'wait', since: 0, side, from: e.x, bx: this._berths(1, GROUND).xs[0], by: T.top, phasing: true, bare: true });
  },
  _updateTorch(e, h) {
    const T = TORCH, t = e.age - e.since, x = e.x, y = e.y;
    e.by += GROUND * h;
    if (e.state === 'away') {
      e.x -= e.side * T.climb[0] * h;
      e.y += T.climb[1] * h;
      if (e.y < -40) e.dead = true;
    } else {
      const k = e.state === 'run' ? Math.min(1, t / T.run) : 0;
      e.x = e.from + (e.bx + e.side * T.over - e.from) * k;
      e.y = e.by - T.over - T.high * (1 - k * k);
      if (e.state === 'wait' && t >= T.wait) {
        e.phasing = false;
        this._turn(e, 'run');
      } else if (k >= 1) {
        this._garrison = 'lit';
        this._turn(e, 'away', false);
        Object.assign(this._event('torch', e.x, e.y, 'lit'), { bx: e.bx, by: e.by });
      }
    }
    if (h > 0) Object.assign(e, { vx: (e.x - x) / h, vy: (e.y - y) / h });
  },
  _douse(e) {
    if (e.state === 'away') return;
    this._garrison = 'doused';
    this._payMedals(e, TORCH.medals);
    Object.assign(this._event('torch', e.x, e.y, 'doused'), { bx: e.bx, by: e.by, vx: e.vx, vy: e.vy });
  },
  _muster(before, ...kept) {
    const doused = this._garrison === 'doused';
    this._garrison = null;
    if (!doused) return;
    let n = 0;
    for (const e of this.enemies) {
      if (e.id <= before || n++ % 3 !== 2 || kept.includes(e) || e.drop || e.rescue || e.recover) continue;
      e.dead = true;
      if (e.squad) this._squads.get(e.squad).total--;
    }
  },
};
