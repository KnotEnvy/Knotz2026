import { SHIP_IDS } from '../game.js';
import { ringOut } from './passes.js';

const LET_GO = 0.17, OPEN = 0.65, SETTLE = 0.4, FRESH = 1.1, decibels = v => Math.max(-60, 20 * Math.log10(Math.max(1e-3, v)));
export class Trigger {
  constructor(sounds) {
    this.sounds = sounds;
    this.front = this.run = this.deep = null;
    this.idle = 0;
    this.since = this.touched = this.contact = -9;
    this.grip = 0;
  }
  pull(e, player, t) {
    const { voices } = this.sounds, ship = SHIP_IDS.includes(player.shipId) ? player.shipId : 'kestrel',
      loop = `gun.${ship}.loop${(player.level ?? 1) >= 8 ? '.hi' : ''}`;
    this.idle = 0;
    this.x = e.x;
    if (this.front?.stopped) this.front = null;
    if (this.run?.stopped) this.run = null;
    if (!this.front) {
      this.ship = ship;
      this.since = this.began = t;
      this.contact = -9;
      voices.play('gun.' + ship, t, { x: e.x });
      this.front = voices.play(loop, t, { x: e.x, delay: 0.03, hold: 0.05 });
    } else if (this.front.name !== loop) {
      voices.stop(this.front, t, 0.05);
      this.since = t;
      this.front = voices.play(loop, t, { x: e.x, hold: 0.05 });
    }
    if (!this.run) this.run = voices.play(`gun.${ship}.run`, t, { x: e.x, gain: -60 });
  }
  touch(t, grip) {
    if (t - this.touched > FRESH) {
      this.contact = t;
      this.grip = grip;
    }
    this.touched = t;
  }
  rise(t) {
    this.since = t;
  }
  follow(player, t, dt, charged = false) {
    if (!this.front) return;
    this.idle += dt;
    if (this.idle > LET_GO) return this.release(t);
    const { voices } = this.sounds, x = player?.x ?? this.x,
      open = Math.max(Math.exp(-Math.max(0, t - this.since - OPEN) / SETTLE), this.grip * Math.exp(-Math.max(0, t - this.contact - 0.12) / 0.25)),
      turn = (open * Math.PI) / 2;
    voices.steer(this.front, t, { x, gain: decibels(Math.sin(turn)) });
    if (this.deep?.stopped) this.deep = null;
    if (!charged && this.deep) this.deep = voices.stop(this.deep, t, 0.2) ?? null;
    else if (charged && !this.deep) this.deep = voices.play('power.gun', t, { x, hold: 0.25 });
    else if (this.deep) voices.steer(this.deep, t, { x, gain: 0 });
    if (this.run) voices.steer(this.run, t, { x, gain: decibels(Math.cos(turn)) - 2 * Math.min(1, (t - this.began) / 8) });
  }
  release(t, quiet = false) {
    if (!this.front) return;
    for (const v of [this.front, this.run, this.deep]) this.sounds.voices.stop(v, t, 0.025);
    this.front = this.run = this.deep = null;
    if (!quiet) ringOut(this.sounds, this.ship, t - this.began, this.x);
  }
}
