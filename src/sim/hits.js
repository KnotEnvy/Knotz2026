import { CAST, CHILD_TYPES } from './enemies.js';
import { LOW_THREAT } from './threat.js';

const PLATING = {
  mini: { by: ['braced'], armor: 0 },
  hull: { by: ['turretsAlive'], armor: 0.35 },
  foundry: { by: ['baysAlive'], armor: 0.35 },
  station: { by: ['turretsAlive'], armor: 0.35 },
  giant: { by: ['braced'], armor: 0.12 },
  boss: { by: ['turretsAlive', 'baysAlive', 'escortsAlive'], armor: 0.25 },
};
const BIG_TARGETS = new Set([
  'boss', 'bomber', 'turret', 'carrier', 'mini', 'hull', 'hullTurret', 'boxBomber', 'foundry', 'foundryBay', 'station', 'stationTurret',
  'satellite', 'mirrorEscort', 'fireboat', 'periscope', 'giant', 'giantPart', 'crane',
]);
const WEAK_KIT_TYPES = new Set([...CHILD_TYPES, 'boxBomber', 'skyAce', 'foundry', 'satellite', 'station']);
const WEAK_KIT_TURRET_BONUS = 1.5;
const LINED_KILL = 0.35;
const HIT_FLASH = { missile: 0.95, torpedo: 0.95, pierce: 0.72 };
const BOSS_HOLDS_CHAIN = 1.5, BOSS_PAYS = 100, BOSS_PAY = 15;
const HIT_CUE_GAP = 0.065, BURST_CUE_GAP = 0.085;
const BLAST = { missile: { radius: 44, share: 0.3 }, torpedo: { radius: 70, share: 0.5 } };

