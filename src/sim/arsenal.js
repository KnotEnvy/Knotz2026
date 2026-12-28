import { keep } from './lists.js';
import { SHIELD_CAP } from './player.js';

const STREAM_CEILING = 8;
const OVERPOWER_DAMAGE = 0.06;
export const MAX_ESCORTS = 6;
const ESCORT_BERTHS = {
  kestrel: [[54, 20], [50, 54], [24, 66]],
  manta: [[60, 18], [54, 52], [24, 62]],
  wraith: [[54, 20], [50, 54], [24, 72]],
};
const ORBIT_RADIUS = 46;
export const ORBITAL_COOL = 0.6, GHOST_REST = 2.6;
const ORBITALS_SHOWN = 6;
const BOLTS = [[2, 30, 25], [3, 22, 14], [4, 14, 7], [5, 10, 4], [3, 10, 2], [2, 8, 0]];
const CRESCENTS = [[2, 38, 25], [3, 24, 14], [4, 13, 5], [3, 13, 3], [2, 13, 0]], RAILS = [[2, 24, 14], [3, 12, 6], [2, 18, 3], [1, 0, 0]];
const BATTERIES = { spread: BOLTS, missile: CRESCENTS, pierce: RAILS };
const HEFT_STRETCH = [1, 1.1, 1.3, 1.6], LIGHT_STRETCH = 9 / 13, LIGHT_STRETCH_FOCUS = 2 / 3;
const FLAK_REACH = 0.5;
export function overpowerGrowth(over) {
  return over > 0 ? 1.6 * Math.log1p(over / 6) : 0;
}

