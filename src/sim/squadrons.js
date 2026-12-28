import { LOW_THREAT } from './threat.js';
import { COURSES, FAN, courseAt, fan } from './courses.js';

const SQUADS = {
  stoopL: [['stoop', 1, 6]],
  stoopR: [['stoop', -1, 6]],
  riseL: [['rise', 1, 6]],
  riseR: [['rise', -1, 6]],
  sweepL: [['sweep', 1, 6, 150]],
  sweepR: [['sweep', -1, 6, 190]],
  riseBoth: [['rise', 1, 5], ['rise', -1, 5]],
  pincerSweep: [['sweep', 1, 6, 140], ['sweep', -1, 6, 250]],
  skimL: [['skim', 1, 6]],
  skimR: [['skim', -1, 6]],
  hookL: [['hook', 1, 6]],
  hookR: [['hook', -1, 6]],
  shoeL: [['shoe', 1, 7]],
  shoeR: [['shoe', -1, 7]],
  braid: [['shoe', 1, 6], ['shoe', -1, 6]],
  scissor: [['scissor', 1, 6], ['scissor', -1, 6]],
  chase: [['chase', 1, 5], ['chase', -1, 5]],
  swoopL: [['swoop', 1, 6]],
  swoopR: [['swoop', -1, 6]],
  roundL: [['round', 1, 5]],
  roundR: [['round', -1, 5]],
  fold: [['fold', 1, 5], ['fold', -1, 5]],
  low: [['low', 1, 4], ['low', -1, 4]],
  split: [['split', 1, 5], ['split', -1, 5]],
  fanL: [['fan', 1, FAN]],
  fanR: [['fan', -1, FAN]],
};
const START = { rise: [72, 468, 1090], helix: [270, 270, -50], sweep: [-40, 580, 170] };
for (const [name, { x, y }] of Object.entries(COURSES)) START[name] = [x, 540 - x, y];
START.fan = START.fan0;
const EYEWALL = {
  hp: 620,
  flights: [['gyreDown', 0, 1.45], ['gyreOver', 0.8, 1.5], ['gyreUp', 1, 3.2], ['gyreDown', 2.1, 1.45], ['gyreOver', 2.7, 1.5]],
  berths: [[0, 0], [40, -46], [34, 50], [74, 98]],
  again: 0.8,
};
const HELIX = { hp: 190, time: 5.4, depth: 500, reach: 128 };
const SECOND_BURST_THREAT = 0.65;
const SIDE_LEAD = 0.45, LOW_SIDE = 420, LOW_LEAD = 0.9, DEEP = 1000, BACK = 1.2;
const AIM = 0.35, IDLE = 999;
const PATH_OUT = [0, 0, 0, 0];
const AHEAD_OUT = [0, 0, 0, 0];
const AHEAD_POS = { x: 0, y: 0 };

