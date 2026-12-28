import { keep } from './lists.js';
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
    return this.enemies.find(o => !o.dead && !o.hidden && !o.phasing && !o.afloat && !o.asleep && !NO_CONTACT_TYPES.has(o.type) && this._craftTouches(o, body, r));
  },
  _craftTouches(e, { x, y, long = 0 } = this.player, r = this.player.r) {
    const dx = x - e.x, dy = this._alongside(y - e.y, long);
    return e.shapes
      ? e.shapes.some(([ox, oy, w, h]) => ((dx - ox) / (w * CONTACT + r)) ** 2 + ((dy - oy) / (h * CONTACT + r)) ** 2 < 1)
      : dx * dx + dy * dy < (r + e.r * 0.66) ** 2;
  },
  _meetBeams() {
    const p = this.player, lance = this.boss?.lance;
    if (lance?.active && !this.boss.dead && p.invuln <= 0 && Math.abs(p.x - lance.x) < lance.width / 2 + p.r && p.y + p.r > lance.y) {
      this._hurtPlayer(lance.x, p.y);
      if (this.mode === 'gameover') return;
    }
    if (p.invuln > 0 || p.roll > 0) return;
    const bar = this.hazards.find(o => o.kind === 'laser' && o.state === 'fire' && this._laserTouches(o, p));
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
    const station = this.enemies.find(e => e.type === 'station' && !e.dead && e.state === 'leave' && e.y + e.h < 0);
    keep(this.enemies, e => {
      if (e.dead) return false;
      if (!this._gone(e) && !(station && (e === station || (e.type === 'stationTurret' && e.parentId === station.id)))) return true;
      if (CHILD_TYPES.has(e.type)) this._childLost(e);
      else if (e.squad) this._leaveSquad(e);
      return false;
    });
    keep(this.bullets, b => !b.dead && b.x > -35 && b.x < 575 && b.y > -180 && b.y < 945);
    keep(this.shots, s => !s.dead && s.y > -40 && s.y < 940 && s.x > -30 && s.x < 570);
    keep(this.pickups, i => !i.dead && i.y < 950);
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
