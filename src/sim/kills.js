import { ACT_TWO_STAGE, ACT_TWO_INTERLUDE, interludeAfter } from './constants.js';
import { ACT_TWO_TYPES, CAST, CHILD_TYPES, CREWS } from './enemies.js';

const DROP_CHANCE = { wing: 0.03, turret: 0.18, hullTurret: 0.08, tailGunner: 0.06, skyAce: 0.1, satellite: 0.1, stationTurret: 0.06 };
const ACT_ONE_DROP_CHANCE = { scout: 0.008, wing: 0.01, bomber: 0.08, ace: 0.04, turret: 0.06 };
const ACT_ONE_FLAVOUR = [['reflector', 60], ['power', 40]];
const ACT_ONE_SQUAD_FLAVOUR = [['reflector', 1]];
const ACT_ONE_SQUAD_ITEM = 0.3;
const ACT_ONE_SQUAD_POINTS = 150;
const ACT_ONE_SPOILS = [null, ['power', 'shield'], ['power', 'sidewinder'], ['power', 'power', 'power', 'power', 'sidewinder', 'signature']];
const FORMATION_TYPES = new Set(['scout', 'wing', 'interceptor', 'echo']);

const SINKS = { hull: 0.3, foundry: 0.3, station: 0.32, boxBomber: 0 };
const LOSSES = {
  hull: ['hullDown', 'hullClass'], foundry: ['foundryDown', 'foundryClass'], station: ['stationDown'], satellite: ['satelliteDown'],
  hullTurret: ['turretDown', 'gun'], stationTurret: ['stationTurretDown', 'gun'], mirrorEscort: ['mirrorEscortDown', 'slot'],
};

const CHAIN_TIME = 4;
const CHAIN_TOP = 9.9, CHAIN_HASTE = 1, CHAIN_STEEP = 8;