export const squadrons = {
  _spawnSquads(pattern, lead) {
    if (!SQUADS[pattern]) return false;
    const craft = SQUADS[pattern].flatMap(([path, side, count, y0]) => this._spawnSquadron(path, side, count, { y0 }));
    const [path, , count] = SQUADS[pattern][0];
    this._tagDrop(craft[COURSES[path] ? count - 1 : 2], lead);
    return true;
  },
  _spawnHelix() {
    for (const side of [-1, 1])
      this._spawnSquadron('helix', side, 7, { plain: true, rescue: false, hp: HELIX.hp }).forEach((e, i) => {
        if (i % 3) e.fired = 3;
      });
  },
  _spawnEyewall() {
    const { flights, berths } = EYEWALL, hp = EYEWALL.hp * this._mettle(37), squad = this._newSquad(true);
    flights.forEach(([path, delay, passAt], n) => {
      const { x, y } = COURSES[path];
      berths.forEach((berth, i) =>
        Object.assign(this._enemy('interceptor', x, y, { path, squad, hp, delay }), { berth, sway: n * 1.7 + i * 1.9, passAt: i % 2 ? Infinity : passAt + i * 0.1 }),
      );
    });
    for (const right of [0, 98]) this._tell(COURSES.gyreUp.x + right, 874, 0, -1, 1.2);
    this._tell(26, COURSES.gyreOver.y, 1, 0, 1);
    this.events.push({ type: 'squadronEnter', x: 270, y: 0, value: flights.length * berths.length, path: 'gyre', side: 1 });
  },
  _spawnSquadron(path, side, count = 6, o = {}) {
    const squad = o.bonus === false ? 0 : this._newSquad(o.plain), stagger = o.stagger ?? (path === 'rise' ? 0.17 : 0.2);
    const [left, right, top] = START[path], x0 = o.x0 ?? (side > 0 ? left : right), y0 = o.y0 ?? top;
    const beside = x0 < 0 || x0 > 540, low = y0 > 900;
    const craft = [], late = (beside && y0 > LOW_SIDE) || (low && y0 < DEEP) ? LOW_LEAD : beside || low ? SIDE_LEAD : 0, back = COURSES[path]?.back;
    if (low) this._tell(this._clamp(x0, 20, 520), 874, 0, -1, 1);
    else if (beside && y0 > 0) this._tell(side > 0 ? 26 : 514, y0, side, 0, late + 0.45);
    const again = back && this._tell(side > 0 ? back[0] : 540 - back[0], 874, 0, -1, BACK, 0, back[1] - BACK);
    for (let i = 0; i < count; i++)
      craft.push(
        this._enemy('interceptor', x0, y0, {
          path: path === 'fan' ? fan(i) : path,
          side,
          squad,
          delay: late + i * stagger,
          speed: path === 'rise' ? 330 : path === 'sweep' ? 320 : 300,
          rescue: i === 0 && o.rescue !== false,
          hp: o.hp,
        }),
      );
    if (again) again.crew = craft.map(e => e.id);
    this.events.push({ type: 'squadronEnter', x: this._clamp(x0, 0, 540), y: this._clamp(y0, 0, 900), value: count, path, side });
    return craft;
  },
  _rigInterceptor(e, x, y, o) {
    Object.assign(e, {
      path: o.path || 'stoop',
      side: o.side || 1,
      x0: x,
      y0: y,
      speed: o.speed || 300,
      hidden: true,
      fireAt: IDLE,
      fired: 0,
      burstLeft: 0,
    });
  },
  _updateInterceptor(e, h, p) {
    const out = this._interceptorPath(e, e.age, PATH_OUT);
    const x = out[0], y = out[1], vx = out[2], vy = out[3];
    e.x = x;
    e.y = y;
    e.vx = vx;
    e.vy = vy;
    e.angle = Math.atan2(-vx, vy);
    e.hidden = e.age < 0 || y > 905 || x < -20 || x > 560;
    if (e.age < 0) return;
    if (e.fired === 0 && this.threat < LOW_THREAT) e.fired = 1;
    const early = this.threat >= SECOND_BURST_THREAT;
    if (e.fireAt === IDLE && this._interceptorReady(e, early, p)) e.fireAt = e.age + AIM;
    const due = e.age >= e.fireAt;
    if (due) e.fireAt = IDLE;
    if (due && !e.hidden && y < p.y - 120 && this._mayFire(e, p)) {
      e.fired++;
      e.wide = e.fired === 1 && early;
      const rounds = 1 + Math.round(3 * this._volley());
      this._load(e, e.wide ? Math.min(3, rounds) : rounds);
      e.extraAt = e.fired === 2 && early ? e.age + 0.85 : 0;
    }
    this._runBurst(e, h, 0.075, () => {
      const round = e.burstLeft === 1 ? this._voidVolley() : 'red';
      this._spread(e.x, e.y + 10, p.x, p.y, e.wide ? 3 : 1, 0.07, this._vel(280), round, 4.4);
    });
  },
  _interceptorAhead(e) {
    const age = e.age + AIM;
    const out = this._interceptorPath(e, age, AHEAD_OUT);
    return { x: out[0], y: out[1], vy: out[3], age };
  },
  _interceptorReady(e, early, p) {
    if (e.fired > 2) return false;
    const age = e.age + AIM;
    const out = this._interceptorPath(e, age, AHEAD_OUT);
    const x = out[0], y = out[1], vy = out[3], first = e.fired === 0;
    AHEAD_POS.x = x;
    AHEAD_POS.y = y;
    if (y >= p.y - 120 || !this._mayFire(AHEAD_POS, p)) return false;
    if (e.berth) return e.fired < 2 && age >= e.passAt + e.fired * EYEWALL.again;
    if (e.fired === 2) return e.extraAt > 0 && age >= e.extraAt;
    if (e.path === 'rise') return first ? y < p.y - 170 && y < 600 : y < 260;
    if (COURSES[e.path]) return x > 20 && x < 520 && y > 30 && age > (first ? 0.5 : 2);
    if (e.path === 'helix') return first ? y > 120 : vy < 0 && y < 340;
    if (!first) return e.side > 0 ? x > 330 : x < 210;
    return early ? x > 0 && x < 540 : x > 40 && x < 500;
  },
  _flightPath({ path, berth: [back, right], sway }, t, out) {
    const [x, y, vx, vy] = courseAt(COURSES[path], 1, t), speed = Math.hypot(vx, vy), ux = vx / speed, uy = vy / speed;
    const gust = 9 * Math.sin(1.7 * t + sway * 0.2), drift = right + 6 * Math.sin(2.6 * t + sway), lag = back + 5 * Math.cos(2.1 * t + sway);
    const rx = x - ux * lag - uy * drift + gust, ry = y - uy * lag + ux * drift;
    if (out) {
      out[0] = rx; out[1] = ry; out[2] = vx; out[3] = vy;
      return out;
    }
    return [rx, ry, vx, vy];
  },
  _interceptorPath(e, age = e.age, out = null) {
    const t = Math.max(0, age), s = e.side, v = e.speed;
    if (e.berth) return this._flightPath(e, t, out);
    let rx, ry, rvx, rvy;
    if (COURSES[e.path]) {
      const [left, right, top] = START[e.path], [x, y, vx, vy] = courseAt(COURSES[e.path], s, t);
      rx = x + e.x0 - (s > 0 ? left : right); ry = y + e.y0 - top; rvx = vx; rvy = vy;
    } else if (e.path === 'rise') {
      const drift = (150 * (1 - Math.cos(Math.min(Math.PI, t * 0.9)))) / 2;
      rx = e.x0 + s * drift; ry = e.y0 - v * t; rvx = s * 150 * 0.45 * Math.sin(Math.min(Math.PI, t * 0.9)); rvy = -v;
    } else if (e.path === 'helix') {
      const w = Math.PI / HELIX.time, r = 2.3;
      rx = e.x0 + s * HELIX.reach * Math.cos(r * t);
      ry = e.y0 + HELIX.depth * Math.sin(w * t);
      rvx = -s * HELIX.reach * r * Math.sin(r * t);
      rvy = HELIX.depth * w * Math.cos(w * t);
    } else if (e.turnX !== undefined) {
      const tt = ((e.turnX - e.x0) * s) / v;
      if (t > tt) {
        const ut = this._clamp(((e.turnX - e.x0) * s) / 620, 0, 1), yt = e.y0 + 150 * Math.sin(Math.PI * ut), R = 46,
          phi = ((t - tt) * v) / R;
        if (phi < Math.PI) {
          rx = e.turnX + s * R * Math.sin(phi); ry = yt + R * (1 - Math.cos(phi)); rvx = s * v * Math.cos(phi); rvy = v * Math.sin(phi);
        } else {
          rx = e.turnX - s * v * (t - tt - (Math.PI * R) / v); ry = yt + 2 * R; rvx = -s * v; rvy = 0;
        }
      } else {
        const x = e.x0 + s * v * t, u = this._clamp(((x - e.x0) * s) / 620, 0, 1);
        rx = x; ry = e.y0 + 150 * Math.sin(Math.PI * u); rvx = s * v; rvy = (150 * Math.PI * Math.cos(Math.PI * u) * v) / 620;
      }
    } else {
      const x = e.x0 + s * v * t, u = this._clamp(((x - e.x0) * s) / 620, 0, 1);
      rx = x; ry = e.y0 + 150 * Math.sin(Math.PI * u); rvx = s * v; rvy = (150 * Math.PI * Math.cos(Math.PI * u) * v) / 620;
    }
    if (out) {
      out[0] = rx; out[1] = ry; out[2] = rvx; out[3] = rvy;
      return out;
    }
    return [rx, ry, rvx, rvy];
  },
};
