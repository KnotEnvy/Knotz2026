import { SALVAGE_GRACE } from './pickups.js';

const SCAVENGER_CAP = 4;
const SCAVENGER_SPEED = 330;

export const scavengers = {
  _answerScavengerCall() {
    if (!this._scavengerCall || this.time < this._scavengerCall) return;
    this._scavengerCall = 0;
    if (this._transition <= 0 && !this.boss) this._launchScavengers(2, null, false, this._scavengerFlank ? this._salvageHeight() : null);
  },
  _salvageHeight() {
    let sum = 0, n = 0;
    for (const item of this.pickups)
      if (item.salvage && !item.dead) {
        sum += item.y;
        n++;
      }
    return n ? this._clamp(sum / n - 40, 140, 720) : null;
  },
  _launchScavengers(count, from, beat = false, flankY = null) {
    let live = 0;
    for (const e of this.enemies) if (e.type === 'scavenger' && !e.dead) live++;
    count = Math.min(count, SCAVENGER_CAP - live);
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      if (flankY != null) {
        this._enemy('scavenger', side > 0 ? 552 : -12, flankY - i * 40, {
          vx: -side * SCAVENGER_SPEED * 0.8,
          vy: 0,
          leaveAt: 8,
          fireAt: 1.4 + i * 0.3,
        });
        continue;
      }
      const x = from ? from.x + side * (70 + i * 18) : side > 0 ? 520 : 20, y = from ? from.y + 30 : -18 - i * 20;
      this._enemy('scavenger', x, y, { vx: -side * 60, vy: from ? 160 : 120, leaveAt: beat ? 11 : 8, fireAt: 1.4 + i * 0.3 });
    }
    return count;
  },
  _updateScavenger(e, h, p) {
    if (e.carrying) {
      this._fleeWithSalvage(e, h);
      return;
    }
    const target = this._salvageTarget(e), leaving = e.age >= e.leaveAt;
    if (target) this._steerScavenger(e, h, target.x, target.y, SCAVENGER_SPEED);
    else if (leaving) this._steerScavenger(e, h, e.x, -80, 300);
    else this._steerScavenger(e, h, p.x + Math.sin(e.age * 1.1 + e.seed * 6) * 140, Math.max(110, p.y - 330), 210);
    if (target) {
      if (Math.hypot(target.x - e.x, target.y - e.y) < 15) this._stealSalvage(e, target);
      return;
    }
    if (leaving && e.y < -40) {
      e.dead = true;
      return;
    }
    if (e.age >= e.fireAt && e.y < p.y - 120 && this._mayFire(e, p)) {
      this._aimed(e.x, e.y + 8, p.x, p.y, this._vel(215), 'rose', 4.2);
      e.fireAt = e.age + 3 * this._pace();
    }
  },
  _fleeWithSalvage(e, h) {
    e.vy = Math.max(-390, e.vy - 620 * h);
    e.vx *= 1 - Math.min(1, h * 2);
    e.x += e.vx * h;
    e.y += e.vy * h;
    e.angle = Math.atan2(-e.vx, e.vy);
    if (e.y >= -30) return;
    this.stats.salvageLost += e.carrying.value || 1;
    this._event('scavengerEscape', e.x, 0, e.carrying.type);
    e.dead = true;
  },
  _salvageTarget(e) {
    const chosen = this.pickups.find(item => item.id === e.targetPickupId && !item.dead && item.salvage);
    if (chosen) return chosen;
    let nearest = null, best = Infinity;
    for (const item of this.pickups) {
      if (item.dead || !item.salvage || item.age < SALVAGE_GRACE * 0.5) continue;
      const d = (item.x - e.x) ** 2 + (item.y - e.y) ** 2;
      if (d < best) {
        best = d;
        nearest = item;
      }
    }
    e.targetPickupId = nearest?.id ?? null;
    return nearest;
  },
  _steerScavenger(e, h, x, y, speed) {
    const dx = x - e.x, dy = y - e.y, len = Math.hypot(dx, dy) || 1, k = Math.min(1, h * 4);
    e.vx += ((dx / len) * speed - e.vx) * k;
    e.vy += ((dy / len) * speed - e.vy) * k;
    e.x += e.vx * h;
    e.y += e.vy * h;
    e.angle = Math.atan2(-e.vx, e.vy);
  },
  _stealSalvage(e, item) {
    item.dead = true;
    e.carrying = { type: item.type, value: item.value || 1, life: item.life };
    e.targetPickupId = null;
    e.vy = Math.min(e.vy, 0);
    this._event('scavengerSteal', e.x, e.y, item.type);
  },
};
