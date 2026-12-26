import { ACT_TWO_STAGE } from './constants.js';
import { SHIELD_CAP, MAX_BOMBS } from './player.js';
import { MAX_ESCORTS } from './arsenal.js';
import { RESCUE_THREAT } from './threat.js';

export const SALVAGE_LIFE = 9;
const SALVAGE_MAX_TOKENS = 10;
export const SALVAGE_GRACE = 0.8;
const SALVAGE_BURST = [200, 340];
const SALVAGE_BOUNDS = { left: 24, right: 516, top: 70, bottom: 860 };
const SALVAGE_MAGNET = 84;
const SALVAGE_MAGNET_FOCUS = 130;
const PICKUP_MAGNET = 130;
const PICKUP_MAGNET_FOCUS = 170;
const PICKUP_DRIFT = 38;
export const ROLL_MAGNET_TIME = 0.35;
const ROLL_MAGNET_SCALE = 1.8;
const SCATTER_BURN = 0.2;
const REFLECTOR_PICKUP = 6;
const DROP_WEIGHTS = [['power', 50], ['escort', 12], ['sidewinder', 12], ['signature', 9], ['shield', 9], ['reflector', 8]];
const EQUIPMENT_WEIGHTS = DROP_WEIGHTS.filter(([type]) => type !== 'power');
export const BONUS_LADDER = ['escort', 'sidewinder', 'signature', 'power', 'reflector', 'shield'];
const BONUS_CYCLE = ['sidewinder', 'escort', 'signature', 'reflector', 'shield'];
const SCAVENGER_CALL = 0.6;

