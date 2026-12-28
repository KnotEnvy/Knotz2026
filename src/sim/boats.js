import { GROUND, SCROLL_RATE } from './constants.js';
import { SMALL_SHOTS } from './projectiles.js';

export const ANGLER = { seen: 44, wake: 170, near: 190, scramble: 0.45, run: 0.75, veer: 0.5, speed: 330, steer: 1.9, turn: 6, low: 800, apart: 190, ahead: 260, rounds: 3, gap: 0.16, shot: 196, past: 200 };
ANGLER.reach = (ANGLER.speed / ANGLER.steer) * (1 - Math.cos(ANGLER.veer)) + (2 * ANGLER.speed) / ANGLER.turn;
export const FIREBOAT = { speed: 80, seen: 30, swing: 0.4, tank: 3, sip: 1.4, rise: 0.18, gasp: 0.42, rest: 1.7, low: 440, aim: 0.65, rounds: 3, gap: 0.16, shot: 200, turn: 1.1, wide: 150, chain: 1.5 };
const ARCH = { top: 38, root: 16, reach: 92, lean: 68, drop: 72, over: 10, under: 14 };
const PERISCOPE = { hull: 2600, par: 37, from: 960, run: 300, ease: 3, near: 14, sway: 120, off: [125, 155, 95, 185, 65, 215, 245, 275, 305, 335, 365], berth: 44, abreast: 90, rows: [290, 220, 330], rank: 70, clear: 230, under: 1.3, patience: 3, drift: 44, breach: 0.5, open: 0.22,
  lie: 1.7, tubes: [0.15, 0.85], beat: 0.5, dive: 0.72, shut: 0.3, dives: 3, sound: 1.3, astern: 66, splay: 1.3, launch: 72, deep: 0.9, chain: 1 };
export const BOATS = {
  angler: { update: '_updateAngler' },
  fireboat: { update: '_updateFireboat' },
  periscope: { update: '_updatePeriscope', hurt: '_rattle' },
};
export const BOAT_SPECS = {
  angler: [150, 17, GROUND, 1300], fireboat: [640, 21, FIREBOAT.speed, 3000], periscope: [PERISCOPE.hull, 18, PERISCOPE.drift, 3200],
};

