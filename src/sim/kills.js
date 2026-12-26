import { CAMPAIGN_STAGES, ACT_TWO_STAGE, ACT_TWO_INTERLUDE, interludeAfter } from './constants.js';
import { ACT_TWO_TYPES, CHILD_TYPES } from './enemies.js';
import { ACT_ONE_DROP_CHANCE, ACT_ONE_FLAVOUR, ACT_ONE_SQUAD_FLAVOUR, ACT_ONE_SQUAD_ITEM, ACT_ONE_SQUAD_POINTS, ACT_ONE_SPOILS } from './act-one.js';

const SQUADRON_BONUS_DROPS = 1;
const DROP_CHANCE = {
  scout: 0.025,
  wing: 0.03,
  bomber: 0.18,
  ace: 0.1,
  turret: 0.18,
  carrier: 1,
  mini: 1,
  interceptor: 0,
  gunboat: 0.16,
  hull: 0,
  hullTurret: 0.08,
  scavenger: 0,
  mine: 0,
  torpedoEnemy: 0,
  boxBomber: 0,
  tailGunner: 0.06,
  skyAce: 0.1,
  foundry: 0,
  foundryBay: 0,
  drone: 0,
  echo: 0,
  satellite: 0.1,
  station: 0,
  stationTurret: 0.06,
  mirrorEscort: 0,
  tether: 0,
};
const BONUS_DROPS = { carrier: 1, mini: 2 };
const FORMATION_TYPES = new Set(['scout', 'wing', 'interceptor', 'echo']);

