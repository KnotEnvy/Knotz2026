import { ACT_TWO_STAGE } from './constants.js';

export const ACT_ONE_BEATS = [
  [
    [1.2, 'vee'],
    [3.2, 'split', { rescue: 1 }],
    [7, 'drift'],
    [10, 'wing', { lead: 'power' }],
    [14.5, 'bomber', { lead: 'shield' }],
    [21.5, 'file', { lead: 'escort' }],
    [25, 'wing', { rescue: 1 }],
    [29, 'flank'],
    [32.5, 'swarm', { recover: 1 }],
    [37.5, 'flotilla', { lead: 'sidewinder', heavy: ['power'], wraith: { lead: 'signature' } }],
    [42.5, 'mini', { heavy: ['power'] }],
    [47, 'ace', { recover: 1 }],
    [50.5, 'drift', { lead: 'signature', wraith: { lead: 'sidewinder' } }],
    [52.5, 'cross', { heavy: ['power'] }],
    [55.5, 'file', { recover: 1 }],
  ],
  [
    [1.2, 'vee'],
    [3, 'wing', { heavy: ['power'], wraith: { heavy: ['signature'] } }],
    [7, 'file', { rescue: 1 }],
    [10.5, 'turret', { heavy: ['signature'], wraith: { heavy: ['power'] } }],
    [15, 'mini', { heavy: ['power'] }],
    [20.5, 'ace', { recover: 1 }],
    [24, 'bomber', { lead: 'escort' }],
    [28.5, 'relay', { lead: 'power' }],
    [33, 'flank'],
    [36, 'turret', { rescue: 1 }],
    [40.5, 'swarm', { lead: 'sidewinder', recover: 1 }],
    [44, 'twins', { heavy: ['power'] }],
    [51, 'pincer', { recover: 1 }],
    [55, 'wing', { recover: 1 }],
    [59.5, 'relay', { heavy: ['bomb'] }],
    [63, 'turret', { recover: 1 }],
    [66, 'file', { recover: 1 }],
  ],
  [
    [1.2, 'curtain'],
    [3.6, 'route'],
    [6, 'pincer', { rescue: 1 }],
    [8.6, 'wheel'],
    [10.5, 'file', { lead: 'shield' }],
    [13.2, 'relay', { recover: 1 }],
    [16.4, 'colonnade'],
    [18, 'climb'],
    [22, 'curtain', { lead: 'signature' }],
    [24, 'fork'],
    [26.5, 'mini'],
    [32, 'ace', { recover: 1 }],
    [36, 'wing', { lead: 'escort', heavy: ['power'] }],
    [38.6, 'colonnade'],
    [41, 'relay', { recover: 1 }],
    [43.4, 'wheel'],
    [45.5, 'flank', { recover: 1 }],
    [49, 'pincer', { lead: 'reflector', rescue: 1 }],
    [51.4, 'route'],
    [53.5, 'twins', { heavy: ['power'] }],
    [59, 'turret', { recover: 1 }],
    [62.5, 'gate'],
    [64.5, 'drift', { recover: 1 }],
    [69.5, 'ace', { lead: 'bomb' }],
    [72.5, 'climb'],
    [74, 'wing', { recover: 1 }],
    [76, 'fork'],
  ],
];
export const ACT_ONE_LANES = [
  [[19, 150], [35.5, 390], [49, 175]],
  [[9, 385], [23, 155], [49, 365], [57, 185]],
  [[20.5, 380], [39.5, 180], [56.5, 360]],
];
export const ACT_ONE_HP = {
  scout: [18, 36, 60],
  wing: [26, 50, 84],
  ace: [50, 85, 150],
  bomber: [85, 250, 600],
  turret: [115, 420, 760],
  carrier: [150, 650, 1100],
  mini: [450, 2000, 3200],
};
const HOVER = 0.06;
const ACT_ONE_STAGE_PACE = [0, 1.15, 1.1, 1];
const ACT_ONE_PACE_BASE = 1.45, ACT_ONE_PACE_K = 1.3, ACT_ONE_SPEED = 0.12;
const ACT_ONE_GATES = { ace: 0.4, carrier: 0.45, wing: 0.5, turret: 0.5, mini: 0.5, bomber: 0.55, scout: 0.6 };
const ACT_ONE_SMALL = 0.12;

export const actOne = {
  _updateActOneEnemy(e, h, p) {
    if (e.wheel) this._rideWheel(e, h);
    if (!e.wheel) {
      e.x = e.baseX + e.vx * e.age + e.turnVx * Math.max(0, e.age - e.turnAt) + e.amp * Math.sin(e.age * e.freq + e.phase);
      const hovering = e.holdFor > 0 && e.y >= e.holdY;
      if (hovering) e.holdFor -= h;
      e.y += e.vy * h * (hovering ? HOVER : 1);
      e.angle = Math.atan2(e.vx + (e.age > e.turnAt ? e.turnVx : 0) + e.amp * e.freq * Math.cos(e.age * e.freq + e.phase), e.vy) * 0.35;
    }
    if (e.type === 'mini') this._midBossStep(e, h);
    if (e.echo && e.age >= e.echo.at) this._midBossEcho(e);
    if (e.age >= e.fireAt && e.y < 680 && this._mayFire(e, p)) {
      this._enemyFire(e, p);
      e.fireAt =
        e.age + e.fireRate * (this.stage < ACT_TWO_STAGE ? ACT_ONE_STAGE_PACE[this.stage] * this._actOnePace() : 1 - (this.stage - 1) * 0.08);
    }
  },
  _enemyFire(e, p) {
    const actOne = this.stage < ACT_TWO_STAGE, t = actOne ? this.threat : 0;
    const speed = (160 + this.stage * 18) * (1 + ACT_ONE_SPEED * t);
    const big = actOne && t >= (ACT_ONE_GATES[e.type] ?? 9), small = actOne && t < ACT_ONE_SMALL;
    if (e.type === 'scout') {
      if (big) this._spread(e.x, e.y + 14, p.x, p.y, 2, 0.09, speed, 'red', 4.5);
      else this._aimed(e.x, e.y + 14, p.x, p.y, speed, 'red', 4.5);
    } else if (e.type === 'wing')
      this._spread(e.x, e.y + 15, p.x, p.y, big ? 7 : small ? 3 : 5, big ? 0.1 : small ? 0.14 : 0.115, speed + 5, 'amber', 4.5);
    else if (e.type === 'bomber') this._spread(e.x, e.y + 20, p.x, p.y, big ? 9 : small ? 5 : 7, big ? 0.105 : 0.12, speed - 20, 'rose', 5);
    else if (e.type === 'ace') this._spread(e.x, e.y + 20, p.x, p.y, big ? 5 : 3, big ? 0.085 : 0.1, speed + 75, 'cyan', 4);
    else if (e.type === 'turret') this._spread(e.x, e.y + 15, p.x, p.y, big ? 7 : small ? 3 : 5, big ? 0.18 : 0.22, speed - 35, 'magenta', 5);
    else if (e.type === 'carrier') this._radial(e.x, e.y, big ? 12 : small ? 7 : 9, speed - 35, e.age * 0.7, 'amber', 5);
    else if (e.type === 'mini') this._midBossFire(e, p, speed, big, small);
  },
  _actOnePace() {
    return ACT_ONE_PACE_BASE / (1 + ACT_ONE_PACE_K * this.threat);
  },
};
