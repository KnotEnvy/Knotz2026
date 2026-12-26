import { ELITE_THREAT } from './threat.js';

export const PATH_HZ = 120,
  PATH_SIZE = 360;
export const ECHO_OFFSET = 410;
const ECHO_DELAY = 2.5, ECHO_LIFE = 6.5, ECHO_ENTER = 0.8, ECHO_FIRE = 1.6;
const ECHO_RAIL_WARN = 0.75, ECHO_RAIL_ON = 0.2, ECHO_RAIL_REST = 1.7;

export const echoes = {
  _recordPath() {
    const P = this.path, p = this.player;
    P.x[P.head] = p.x;
    P.y[P.head] = p.y;
    P.head = (P.head + 1) % P.size;
    if (P.count < P.size) P.count++;
  },
  _pathIndex(back) {
    const P = this.path;
    if (!P.count) return -1;
    return (((P.head - 1 - Math.min(back, P.count - 1)) % P.size) + P.size) % P.size;
  },
  _spawnEchoes(specs, lead = null, rescue = false, stagger = 0.25, o = {}) {
    const squad = o.bonus === false ? 0 : this._newSquad(), style = this.player.weaponType, ship = this.player.shipId, out = [];
    specs.forEach(([mirror, ox, oy, lag], i) => {
      const [tx] = this._echoTarget({ mirror, ox, oy, lag });
      const e = this._enemy('echo', o.x0 ?? tx, o.y0 ?? -30, {
        style,
        ship,
        mirror,
        ox,
        oy,
        lag,
        squad,
        delay: i * stagger,
        hp: o.hp,
        fireAt: ECHO_ENTER + 0.1 + i * (o.every ? 0.3 : 0.15),
        fireRate: o.every,
        rescue: rescue && i === 0,
      });
      if (i === 0) this._tagDrop(e, lead);
      out.push(e);
    });
    this._event('echoSpawn', out[0].x, out[0].y, style).count = out.length;
    return out;
  },
  _rigEcho(e, x, y, o) {
    Object.assign(e, {
      style: o.style || this.player.weaponType,
      ship: o.ship || this.player.shipId,
      mirror: o.mirror ?? -1,
      ox: o.ox || 0,
      oy: o.oy ?? ECHO_OFFSET,
      lag: o.lag ?? ECHO_DELAY,
      trail: -1,
      leaveAt: o.leaveAt ?? ECHO_LIFE,
      x0: x,
      y0: y,
      hidden: true,
      phasing: true,
      fireAt: o.fireAt ?? ECHO_ENTER + 0.1,
      fireRate: o.fireRate ?? ECHO_FIRE,
    });
  },
  _echoTarget(e) {
    const p = this.player, i = this._pathIndex(Math.round((e.lag ?? ECHO_DELAY) * PATH_HZ));
    const px = i < 0 ? p.x : this.path.x[i], py = i < 0 ? p.y : this.path.y[i];
    return [this._clamp(270 + e.mirror * (px - 270) + e.ox, 36, 504), Math.max(70, py - e.oy), i];
  },
  _updateEcho(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const ox = e.x, oy = e.y;
    if (e.age < e.leaveAt) {
      const [tx, ty, i] = this._echoTarget(e);
      e.trail = i;
      const k = Math.min(1, e.age / ECHO_ENTER), ease = 1 - (1 - k) ** 3;
      e.x = e.x0 + (tx - e.x0) * ease;
      e.y = e.y0 + (ty - e.y0) * ease;
      e.phasing = k < 1;
    } else {
      e.y -= 340 * h;
      e.trail = -1;
    }
    e.vx = (e.x - ox) / h;
    e.vy = (e.y - oy) / h;
    if (Math.hypot(e.vx, e.vy) > 8) e.angle = Math.atan2(-e.vx, e.vy);
    if (e.age < e.leaveAt && e.age >= e.fireAt && e.y < p.y - 140 && this._mayFire(e, p)) {
      this._echoFire(e, p);
      if (!this.boss && this.threat >= ELITE_THREAT && !e.volley) {
        e.volley = 1;
        e.fireAt = e.age + 0.22;
      } else {
        e.volley = 0;
        e.fireAt = e.age + e.fireRate * this._pace() * (this.boss && e.style === 'pierce' ? ECHO_RAIL_REST : 1);
      }
    }
  },
  _echoFire(e, p) {
    const speed = this._vel(240), [tx, ty] = this._leadPlayer(e, speed);
    if (e.style === 'spread') {
      const n = this.threat > 0.7 && !this.boss ? 5 : 3, a = Math.atan2(ty - e.y - 12, tx - e.x);
      for (let i = 0; i < n; i++) {
        const b = this._bullet(e.x, e.y + 12, a + (i - (n - 1) / 2) * 0.13, speed, 'mirror', 4.4);
        if (b) b.fragile = true;
      }
    } else if (e.style === 'missile') this._mirrorMissile(e.x, e.y + 12, Math.atan2(ty - e.y, tx - e.x), this._vel(160), 1.6);
    else this._mirrorRail(this._clamp(p.x + (p.vx || 0) * ECHO_RAIL_WARN * 0.6, 24, 516), e.y + 14, ECHO_RAIL_WARN, ECHO_RAIL_ON, e.id);
    this._eventCoalesced('echoFire', e.x, e.y, e.style);
  },
};
