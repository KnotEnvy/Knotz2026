import { ORBITAL_COOL } from './arsenal.js';
import { SALVAGE_GRACE } from './pickups.js';
import { ACT_TWO_TYPES, CHILD_TYPES } from './enemies.js';
import { LOW_THREAT } from './threat.js';
import { HULL_ARMOR } from './sector4.js';
import { FOUNDRY_ARMOR } from './sector5.js';
import { STATION_ARMOR } from './sector6.js';
import { LEVIATHAN_ARMOR } from './bosses/frame.js';

const REFLECTOR_RADIUS = 44;
const REFLECT_COST = 0.06;
const WAKE_REACH = 46, TURNED_DAMAGE = 14;
const GRAZE_REACH = 24, GRAZE_WAKE = 0.045, GRAZE_WAKE_CLOSE = 0.05;
const CONTACT = 0.72;
const FLAK_SCREEN_TIME = 0.3;
const TORPEDO_BOW = 12, TORPEDO_FILL = 3;
const BOW_WAKE = 0.005;
const SHARD_CELL = 24;
const BIG_TARGETS = new Set([
  'boss', 'bomber', 'turret', 'carrier', 'mini', 'hull', 'hullTurret', 'gunboat', 'boxBomber', 'foundry', 'foundryBay', 'station', 'stationTurret',
  'satellite', 'mirrorEscort',
]);
const SURFACE_TYPES = new Set(['gunboat', 'hull', 'hullTurret']);
const NO_CONTACT_TYPES = new Set([...SURFACE_TYPES, 'foundry', 'foundryBay', 'tailGunner', 'station', 'stationTurret', 'tether']);
const WEAK_KIT_TYPES = new Set([...CHILD_TYPES, 'boxBomber', 'skyAce', 'foundry', 'satellite', 'station']);
const WEAK_KIT_TURRET_BONUS = 1.5;
const BURST_CUE_COOLDOWN = 0.085;
const ESCAPE_TYPES = new Set(['interceptor', 'scavenger', 'torpedoEnemy', 'boxBomber', 'skyAce', 'drone', 'echo']);

