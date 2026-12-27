import { SCROLL_RATE } from './constants.js';
import { SMALL_SHOTS } from './projectiles.js';

const GROUND = 120;
const ANGLER = { seen: 44, wake: 170, near: 190, scramble: 0.45, run: 0.75, veer: 0.5, speed: 330, steer: 1.9, turn: 6, low: 800, apart: 190, ahead: 260, rounds: 3, gap: 0.16, shot: 196, past: 200 };
ANGLER.reach = (ANGLER.speed / ANGLER.steer) * (1 - Math.cos(ANGLER.veer)) + (2 * ANGLER.speed) / ANGLER.turn;
const TORCH = { top: -30, wait: 1.25, run: 1.5, high: 40, over: 14, climb: [215, -250], medals: 3 };
const HERMIT = { soft: 4, drift: 60, fall: 260, pull: 2.6, low: 600, first: 0.7, peek: 0.45, linger: 0.4, every: 2, start: 0.35, kick: 64, speed: 360, away: 460, shot: 230, medals: 4, shell: 400 };
const SHELLS = { tank: { hp: 20, rounds: 3, fan: 0.09 }, dish: { hp: 16, rounds: 4, fan: 0.15 }, panel: { hp: 12, rounds: 2, fan: 0.36 } };
const KINDS = Object.keys(SHELLS);
const PUFFER = { sink: 78, enter: 280, settle: 1.5, sway: 14, sigh: 34, clear: 14, shove: [150, 110], held: 0.4, most: 0.2, ease: 3, top: 164, side: 46, gulp: 0.26, calm: 0.9, empty: 1.5, strain: 0.9, reach: 120, blast: 2000 };
const GIRTHS = [22, 26, 32, 38, 44];
const LODGINGS = { 1: [[0, 190], [170, 110], [70, 280]], 2: [[-120, 150], [120, 185], [0, 70], [-215, 215], [215, 240]] };
const FIREBOAT = { speed: 80, seen: 30, swing: 0.4, tank: 3, sip: 1.4, rise: 0.18, gasp: 0.42, rest: 1.7, low: 440, aim: 0.65, rounds: 3, gap: 0.16, shot: 200, turn: 1.1, wide: 150, chain: 1.5, medals: 4 };
const ARCH = { top: 38, root: 16, reach: 92, lean: 68, drop: 72, over: 10, under: 14 };
const PERISCOPE = { hull: 2600, par: 37, from: 960, run: 300, ease: 3, near: 14, sway: 120, off: [125, 155, 95, 185, 65, 215, 245, 275, 305, 335, 365], berth: 44, abreast: 90, rows: [290, 220, 330], rank: 70, clear: 230, under: 1.3, patience: 3, drift: 44, breach: 0.5, open: 0.22,
  lie: 1.7, tubes: [0.15, 0.85], beat: 0.5, dive: 0.72, shut: 0.3, dives: 3, sound: 1.3, astern: 66, splay: 1.3, launch: 72, deep: 0.9, chain: 1, medals: 3 };
