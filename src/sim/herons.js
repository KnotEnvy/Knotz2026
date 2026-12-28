import { COURSES } from './courses.js';
import { ACT_TWO_STAGE } from './constants.js';
import { MAX_BOMBS } from './player.js';

export const HERON = { count: 5, lead: 1.3, hp: [0, 60, 125, 320, 480, 600, 1100], edge: 26, foot: 874, shot: 215 };
const SKEINS = [null, [['plume', -1], ['skein']], [['skein'], ['ribbon', 1]], [['plume', 1], ['ribbon', -1]], [['plume', -1], ['skein']], [['skein'], ['ribbon', 1]], [['plume', -1], ['ribbon', 1]]];
const VIC = [[0, 0], [46, -42], [46, 42], [92, -80], [92, 80]];
const SPARE_BOMBS = 2, PURSE = 16;
export const HERON_SPECS = { heron: [HERON.hp[1], 16, 0, 450] };
export const HERONS = { heron: { update: '_updateHeron', fall: '_fellHeron' } };

export const herons = {
  _callHerons(drops) {
    const [path, way] = SKEINS[this.stage][this._heronCalls++ % 2], low = COURSES[path].y > 900, side = low ? (this.player.x < 270 ? -1 : 1) : way, squad = this._newSquad(true), hp = HERON.hp[this.stage] * this._actOneMercy();
    const { x, y } = COURSES[path], left = side > 0 ? x : 540 - x, at = [this._clamp(left, HERON.edge, 540 - HERON.edge), Math.min(y, HERON.foot)];
    Object.assign(this._squads.get(squad), { herons: true, bounty: drops?.lead });
    VIC.forEach((berth, i) =>
      Object.assign(this._enemy('heron', left, y, { squad, delay: HERON.lead, fireAt: i ? Infinity : 2.4 }), {
        path, berth, side, sway: i * 1.9, hidden: true, bare: true, hp, maxHp: hp,
      }),
    );
    this._tell(...at, low ? 0 : side * Math.sign(270 - x), low ? -1 : 0, HERON.lead + 0.5).kind = 'heron';
    Object.assign(this._event('flightEnter', ...at, VIC.length), { side, lead: HERON.lead });
  },
  _updateHeron(e, h, p) {
    e.hidden = e.age < 0;
    if (e.hidden) return;
    const [x, y, vx, vy] = this._flightPath(e, e.age), way = e.side;
    Object.assign(e, { x: way > 0 ? x : 540 - x, y, vx: way * vx, vy });
    if (e.age < e.fireAt || e.y > p.y - 150 || !this._mayFire(e, p)) return;
    this._aimed(e.x, e.y + 14, p.x, p.y, HERON.shot, 'amber', 4.5);
    e.fireAt = Infinity;
  },
  _companionsDue() {
    return this.stage >= ACT_TWO_STAGE || this._actOneHeld().escort < this._actOneOwed().escort;
  },
  _fellHeron(e) {
    const squad = this._squads.get(e.squad);
    if (!squad?.herons || squad.killed < squad.total) return;
    this._squads.delete(e.squad);
    const prize = this._canHold('escort') && (squad.bounty || this._companionsDue()) ? 'escort' : this.player.bombs < Math.min(SPARE_BOMBS, MAX_BOMBS) ? 'bomb' : 'medals';
    if (prize === 'medals') {
      e.purse = PURSE;
      this._payMedals(e);
    } else this._drop(e.x, e.y, prize);
    Object.assign(this._event('flightWiped', e.x, e.y, prize), { count: squad.total });
  },
  _leaveSquad(e) {
    const squad = this._squads.get(e.squad);
    if (squad?.herons) Object.assign(this._event('flightEscaped', this._clamp(e.x, 0, 540), this._clamp(e.y, 0, 900), squad.total - squad.killed), { downed: squad.killed });
    this._squads.delete(e.squad);
  },
};