export const arsenal = {
  _increasePower(amount) {
    const p = this.player;
    p.level += amount;
    this.stats.powerPeak = Math.max(this.stats.powerPeak, p.level);
    this._event('powerUp', p.x, p.y, p.level);
    this._syncArsenal();
  },
  _addEscorts(pairs) {
    const p = this.player;
    let converted = 0;
    for (let i = 0; i < pairs; i++) {
      if (p.escorts < MAX_ESCORTS) p.escorts += 2;
      else converted++;
    }
    this._syncEscortSlots();
    if (pairs > converted) this._event('escortJoin', p.x, p.y, p.escorts);
    if (converted) this._increasePower(converted);
    this._syncArsenal();
  },
  _addShield(charges) {
    const p = this.player;
    const gained = Math.min(charges, Math.max(0, SHIELD_CAP - p.shield)), overflow = charges - gained;
    p.shield += gained;
    p.maxShield = Math.max(p.maxShield, p.shield);
    if (gained) this._event('shieldUp', p.x, p.y, p.shield);
    if (overflow) this._increasePower(overflow);
    this._syncArsenal();
  },
  _addReflector(seconds) {
    const p = this.player, was = p.reflector;
    p.reflector += seconds;
    if (was <= 0) this._event('reflectorUp', p.x, p.y, p.reflector);
  },
  _addSignature(levels) {
    const p = this.player;
    p.signature += levels;
    this._syncOrbitals();
    this._event('signatureUp', p.x, p.y, p.signature);
    this._syncArsenal();
  },
  _syncArsenal() {
    const p = this.player;
    p.shield = Math.min(p.shield, SHIELD_CAP);
    p.maxShield = Math.min(p.maxShield, SHIELD_CAP);
    p.arsenal = p.level - 1 + p.escorts + p.sidewinder * 1.5 + p.signature * 1.5 + p.shield;
    this.stats.arsenalPeak = Math.max(this.stats.arsenalPeak, p.arsenal);
  },
  _syncOrbitals() {
    const p = this.player, count = p.shipId === 'wraith' ? Math.min(ORBITALS_SHOWN, p.signature) : 0;
    while (p.orbitals.length > count) p.orbitals.pop();
    while (p.orbitals.length < count) p.orbitals.push({ x: p.x, y: p.y, angle: 0, cool: 0, fire: 0 });
    p.orbitals.forEach((o, i) => {
      o.angle = (p.orbitAngle || 0) + (i / count) * Math.PI * 2;
    });
  },
  _escortBerth({ side, rank }) {
    const p = this.player, [ox, oy] = p.focus ? [20 + rank * 13, -8 - rank * 12] : ESCORT_BERTHS[p.shipId][rank];
    return [p.x + side * ox, p.y + oy];
  },
  _syncEscortSlots() {
    const p = this.player;
    while (p.escortSlots.length > p.escorts) p.escortSlots.pop();
    while (p.escortSlots.length < p.escorts) {
      const i = p.escortSlots.length, side = i % 2 ? 1 : -1;
      p.escortSlots.push({ x: p.x + side * 90, y: Math.min(900, p.y + 110), side, rank: Math.floor(i / 2) });
    }
  },
  _bomb() {
    const p = this.player;
    if (p.bombs <= 0) return;
    const special = p.specialType;
    p.bombs--;
    this.stats.bombsUsed++;
    p.invuln = Math.max(p.invuln, 2.4);
    this.flash = 0.85;
    this._hold('bomb');
    const erased = this.bullets.length;
    this.bullets.length = 0;
    keep(this.hazards, hz => hz.kind === 'emp');
    if (this.boss?.lance) {
      this.boss.lance.cancelled = true;
      this.boss.lance.active = false;
      this._event('lanceCancel', this.boss.lance.x, this.boss.lance.y);
    }
    if (special === 'barrier') {
      p.shield = Math.min(Math.max(1, p.maxShield), p.shield + 1);
      this._syncArsenal();
      this._event('shieldRestore', p.x, p.y, p.shield);
    } else if (special === 'storm' && erased) {
      const points = erased * 120;
      this._awardScore(points);
      p.wake = Math.min(1, p.wake + Math.min(0.5, erased * 0.025));
      this.stats.conversions += erased;
      this.events.push({ type: 'wakeConvert', x: p.x, y: p.y, value: erased, points });
    }
    const damage = special === 'barrier' ? 120 : special === 'storm' ? 260 : 400;
    const bossDamage = special === 'barrier' ? 100 : special === 'storm' ? 300 : 390;
    for (const e of [...this.enemies]) {
      this._damageEnemy(e, e.type === 'boss' ? bossDamage : damage, 'bomb', p.x, p.y);
      e.flash = 1;
      if (e.hp <= 0) this._killEnemy(e, true);
    }
    this._event('bomb', p.x, p.y, special);
    this._event('special', p.x, p.y, special);
  },
  _shot(shot) {
    this.shots.push(shot);
    this.stats.shotsFired++;
    return shot;
  },
  _heft() {
    const l = this.player.level;
    return l >= 25 ? 3 : l >= 14 ? 2 : l >= 7 ? 1 : 0;
  },
  _fireStretch() {
    const p = this.player, [, , full] = BATTERIES[p.weaponType].at(-3);
    if (p.level < full) return p.focus ? LIGHT_STRETCH_FOCUS : LIGHT_STRETCH;
    return HEFT_STRETCH[this._heft()];
  },
  _battery(sizes) {
    return sizes.find(([, , from]) => this.player.level >= from);
  },
  _fire() {
    const p = this.player, level = p.level, structural = Math.min(level, STREAM_CEILING), heft = this._heft(),
      stretch = this._fireStretch();
    const over = Math.max(0, level - STREAM_CEILING), scale = (1 + over * OVERPOWER_DAMAGE) * stretch,
      grow = overpowerGrowth(over);
    const hitGrow = grow * 0.5;
    if (p.weaponType === 'spread') {
      const [n, gap] = this._battery(BOLTS), center = (n - 1) / 2, r = level >= 4 ? 4.5 : 3.5;
      const damage = ((structural + 1) / n) * (p.focus ? 8 : 7) * scale;
      for (let i = 0; i < n; i++) {
        const off = i - center, edge = Math.abs(off) > center - 1 && n > 3 ? Math.sign(off) : 0;
        this._shot({
          x: p.x + off * gap * (p.focus ? 0.75 : 1),
          y: p.y - 20,
          vx: edge * (p.focus ? 16 : 62),
          vy: -960,
          r: r + grow,
          hitR: r + hitGrow,
          damage,
          kind: p.focus ? 'lance' : 'shot',
          heft,
          age: 0,
        });
      }
    } else if (p.weaponType === 'missile') {
      const [n, gap] = this._battery(CRESCENTS), center = (n - 1) / 2, full = Math.min(4, 1 + Math.ceil(structural / 2));
      for (let i = 0; i < n; i++) {
        const off = i - center;
        this._shot({
          x: p.x + off * gap,
          y: p.y - 20,
          vx: off * (p.focus ? 12 : 48),
          vy: -880,
          r: 3.8 + grow,
          hitR: 3.8 + hitGrow,
          damage: ((p.focus ? 8 : 7) * scale * full) / n,
          kind: 'shot',
          heft,
          age: 0,
        });
      }
      if (this._missileClock <= 0) {
        const count = Math.min(4, 1 + Math.floor((structural - 1) / 2));
        for (let i = 0; i < count; i++) {
          const side = count === 1 ? 0 : (i % 2 ? 1 : -1) * (1 + Math.floor(i / 2));
          this._shot({
            x: p.x + side * 17,
            y: p.y - 12,
            vx: side * 80,
            vy: -460,
            r: 6 + grow * 0.5,
            hitR: 6 + hitGrow * 0.5,
            damage: ((25 + structural * 2) * scale) / stretch,
            kind: 'missile',
            age: 0,
            targetId: null,
          });
        }
        this._missileClock = Math.max(0.42, 0.62 - structural * 0.025);
        this._event('missileLaunch', p.x, p.y, p.shipId);
      }
    } else {
      const [n, gap] = this._battery(RAILS), full = structural >= 6 ? 3 : n;
      const damage = (((p.focus ? 14 : 12) + (structural - 1) * 1.6) * scale * full) / n;
      for (let i = 0; i < n; i++)
        this._shot({
          x: p.x + (i - (n - 1) / 2) * gap,
          y: p.y - 22,
          vx: 0,
          vy: -1080,
          r: 4 + structural * 0.15 + grow,
          hitR: 4 + structural * 0.15 + hitGrow + heft * 1.5,
          damage,
          kind: 'pierce',
          heft,
          age: 0,
          pierceRemaining: 2 + Math.floor(structural / 2),
          hitIds: [],
        });
    }
    this._fireEscorts(stretch);
    p.firePulse = 1;
    this._event('shoot', p.x, p.y - 20);
  },
  _fireEscorts(stretch) {
    const p = this.player;
    if (!p.escorts || p.empTime > 0) return;
    p.escortBeat = !p.escortBeat;
    if (!p.escortBeat) return;
    const scale = 2 * (1 + (p.level - 1) * 0.04) * stretch;
    for (const slot of p.escortSlots) {
      const spread = p.focus ? 0 : slot.side * (0.035 + slot.rank * 0.02);
      if (p.shipId === 'kestrel')
        this._shot({
          x: slot.x,
          y: slot.y - 12,
          vx: spread * 870,
          vy: -960,
          r: 3.6,
          damage: 14 * scale,
          kind: 'escort',
          style: 'cannon',
          age: 0,
        });
      else if (p.shipId === 'manta')
        this._shot({ x: slot.x, y: slot.y - 12, vx: spread * 700, vy: -760, r: 3.4, damage: 8 * scale, kind: 'escort', style: 'rocket', age: 0 });
      else
        this._shot({
          x: slot.x,
          y: slot.y - 14,
          vx: 0,
          vy: -1080,
          r: 2.6,
          damage: 6.5 * scale,
          kind: 'escort',
          style: 'rail',
          age: 0,
          pierceRemaining: 2,
          hitIds: [],
        });
    }
  },
  _fireSupport() {
    const p = this.player;
    if (p.sidewinder > 0 && this._sidewinderClock <= 0) {
      const count = 2 * Math.min(p.sidewinder, 2);
      const damage = ((14 * Math.min(p.sidewinder, 3)) / (count / 2)) * (1 + Math.max(0, p.sidewinder - 3) * 0.25);
      for (let i = 0; i < count; i++) {
        const side = i % 2 ? 1 : -1, rank = Math.floor(i / 2);
        this._shot({
          x: p.x + side * (24 + rank * 9),
          y: p.y + 2 + rank * 4,
          vx: side * (150 + rank * 45),
          vy: -240 + rank * 30,
          r: 4,
          damage,
          kind: 'sidewinder',
          age: 0,
          targetId: null,
        });
      }
      this._sidewinderClock = Math.max(0.35, 1.05 - (p.sidewinder - 1) * 0.14);
      this._event('sidewinderLaunch', p.x, p.y, count);
    }
    if (p.signature > 0 && this._signatureClock <= 0) {
      if (p.shipId === 'kestrel') this._fireFlak();
      else if (p.shipId === 'manta') this._fireTorpedoes();
    }
  },
  _fireFlak() {
    const p = this.player, sig = p.signature, pairs = Math.min(4, sig);
    const damage = 12 * (1 + Math.max(0, sig - 4) * 0.1);
    const mounts = [[0.38, 20], [Math.PI - 0.5, 12], [0.72, 28], [Math.PI - 0.2, 6]];
    for (let k = 0; k < pairs; k++) {
      const [angle, wing] = mounts[k];
      for (const side of [-1, 1]) {
        const a = side * angle;
        this._shot({
          x: p.x + side * wing,
          y: p.y + (angle > 1.6 ? 12 : -6),
          vx: Math.sin(a) * 760,
          vy: -Math.cos(a) * 760,
          r: 3.2,
          damage,
          kind: 'flak',
          eats: 2,
          ttl: FLAK_REACH,
          age: 0,
        });
      }
    }
    this._signatureClock = Math.max(0.2, 0.6 - sig * 0.05);
  },
  _fireTorpedoes() {
    const p = this.player, sig = p.signature, count = Math.min(3, 1 + Math.floor((sig - 1) / 2));
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : count === 2 ? (i ? 16 : -16) : (i - 1) * 22;
      this._shot({
        x: p.x + off,
        y: p.y - 4,
        vx: 0,
        vy: -120,
        r: 6.5,
        damage: 55 * (1 + (sig - 1) * 0.15),
        kind: 'torpedo',
        age: 0,
        pierceRemaining: 99,
        hitIds: [],
      });
    }
    this._signatureClock = Math.max(0.55, 1.5 - sig * 0.12);
    this._event('torpedoLaunch', p.x, p.y, count);
  },
  _orbitalHaste() {
    return 1 + Math.max(0, this.player.signature - ORBITALS_SHOWN) * 0.15;
  },
  _updateArsenal(h, firing) {
    const p = this.player;
    if (p.reflector > 0) {
      p.reflector = Math.max(0, p.reflector - h);
      if (p.reflector <= 0) this._event('reflectorDown', p.x, p.y, 0);
    }
    this._syncEscortSlots();
    for (const slot of p.escortSlots) {
      const [tx, ty] = this._escortBerth(slot);
      const k = Math.min(1, h * (15 - slot.rank * 2));
      slot.x += (this._clamp(tx, 12, 528) - slot.x) * k;
      slot.y += (ty - slot.y) * k;
    }
    if (p.orbitals.length) {
      const haste = this._orbitalHaste();
      p.orbitAngle = ((p.orbitAngle || 0) + h * 2.4) % (Math.PI * 2);
      const n = p.orbitals.length, scale = 1 + (p.level - 1) * 0.04;
      p.orbitals.forEach((o, i) => {
        o.angle = p.orbitAngle + (i / n) * Math.PI * 2;
        o.x = p.x + Math.cos(o.angle) * ORBIT_RADIUS;
        o.y = p.y + Math.sin(o.angle) * ORBIT_RADIUS * 0.82;
        o.cool = Math.max(0, o.cool - h * haste);
        o.fire = Math.max(0, (o.fire || 0) - h);
        if (firing && o.fire <= 0) {
          this._shot({ x: o.x, y: o.y - 6, vx: 0, vy: -960, r: 3, damage: 12 * scale, kind: 'orbital', age: 0 });
          o.fire = 0.64 / haste;
        }
      });
    }
  },
};
