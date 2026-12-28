import { SALVAGE_GRACE } from './pickups.js';
import { ACT_TWO_TYPES, CAST, CHILD_TYPES } from './enemies.js';

const CONTACT = 0.72;
const NO_CONTACT_TYPES = new Set(['hull', 'hullTurret', 'foundry', 'foundryBay', 'tailGunner', 'station', 'stationTurret', 'tether', 'heron', 'giantPart', 'postman', 'crane']);
const LONG_TYPES = new Set(['hull', 'foundry', 'station']);
const ESCAPE_TYPES = new Set(['interceptor', 'scavenger', 'torpedoEnemy', 'boxBomber', 'skyAce', 'drone', 'echo']);

export const collisions = {
  _collide() {
    const p = this.player;
    if (this.stage === 6) this._breakFragile();
    this._meetTargets();
    if (p.roll > 0) this._rollStrike();
    if (p.signature > 0 && p.shipId === 'kestrel') this._flakScreen();
    if (p.shipId === 'manta') this._torpedoBow();
    this._meetBullets();
    if (this.mode === 'gameover') return;
    this._meetCraft();
    if (this.mode === 'gameover') return;
    this._meetBeams();
    if (this.mode === 'gameover') return;
    this._meetEscorts();
    this._takePickups();
  },
  _meetCraft() {
    const p = this.player;
    if (p.invuln > 0) return;
    const e = this._rammedBy(p, p.r);
    if (!e) return;
    this._hurtPlayer(p.x, p.y);
    if (this.mode === 'gameover' || e.type === 'boss') return;
    e.hp -= 80;
    this._struck(e, 'ram', p.x, p.y);
    if (e.hp <= 0) this._killEnemy(e);
  },
  _rammedBy(body, r) {
    const enemies = this.enemies;
    for (let i = 0; i < enemies.length; i++) {
      const o = enemies[i];
      if (!o.dead && !o.hidden && !o.phasing && !o.afloat && !o.asleep && !NO_CONTACT_TYPES.has(o.type) && this._craftTouches(o, body, r)) return o;
    }
    return undefined;
  },
  _craftTouches(e, body = this.player, r = this.player.r) {
    const dx = body.x - e.x, dy = this._alongside(body.y - e.y, body.long || 0);
    const shapes = e.shapes;
    if (shapes) {
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i], rw = s[2] * CONTACT + r, rh = s[3] * CONTACT + r;
        const ddx = (dx - s[0]) / rw, ddy = (dy - s[1]) / rh;
        if (ddx * ddx + ddy * ddy < 1) return true;
      }
      return false;
    }
    const reach = r + e.r * 0.66;
    return dx * dx + dy * dy < reach * reach;
  },
  _meetBeams() {
    const p = this.player, lance = this.boss?.lance;
    if (lance?.active && !this.boss.dead && p.invuln <= 0 && Math.abs(p.x - lance.x) < lance.width / 2 + p.r && p.y + p.r > lance.y) {
      this._hurtPlayer(lance.x, p.y);
      if (this.mode === 'gameover') return;
    }
    if (p.invuln > 0 || p.roll > 0) return;
    const hazards = this.hazards;
    let bar = null;
    for (let i = 0; i < hazards.length; i++) {
      const o = hazards[i];
      if (o.kind === 'laser' && o.state === 'fire' && this._laserTouches(o, p)) {
        bar = o;
        break;
      }
    }
    if (bar && !(bar.mirror && this._ghostsTake(bar))) this._hurtPlayer(p.x, p.y);
  },
  _takePickups() {
    const p = this.player;
    for (const item of this.pickups) {
      if (item.dead || (item.salvage && item.age < SALVAGE_GRACE && this._transition <= 0)) continue;
      const dx = item.x - p.x, dy = item.y - p.y;
      if (dx * dx + dy * dy < (item.r + 16) ** 2) {
        item.dead = true;
        this._collect(item);
      }
    }
  },
  _cleanup() {
    const enemies = this.enemies;
    let station = null;
    if (this.stage === 6) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e.type === 'station' && !e.dead && e.state === 'leave' && e.y + e.h < 0) {
          station = e;
          break;
        }
      }
    }
    let kept = 0;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      if (!this._gone(e) && !(station && (e === station || (e.type === 'stationTurret' && e.parentId === station.id)))) {
        enemies[kept++] = e;
      } else if (CHILD_TYPES.has(e.type)) this._childLost(e);
      else if (e.squad) this._leaveSquad(e);
    }
    enemies.length = kept;

    const bullets = this.bullets;
    kept = 0;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (!b.dead && b.x > -35 && b.x < 575 && b.y > -180 && b.y < 945) bullets[kept++] = b;
    }
    bullets.length = kept;

    const shots = this.shots;
    kept = 0;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (!s.dead && s.y > -40 && s.y < 940 && s.x > -30 && s.x < 570) shots[kept++] = s;
    }
    shots.length = kept;

    const pickups = this.pickups;
    kept = 0;
    for (let i = 0; i < pickups.length; i++) {
      const item = pickups[i];
      if (!item.dead && item.y < 950) pickups[kept++] = item;
    }
    pickups.length = kept;
  },
  _gone(e) {
    if (e.ring || CAST[e.type]?.stays || (e.berth && e.age < 1)) return false;
    return (
      (e.vy < 0 && e.y < -60 && !ACT_TWO_TYPES.has(e.type)) ||
      (LONG_TYPES.has(e.type) ? e.y - e.h >= 920 : e.y >= (e.hidden ? 1200 : 990)) ||
      e.x <= -130 ||
      e.x >= 670 ||
      (e.y < -110 && e.age > 1 && ESCAPE_TYPES.has(e.type))
    );
  },
};
