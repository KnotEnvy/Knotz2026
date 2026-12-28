import { panOf } from './voices.js';

const PULLED = 215, FORGET = 0.7, LAST = 1.2, GONE = 900, OUT = 895;
const CLIMB = [0, 4, 2, 7, 4, 9, 7, 12, 9, 14, 12, 16, 14, 19], TOP = [16, 19, 21, 19], POURING = 5, POUR = 0.72, THIN = 0.1, FLOWN = 0.32, FLOCK = 4;
const COMMON = new Set(['score', 'power']);
const PICKED = { power: 'pick.power', shield: 'pick.shield', bomb: 'pick.bomb', life: 'pick.life', score: 'pick.score', escort: 'pick.escort', sidewinder: 'pick.sidewinder', signature: 'pick.signature', reflector: 'reflector.up' };
const tone = n => 2 ** ((CLIMB[n] ?? TOP[(n - CLIMB.length) % TOP.length]) / 12);

export class Finds {
  constructor(sounds) {
    this.sounds = sounds;
    this.seen = new Map();
    this._livePickups = new Set();
    this.broken = new WeakSet();
    this.run = 0;
    this.at = this.rung = this.poured = this.drawn = -9;
    this.side = 1;
  }
  picked(value, x) {
    const name = PICKED[value] ?? 'pick.score';
    if (name !== 'pick.escort') return this.sounds.play(name, { x });
    const to = panOf(x);
    this.side = -this.side;
    return this.sounds.play(name, { sweep: [Math.max(-1, Math.min(1, to + 0.75 * this.side)), to] });
  }
  medal(e, t) {
    const { sounds } = this;
    if (!sounds.once('medal')) return;
    if (t - this.at > FORGET) this.run = 0;
    this.at = t;
    const k = this.run++, tier = (Number(e.value) || 1) * 0.6;
    if (k >= POURING && t - this.poured > POUR) {
      this.poured = t;
      sounds.play('medal.pour', { x: e.x, gain: Math.min(3, (k - POURING) * 0.25), rate: 1 + Math.min(0.26, k * 0.012) });
    }
    if (k > POURING && t - this.rung < THIN) return;
    this.rung = t;
    sounds.play('medal', { x: e.x, gain: tier - (k && Math.min(6, 3 + k * 0.4)), rate: tone(k), delay: k > POURING ? 0.02 * sounds.random() : 0 });
  }
  salvaged(e, rate) {
    for (const f of this.seen.values()) if (f.item.salvage && f.item.dead && !f.told && f.item.life < LAST && f.item.type === e.value) {
      f.told = true;
      return this.sounds.play('salvage.last', { x: e.x });
    }
    return this.sounds.play('salvage.get', { x: e.x, rate });
  }
  watch(game, dt, s, t) {
    const quiet = s.interlude >= 0, pickups = game.pickups, live = this._livePickups;
    live.clear();
    if (pickups) {
      for (let i = 0; i < pickups.length; i++) {
        const item = pickups[i];
        live.add(item);
        const f = this.seen.get(item.id);
        if (!f) this.seen.set(item.id, { item, x: item.x, y: item.y });
        else {
          if (!f.drawn && !quiet && !item.dead && Math.hypot(item.x - f.x, item.y - f.y) > PULLED * dt && item.age > 0.8) {
            f.drawn = true;
            if (t - this.drawn > 0.25) this.sounds.play('pick.draw', { x: item.x, rate: COMMON.has(item.type) ? 1 : 1.12 });
            this.drawn = t;
          }
          f.x = item.x;
          f.y = item.y;
        }
      }
    }
    if (this.seen.size) {
      for (const [id, { item }] of this.seen)
        if (item.dead || !live.has(item)) {
          this.seen.delete(id);
          if (!item.dead && !quiet && item.y > GONE) this.sounds.play('pick.missed', { x: item.x, gain: COMMON.has(item.type) ? -3 : 0 });
        }
    }
    let flown = 0, x = 0;
    const medals = game.medals;
    if (medals) {
      for (let i = 0; i < medals.length; i++) {
        const m = medals[i];
        if (m.laid) {
          if (m.y > OUT && m.route.left < m.route.total && !this.broken.has(m.route)) {
            this.broken.add(m.route);
            this.sounds.play('pick.missed', { x: m.x, gain: -3, rate: 1.19 });
          }
        } else if (m.age >= FLOWN && m.age - dt < FLOWN) {
          flown++;
          x += m.x;
        }
      }
    }
    if (!flown) return;
    this.flock = (t - (this.flew ?? -9) < 0.3 ? this.flock : 0) + flown;
    this.flew = t;
    if (this.flock < FLOCK || t - this.drawn < 0.8) return;
    this.drawn = t;
    this.sounds.play('pick.draw', { x: x / flown, gain: -2 + Math.min(3, this.flock * 0.2), rate: 1.19 });
  }
}