export const kills = {
  _killEnemy(e, bomb = false, silent = false) {
    if (e.dead) return;
    e.dead = true;
    if (e.type === 'boss') {
      this.stats.bossesDefeated++;
      this._awardScore(Math.round(e.value * this.combo));
      this.flash = 1;
      this._hold('flagship');
      this._drag('flagship');
      this.bullets.length = 0;
      const actBreak = !this.practiceStage && this.stage === ACT_TWO_STAGE - 1 && CAMPAIGN_STAGES >= ACT_TWO_STAGE;
      this.boss = null;
      this._transition = this._transitionLength = actBreak ? ACT_TWO_INTERLUDE : interludeAfter(this.stage);
      const liveBays = e.halcyon
        ? this.enemies.filter(o => o.type === 'foundryBay' && o.parentId === e.id && !o.dead).map(o => ({ ox: o.ox, oy: o.oy }))
        : null;
      if (e.halcyon || e.sovereign) this._clearHazards();
      const liveEscorts = e.sovereign
        ? this.enemies.filter(o => o.type === 'mirrorEscort' && o.parentId === e.id && !o.dead).map(o => ({ ox: o.ox, oy: o.oy, slot: o.slot }))
        : null;
      for (const other of this.enemies) {
        if (other === e || other.dead) continue;
        if (other.type === 'hullTurret' || other.type === 'foundryBay' || other.type === 'mirrorEscort') this._killEnemy(other, true, true);
        else if (other.type === 'tether') {
          this._cutTether(other, true);
          other.dead = true;
        } else {
          this._releaseCarried(other);
          other.dead = true;
        }
      }
      this._payMedals(e);
      this._dropMany(e.x, e.y, this.stage < ACT_TWO_STAGE ? ACT_ONE_SPOILS[this.stage] : ['power', this._bonusDropType()]);
      this._event('bossDown', e.x, e.y, this.stage);
      if (e.leviathan)
        Object.assign(this.events[this.events.length - 1], { w: e.w, h: e.h, angle: e.angle || 0, broadside: e.broadside || 0, core: e.core || 0 });
      if (e.halcyon) {
        Object.assign(this.events[this.events.length - 1], { w: e.w, h: e.h, angle: e.angle || 0, bays: liveBays });
        this.events.push({ type: 'wingBreak', x: e.x, y: e.y, value: this.stage, w: e.w, h: e.h, angle: e.angle || 0 });
      }
      if (e.sovereign) {
        const pose = {
          w: e.w,
          h: e.h,
          angle: e.angle || 0,
          escorts: liveEscorts,
          weapons: e.weapons.map(w => ({ type: w.type, ox: w.ox, oy: w.oy })),
          style: e.style,
        };
        Object.assign(this.events[this.events.length - 1], pose);
        this.events.push({ type: 'mirrorShatter', x: e.x, y: e.y, value: this.stage, ...pose });
      }
      if (actBreak) this._event('actTwo', e.x, e.y, ACT_TWO_STAGE);
    } else if (silent) {
      this.stats.kills++;
      this._awardScore(Math.round(e.value * 0.5));
      if (e.type === 'hullTurret') this._turretLost(e);
      else if (CHILD_TYPES.has(e.type)) this._childLost(e);
    } else {
      this.stats.kills++;
      this.combo = Math.min(8, this.combo + (e.type === 'mini' ? 0.45 : 0.13));
      this._comboClock = 4;
      this._awardScore(Math.round(e.value * this.combo));
      this._killStop(e);
      const drops = [], actOne = this.stage < ACT_TWO_STAGE;
      const formation = e.squad && FORMATION_TYPES.has(e.type);
      const rescued = e.rescue && this.threat < this._rescueThreat();
      if (e.drop) drops.push(...[].concat(e.drop));
      if (rescued && (actOne || !e.drop)) drops.push('power');
      else if (!e.drop && !rescued && !formation && this._rand() < ((actOne ? ACT_ONE_DROP_CHANCE : DROP_CHANCE)[e.type] ?? 0.035)) {
        const type = actOne ? this._rollTable(ACT_ONE_FLAVOUR) : this._randomDropType();
        if (type) drops.push(type);
      }
      if (!actOne) for (let i = 0; i < (BONUS_DROPS[e.type] || e.bonusDrops || 0); i++) drops.push(this._bonusDropType());
      const recovery = actOne && (e.rescue || e.recover) ? this._actOneRecovery(e, drops) : [];
      const squad = e.squad && this._squads.get(e.squad);
      let wiped = 0, bonusDrops = SQUADRON_BONUS_DROPS, points = 0;
      if (squad && ++squad.killed >= squad.total) {
        this._squads.delete(e.squad);
        wiped = squad.total;
        this.stats.squadronBonuses++;
        if (actOne) {
          points = ACT_ONE_SQUAD_POINTS * wiped;
          this._awardScore(points);
          bonusDrops = this._rand() < ACT_ONE_SQUAD_ITEM ? 1 : 0;
          if (bonusDrops) drops.push(this._rollTable(ACT_ONE_SQUAD_FLAVOUR));
        } else if (squad.plain) bonusDrops = 0;
        else for (let i = 0; i < SQUADRON_BONUS_DROPS; i++) drops.push(this._randomDropType(true));
      }
      this._payMedals(e, wiped);
      if (recovery.length) drops.push(...recovery);
      const before = this.pickups.length;
      if (drops.length) this._dropMany(e.dropBand ? this._clamp(e.x, e.dropBand[0], e.dropBand[1]) : e.x, e.y, drops);
      if (e.tag) {
        const authored = [].concat(e.drop);
        for (let i = before; i < this.pickups.length; i++) if (authored.includes(this.pickups[i].type)) this.pickups[i].tag = e.tag;
      }
      if (wiped) this.events.push({ type: 'squadronBonus', x: e.x, y: e.y, value: wiped, drops: bonusDrops, points });
      this._event('enemyDown', e.x, e.y, e.type);
      if (ACT_TWO_TYPES.has(e.type)) this._actTwoKill(e);
    }
    this._event('explode', e.x, e.y, e.type);
    this.events[this.events.length - 1].angle = e.angle || 0;
    if (!this.practiceStage && !bomb && this.score > this.best) this.best = this.score;
  },
  _actTwoKill(e) {
    if (e.type === 'hullTurret') {
      this._turretLost(e);
      this._event('turretDown', e.x, e.y, e.gun);
    } else if (e.type === 'hull') {
      this.flash = Math.max(this.flash, 0.3);
      for (const t of this.enemies) if (t.type === 'hullTurret' && t.parentId === e.id && !t.dead) this._killEnemy(t, false, true);
      this._event('hullDown', e.x, e.y, e.hullClass);
    } else if (e.type === 'scavenger') this._releaseCarried(e);
    else if (e.type === 'foundryBay') {
      this._childLost(e);
      const parent = this._enemyById(e.parentId);
      if (parent?.type === 'boss') this.flash = Math.max(this.flash, 0.25);
      this._event('bayDown', e.x, e.y, parent?.type === 'boss' ? 'boss' : 'foundry');
    } else if (e.type === 'tailGunner') this._childLost(e);
    else if (e.type === 'station') {
      this.flash = Math.max(this.flash, 0.32);
      for (const t of this.enemies) if (t.type === 'stationTurret' && t.parentId === e.id && !t.dead) this._killEnemy(t, false, true);
      this._event('stationDown', e.x, e.y, 0);
    } else if (e.type === 'stationTurret') {
      this._childLost(e);
      this._event('stationTurretDown', e.x, e.y, e.gun);
    } else if (e.type === 'mirrorEscort') {
      this._childLost(e);
      this.flash = Math.max(this.flash, 0.2);
      this._event('mirrorEscortDown', e.x, e.y, e.slot);
    } else if (e.type === 'satellite' || e.type === 'echo') {
      this._dropOwnedHazards(e.id);
      if (e.type === 'satellite') this._event('satelliteDown', e.x, e.y, 0);
    } else if (e.type === 'tether') this._cutTether(e);
    else if (e.type === 'foundry' || e.type === 'boxBomber') {
      if (e.type === 'foundry') {
        this.flash = Math.max(this.flash, 0.3);
      }
      for (const t of this.enemies) if (CHILD_TYPES.has(t.type) && t.parentId === e.id && !t.dead) this._killEnemy(t, false, true);
      if (e.type === 'foundry') this._event('foundryDown', e.x, e.y, e.foundryClass);
    }
  },
  _turretLost(t) {
    const parent = this._enemyById(t.parentId);
    if (parent && parent.turretsAlive > 0) parent.turretsAlive--;
    if (parent?.type === 'boss') this.flash = Math.max(this.flash, 0.25);
  },
  _childLost(t) {
    const parent = this._enemyById(t.parentId);
    if (!parent) return;
    if (t.type === 'foundryBay' && parent.baysAlive > 0) parent.baysAlive--;
    else if (t.type === 'tailGunner' && parent.gunnersAlive > 0) parent.gunnersAlive--;
    else if (t.type === 'stationTurret' && parent.turretsAlive > 0) parent.turretsAlive--;
    else if (t.type === 'mirrorEscort' && parent.escortsAlive > 0) parent.escortsAlive--;
  },
  _loseChild(e, parent) {
    if (parent) this._killEnemy(e, false, true);
    else e.dead = true;
  },
};