export const pickups = {
  _drop(x, y, type, vx = 0) {
    const item = { id: ++this._pickupId, x, y, r: 16, type, age: 0, vy: 95 };
    if (vx) item.vx = vx;
    this.pickups.push(item);
    this._event('drop', x, y, type);
    return item;
  },
  _dropMany(x, y, types) {
    types.forEach((entry, i) => {
      const item = this._drop(x, y, entry.type || entry, (i - (types.length - 1) / 2) * 70);
      if (entry.recovery) {
        item.recovery = true;
        if (entry.value > 1) item.value = entry.value;
        Object.assign(this.events.at(-1), { recovery: true, amount: entry.value || 1 });
      }
    });
  },
  _canHold(type) {
    const p = this.player;
    return type === 'escort' ? p.escorts < MAX_ESCORTS : type === 'shield' ? p.shield < SHIELD_CAP : true;
  },
  _rollTable(table) {
    let roll = this._rand() * table.reduce((sum, [, w]) => sum + w, 0);
    for (const [type, weight] of table) {
      if ((roll -= weight) < 0) return type;
    }
    return table[0][0];
  },
  _randomDropType(equipmentOnly = false) {
    const type = this._rollTable(equipmentOnly ? EQUIPMENT_WEIGHTS : DROP_WEIGHTS);
    if (this._canHold(type)) return type;
    return equipmentOnly ? this._rollTable(EQUIPMENT_WEIGHTS.filter(([t]) => this._canHold(t))) : null;
  },
  _bonusDropType() {
    let type = 'sidewinder';
    for (let tries = 0; tries <= BONUS_CYCLE.length; tries++) {
      const i = this._bonusIndex++;
      type = i < BONUS_LADDER.length ? BONUS_LADDER[i] : BONUS_CYCLE[(i - BONUS_LADDER.length) % BONUS_CYCLE.length];
      if (this._canHold(type)) break;
    }
    return type;
  },
  _updatePickups(h) {
    const p = this.player, interlude = this._transition > 0;
    for (const item of this.pickups) {
      if (item.dead) continue;
      item.age += h;
      const dx = p.x - item.x, dy = p.y - item.y, dist = Math.hypot(dx, dy);
      if (interlude) {
        if (item.y > -20 && dist > 1) {
          const speed = Math.min(900, 260 + item.age * 120);
          item.x += (dx / dist) * Math.min(dist, speed * h);
          item.y += (dy / dist) * Math.min(dist, speed * h);
        }
        continue;
      }
      if (item.salvage) {
        const damp = Math.min(1, h * 1.4);
        item.vx -= item.vx * damp;
        item.vy += (24 - item.vy) * damp;
        item.x += item.vx * h;
        item.y += item.vy * h;
        const b = SALVAGE_BOUNDS;
        if (item.x < b.left) {
          item.x = b.left;
          item.vx = Math.abs(item.vx) * 0.8;
        } else if (item.x > b.right) {
          item.x = b.right;
          item.vx = -Math.abs(item.vx) * 0.8;
        }
        if (item.y < b.top) {
          item.y = b.top;
          item.vy = Math.abs(item.vy) * 0.8;
        } else if (item.y > b.bottom) {
          item.y = b.bottom;
          item.vy = -Math.abs(item.vy) * 0.6;
        }
        item.life -= h;
        if (item.life <= 0) {
          item.dead = true;
          this.stats.salvageLost += item.value || 1;
          this._event('salvageExpire', item.x, item.y, item.type);
          continue;
        }
      } else {
        item.y += item.vy * h;
        item.x += this._clamp(dx, -1, 1) * Math.min(Math.abs(dx), PICKUP_DRIFT * h);
        if (item.vx) {
          item.x = this._clamp(item.x + item.vx * h, 24, 516);
          item.vx *= 1 - Math.min(1, h * 3);
        }
      }
      if (item.salvage && item.age < SALVAGE_GRACE) continue;
      const attract =
        (item.salvage ? (p.focus ? SALVAGE_MAGNET_FOCUS : SALVAGE_MAGNET) : p.focus ? PICKUP_MAGNET_FOCUS : PICKUP_MAGNET) *
        (p.magnetBoost > 0 ? ROLL_MAGNET_SCALE : 1);
      if (dist < attract && dist > 1) {
        const speed = 230 + (attract - dist) * 3;
        item.x += (dx / dist) * speed * h;
        item.y += (dy / dist) * speed * h;
      }
    }
  },
  _collect(item) {
    const p = this.player, value = Math.max(1, Math.floor(item.value || 1));
    let reported = item.type;
    this.stats.pickups++;
    if (item.type === 'power') this._increasePower(value);
    else if (item.type === 'escort') this._addEscorts(value);
    else if (item.type === 'sidewinder') {
      p.sidewinder += value;
      this._syncArsenal();
    } else if (item.type === 'shield') this._addShield(value, p.shipId === 'manta' ? 2 : 1);
    else if (item.type === 'reflector') this._addReflector(REFLECTOR_PICKUP * value);
    else if (item.type === 'signature') this._addSignature(value);
    else if (item.type === 'bomb') {
      if (p.bombs >= MAX_BOMBS) {
        this._increasePower(1);
        reported = 'power';
      } else p.bombs++;
    }
    if (item.salvage) {
      this.stats.salvageRecovered += value;
      this.events.push({ type: 'salvageRecover', x: item.x, y: item.y, value: item.type, amount: value });
    } else this._event('pickup', item.x, item.y, reported);
    if (item.tag) this.events.at(-1).tag = item.tag;
  },
  _scatterArsenal(x, y) {
    const p = this.player;
    const levels = p.level - 1, burned = Math.floor(levels * SCATTER_BURN), kept = levels - burned;
    const pools = [
      ['power', kept, Math.min(kept, 6, Math.ceil(kept / 3))], ['escort', p.escorts / 2, p.escorts / 2], ['sidewinder', p.sidewinder, p.sidewinder],
      ['signature', p.signature, p.signature],
    ]
      .filter(([, amount]) => amount > 0)
      .map(([type, amount, tokens]) => ({ type, amount, tokens: Math.max(1, tokens) }));
    if (p.reflector > 0) {
      p.reflector = 0;
      this._event('reflectorDown', p.x, p.y, 0);
    }
    if (!levels && !pools.length) return 0;
    let total = pools.reduce((sum, pool) => sum + pool.tokens, 0);
    while (total > SALVAGE_MAX_TOKENS) {
      let pick = null;
      for (const pool of pools) if (pool.tokens > 1 && (!pick || pool.amount / pool.tokens < pick.amount / pick.tokens)) pick = pool;
      if (!pick) break;
      pick.tokens--;
      total--;
    }
    const tokens = [];
    for (const pool of pools)
      for (let i = 0; i < pool.tokens; i++) {
        const value = Math.floor(pool.amount / pool.tokens) + (i < pool.amount % pool.tokens ? 1 : 0);
        tokens.push({ type: pool.type, value });
      }
    const offset = this._rand() * Math.PI * 2;
    if (this._theft()) this._launchTethers(tokens, x, y);
    else
      tokens.forEach((token, i) => {
        const angle = offset + (i / tokens.length) * Math.PI * 2 + this._range(-0.25, 0.25),
          speed = this._range(SALVAGE_BURST[0], SALVAGE_BURST[1]);
        this.pickups.push({
          id: ++this._pickupId,
          x: this._clamp(x, SALVAGE_BOUNDS.left, SALVAGE_BOUNDS.right),
          y: this._clamp(y, SALVAGE_BOUNDS.top, SALVAGE_BOUNDS.bottom),
          r: 18,
          type: token.type,
          age: 0,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          salvage: true,
          value: token.value,
          life: SALVAGE_LIFE,
        });
      });
    const dropped = tokens.reduce((sum, token) => sum + token.value, 0);
    p.level = p.power = 1;
    p.escorts = 0;
    p.escortSlots.length = 0;
    p.sidewinder = 0;
    p.signature = 0;
    this._resetEmp();
    this._syncOrbitals();
    this._syncArsenal();
    this.stats.scatters++;
    if (this.stage >= ACT_TWO_STAGE && !this.boss && this._transition <= 0) {
      this._scavengerCall = this.time + SCAVENGER_CALL;
      this._scavengerFlank = this.threat >= RESCUE_THREAT;
    }
    this.events.push({ type: 'arsenalScatter', x, y, value: dropped, tokens: tokens.length, burned });
    return tokens.length;
  },
  _releaseCarried(e) {
    const c = this._spillCarried(e);
    if (c) this._event('scavengerDrop', e.x, e.y, c.type);
  },
  _spillCarried(e) {
    const c = e.carrying;
    if (!c) return null;
    e.carrying = null;
    this.pickups.push({
      id: ++this._pickupId,
      x: this._clamp(e.x, SALVAGE_BOUNDS.left, SALVAGE_BOUNDS.right),
      y: this._clamp(e.y, SALVAGE_BOUNDS.top, SALVAGE_BOUNDS.bottom),
      r: 18,
      type: c.type,
      age: SALVAGE_GRACE,
      vx: 0,
      vy: 60,
      salvage: true,
      value: c.value,
      life: Math.max(5, c.life || 0),
    });
    return c;
  },
};
