import { CHILD_TYPES } from './enemies.js';
import { FIELD_TOP } from './constants.js';

const NO_CRAFT = new Set([...CHILD_TYPES, 'boss', 'tether', 'mine', 'torpedoEnemy', 'giantWreck', 'postman', 'crane', 'roost', 'tug', 'duckling']);
const PRAISE = [[1, 'NOT ONE GOT HOME', 120], [0.97, 'THE SKY IS OURS', 80], [0.92, 'FINE SHOOTING', 50], [0.84, 'GOOD HUNTING', 25]];

export const praiseOf = ({ downed, entered }) => PRAISE.find(([share]) => entered && downed / entered >= share) || [0, '', 0];

export const tally = {
  _resetTally() {
    this.sector = { entered: 0, downed: 0, bonus: 0 };
  },
  _isCraft(e) {
    return !e.lays && !e.asleep && !NO_CRAFT.has(e.type);
  },
  _enterTally(e) {
    e.tallied = true;
    this.sector.entered++;
    this.stats.entered++;
  },
  _tallyArrivals() {
    if (this.boss) return;
    for (const e of this.enemies)
      if (!e.tallied && !e.dead && !e.hidden && !e.phasing && this._isCraft(e) && e.x > 0 && e.x < 540 && e.y > FIELD_TOP / 2 && e.y < 900) this._enterTally(e);
  },
  _tallyKill(e) {
    if (!e.tallied) {
      if (this.boss || !this._isCraft(e)) return;
      this._enterTally(e);
    }
    this.sector.downed++;
    this.stats.downed++;
  },
  _payTally() {
    const [, , each] = praiseOf(this.sector);
    this.sector.bonus = each * this.sector.downed * this.stage;
    this._awardScore(this.sector.bonus);
  },
};
