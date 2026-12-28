import { ORBITAL_COOL, GHOST_REST } from './arsenal.js';

const REFLECTOR_RADIUS = 44, REFLECT_COST = 0.06;
const WAKE_REACH = 46, TURNED_DAMAGE = 14;
const GRAZE_REACH = 24, GRAZE_WAKE = 0.045, GRAZE_WAKE_CLOSE = 0.05, GRAZE_POINTS = 25, GRAZE_DARING = 3;
const FLAK_SCREEN_TIME = 0.3, FLAK_CHAIN = 0.02, GHOST_CHAIN = 0.05;
const TORPEDO_BOW = 12, TORPEDO_FILL = 3, BOW_WAKE = 0.005;
const SHARD_CELL = 24, SMASHING = 2, COLUMNS = Array.from({ length: 25 }, () => []), DIRTY_COLS = [];
const TALLY = { reflected: 0, eaten: 0 };

export const defence = {
  _alongside(dy, long = this.player.long) {
    return dy - this._clamp(dy, -long, long);
  },
  _meetBullets() {
    const p = this.player, bullets = this.bullets;
    if (!bullets.length) return;
    TALLY.reflected = TALLY.eaten = 0;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (b.dead) continue;
      const dx = b.x - p.x, dy = this._alongside(b.y - p.y), d2 = dx * dx + dy * dy;
      if (p.roll > 0 && p.rollCharged && d2 < (WAKE_REACH + b.r) ** 2) {
        this._convert(b);
        continue;
      }
      if (b.kind !== 'void' && this._ward(b, d2, TALLY)) continue;
      const reach = p.r + b.r * 0.68;
      if (d2 < reach * reach && p.invuln <= 0) {
        b.dead = true;
        this._reportWards(TALLY);
        this._hurtPlayer(b.x, b.y);
        if (this.mode === 'gameover') return;
      } else if (!b.grazed && d2 < (p.r + b.r + GRAZE_REACH) ** 2) this._brush(b, 1 - Math.max(0, Math.sqrt(d2) - reach) / GRAZE_REACH);
    }
    this._reportWards(TALLY);
  },
  _convert(b) {
    const p = this.player, points = Math.round(180 * this.combo);
    b.dead = true;
    this._awardScore(points);
    p.wake = Math.min(1, p.wake + 0.025);
    this._returnFire(b, TURNED_DAMAGE + p.level * 0.5);
    this.stats.conversions++;
    let event = null;
    for (let i = 0; i < this.events.length; i++) {
      if (this.events[i].type === 'wakeConvert') {
        event = this.events[i];
        break;
      }
    }
    if (event) {
      event.value++;
      event.points += points;
    } else this.events.push({ type: 'wakeConvert', x: b.x, y: b.y, value: 1, points });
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
    const orbitals = p.orbitals;
    for (let i = 0; i < orbitals.length; i++) {
      const o = orbitals[i];
      if (o.cool > 0) continue;
      const ox = b.x - o.x, oy = b.y - o.y;
      if (ox * ox + oy * oy >= (9 + b.r) ** 2) continue;
      o.cool = ORBITAL_COOL;
      b.dead = true;
      tally.eaten++;
      return true;
    }
    return false;
  },
  _ghostsTake(bar) {
    const p = this.player, orbitals = p.orbitals, cool = GHOST_REST * this._orbitalHaste();
    let count = 0;
    for (let i = 0; i < orbitals.length; i++) {
      const o = orbitals[i];
      if (o.cool <= 0) {
        o.cool = cool;
        count++;
      }
    }
    if (!count) return false;
    bar.state = 'off';
    this._event('orbitalEat', p.x, p.y, count);
    return true;
  },
  _reportWards(tally) {
    const p = this.player, { reflected, eaten } = tally;
    if (reflected) this._event('reflect', p.x, p.y, reflected);
    if (eaten) {
      this._growChain(GHOST_CHAIN * eaten);
      this._event('orbitalEat', p.x, p.y, eaten);
    }
    if (reflected && p.reflector <= 0) this._event('reflectorDown', p.x, p.y, 0);
    tally.reflected = tally.eaten = 0;
  },
  _brush(b, near) {
    const p = this.player;
    b.grazed = true;
    this.graze++;
    this.stats.grazes++;
    this._awardScore(Math.ceil(GRAZE_POINTS * (1 + GRAZE_DARING * Math.max(0, near)) * this.combo));
    this._growChain(0.025 + 0.05 * Math.max(0, near));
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
    const bullets = this.bullets, shots = this.shots;
    if (!bullets.length || !shots.length) return;
    let eaten = 0, first = null;
    for (let si = 0; si < shots.length; si++) {
      const shot = shots[si];
      if (shot.dead || shot.kind !== 'flak' || shot.age > FLAK_SCREEN_TIME) continue;
      const sx = shot.x, sy = shot.y, sr = shot.r;
      for (let bi = 0; bi < bullets.length; bi++) {
        const b = bullets[bi];
        if (b.dead || b.kind === 'void') continue;
        const r = sr + b.r, dx = b.x - sx;
        if (dx > r || dx < -r) continue;
        const dy = b.y - sy;
        if (dy > r || dy < -r) continue;
        if (dx * dx + dy * dy < r * r) {
          b.dead = true;
          if (--shot.eats <= 0) shot.dead = true;
          first ||= b;
          eaten++;
          break;
        }
      }
    }
    if (eaten) this._growChain(FLAK_CHAIN * eaten);
    this._screened(eaten, first);
  },
  _torpedoBow() {
    const bullets = this.bullets, shots = this.shots;
    if (!bullets.length || !shots.length) return;
    let eaten = 0, first = null;
    for (let si = 0; si < shots.length; si++) {
      const shot = shots[si];
      if (shot.dead || shot.kind !== 'torpedo' || (shot.eaten || 0) >= TORPEDO_FILL) continue;
      const sx = shot.x, sy = shot.y;
      let count = shot.eaten || 0;
      for (let bi = 0; bi < bullets.length; bi++) {
        const b = bullets[bi];
        if (b.dead || b.kind === 'void') continue;
        const r = TORPEDO_BOW + b.r, dx = b.x - sx;
        if (dx > r || dx < -r) continue;
        const dy = b.y - sy;
        if (dy > r || dy < -r) continue;
        if (dx * dx + dy * dy >= r * r) continue;
        b.dead = true;
        count++;
        first ||= b;
        eaten++;
        if (count >= TORPEDO_FILL) break;
      }
      if (count !== (shot.eaten || 0)) shot.eaten = count;
    }
    if (eaten) this._chargeWake(BOW_WAKE * eaten);
    this._screened(eaten, first);
  },
  _screened(eaten, first) {
    if (!eaten) return;
    for (let i = 0; i < this.events.length; i++) {
      if (this.events[i].type === 'flakEat') {
        this.events[i].value += eaten;
        return;
      }
    }
    this._event('flakEat', first.x, first.y, eaten);
  },
  _breakFragile() {
    const bullets = this.bullets, shots = this.shots;
    if (!bullets.length || !shots.length) return;
    let any = false;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (b.dead || !b.fragile) continue;
      const c = Math.floor(b.x / SHARD_CELL);
      if (c < -1 || c > 23) continue;
      const col = COLUMNS[c + 1];
      if (!col.length) DIRTY_COLS.push(col);
      col.push(b);
      any = true;
    }
    if (!any) return;
    let broke = 0;
    for (let si = 0; si < shots.length; si++) {
      const shot = shots[si];
      if (shot.dead) continue;
      const c = Math.floor(shot.x / SHARD_CELL) + 1, reach = shot.hitR || shot.r;
      let spent = false;
      for (let k = c - 1; k <= c + 1 && !spent; k++) {
        const list = COLUMNS[k];
        if (!list || !list.length) continue;
        for (let bi = 0; bi < list.length; bi++) {
          const b = list[bi];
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
    for (let i = 0; i < DIRTY_COLS.length; i++) DIRTY_COLS[i].length = 0;
    DIRTY_COLS.length = 0;
    if (!broke) return;
    this._shardBroken += broke;
    this._awardScore(10 * broke);
    if (this._cueReady('shardBreak', 0.1)) {
      this._event('shardBreak', this.player.x, this.player.y - 120, this._shardBroken);
      this._shardBroken = 0;
    }
  },
};
