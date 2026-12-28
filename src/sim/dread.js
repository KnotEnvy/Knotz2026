import { keep } from './lists.js';

export const STRIKE_AT = 0.12;
const REACH = 300, RATTLE = 1.5, COVER = 0.6;

export const dread = {
  _resetDread(risen = false) {
    this.dread = risen ? { age: 60, first: false, struck: true } : null;
    this._risen = risen;
  },
  _feelPower(h) {
    const p = this.player, full = this._heft() === 3;
    if (!full) {
      if (this.dread) this._event('powerFade', p.x, p.y);
      this.dread = null;
      return;
    }
    if (!this.dread) this._ascend();
    this.dread.age += h;
    if (!this.dread.struck && this.dread.age >= STRIKE_AT) this._callDown();
    this._callHunters(h);
  },
  _ascend() {
    const p = this.player, first = !this._risen;
    this._risen = true;
    this.dread = { age: 0, first, struck: !first };
    if (first) {
      this._drag('rise');
      p.invuln = Math.max(p.invuln, COVER);
    }
    this._event('fullPower', p.x, p.y, first ? 2 : 1);
  },
  _callDown() {
    const p = this.player, near = o => Math.hypot(o.x - p.x, o.y - p.y) < REACH, burnt = [];
    this.dread.struck = true;
    keep(this.bullets, b => {
      if (!near(b)) return true;
      burnt.push([b.x, b.y]);
      return false;
    });
    if (burnt.length) this._event('ceasefire', p.x, p.y, burnt.length).shots = burnt;
    for (const e of this.enemies) {
      if (e.dead || e === this.boss || e.y < 0) continue;
      e.rattle = this.time + RATTLE;
      if (e.burstLeft) e.burstLeft = 0;
    }
    this._event('fullStrike', p.x, p.y);
  },
};
