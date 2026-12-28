import { ACT_TWO_STAGE } from './constants.js';

export const HUNTER = {
  first: 13, again: 42, early: 6, clear: 19, crowd: 8, eager: { first: 7, clear: 15, crowd: 14 }, warn: 1.5, from: 960, flank: 216, top: 196, rise: 1.25,
  round: [172, 58], spin: 0.95, stays: 13, opens: 0.7, every: 1.7, alone: 0.6, rounds: 6, gap: 0.07, jaw: 0.1, shot: 285, leave: 420, medals: 5, par: 30,
};
const LARGE = new Set(['hull', 'foundry', 'station', 'periscope', 'satellite', 'heron', 'giant']);

export const HUNTERS = { hunter: { update: '_updateHunter', fall: '_fellHunter', stays: true } };
export const HUNTER_SPECS = { hunter: [1250, 17, 0, 2500] };

export const hunters = {
  _callHunters(h) {
    const H = HUNTER, { dread } = this;
    if (this.stage < ACT_TWO_STAGE || !dread.struck || this._transition > 0 || this.boss) return;
    const eager = dread.first && !dread.called;
    dread.hunt = (dread.hunt ?? (eager ? H.eager : H).first) - h;
    if (dread.hunt > 0 || !this._skyIsOpen(eager)) return;
    dread.hunt = H.again;
    dread.called = true;
    const hp = HUNTER_SPECS.hunter[0] * this._mettle(H.par) * this._actTwoScale('hunter');
    for (const side of [-1, 1]) {
      this._tell(270 + side * H.flank, 874, 0, -1, H.warn + 0.3);
      this._enter('hunter', 270 + side * H.flank, H.from, { side, hp, maxHp: hp, state: 'stalk', phasing: true, aim: -Math.PI / 2 });
    }
    this._event('hunters', 270, 874, 'call');
  },
  _skyIsOpen(eager) {
    const H = HUNTER, { clear, crowd: most } = eager ? H.eager : H, t = this.stageTime, crowd = this.enemies.filter(e => !e.dead);
    return t > H.early && t < this.stageGoal[this.stage] - clear && crowd.length <= most && (eager || !(this.hazards.length || crowd.some(e => LARGE.has(e.type))));
  },
  _updateHunter(e, h, p) {
    const H = HUNTER, t = e.age - e.since, { x, y } = e;
    if (e.state === 'stalk') {
      if (t < H.warn) return;
      e.phasing = false;
      this._turn(e, 'rise');
    } else if (e.state === 'rise') {
      const k = Math.min(1, t / H.rise);
      e.x = 270 + e.side * (H.flank + (H.round[0] - H.flank) * k * k);
      e.y = H.top + (H.from - H.top) * (1 - k) ** 1.4;
      if (k === 1) {
        e.fireAt = e.age + H.opens + (e.side > 0 ? H.every / 2 : 0);
        this._turn(e, 'circle', false);
      }
    } else if (e.state === 'circle') this._circle(e, h, p, t);
    else {
      e.climb = Math.min(H.leave, (e.climb || 0) + H.leave * 1.5 * h);
      e.y -= e.climb * h;
      e.x += e.side * 40 * h;
      if (e.y < -50) {
        e.dead = true;
        if (!this._pack(e)) this._event('hunters', this._clamp(e.x, 0, 540), 0, 'home');
      }
    }
    this._track(e, h, x, y);
    e.aim = e.state === 'circle' ? this._turnTowards(e.aim, e, p, 5 * h) : -Math.PI / 2;
  },
  _circle(e, h, p, t) {
    const H = HUNTER, a = (e.side > 0 ? 0 : Math.PI) + H.spin * t, mate = this._pack(e);
    e.x += (270 + (p.x - 270) * 0.3 + H.round[0] * Math.cos(a) - e.x) * Math.min(1, h * 5);
    e.y += (H.top + H.round[1] * Math.sin(a) - e.y) * Math.min(1, h * 5);
    if (t >= H.stays || !this.dread || this._heralding()) {
      e.burstLeft = 0;
      this._turn(e, 'leave');
      return;
    }
    if (e.age >= e.fireAt && this._mayFire(e, p)) {
      this._load(e, H.rounds);
      e.jaw = e.x < p.x ? 1 : -1;
      e.fireAt = e.age + H.every * (mate ? 1 : H.alone);
    }
    this._runBurst(e, h, H.gap, () => {
      const at = Math.atan2(p.y - e.y, p.x - e.x);
      this._bullet(e.x, e.y + 8, at + e.jaw * H.jaw * (e.burstLeft - 1), this._vel(H.shot), 'cyan', 4.4);
    });
  },
  _pack(e) {
    return this.enemies.find(o => o !== e && o.type === 'hunter' && !o.dead);
  },
  _fellHunter(e) {
    const mate = this._pack(e);
    this._payMedals(e, HUNTER.medals);
    if (mate) mate.drop = 'shield';
    else this._event('hunters', e.x, e.y, 'down');
  },
};
