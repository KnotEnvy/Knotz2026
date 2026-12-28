import { ACT_TWO_STAGE } from './constants.js';

export const ACT_ONE_BEATS = [
  [
    [0.2, 'hail', { rescue: 1 }],
    [3.4, 'skimL'],
    [6.2, 'angler'],
    [9.2, 'wing', { lead: 'power' }],
    [12.6, 'route'],
    [12.8, 'hush', { lasts: 3 }],
    [15.8, 'bomberLow', { lead: 'shield' }],
    [20.4, 'herons', { lead: 'escort' }],
    [22.6, 'file'],
    [24.2, 'limp'],
    [25, 'hookR', { rescue: 1 }],
    [26.4, 'anglers'],
    [28.4, 'flank'],
    [31, 'hush', { lasts: 3 }],
    [33.3, 'lighthouse', { recover: 1 }],
    [35.2, 'ambush'],
    [38.4, 'point', { lead: 'sidewinder', heavy: ['power'], wraith: { lead: 'signature' } }],
    [41.4, 'herons'],
    [44, 'mini', { heavy: ['power'] }],
    [47.6, 'flush', { lead: 'signature', recover: 1, wraith: { lead: 'sidewinder' } }],
    [50.4, 'hush', { lasts: 3 }],
    [53.2, 'aceSplit', { recover: 1 }],
    [54.2, 'fold'],
    [54.8, 'cross', { heavy: ['power'], recover: 1 }],
    [56.3, 'herald'],
  ],
  [
    [1.2, 'vee'],
    [3, 'wingSplit', { heavy: ['power'], wraith: { heavy: ['signature'] } }],
    [6.6, 'roundR', { rescue: 1 }],
    [9.5, 'fireboat', { heavy: ['signature'], wraith: { heavy: ['power'] } }],
    [12.2, 'traffic'],
    [15.6, 'mini', { heavy: ['power'] }],
    [20.4, 'aceFold', { recover: 1 }],
    [24.4, 'route'],
    [24.6, 'hush', { lasts: 2.6 }],
    [27.2, 'bomberLow', { lead: 'escort' }],
    [30, 'hookL', { lead: 'power' }],
    [31.6, 'limp'],
    [33, 'flank'],
    [35.4, 'convoy', { rescue: 1 }],
    [38.2, 'herons'],
    [40.6, 'fan', { lead: 'sidewinder', recover: 1 }],
    [42.6, 'twins', { heavy: ['power'] }],
    [49.4, 'hush', { lasts: 3 }],
    [51, 'lock', { recover: 1 }],
    [55.2, 'sluice'],
    [57, 'herons'],
    [59.4, 'pincer', { recover: 1 }],
    [61.6, 'fireboat'],
    [62.8, 'low', { recover: 1 }],
    [64.2, 'relay', { heavy: ['bomb'] }],
    [65, 'scissor'],
    [66.8, 'herald'],
  ],
  [
    [1.2, 'curtain'],
    [3.6, 'route'],
    [6, 'pincer', { rescue: 1 }],
    [8.6, 'wheel'],
    [11, 'skimL', { lead: 'shield' }],
    [13, 'colonnade'],
    [15.6, 'fold'],
    [18, 'relay', { recover: 1 }],
    [20.6, 'hookL', { lead: 'signature' }],
    [21.4, 'limp'],
    [22.8, 'fork'],
    [23, 'hush', { lasts: 2.8 }],
    [25.8, 'maelstrom', { recover: 1 }],
    [32, 'mini'],
    [35.8, 'herons', { lead: 'escort' }],
    [38.6, 'wingSplit', { heavy: ['power'] }],
    [42, 'aceSplit', { recover: 1 }],
    [44.4, 'flank', { recover: 1 }],
    [46.85, 'torch'],
    [47, 'route'],
    [47.2, 'hush', { lasts: 2.4 }],
    [49.6, 'pincer', { lead: 'reflector', rescue: 1, garrison: 1 }],
    [51.6, 'hookR'],
    [53.5, 'twins', { heavy: ['power'] }],
    [56.2, 'ambush'],
    [57, 'herons'],
    [59.4, 'low', { recover: 1 }],
    [61.4, 'gate'],
    [64.4, 'skimR', { recover: 1 }],
    [66, 'fan', { recover: 1 }],
    [66.85, 'torch'],
    [67.8, 'chase'],
    [69.6, 'colonnade', { recover: 1, garrison: 1 }],
    [71, 'roundL', { recover: 1 }],
    [72.4, 'skimR'],
    [73.2, 'aceSplit', { lead: 'bomb' }],
    [74.8, 'hookR', { recover: 1 }],
    [76.4, 'herald'],
  ],
];
export const ACT_ONE_LANES = [
  [[19.4, 150], [29.2, 390], [51.8, 175]],
  [[8.6, 385], [25, 155], [48.6, 365], [64, 185]],
  [[20, 380], [43, 180], [57.5, 360]],
];
export const ACT_ONE_HP = {
  scout: [26, 56, 98],
  wing: [44, 94, 160],
  ace: [85, 165, 290],
  bomber: [240, 640, 1400],
  turret: [150, 540, 1000],
  carrier: [340, 1150, 2000],
  mini: [540, 2300, 3700],
};
const HOVER = 0.06;
const ACT_ONE_STAGE_PACE = [0, 1.15, 1.1, 1];
const ACT_ONE_PACE_BASE = 1.45, ACT_ONE_PACE_K = 1.3, ACT_ONE_SPEED = 0.12;
const ACT_ONE_GATES = { ace: 0.4, carrier: 0.45, wing: 0.5, turret: 0.5, mini: 0.5, bomber: 0.55, scout: 0.6 };
const ACT_ONE_SMALL = 0.12;
const AMBER_GUNS = new Set(['wing', 'carrier']);

export const actOne = {
  _updateActOneEnemy(e, h, p) {
    if (e.burns && (e.burns -= h) <= 0) {
      this._killEnemy(e);
      return;
    }
    if (e.wheel) this._rideWheel(e, h);
    if (e.age >= e.peelAt) this._peelOff(e, h);
    else if (e.ring) this._rideRing(e, h);
    else if (e.course) this._flyCourse(e);
    else if (!e.wheel) {
      if (e.lee) this._slipOut(e);
      e.x = e.baseX + e.vx * e.age + e.turnVx * Math.max(0, e.age - e.turnAt) + e.amp * Math.sin(e.age * e.freq + e.phase);
      const hovering = e.holdFor > 0 && e.y >= e.holdY;
      if (hovering) e.holdFor -= h;
      e.y += e.vy * h * (hovering ? HOVER : 1);
      e.angle = Math.atan2(e.vx + (e.age > e.turnAt ? e.turnVx : 0) + e.amp * e.freq * Math.cos(e.age * e.freq + e.phase), e.vy) * 0.35;
    }
    if (e.type === 'mini') this._midBossStep(e, h);
    if (e.echo && e.age >= e.echo.at) this._midBossEcho(e);
    if (e.age >= e.fireAt && e.y < 680 && this._mayFire(e, p) && !(AMBER_GUNS.has(e.type) && this._routeOut())) {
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