export const CAST = {
  angler: { update: '_updateAngler' },
  torch: { update: '_updateTorch', fall: '_douse' },
  hermit: { update: '_updateHermit', hurt: '_crack', fall: '_evict' },
  puffer: { update: '_updatePuffer', hurt: '_feed', fall: '_pop' },
  fireboat: { update: '_updateFireboat', fall: '_sinkFireboat' },
  periscope: { update: '_updatePeriscope', hurt: '_rattle', fall: '_sinkPeriscope' },
};
export const CAST_SPECS = {
  angler: [150, 17, GROUND, 1300], torch: [200, 14, GROUND, 500], hermit: [55, 20, 0, 3000], puffer: [800, GIRTHS[0], 0, 1500],
  fireboat: [950, 21, FIREBOAT.speed, 2000], periscope: [PERISCOPE.hull, 18, PERISCOPE.drift, 3200],
};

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
  _lodge(n) {
    const H = HERMIT, p = this.player, mid = n > 1 ? 270 : this._clamp(p.x + (p.x < 270 ? 130 : -130), 90, 450), way = mid < 270 ? 1 : -1, first = this._id;
    const husks = LODGINGS[n].map(([dx, rest], i) => ({ x: this._clamp(mid + way * dx, 44, 496), rest, shell: KINDS[(first + i) % KINDS.length], at: this.stageTime, fall: H.fall }));
    return husks.splice(0, n).map((husk, i) => {
      const e = this._enemy('hermit', husk.x, husk.rest - H.fall, { fireAt: Infinity });
      return this._house(Object.assign(e, { husks, bare: true, state: 'tucked', since: 0, wait: H.first + i * 0.6 }), husk);
    })[0];
  },
  _house(e, { shell, rest, hp }) {
    const full = SHELLS[shell].hp * CAST_SPECS.hermit[0] * this._actTwoScale('hermit');
    return Object.assign(e, { shell, rest, hp: hp ?? full, maxHp: full });
  },
  _unhouse(e) {
    const hp = HERMIT.soft * CAST_SPECS.hermit[0] * this._actTwoScale('hermit');
    return Object.assign(e, { shell: null, hp, maxHp: hp });
  },
  _huskAt(husk) {
    const t = this.stageTime - husk.at;
    return husk.rest + HERMIT.drift * t - husk.fall * Math.exp(-HERMIT.pull * t);
  },
  _updateHermit(e, h, p) {
    const H = HERMIT, t = e.age - e.since, x = e.x, y = e.y;
    if (e.shell) {
      e.rest += H.drift * h;
      e.y += (e.rest - e.y) * Math.min(1, H.pull * h) + H.drift * h;
      if (e.state === 'tucked') {
        if (t >= e.wait || e.y > H.low) this._turn(e, 'peek');
      } else if (e.state === 'linger') {
        if (t >= H.linger) this._turn(e, 'tucked', false);
      } else if (t >= H.peek) {
        if (e.y > H.low) {
          e.husks.push({ x: e.x, rest: e.y, shell: e.shell, hp: e.hp, holed: e.hp < e.maxHp / 2, at: this.stageTime, fall: 0 });
          this._bolt(this._unhouse(e));
        } else {
          const { rounds, fan } = SHELLS[e.shell];
          if (e.y < p.y - 120 && this._mayFire(e, p))
            this._spread(e.x, e.y + 20, p.x, p.y, Math.max(1, Math.round(rounds * (0.4 + 0.6 * this._volley()))), fan, this._vel(H.shot), this._voidVolley(), 4.4);
          e.wait = H.every;
          this._turn(e, 'linger', false);
        }
      }
    } else if (e.state === 'start') {
      e.x += ((e.side * H.kick * 2 * Math.max(0, 1 - t / H.start)) / H.start) * h;
      if (t >= H.start) this._bolt(e);
    } else if (e.to) {
      const dx = e.to.x - e.x, dy = this._huskAt(e.to) - e.y, far = Math.hypot(dx, dy), step = H.speed * h;
      if (far <= step) {
        this._house(Object.assign(e, { x: e.to.x, y: e.y + dy, wait: H.first }), { ...e.to, rest: e.y + dy });
        e.to = null;
        this._turn(e, 'tucked', false);
        this._event('hermit', e.x, e.y, 'home');
      } else {
        e.x += (dx / far) * step;
        e.y += (dy / far) * step;
      }
    } else {
      e.x += e.side * H.away * h;
      e.y -= H.away * 0.4 * h;
      if (e.x < -24 || e.x > 564) {
        e.dead = true;
        this._evict(e, 0);
      }
    }
    if (h > 0) Object.assign(e, { vx: (e.x - x) / h, vy: (e.y - y) / h });
  },
  _bolt(e) {
    const free = e.husks.filter(o => this._huskAt(o) > 30 && this._huskAt(o) < HERMIT.low - 90);
    const to = free.reduce((best, o) => (!best || Math.hypot(o.x - e.x, this._huskAt(o) - e.y) < Math.hypot(best.x - e.x, this._huskAt(best) - e.y) ? o : best), null);
    if (to) e.husks.splice(e.husks.indexOf(to), 1);
    Object.assign(e, { phasing: false, to, side: e.x < 270 ? -1 : 1 });
    this._turn(e, to ? 'run' : 'flee', false);
  },
  _crack(e, amount) {
    if (!e.shell) return e.state === 'start' ? 0 : amount;
    if (e.hp > amount) return amount;
    const side = Math.sign(e.x - this.player.x) || 1, clear = e.x + side * (HERMIT.kick + 30);
    this._event('hermit', e.x, e.y, 'start').shell = e.shell;
    this._growChain(0.13);
    this._awardScore(Math.round(HERMIT.shell * this.combo));
    Object.assign(this._unhouse(e), { phasing: true, state: 'start', since: e.age, side: clear < 0 || clear > 540 ? -side : side });
    return 0;
  },
  _evict(e, medals = HERMIT.medals) {
    this._payMedals(e, medals);
    if (this.enemies.some(o => o !== e && !o.dead && o.husks === e.husks)) return;
    const left = [...e.husks, ...(e.to ? [e.to] : [])];
    if (left.length) this._event('hermit', e.x, e.y, 'adrift').husks = left.map(o => ({ x: o.x, y: this._huskAt(o), shell: o.shell, holed: !!o.holed }));
  },
  _loosePuffers(lanes) {
    const p = this.player, xs = lanes ?? [this._clamp(p.x + (p.x < 270 ? 130 : -130), 110, 430)];
    return xs.map((x, i) => Object.assign(this._enemy('puffer', x, -50 - i * 46, { fireAt: Infinity }), { state: 'calm', since: 0, size: 0, grown: -1, shove: [0, 0], bare: true }));
  },
  _swollen(e) {
    return e.state === 'strain' ? 4 : Math.min(3, Math.floor((1 - e.hp / e.maxHp) * 4));
  },
  _updatePuffer(e, h, p) {
    const P = PUFFER, t = e.age - e.since, x = e.x, y = e.y, strained = e.state === 'strain';
    if (strained && t >= P.strain) {
      this._killEnemy(e);
      return;
    }
    if (e.state === 'fed' && t >= P.calm) this._turn(e, 'sigh');
    else if (e.state === 'sigh') {
      e.hp = Math.min(e.maxHp, e.hp + (e.maxHp / P.empty) * h);
      if (e.hp >= e.maxHp) this._turn(e, 'calm', false);
    }
    const rise = y < P.top ? P.sink + P.enter * Math.exp(-P.settle * e.age) : strained ? (e.y < p.y ? -P.clear : P.clear) : e.state === 'sigh' ? -P.sigh : (P.sink * e.hp) / e.maxHp + P.enter * Math.exp(-P.settle * e.age);
    e.shove = e.shove.map(v => v * Math.exp(-P.ease * h));
    e.x = this._clamp(e.x + (e.shove[0] + (strained ? 0 : P.sway * Math.cos(e.age * 1.3 + e.seed * 6))) * h, P.side, 540 - P.side);
    e.y += (rise + e.shove[1]) * h;
    if (y >= P.top) e.y = Math.max(P.top, e.y);
    e.size = this._swollen(e);
    e.r = GIRTHS[e.size];
    if (h > 0) Object.assign(e, { vx: (e.x - x) / h, vy: (e.y - y) / h });
  },
  _feed(e, amount) {
    const P = PUFFER, p = this.player, k = Math.min(P.most, amount / e.maxHp) * (e.state === 'strain' ? P.held : 1);
    e.shove[0] += P.shove[0] * k * this._clamp((e.x - p.x) / e.r, -1, 1);
    if (e.y > P.top) e.shove[1] += P.shove[1] * k * (e.y < p.y ? -1 : 1);
    if (e.state === 'strain') return 0;
    if (e.hp <= amount && e.age - e.grown >= P.gulp) {
      e.hp = 1;
      this._turn(e, 'strain');
      return 0;
    }
    this._turn(e, 'fed', false);
    if (e.age - e.grown < P.gulp) return 0;
    if (Math.floor((1 - (e.hp - amount) / e.maxHp) * 4) > e.size) {
      e.grown = e.age;
      this._event('puffer', e.x, e.y, 'swell').size = e.size + 1;
    }
    return amount;
  },
  _pop(e) {
    const P = PUFFER, p = this.player, near = (o, r = 0) => Math.hypot(o.x - e.x, o.y - e.y) < P.reach + r;
    this._event('puffer', e.x, e.y, 'burst');
    this._turnToMedals(b => near(b));
    for (const o of this.enemies) {
      if (o === e || o.dead || o.hidden || o.phasing || o.type === 'boss' || !near(o, o.r / 2)) continue;
      this._damageEnemy(o, P.blast);
      o.flash = 1;
      if (o.hp <= 0) this._killEnemy(o);
    }
    if (p.roll <= 0 && near(p)) this._hurtPlayer(e.x, e.y);
  },
  _callFireboat(x = this._berths(1, FIREBOAT.speed).xs[0], y = -60) {
    return Object.assign(this._enemy('fireboat', x, y, { fireAt: Infinity }), { state: 'steam', since: 0, lean: 0, tank: FIREBOAT.tank, afloat: true, phasing: true, bare: true });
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
  _sinkFireboat(e) {
    this._payMedals(e, FIREBOAT.medals);
  },
  _hunt(n) {
    const P = PERISCOPE, p = this.player, way = p.x < 270 ? 1 : -1, hp = P.hull * this._mettle(P.par);
    return Array.from({ length: n }, (_, i) => {
      const e = Object.assign(this._enemy('periscope', 270, P.from, { fireAt: Infinity, delay: i * 1.7 }), { side: i % 2 ? -way : way });
      return Object.assign(e, { x: this._beside(e), hp, maxHp: hp, state: 'stalk', since: 0, rank: i, dives: 0, loosed: 0, struck: false, afloat: true, phasing: true, bare: true });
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
  _sinkPeriscope(e) {
    this._payMedals(e, PERISCOPE.medals);
  },
};
