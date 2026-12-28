import { STAGE_BEATS } from './stages.js';
import { ESCORT_PAIR } from './escorts.js';
import { RESCUE_THREAT } from './threat.js';

const ACT_ONE_ENTRY = [
  null,
  { power: 2, escort: 0, sidewinder: 0, signature: 0 },
  { power: 9, escort: 1, sidewinder: 1, signature: 1 },
  { power: 16, escort: 2, sidewinder: 3, signature: 2 },
];
const ACT_ONE_RECOVER_SLACK = 3, ACT_ONE_RECOVER_STEP = 2, ACT_ONE_RECOVER_MAX = 4;
const ACT_ONE_RECOVER_ORDER = ['escort', 'signature', 'sidewinder'];
const ACT_ONE_RECOVER_ORDER_WRAITH = ['signature', 'escort', 'sidewinder'];
const ACT_ONE_MERCY_PER_LEVEL = 0.045, ACT_ONE_MERCY_FLOOR = 0.4;

export const mercy = {
  _beatDrops(drops) {
    return drops?.wraith && this.player.shipId === 'wraith' ? { ...drops, ...drops.wraith } : drops;
  },
  _actOneOwed(wholeSector = false) {
    const owed = { ...ACT_ONE_ENTRY[this.stage] }, beats = STAGE_BEATS[this.stage];
    for (let i = 0; i < (wholeSector ? beats.length : this._beatIndex) && i < beats.length; i++) {
      const d = this._beatDrops(beats[i][2]);
      if (!d) continue;
      for (const type of [].concat(d.lead || [], d.heavy || [])) if (type in owed) owed[type]++;
      if (d.rescue) owed.power++;
    }
    return owed;
  },
  _actOneHeld(pending = []) {
    const p = this.player, held = { power: p.level, escort: p.escorts / ESCORT_PAIR, sidewinder: p.sidewinder, signature: p.signature };
    const add = (type, n) => {
      if (type in held) held[type] += n;
    };
    for (const item of this.pickups) if (!item.dead) add(item.type, item.type === 'escort' ? (item.value || ESCORT_PAIR) / ESCORT_PAIR : Math.max(1, Math.floor(item.value || 1)));
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.drop) for (const type of [].concat(e.drop)) add(type, 1);
      if (e.rescue && this.threat < RESCUE_THREAT) add('power', 1);
    }
    for (const squad of this._squads.values()) add(squad.bounty, 1);
    for (const entry of pending) add(entry.type || entry, entry.value || 1);
    return held;
  },
  _actOneMercy(wholeSector = false) {
    if (!ACT_ONE_ENTRY[this.stage]) return 1;
    const owed = this._actOneOwed(wholeSector), held = this._actOneHeld();
    const level = k => k.power + 2 * k.escort + 1.5 * k.sidewinder + 1.5 * k.signature;
    return Math.max(ACT_ONE_MERCY_FLOOR, 1 - ACT_ONE_MERCY_PER_LEVEL * Math.max(0, level(owed) - level(held)));
  },
  _actOneRecovery(pending) {
    if (this.practiceStage || !ACT_ONE_ENTRY[this.stage]) return [];
    const owed = this._actOneOwed(), held = this._actOneHeld(pending), out = [];
    const order = this.player.shipId === 'wraith' ? ACT_ONE_RECOVER_ORDER_WRAITH : ACT_ONE_RECOVER_ORDER;
    const type = order.find(t => held[t] <= owed[t] - 1);
    if (type) out.push({ type, recovery: true });
    const short = owed.power - held.power;
    if (short > ACT_ONE_RECOVER_SLACK)
      out.push({
        type: 'power',
        value: Math.min(ACT_ONE_RECOVER_MAX, Math.ceil((short - ACT_ONE_RECOVER_SLACK) / ACT_ONE_RECOVER_STEP)),
        recovery: true,
      });
    return out;
  },
};