export const collisions = {
  _collide() {
    const p = this.player;
    if (this.stage === 6) this._breakFragile();
    for (const shot of this.shots) {
      if (shot.dead) continue;
      for (const hitEnemy of this.enemies) {
        let e = hitEnemy;
        if (e.dead || e.hidden || e.phasing || !this._inSight(e) || shot.hitIds?.includes(e.id)) continue;
        const reactor = e.reactor;
        if (
          reactor &&
          !reactor.broken &&
          e.age >= reactor.opensAt &&
          !shot.hitIds?.includes(reactor.id) &&
          Math.hypot(shot.x - reactor.x, shot.y - reactor.y) < reactor.r + (shot.hitR || shot.r)
        ) {
          if (!shot.countedHit) {
            this.stats.shotsHit++;
            shot.countedHit = true;
          }
          reactor.hp -= shot.damage;
          if (this._pierces(shot)) {
            shot.hitIds.push(reactor.id);
            if (--shot.pierceRemaining <= 0 || shot.kind === 'torpedo') shot.dead = true;
          } else shot.dead = true;
          if (this._hitAudioClock <= 0) {
            this._event('bossCoreHit', reactor.x, reactor.y, 'reactor');
            this._event('hit', reactor.x, reactor.y, 'reactor');
            this._hitAudioClock = 0.065;
          }
          if (reactor.hp <= 0) this._breakReactor(e);
          if (shot.dead) break;
          continue;
        }
        const dx = shot.x - e.x, dy = shot.y - e.y;
        const hit = e.shapes
          ? e.shapes.some(([ox, oy, w, h]) => ((dx - ox) * (dx - ox)) / (w * w) + ((dy - oy) * (dy - oy)) / (h * h) < 1)
          : e.w
            ? (dx * dx) / (e.w * e.w) + (dy * dy) / (e.h * e.h) < 1
            : dx * dx + dy * dy < ((shot.hitR || shot.r) + e.r * 0.78) ** 2;
        if (!hit) continue;
        if (e.turretsAlive > 0 || e.baysAlive > 0 || e.gunnersAlive > 0 || e.escortsAlive > 0) {
          const turret = this._turretUnder(e, shot);
          if (turret === true) continue;
          if (turret) e = turret;
        }
        if (!shot.countedHit) {
          this.stats.shotsHit++;
          shot.countedHit = true;
        }
        const previousHp = e.hp;
        this._damageEnemy(e, shot.damage);
        const armorStopped =
          (e.type === 'boss' && e.hp === previousHp) ||
          ((e.type === 'boss' || e.type === 'hull' || e.type === 'station') && e.turretsAlive > 0) ||
          ((e.type === 'boss' || e.type === 'foundry') && e.baysAlive > 0) ||
          (e.type === 'boss' && e.escortsAlive > 0);
        const heavy = shot.kind === 'missile' || shot.kind === 'torpedo';
        if (!armorStopped || e.plate) e.flash = heavy ? 0.95 : shot.kind === 'pierce' ? 0.72 : 0.5;
        const burst = shot.kind === 'missile' || (shot.kind === 'torpedo' && BIG_TARGETS.has(e.type));
        if (this._pierces(shot) && !burst) {
          shot.hitIds.push(e.id);
          shot.pierceRemaining--;
          if (shot.pierceRemaining <= 0) shot.dead = true;
        } else shot.dead = true;
        if (burst) {
          const torpedo = shot.kind === 'torpedo', radius = torpedo ? 70 : 52;
          for (const other of this.enemies) {
            if (other === e || other.dead) continue;
            if (Math.hypot(other.x - shot.x, other.y - shot.y) < radius) {
              this._damageEnemy(other, shot.damage * (torpedo ? 0.5 : 0.45));
              if (other.hp <= 0) this._killEnemy(other);
            }
          }
          if ((e.burstCooldown || 0) <= 0) {
            this._event(armorStopped ? 'bossArmorHit' : 'missileHit', shot.x, shot.y, e.type);
            if (torpedo) this.events[this.events.length - 1].torpedo = true;
            e.burstCooldown = BURST_CUE_COOLDOWN;
          }
        }
        const cool = e.impactCooldown || 0;
        if (!burst && (cool <= 0 || (shot.kind === 'pierce' && cool <= 0.04))) {
          const contact = armorStopped ? 'bossArmorHit' : e.type === 'boss' ? 'bossCoreHit' : shot.kind === 'pierce' ? 'railHit' : 'chipHit';
          this._event(contact, shot.x, shot.y, e.type);
          e.impactCooldown = shot.kind === 'pierce' ? 0.05 : e.type === 'boss' ? 0.075 : 0.09;
        }
        if (this._hitAudioClock <= 0) {
          this._event('hit', shot.x, shot.y, e.type);
          this._hitAudioClock = 0.065;
        }
        if (e.hp <= 0) this._killEnemy(e);
        if (shot.dead) break;
      }
    }
    if (p.roll > 0) {
      for (const e of this.enemies) {
        if (e.dead || e.phasing || !this._inSight(e) || e.lastRollHit === this._rollSerial) continue;
        const radius = e.type === 'boss' ? (p.rollCharged ? 90 : 75) : e.r + (p.rollCharged ? 30 : 20);
        if (Math.hypot(e.x - p.x, e.y - p.y) > radius) continue;
        e.lastRollHit = this._rollSerial;
        this._damageEnemy(e, e.type === 'boss' ? (p.rollCharged ? 175 : 60) : p.rollCharged ? 135 : 45);
        e.flash = 1;
        this.events.push({ type: 'rollStrike', x: e.x, y: e.y, value: e.type, charged: p.rollCharged });
        if (e.hp <= 0) this._killEnemy(e);
      }
    }
    if (p.signature > 0 && p.shipId === 'kestrel') this._flakScreen();
    if (p.shipId === 'manta') this._torpedoBow();
    let reflected = 0, eats = 0;
    const flushDefense = () => {
      if (reflected) {
        this.stats.reflected += reflected;
        this._event('reflect', p.x, p.y, reflected);
      }
      if (eats) this._event('orbitalEat', p.x, p.y, eats);
      if (reflected && p.reflector <= 0) this._event('reflectorDown', p.x, p.y, 0);
      reflected = eats = 0;
    };
    for (const b of this.bullets) {
      if (b.dead) continue;
      const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy;
      if (p.roll > 0 && p.rollCharged && d2 < (WAKE_REACH + b.r) ** 2) {
        b.dead = true;
        const points = Math.round(180 * this.combo), previousWake = p.wake;
        this._awardScore(points);
        p.wake = Math.min(1, p.wake + 0.025);
        this._returnFire(b, TURNED_DAMAGE + p.level * 0.5);
        this.wakeConversions++;
        this.stats.conversions++;
        const existing = this.events.find(event => event.type === 'wakeConvert');
        if (existing) {
          existing.value++;
          existing.points += points;
          existing.resource += p.wake - previousWake;
        } else this.events.push({ type: 'wakeConvert', x: b.x, y: b.y, value: 1, points, resource: p.wake - previousWake });
        continue;
      }
      if (b.kind !== 'void') {
        if (p.reflector > 0 && d2 < REFLECTOR_RADIUS * REFLECTOR_RADIUS) {
          b.dead = true;
          this._reflectBullet(b);
          reflected++;
          continue;
        }
        let eaten = false;
        for (const o of p.orbitals) {
          if (o.cool > 0) continue;
          const ox = b.x - o.x, oy = b.y - o.y;
          if (ox * ox + oy * oy < (9 + b.r) ** 2) {
            o.cool = ORBITAL_COOL;
            eaten = true;
            break;
          }
        }
        if (eaten) {
          b.dead = true;
          eats++;
          this.stats.orbitalEats++;
          continue;
        }
      }
      const hitRadius = p.r + b.r * 0.68;
      if (d2 < hitRadius * hitRadius && p.invuln <= 0) {
        b.dead = true;
        flushDefense();
        this._hurtPlayer(b.x, b.y);
        if (this.mode === 'gameover') return;
      } else if (!b.grazed && d2 < (p.r + b.r + GRAZE_REACH) ** 2) {
        b.grazed = true;
        this.graze++;
        this.stats.grazes++;
        this._awardScore(Math.ceil(25 * this.combo));
        this.combo = Math.min(8, this.combo + 0.025);
        this._comboClock = 3;
        const near = 1 - Math.max(0, Math.sqrt(d2) - hitRadius) / GRAZE_REACH;
        this._chargeWake(GRAZE_WAKE + GRAZE_WAKE_CLOSE * Math.max(0, near));
        this._event('brush', b.x, b.y, near);
        if (this.graze % 8 === 0) this._event('graze', p.x, p.y, this.graze);
      }
    }
    flushDefense();
    if (p.invuln <= 0) {
      for (const e of this.enemies) {
        if (e.dead || e.hidden || e.phasing || NO_CONTACT_TYPES.has(e.type)) continue;
        const dx = p.x - e.x, dy = p.y - e.y;
        if (
          e.shapes
            ? e.shapes.some(([ox, oy, w, h]) => ((dx - ox) / (w * CONTACT + p.r)) ** 2 + ((dy - oy) / (h * CONTACT + p.r)) ** 2 < 1)
            : dx * dx + dy * dy < (p.r + e.r * 0.66) ** 2
        ) {
          this._hurtPlayer(p.x, p.y);
          if (this.mode === 'gameover') return;
          if (e.type !== 'boss') {
            e.hp -= 80;
            if (e.hp <= 0) this._killEnemy(e);
          }
          break;
        }
      }
    }
    const lance = this.boss?.lance;
    if (lance?.active && !this.boss.dead && p.invuln <= 0 && Math.abs(p.x - lance.x) < lance.width / 2 + p.r && p.y + p.r > lance.y) {
      this._hurtPlayer(lance.x, p.y);
      if (this.mode === 'gameover') return;
    }
    if (this.hazards.length && p.invuln <= 0 && p.roll <= 0)
      for (const bar of this.hazards)
        if (bar.kind === 'laser' && bar.state === 'fire' && this._laserTouches(bar, p)) {
          this._hurtPlayer(p.x, p.y);
          if (this.mode === 'gameover') return;
          break;
        }
    for (const item of this.pickups) {
      if (item.dead || (item.salvage && item.age < SALVAGE_GRACE && this._transition <= 0)) continue;
      const dx = item.x - p.x, dy = item.y - p.y;
      if (dx * dx + dy * dy < (item.r + 16) ** 2) {
        item.dead = true;
        this._collect(item);
      }
    }
  },
  _pierces(shot) {
    return !!shot.hitIds && (shot.kind === 'pierce' || shot.kind === 'torpedo' || shot.style === 'rail');
  },
  _turretUnder(parent, shot) {
    const reach = shot.hitR || shot.r, speed = Math.hypot(shot.vx, shot.vy) || 1;
    const ux = shot.vx / speed, uy = shot.vy / speed;
    let ahead = false;
    for (const t of this.enemies) {
      if (!CHILD_TYPES.has(t.type) || t.parentId !== parent.id || t.dead || shot.hitIds?.includes(t.id)) continue;
      const dx = t.x - shot.x, dy = t.y - shot.y, r = reach + t.r;
      if (dx * dx + dy * dy < r * r) return t;
      const along = dx * ux + dy * uy;
      if (along > 0 && Math.abs(dx * uy - dy * ux) < r) ahead = true;
    }
    return ahead || null;
  },
  _damageEnemy(e, amount) {
    if (e.type === 'hull' && e.turretsAlive > 0) amount *= HULL_ARMOR;
    else if (e.type === 'foundry' && e.baysAlive > 0) amount *= FOUNDRY_ARMOR;
    else if (e.type === 'station' && e.turretsAlive > 0) amount *= STATION_ARMOR;
    if (WEAK_KIT_TYPES.has(e.type) && this.threat < LOW_THREAT) amount *= WEAK_KIT_TURRET_BONUS;
    if (e.type !== 'boss') {
      e.hp -= amount;
      return;
    }
    amount *= this._bossFray(e) * (e.brittle || 1);
    if (e.turretsAlive > 0 || e.baysAlive > 0 || e.escortsAlive > 0) amount *= LEVIATHAN_ARMOR;
    const floor = this._bossUnlocked(e) ? 0 : Math.max(1, Math.floor(e.maxHp * this._bossGate(e.phase)) - 1);
    const attempted = e.hp - amount;
    if (floor > 0 && attempted <= floor) {
      if (!e.guard) this._raiseGuard(e);
      e.guardAbsorb = (e.guardAbsorb || 0) + Math.min(amount, floor - attempted);
    }
    e.hp = Math.max(floor, attempted);
  },
  _flakScreen() {
    let eaten = 0, ex = 0, ey = 0;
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
          shot.dead = true;
          if (!eaten) {
            ex = b.x;
            ey = b.y;
          }
          eaten++;
          break;
        }
      }
    }
    this._screened(eaten, ex, ey);
  },
  _torpedoBow() {
    let eaten = 0, ex = 0, ey = 0;
    for (const shot of this.shots) {
      if (shot.dead || shot.kind !== 'torpedo') continue;
      for (const b of this.bullets) {
        if ((shot.eaten || 0) >= TORPEDO_FILL) break;
        if (b.dead || b.kind === 'void' || (b.x - shot.x) ** 2 + (b.y - shot.y) ** 2 >= (TORPEDO_BOW + b.r) ** 2) continue;
        b.dead = true;
        shot.eaten = (shot.eaten || 0) + 1;
        if (!eaten) {
          ex = b.x;
          ey = b.y;
        }
        eaten++;
      }
    }
    if (eaten) this._chargeWake(BOW_WAKE * eaten);
    this._screened(eaten, ex, ey);
  },
  _chargeWake(amount) {
    const p = this.player, before = p.wake;
    p.wake = Math.min(1, before + amount);
    if (before < 0.5 && p.wake >= 0.5) this._event('wakeReady', p.x, p.y, p.wake);
  },
  _screened(eaten, ex, ey) {
    if (!eaten) return;
    this.stats.flakEats += eaten;
    const existing = this.events.find(event => event.type === 'flakEat');
    if (existing) existing.value += eaten;
    else this._event('flakEat', ex, ey, eaten);
  },
  _reflectBullet(b) {
    const p = this.player;
    p.reflector = Math.max(0, p.reflector - REFLECT_COST);
    this._returnFire(b, 12 + p.level * 0.5);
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
          if (!this._pierces(shot)) {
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
  _cleanup() {
    let departed = 0;
    for (const e of this.enemies)
      if (e.type === 'station' && !e.dead && e.state === 'leave' && e.y + e.h < 0) {
        departed = e.id;
        break;
      }
    let write = 0;
    for (let read = 0; read < this.enemies.length; read++) {
      const e = this.enemies[read];
      const gone =
        (e.vy < 0 && e.y < -60 && !ACT_TWO_TYPES.has(e.type)) ||
        (e.type === 'hull' || e.type === 'foundry' || e.type === 'station' ? e.y - e.h >= 920 : e.y >= (e.hidden ? 1200 : 990)) ||
        e.x <= -130 ||
        e.x >= 670 ||
        (e.y < -110 && e.age > 1 && ESCAPE_TYPES.has(e.type)) ||
        (departed !== 0 && (e.id === departed || (e.type === 'stationTurret' && e.parentId === departed)));
      if (!e.dead && !gone) this.enemies[write++] = e;
      else if (!e.dead && e.type === 'hullTurret') this._turretLost(e);
      else if (!e.dead && CHILD_TYPES.has(e.type)) this._childLost(e);
      else if (!e.dead && e.squad) this._squads.delete(e.squad);
    }
    this.enemies.length = write;
    write = 0;
    for (let read = 0; read < this.bullets.length; read++) {
      const b = this.bullets[read];
      if (!b.dead && b.x > -35 && b.x < 575 && b.y > -180 && b.y < 945) this.bullets[write++] = b;
    }
    this.bullets.length = write;
    write = 0;
    for (let read = 0; read < this.shots.length; read++) {
      const s = this.shots[read];
      if (!s.dead && s.y > -40 && s.y < 940 && s.x > -30 && s.x < 570) this.shots[write++] = s;
    }
    this.shots.length = write;
    write = 0;
    for (let read = 0; read < this.pickups.length; read++) {
      const i = this.pickups[read];
      if (!i.dead && i.y < 950) this.pickups[write++] = i;
    }
    this.pickups.length = write;
  },
};
