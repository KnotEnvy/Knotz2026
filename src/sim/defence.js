import { ORBITAL_COOL, GHOST_REST } from './arsenal.js';
import { CHAIN_TIME } from './kills.js';

const REFLECTOR_RADIUS = 44, REFLECT_COST = 0.06;
const WAKE_REACH = 46, TURNED_DAMAGE = 14;
const GRAZE_REACH = 24, GRAZE_WAKE = 0.045, GRAZE_WAKE_CLOSE = 0.05, GRAZE_POINTS = 25, GRAZE_DARING = 3;
const FLAK_SCREEN_TIME = 0.3;
const TORPEDO_BOW = 12, TORPEDO_FILL = 3, BOW_WAKE = 0.005;
const SHARD_CELL = 24, SMASHING = 2;

export const defence = {
  _meetBullets() {
    const p = this.player, tally = { reflected: 0, eaten: 0 };
    for (const b of this.bullets) {
      if (b.dead) continue;
      const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy;
      if (p.roll > 0 && p.rollCharged && d2 < (WAKE_REACH + b.r) ** 2) {
        this._convert(b);
        continue;
      }
      if (b.kind !== 'void' && this._ward(b, d2, tally)) continue;
      const reach = p.r + b.r * 0.68;
      if (d2 < reach * reach && p.invuln <= 0) {
        b.dead = true;
        this._reportWards(tally);
        this._hurtPlayer(b.x, b.y);
        if (this.mode === 'gameover') return;
      } else if (!b.grazed && d2 < (p.r + b.r + GRAZE_REACH) ** 2) this._brush(b, 1 - Math.max(0, Math.sqrt(d2) - reach) / GRAZE_REACH);
    }
    this._reportWards(tally);
  },
  _convert(b) {
    const p = this.player, points = Math.round(180 * this.combo), before = p.wake;
    b.dead = true;
    this._awardScore(points);
    p.wake = Math.min(1, p.wake + 0.025);
    this._returnFire(b, TURNED_DAMAGE + p.level * 0.5);
    this.wakeConversions++;
    this.stats.conversions++;
    const event = this.events.find(o => o.type === 'wakeConvert');
    if (event) {
      event.value++;
      event.points += points;
      event.resource += p.wake - before;
    } else this.events.push({ type: 'wakeConvert', x: b.x, y: b.y, value: 1, points, resource: p.wake - before });
  },
  _ward(b, d2, tally) {
    const p = this.player;
    if (p.reflector > 0 && d2 < REFLECTOR_RADIUS * REFLECTOR_RADIUS) {
      b.dead = true;
      p.reflector = Math.max(0, p.reflector - REFLECT_COST);
      this._returnFire(b, 12 + p.level * 0.5);
      tally.reflected++;
      return true;
    }
    for (const o of p.orbitals) {
      if (o.cool > 0) continue;
      const ox = b.x - o.x, oy = b.y - o.y;
      if (ox * ox + oy * oy >= (9 + b.r) ** 2) continue;
      o.cool = ORBITAL_COOL;
      b.dead = true;
      tally.eaten++;
      this.stats.orbitalEats++;
      return true;
    }
    return false;
  },
  _ghostsTake(bar) {
    const p = this.player, ready = p.orbitals.filter(o => o.cool <= 0);
    if (!ready.length) return false;
    for (const o of ready) o.cool = GHOST_REST * this._orbitalHaste();
    bar.state = 'off';
    this.stats.orbitalEats++;
    this._event('orbitalEat', p.x, p.y, ready.length);
    return true;
  },
  _reportWards(tally) {
    const p = this.player, { reflected, eaten } = tally;
    if (reflected) {
      this.stats.reflected += reflected;
      this._event('reflect', p.x, p.y, reflected);
    }
    if (eaten) this._event('orbitalEat', p.x, p.y, eaten);
    if (reflected && p.reflector <= 0) this._event('reflectorDown', p.x, p.y, 0);
    tally.reflected = tally.eaten = 0;
  },
  _brush(b, near) {
    const p = this.player;
    b.grazed = true;
    this.graze++;
    this.stats.grazes++;
    this._awardScore(Math.ceil(GRAZE_POINTS * (1 + GRAZE_DARING * Math.max(0, near)) * this.combo));
    this.combo = Math.min(8, this.combo + 0.025 + 0.05 * Math.max(0, near));
    this._comboClock = CHAIN_TIME;
    this._chargeWake(GRAZE_WAKE + GRAZE_WAKE_CLOSE * Math.max(0, near));
    this._event('brush', b.x, b.y, near);
    if (this.graze % 8 === 0) this._event('graze', p.x, p.y, this.graze);
  },
  _chargeWake(amount) {
    const p = this.player, before = p.wake;
    p.wake = Math.min(1, before + amount);
    if (before < 0.5 && p.wake >= 0.5) this._event('wakeReady', p.x, p.y, p.wake);
  },
  _returnFire(b, damage) {
    let target = null, best = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.hidden || !this._inSight(e)) continue;
      const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2;
      if (d < best) {
        best = d;
        target = e;
      }
    }
    const angle = target ? Math.atan2(target.y - b.y, target.x - b.x) : -Math.PI / 2;
    this._shot({ x: b.x, y: b.y, vx: Math.cos(angle) * 760, vy: Math.sin(angle) * 760, r: 4, damage, kind: 'reflect', age: 0 });
  },
  _flakScreen() {
    let eaten = 0, first = null;
    const bullets = this.bullets;
    for (const shot of this.shots) {
      if (shot.dead || shot.kind !== 'flak' || shot.age > FLAK_SCREEN_TIME) continue;
      const sx = shot.x, sy = shot.y, sr = shot.r;
      for (const b of bullets) {
        if (b.dead || b.kind === 'void') continue;
        const dx = b.x - sx, r = sr + b.r;
        if (dx > r || dx < -r) continue;
        const dy = b.y - sy;
        if (dx * dx + dy * dy < r * r) {
          b.dead = true;
          if (--shot.eats <= 0) shot.dead = true;
          first ||= b;
          eaten++;
          break;
        }
      }
    }
    this._screened(eaten, first);
  },
  _torpedoBow() {
    let eaten = 0, first = null;
    for (const shot of this.shots) {
      if (shot.dead || shot.kind !== 'torpedo') continue;
      for (const b of this.bullets) {
        if ((shot.eaten || 0) >= TORPEDO_FILL) break;
        if (b.dead || b.kind === 'void' || (b.x - shot.x) ** 2 + (b.y - shot.y) ** 2 >= (TORPEDO_BOW + b.r) ** 2) continue;
        b.dead = true;
        shot.eaten = (shot.eaten || 0) + 1;
        first ||= b;
        eaten++;
      }
    }
    if (eaten) this._chargeWake(BOW_WAKE * eaten);
    this._screened(eaten, first);
  },
  _screened(eaten, first) {
    if (!eaten) return;
    this.stats.flakEats += eaten;
    const existing = this.events.find(event => event.type === 'flakEat');
    if (existing) existing.value += eaten;
    else this._event('flakEat', first.x, first.y, eaten);
  },
  _breakFragile() {
    const cols = (this._shardCols ||= Array.from({ length: 25 }, () => []));
    let any = false;
    for (const list of cols) list.length = 0;
    for (const b of this.bullets) {
      if (b.dead || !b.fragile) continue;
      const c = Math.floor(b.x / SHARD_CELL);
      if (c < -1 || c > 23) continue;
      cols[c + 1].push(b);
      any = true;
    }
    if (!any) return;
    let broke = 0;
    for (const shot of this.shots) {
      if (shot.dead) continue;
      const c = Math.floor(shot.x / SHARD_CELL) + 1, reach = shot.hitR || shot.r;
      let spent = false;
      for (let k = c - 1; k <= c + 1 && !spent; k++) {
        const list = cols[k];
        if (!list?.length) continue;
        for (const b of list) {
          if (b.dead) continue;
          const dx = b.x - shot.x, dy = b.y - shot.y, r = reach + b.r;
          if (dx * dx + dy * dy >= r * r) continue;
          b.dead = true;
          broke++;
          if (!this._pierces(shot) && !(shot.heft >= SMASHING)) {
            shot.dead = true;
            spent = true;
            break;
          }
        }
      }
    }
    if (!broke) return;
    this._shardBroken += broke;
    this._awardScore(10 * broke);
    if (this._cueReady('shardBreak', 0.1)) {
      this._event('shardBreak', this.player.x, this.player.y - 120, this._shardBroken);
      this._shardBroken = 0;
    }
  },
};