export const kills = {
  _chainDrain() {
    return 1 + (CHAIN_HASTE * (this.combo - 1)) / (CHAIN_TOP - 1);
  },
  _growChain(gain) {
    this.combo = Math.min(CHAIN_TOP, this.combo + gain / (1 + (CHAIN_STEEP * (this.combo - 1)) / (CHAIN_TOP - 1)));
    this._comboClock = CHAIN_TIME;
  },
  _killEnemy(e, bomb = false, silent = false) {
    if (e.dead) return;
    e.dead = true;
    if (e.type === 'boss') this._fallBoss(e);
    else if (silent) this._fallSilent(e);
    else this._fall(e);
    const doom = e.type === 'boss' || silent ? null : this._doom(e);
    Object.assign(this._event('explode', e.x, e.y, e.type), { angle: e.angle || 0, afloat: !!e.afloat, vx: e.vx, vy: e.vy, state: e.state }, doom);
    if (!this.practiceStage && !bomb && this.score > this.best) this.best = this.score;
  },
  _fallBoss(e) {
    this.stats.bossesDefeated++;
    this._awardScore(Math.round(e.value * this.combo));
    this._payTally();
    this.flash = 1;
    this._hold('flagship');
    this._drag('flagship');
    this.bullets.length = 0;
    const actBreak = !this.practiceStage && this.stage === ACT_TWO_STAGE - 1;
    this.boss = null;
    this._transition = this._transitionLength = actBreak ? ACT_TWO_INTERLUDE : interludeAfter(this.stage);
    if (e.halcyon || e.sovereign) this._clearHazards();
    const wreck = this._wreckOf(e);
    this._clearField(e);
    this._payMedals(e);
    this._dropMany(e.x, e.y, this.stage < ACT_TWO_STAGE ? ACT_ONE_SPOILS[this.stage] : ['power', this._bonusDropType()]);
    Object.assign(this._event('bossDown', e.x, e.y, this.stage), wreck);
    if (e.halcyon) Object.assign(this._event('wingBreak', e.x, e.y, this.stage), { w: e.w, h: e.h, angle: e.angle || 0 });
    if (e.sovereign) Object.assign(this._event('mirrorShatter', e.x, e.y, this.stage), wreck);
    if (actBreak) this._event('actTwo', e.x, e.y, ACT_TWO_STAGE);
  },
  _wreckOf(e) {
    const pose = { w: e.w, h: e.h, angle: e.angle || 0 };
    if (e.leviathan) return { ...pose, broadside: e.broadside || 0, core: e.core || 0, along: e.along, phase: e.phase };
    const crew = this.enemies.filter(o => CHILD_TYPES.has(o.type) && o.parentId === e.id && !o.dead);
    if (e.halcyon) return { ...pose, bays: crew.map(({ ox, oy }) => ({ ox, oy })) };
    if (!e.sovereign) return null;
    return {
      ...pose,
      escorts: crew.map(({ ox, oy, slot }) => ({ ox, oy, slot })),
      weapons: e.weapons.map(({ type, ox, oy }) => ({ type, ox, oy })),
      style: e.style,
    };
  },
  _clearField(boss) {
    for (const e of this.enemies) {
      if (e === boss || e.dead) continue;
      if (e.type === 'hullTurret' || e.type === 'foundryBay' || e.type === 'mirrorEscort') {
        this._killEnemy(e, true, true);
        continue;
      }
      if (e.type === 'tether') this._cutTether(e, true);
      else this._releaseCarried(e);
      e.dead = true;
    }
  },
  _fallSilent(e) {
    this.stats.kills++;
    this._tallyKill(e);
    this._awardScore(Math.round(e.value * 0.5));
    if (CHILD_TYPES.has(e.type)) this._childLost(e);
  },
  _fall(e) {
    const actOne = this.stage < ACT_TWO_STAGE;
    this.stats.kills++;
    this._tallyKill(e);
    this._growChain(e.type === 'mini' ? 0.45 : 0.13);
    this._awardScore(Math.round(e.value * this.combo));
    this._killStop(e);
    const drops = this._rollDrops(e, actOne);
    const recovery = actOne && (e.rescue || e.recover) ? this._actOneRecovery(drops) : [];
    const wipe = this._wipeSquad(e, actOne, drops);
    this._payMedals(e, wipe ? wipe.value : 0);
    this._dropFrom(e, [...drops, ...recovery]);
    if (wipe) Object.assign(this._event('squadronBonus', e.x, e.y), wipe);
    this._event('enemyDown', e.x, e.y, e.type);
    if (e.quay) this._lightQuay(e);
    if (e.leads && e.ring) this._breakArm(e);
    if (ACT_TWO_TYPES.has(e.type)) this._actTwoKill(e);
    if (CAST[e.type]?.fall) this[CAST[e.type].fall](e);
  },
  _rollDrops(e, actOne) {
    const drops = e.drop ? [].concat(e.drop) : [];
    const rescued = e.rescue && this.threat < this._rescueThreat();
    const formation = e.squad && FORMATION_TYPES.has(e.type), squad = this._squads.get(e.squad);
    if (squad?.prize) {
      drops.push(squad.prize);
      squad.prize = null;
    }
    if (rescued && (actOne || !e.drop)) drops.push('power');
    else if (!e.drop && !e.bare && !rescued && !formation && this._rand() < ((actOne ? ACT_ONE_DROP_CHANCE : DROP_CHANCE)[e.type] ?? 0)) {
      const type = actOne ? this._rollTable(ACT_ONE_FLAVOUR) : this._randomDropType();
      if (type) drops.push(type);
    }
    if (!actOne) for (let i = 0; i < (e.bonusDrops || 0); i++) drops.push(this._bonusDropType());
    return drops;
  },
  _wipeSquad(e, actOne, drops) {
    const squad = e.squad && this._squads.get(e.squad);
    if (!squad || ++squad.killed < squad.total || squad.herons) return null;
    this._squads.delete(e.squad);
    const wipe = { value: squad.total, drops: 0, points: 0 };
    if (actOne) {
      wipe.points = ACT_ONE_SQUAD_POINTS * squad.total;
      this._awardScore(wipe.points);
      if (this._rand() < ACT_ONE_SQUAD_ITEM) wipe.drops = 1;
    } else if (!squad.plain) wipe.drops = 1;
    if (wipe.drops) drops.push(actOne ? this._rollTable(ACT_ONE_SQUAD_FLAVOUR) : this._randomDropType(true));
    return wipe;
  },
  _dropFrom(e, drops) {
    if (!drops.length) return;
    const before = this.pickups.length, authored = [].concat(e.drop);
    this._dropMany(e.dropBand ? this._clamp(e.x, e.dropBand[0], e.dropBand[1]) : e.x, e.y, drops);
    if (e.tag) for (const item of this.pickups.slice(before)) if (authored.includes(item.type)) item.tag = e.tag;
  },
  _actTwoKill(e) {
    const { type, x, y } = e, boss = CHILD_TYPES.has(type) && this._childLost(e)?.type === 'boss';
    if (type in SINKS) this._sink(e, SINKS[type]);
    else if (type === 'satellite' || type === 'echo') this._dropOwnedHazards(e.id);
    else if (type === 'scavenger') this._releaseCarried(e);
    else if (type === 'tether') this._cutTether(e);
    else if (type === 'foundryBay' && boss) this.flash = Math.max(this.flash, 0.25);
    else if (type === 'mirrorEscort') this.flash = Math.max(this.flash, 0.2);
    if (type === 'foundryBay') this._event('bayDown', x, y, boss ? 'boss' : 'foundry');
    else if (LOSSES[type]) this._event(LOSSES[type][0], x, y, e[LOSSES[type][1]] ?? 0);
  },
  _sink(e, flash) {
    this.flash = Math.max(this.flash, flash);
    for (const t of this.enemies) if (CHILD_TYPES.has(t.type) && t.parentId === e.id && !t.dead) this._killEnemy(t, false, true);
  },
  _childLost(t) {
    const parent = this._enemyById(t.parentId), crew = CREWS[t.type];
    if (parent?.[crew] > 0) parent[crew]--;
    if (t.type === 'mirrorEscort' && parent && !parent.dead) this._sovereignToll(parent);
    if (t.type === 'hullTurret' && parent?.type === 'boss') {
      this.flash = Math.max(this.flash, 0.25);
      this._deckGunLost(parent);
    }
    return parent;
  },
};
