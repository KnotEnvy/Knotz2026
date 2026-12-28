const SHOT_BUDGET = 650;
export const SMALL_SHOTS = new Set(['shot', 'lance', 'escort', 'flak', 'orbital', 'reflect']);
const VOID_MIN_RADIUS = 5;
const SHARD_R = 5.4;
const LOCK_TOP = 140, LOCK_SIDE = 50;
const SHOT_HASTE = [1, 1.12, 1.12, 1.12, 1.08, 1.07, 1.06];
const ENEMY_BY_ID = new Map();
const SIGHTED = [];

export const projectiles = {
  _haste() {
    return SHOT_HASTE[this.stage];
  },
  _bullet(x, y, angle, speed, kind, r) {
    if (this.bullets.length >= this.bulletCap) return null;
    if (kind === 'void' && r < VOID_MIN_RADIUS) r = VOID_MIN_RADIUS;
    speed *= this._haste();
    const b = { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r, kind, age: 0, grazed: false };
    this.bullets.push(b);
    return b;
  },
  _own(from) {
    for (let i = from; i < this.bullets.length; i++) this.bullets[i].own = true;
  },
  _aimed(x, y, tx, ty, speed, kind, r = 5) {
    this._spread(x, y, tx, ty, 1, 0, speed, kind, r);
  },
  _spread(x, y, tx, ty, count, step, speed, kind, r = 5) {
    const a = Math.atan2(ty - y, tx - x);
    for (let i = 0; i < count; i++) this._bullet(x, y, a + (i - (count - 1) / 2) * step, speed, kind, r);
  },
  _radial(x, y, count, speed, offset, kind, r = 5, from = 0, to = Math.PI * 2) {
    for (let i = 0; i < count; i++) this._bullet(x, y, offset + from + (i / count) * (to - from), speed, kind, r);
  },
  _updateBullets(h) {
    let bursting = null;
    for (const b of this.bullets) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.age += h;
      if (b.sway) b.x += b.sway * Math.cos(b.age * 2.6) * h;
      if (b.ttl !== undefined && (b.ttl -= h) <= 0) b.dead = true;
      if (b.fuse !== undefined && !b.dead && (b.fuse -= h) <= 0) {
        b.dead = true;
        (bursting ||= []).push(b);
      }
      if (b.homing !== undefined && b.homing > 0) this._steerBullet(b, h);
    }
    if (bursting) for (const b of bursting) this._radial(b.x, b.y, b.burst.count, b.burst.speed, b.burst.offset || 0, b.burst.kind, b.burst.r);
  },
  _steerBullet(b, h) {
    b.homing -= h;
    const speed = Math.hypot(b.vx, b.vy), angle = this._turnTowards(Math.atan2(b.vy, b.vx), b, this.player, b.turn * h);
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
  },
  _lockable(e) {
    return e.type === 'boss' || (e.y + (e.h || 0) >= LOCK_TOP && e.x >= LOCK_SIDE && e.x <= 540 - LOCK_SIDE);
  },
  _updateShots(h) {
    const shots = this.shots, enemies = this.enemies;
    if (!shots.length) return;
    let indexed = false;
    try {
      for (let si = 0; si < shots.length; si++) {
        const shot = shots[si];
        const kind = shot.kind;
        if (kind === 'torpedo') {
          shot.vy = Math.max(-900, shot.vy - h * 1100);
        } else if (kind === 'missile' || kind === 'sidewinder') {
          if (!indexed && enemies.length) {
            for (let ei = 0; ei < enemies.length; ei++) {
              const enemy = enemies[ei];
              if (enemy.dead || enemy.hidden || enemy.phasing || !this._inSight(enemy)) continue;
              SIGHTED.push(enemy);
              ENEMY_BY_ID.set(enemy.id, enemy);
            }
            indexed = true;
          }
          let target = null;
          if (shot.targetId !== null && shot.targetId !== undefined) {
            const locked = ENEMY_BY_ID.get(shot.targetId);
            if (locked && (kind !== 'missile' || this._lockable(locked))) target = locked;
          }
          if (!target) {
            let nearest = null, nearestDistance = Infinity;
            for (let ei = 0; ei < SIGHTED.length; ei++) {
              const enemy = SIGHTED[ei];
              if (kind === 'missile' && !this._lockable(enemy)) continue;
              const dx = enemy.x - shot.x, dy = enemy.y - shot.y, distance = dx * dx + dy * dy;
              if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = enemy;
              }
            }
            target = nearest;
            shot.targetId = target?.id ?? null;
          }
          if (target) {
            const dx = target.x - shot.x, dy = target.y - shot.y, len = Math.hypot(dx, dy) || 1;
            const sidewinder = kind === 'sidewinder';
            const speed = sidewinder ? 680 : 560, turn = Math.min(1, h * (sidewinder ? 7 : 5));
            shot.vx = shot.vx * (1 - turn) + (dx / len) * speed * turn;
            shot.vy = shot.vy * (1 - turn) + (dy / len) * speed * turn;
            const v = Math.hypot(shot.vx, shot.vy);
            if (v > speed) {
              shot.vx *= speed / v;
              shot.vy *= speed / v;
            }
          }
        }
        shot.x += shot.vx * h;
        shot.y += shot.vy * h;
        shot.age += h;
        if (shot.ttl !== undefined && shot.age >= shot.ttl) shot.dead = true;
      }
    } finally {
      if (indexed) {
        ENEMY_BY_ID.clear();
        SIGHTED.length = 0;
      }
    }
  },
  _enforceShotBudget() {
    let excess = this.shots.length - SHOT_BUDGET;
    if (excess <= 0) return;
    for (const pass of [true, false]) {
      let write = 0;
      for (let read = 0; read < this.shots.length; read++) {
        const shot = this.shots[read];
        if (excess > 0 && (!pass || SMALL_SHOTS.has(shot.kind))) {
          excess--;
          continue;
        }
        this.shots[write++] = shot;
      }
      this.shots.length = write;
      if (excess <= 0) return;
    }
  },
  _shard(x, y, angle, speed) {
    const b = this._bullet(x, y, angle, speed, 'shard', SHARD_R);
    if (b) b.fragile = true;
    return b;
  },
  _radialShards(x, y, count, speed, angle, step) {
    for (let i = 0; i < count; i++) this._shard(x, y, angle + (i - (count - 1) / 2) * step, speed);
  },
  _spreadShards(x, y, tx, ty, count, step, speed) {
    this._radialShards(x, y, count, speed, Math.atan2(ty - y, tx - x), step);
  },
  _mirrorMissile(x, y, angle, speed, homing) {
    const b = this._bullet(x, y, angle, speed, 'mirror', 6);
    if (b) {
      b.style = 'missile';
      b.fragile = true;
      b.homing = homing;
      b.turn = 1.25;
    }
    return b;
  },
};