export const hits = {
  _meetTargets() {
    for (const shot of this.shots) {
      if (shot.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || e.hidden || e.phasing || !this._inSight(e) || shot.hitIds?.includes(e.id)) continue;
        if (this._reactorUnder(e, shot)) this._strikeReactor(e, shot);
        else if (this._shotTouches(e, shot)) {
          const target = this._crewed(e) ? this._turretUnder(e, shot) : e;
          if (target) this._strike(target, shot);
        }
        if (shot.dead) break;
      }
    }
  },
  _reactorUnder(e, shot) {
    const reactor = e.reactor;
    return (
      reactor &&
      !reactor.broken &&
      e.age >= reactor.opensAt &&
      !shot.hitIds?.includes(reactor.id) &&
      Math.hypot(shot.x - reactor.x, shot.y - reactor.y) < reactor.r + (shot.hitR || shot.r)
    );
  },
  _shotTouches(e, shot) {
    const dx = shot.x - e.x, dy = shot.y - e.y;
    if (e.shapes) return e.shapes.some(([ox, oy, w, h]) => ((dx - ox) * (dx - ox)) / (w * w) + ((dy - oy) * (dy - oy)) / (h * h) < 1);
    if (e.w) return (dx * dx) / (e.w * e.w) + (dy * dy) / (e.h * e.h) < 1;
    return dx * dx + dy * dy < ((shot.hitR || shot.r) + e.r * 0.78) ** 2;
  },
  _crewed(e) {
    return e.turretsAlive > 0 || e.baysAlive > 0 || e.gunnersAlive > 0 || e.escortsAlive > 0 || e.partsAlive > 0;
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
    return ahead ? null : parent;
  },
  _pierces(shot) {
    return !!shot.hitIds && (shot.kind === 'pierce' || shot.kind === 'torpedo' || shot.style === 'rail');
  },
  _spend(shot, id, stopped) {
    if (!shot.countedHit) this.stats.shotsHit++;
    shot.countedHit = true;
    if (this._pierces(shot) && !stopped) {
      shot.hitIds.push(id);
      if (--shot.pierceRemaining <= 0) shot.dead = true;
    } else shot.dead = true;
  },
  _strikeReactor(e, shot) {
    const reactor = e.reactor;
    this._spend(shot, reactor.id, shot.kind === 'torpedo');
    reactor.hp -= shot.damage;
    if (this._hitAudioClock <= 0) {
      this._event('bossCoreHit', reactor.x, reactor.y, 'reactor');
      this._event('hit', reactor.x, reactor.y, 'reactor');
      this._hitAudioClock = HIT_CUE_GAP;
    }
    if (reactor.hp <= 0) this._breakReactor(e);
  },
  _strike(e, shot) {
    const burst = shot.kind === 'missile' || (shot.kind === 'torpedo' && BIG_TARGETS.has(e.type));
    const before = e.hp, lined = shot.kind === 'pierce' && shot.hitIds.length > 0;
    this._damageEnemy(e, shot.damage, shot.style === 'rail' ? 'pierce' : shot.kind, shot.x, shot.y);
    const stopped = this._armored(e) || (e.type === 'boss' && e.hp === before);
    if (!stopped || e.plate) e.flash = HIT_FLASH[shot.kind] ?? 0.5;
    this._spend(shot, e.id, burst);
    if (burst) this._blast(e, shot, stopped);
    else this._contactCue(e, shot, stopped);
    if (this._hitAudioClock <= 0) {
      this._event('hit', shot.x, shot.y, e.type);
      this._hitAudioClock = HIT_CUE_GAP;
    }
    if (e.hp > 0) return;
    this._killEnemy(e);
    if (lined) this._growChain(LINED_KILL);
  },
  _blast(e, shot, stopped) {
    const { radius, share } = BLAST[shot.kind];
    for (const other of this.enemies) {
      if (other === e || other.dead || other.phasing || Math.hypot(other.x - shot.x, other.y - shot.y) >= radius) continue;
      this._damageEnemy(other, shot.damage * share, 'blast', shot.x, shot.y);
      if (other.hp <= 0) this._killEnemy(other);
    }
    if (e.burstCooldown > 0) return;
    const event = this._event(stopped ? 'bossArmorHit' : 'missileHit', shot.x, shot.y, e.type);
    if (shot.kind === 'torpedo') event.torpedo = true;
    e.burstCooldown = BURST_CUE_GAP;
  },
  _contactCue(e, shot, stopped) {
    const rail = shot.kind === 'pierce', boss = e.type === 'boss';
    if (e.impactCooldown > (rail ? 0.04 : 0)) return;
    this._event(stopped ? 'bossArmorHit' : boss ? 'bossCoreHit' : rail ? 'railHit' : 'chipHit', shot.x, shot.y, e.type);
    e.impactCooldown = rail ? 0.05 : boss ? 0.075 : 0.09;
  },
  _rollStrike() {
    const p = this.player, charged = p.rollCharged;
    for (const e of this.enemies) {
      if (e.dead || e.phasing || !this._inSight(e) || e.lastRollHit === this._rollSerial) continue;
      const boss = e.type === 'boss', reach = boss ? (charged ? 90 : 75) : e.r + (charged ? 30 : 20);
      if (Math.hypot(e.x - p.x, e.y - p.y) > reach) continue;
      e.lastRollHit = this._rollSerial;
      this._damageEnemy(e, boss ? (charged ? 175 : 60) : charged ? 135 : 45, 'roll', p.x, p.y);
      e.flash = 1;
      this._event('rollStrike', e.x, e.y, e.type).charged = charged;
      if (e.hp <= 0) this._killEnemy(e);
    }
  },
  _armored(e) {
    return !!PLATING[e.type]?.by.some(crew => e[crew] > 0);
  },
  _armor(e) {
    const { armor } = PLATING[e.type];
    const crew = e.sovereign ? e.escortsAlive / e.escortCount : e.leviathan ? e.turretsAlive / e.turrets.length : 1;
    return 1 - (1 - armor) * crew;
  },
  _damageEnemy(e, amount, by, x, y) {
    if (by) this._struck(e, by, x, y);
    if (e.type === 'boss') {
      this._damageBoss(e, amount);
      return;
    }
    if (this._armored(e)) amount *= this._armor(e);
    if (WEAK_KIT_TYPES.has(e.type) && this.threat < LOW_THREAT) amount *= WEAK_KIT_TURRET_BONUS;
    if (CAST[e.type]?.hurt) amount = this[CAST[e.type].hurt](e, amount);
    e.wounded = e.hp < e.maxHp * 0.5;
    e.hp -= amount;
  },
  _damageBoss(e, amount) {
    amount *= this._bossFray(e) * (e.brittle || 1) * Math.max(1, e.brace / this._brace());
    if (this._armored(e)) amount *= this._armor(e);
    this._woundBoss(e, amount);
    this._payBossHits(e, amount);
  },
  _payBossHits(e, amount) {
    this._comboClock = Math.max(this._comboClock, BOSS_HOLDS_CHAIN);
    e.paid += amount / e.maxHp;
    const due = Math.floor(e.paid * BOSS_PAYS);
    if (!due) return;
    e.paid -= due / BOSS_PAYS;
    this._awardScore(Math.round(due * BOSS_PAY * this.stage * this.combo));
  },
  _woundBoss(e, amount) {
    const floor = this._bossUnlocked(e) ? 0 : Math.max(1, Math.floor(e.maxHp * this._bossGate(e.phase)) - 1);
    const left = e.hp - amount;
    if (floor > 0 && left <= floor) {
      if (!e.guard) this._raiseGuard(e);
      e.guardAbsorb += Math.min(amount, floor - left);
    }
    e.hp = Math.max(floor, left);
  },
};