export const boats = {
  _moorAnglers(n) {
    return this._berths(n, GROUND).xs.map((x, i) =>
      this._enter('angler', x, -44 - i * ANGLER.apart, { state: 'moored', afloat: true, phasing: true }),
    );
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
      this._tell(e.x + e.side * A.reach, 874, 0, -1, (A.low - e.y) / A.speed + Math.PI / A.turn).crew = [e.id];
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
  _callFireboat(x = this._berths(1, FIREBOAT.speed).xs[0], y = -60) {
    return this._enter('fireboat', x, y, { state: 'steam', lean: 0, tank: FIREBOAT.tank, afloat: true, phasing: true });
  },
  _updateFireboat(e, h, p) {
    const F = FIREBOAT, t = e.age - e.since, running = e.state === 'swing' || e.state === 'hose';
    e.y += e.vy * h;
    if (running) e.lean += this._clamp(this._clamp((p.x - e.x) / F.wide, -1, 1) - e.lean, -F.turn * h, F.turn * h);
    if (e.state === 'steam') {
      if (e.y >= F.seen) this._turn(e, 'swing');
    } else if (e.state === 'swing') {
      if (t < F.swing) return;
      e.phasing = false;
      this._turn(e, 'hose');
    } else if (e.state === 'hose') {
      this._drown(e, 0, Math.min(1, t / F.rise));
      if (t < e.tank) return;
      e.tank = F.sip;
      e.fireAt = e.age + F.aim;
      this._turn(e, 'dry');
    } else {
      if (t < F.gasp) this._drown(e, t / F.gasp, 1);
      if (e.age >= e.fireAt) {
        if (this._mayFire(e, p)) this._load(e, F.rounds);
        e.fireAt = Infinity;
      }
      this._runBurst(e, h, F.gap, () => this._aimed(e.x, e.y - 10, p.x, p.y, F.shot, 'amber', 4.5));
      if (t >= F.rest && e.y < F.low) this._turn(e, 'swing');
    }
  },
  _drown(e, from, to) {
    const A = ARCH;
    for (const shot of this.shots) {
      if (shot.dead || !SMALL_SHOTS.has(shot.kind) || shot.style === 'rail') continue;
      const dx = shot.x - e.x, reach = A.reach + Math.sign(dx) * e.lean * A.lean, out = Math.max(0, (Math.abs(dx) - A.root) / Math.max(10, reach - A.root));
      const water = e.y + A.top + A.drop * out * out;
      if (out < from || out > to || shot.y < water - A.over || shot.y > water + A.under) continue;
      shot.dead = true;
      this.stats.shotsHit++;
      this._comboClock = Math.max(this._comboClock, FIREBOAT.chain);
      this._event('fireboat', shot.x, shot.y, 'hiss');
    }
  },
  _hunt(n) {
    const P = PERISCOPE, p = this.player, way = p.x < 270 ? 1 : -1, hp = P.hull * this._mettle(P.par);
    return Array.from({ length: n }, (_, i) => {
      const e = this._enter('periscope', 270, P.from, { side: i % 2 ? -way : way, hp, maxHp: hp, state: 'stalk', dives: 0, loosed: 0, struck: false, afloat: true, phasing: true }, i * 1.7);
      return Object.assign(e, { x: this._beside(e), rank: i });
    });
  },
  _beside(e) {
    const P = PERISCOPE, px = this.player.x, at = (this.scroll * 60) / SCROLL_RATE(this.stage) + 450 - e.y / 2, [left, right] = this._channel(at - 40, at + 220);
    const low = Math.max(60, left * 2 + 30), high = Math.min(480, right * 2 - 30), mate = this._mate(e), ship = this.enemies.find(o => o.type === 'hull' && !o.dead);
    const free = x => (!ship || Math.abs(x - ship.x) >= ship.w + P.berth) && (!mate || Math.abs(x - mate.x) >= P.abreast || (!e.rank && mate.phasing));
    const clear = x => x >= low && x <= high && free(x);
    e.hemmed = !free(e.x);
    for (const side of [e.side, -e.side])
      for (const off of P.off)
        if (clear(px + side * off)) {
          e.side = side;
          return px + side * off;
        }
    return this._clamp(px + e.side * P.off[0], low, high);
  },
  _mate(e) {
    return this.enemies.find(o => o !== e && o.type === 'periscope' && !o.dead);
  },
  _updatePeriscope(e, h, p) {
    const P = PERISCOPE, t = e.age - e.since;
    if (e.age < 0) return;
    if (e.state !== 'leave') this._comboClock = Math.max(this._comboClock, P.chain);
    if (e.state === 'leave') {
      e.vy = Math.max(-P.run, e.vy - P.run * h);
      e.y += e.vy * h;
      if (t >= P.sound) e.dead = true;
    } else if (e.state === 'stalk') {
      const row = Math.max(110, Math.min(P.rows[e.dives] + e.rank * P.rank, p.y - P.clear)), x = this._beside(e);
      e.vx = this._clamp((x - e.x) * P.ease, -P.sway, P.sway);
      e.vy = this._clamp((row - e.y) * P.ease, -P.run, P.run);
      e.x += e.vx * h;
      e.y += e.vy * h;
      if (Math.abs(e.y - row) > P.near || t < P.under || (Math.abs(e.x - x) > P.near && t < P.patience)) return;
      if (e.hemmed) {
        if (t > P.patience * 2) this._turn(e, 'leave', false);
        return;
      }
      Object.assign(e, { vx: 0, vy: P.drift, loosed: 0, struck: false });
      this._turn(e, 'breach');
    } else {
      e.y += P.drift * h;
      if (e.state === 'breach') {
        e.phasing = t < P.open;
        if (t >= P.breach) this._turn(e, 'lie');
      } else if (e.state === 'dive') {
        e.phasing = t >= P.shut;
        if (t < P.dive) return;
        if (!this._mate(e)) e.side = -e.side;
        this._turn(e, ++e.dives < P.dives ? 'stalk' : 'leave', false);
      } else {
        const tubes = e.state === 'lie' ? P.tubes.length : 1;
        if (e.loosed < tubes && t >= P.tubes[e.loosed]) this._loose(e, p);
        e.fireAt = e.loosed < tubes ? e.since + P.tubes[e.loosed] : Infinity;
        if (e.state === 'lie' && e.struck) this._turn(e, 'beat');
        else if (t >= P[e.state]) this._turn(e, 'dive');
      }
    }
  },
  _loose(e, p) {
    const P = PERISCOPE;
    e.loosed++;
    if (!this._mayFire(e, p)) return;
    for (const side of [-1, 1])
      Object.assign(this._enemy('torpedoEnemy', e.x + side * 10, e.y + P.astern, { heading: Math.PI / 2 - side * P.splay, speed: P.launch }), { deep: P.deep, phasing: true });
    this._eventCoalesced('torpedoLaunch', e.x, e.y + P.astern, 'enemy');
  },
  _rattle(e, amount) {
    e.struck = true;
    return amount;
  },
};
