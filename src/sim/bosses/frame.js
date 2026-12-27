import { ACT_TWO_STAGE } from '../constants.js';
import { CROWN_SURFACES } from './crown.js';
import { LEVIATHAN_HP } from './leviathan.js';
import { HALCYON_HP } from './halcyon.js';
import { SOVEREIGN_HP, SOVEREIGN_RANK_HP } from './sovereign.js';

const FLAGSHIPS = [
  null,
  {
    name: 'VESPER', hp: 6800, y: -145, r: 70, w: 98, h: 55, gates: [0.72, 0.44], learn: [0, 9, 18.5, 29], frays: 33, give: 2.6, par: 0.19,
    brace: [4, 0.24, 2.4], plate: 0.5, cadence: [0.95, 0.78, 0.84], shapes: [[0, 6, 48, 84], [0, -20, 124, 40]],
  },
  {
    name: 'AURELIA', hp: 19000, y: -145, station: 325, r: 70, w: 98, h: 55, gates: [0.72, 0.44], learn: [0, 10, 20.5, 32], frays: 37, give: 5.2, par: 0.14,
    brace: [11, 0.1, 1.6], plate: 0.4, cadence: [0.82, 0.64, 0.74],
    shapes: [
      [0, -6, 52, 86], [0, 10, 100, 36], [0, -118, 30, 34], [0, -214, 100, 12], [0, 64, 22, 26], [-126, -124, 42, 180], [-126, 14, 46, 46],
      [126, -56, 42, 112], [126, -166, 40, 40], [126, 14, 46, 46],
    ],
  },
  {
    name: 'THE CROWN', hp: 23000, y: CROWN_SURFACES, r: 70, w: 98, h: 55, gates: [0.72, 0.44], learn: [0, 11, 22.5, 36], frays: 43, give: 5.2, par: 0.15,
    brace: [14, 0.075, 1.9], plate: 0.4, cadence: [0.86, 0.7, 0.84], shapes: [[0, 0, 116, 116], [0, 146, 20, 40]],
  },
  { name: 'LEVIATHAN', hp: LEVIATHAN_HP, y: -210, r: 80, w: 210, h: 80, gates: [0.8, 0.4], learn: [0, 24, 46, 68], give: 20, par: 0.016 },
  { name: 'HALCYON', hp: HALCYON_HP, y: -190, r: 70, w: 220, h: 70, gates: [0.66, 1 / 3], learn: [0, 24, 48, 74], give: 20, par: 0.017, mercy: [0.55, 100] },
  { name: 'THE SOVEREIGN', hp: SOVEREIGN_HP, y: -200, r: 75, w: 200, h: 80, gates: [0.66, 1 / 3], learn: [0, 24, 50, 78], give: 20, par: 0.016, mercy: [0.62, 130] },
];
const LEAST = 0.55, LEAST_PLATED = 0.85, GUARD_SMOOTH = 0.4, PLATE_CRACKS = [2 / 3, 1 / 3];
const FRAY_FROM = 1.4, FRAY_RATE = 3;
const ACT_ONE_BOSS_PACE_BASE = 1.5, ACT_ONE_BOSS_PACE_K = 0.6;
const BOSS_TELL = 0.5;

export const bossFrame = {
  _spawnBoss() {
    this.enemies = [];
    this.bullets.length = 0;
    this._scavengerCall = 0;
    this._clearHazards();
    const { name, hp: full, y, r, w, h, shapes, mercy } = FLAGSHIPS[this.stage], brace = this._brace();
    const ease = this.practiceStage ? 1 : this.stage < ACT_TWO_STAGE ? this._actOneMercy(true) : mercy ? this._lateMercy(...mercy) : 1;
    const hp = full * ease * brace * (this.stage === 6 ? 1 + SOVEREIGN_RANK_HP * this._sovereignRank() : 1);
    this.boss = {
      id: ++this._id,
      type: 'boss',
      name,
      x: 270,
      y,
      r,
      w,
      h,
      hp,
      maxHp: hp,
      age: 0,
      phase: 1,
      fireAt: 4.1,
      flash: 0,
      angle: 0,
      guard: false,
      guardUntil: 0,
      learnShift: 0,
      phaseStart: 0,
      guardAbsorb: 0,
      absorbRate: 0,
      brace,
      paid: 0,
      seed: this._rand(),
      value: 12000 * this.stage,
    };
    if (shapes) this.boss.shapes = shapes;
    this._squads.clear();
    this.enemies.push(this.boss);
    if (this.stage === 4) this._rigLeviathan(this.boss);
    if (this.stage === 5) this._rigHalcyon(this.boss);
    if (this.stage === 6) this._rigSovereign(this.boss);
    this.flash = 0.45;
    this._event('bossEnter', 270, 285, this.stage);
  },
  _updateBoss(e, h) {
    if (e.leviathan) this._leviathanMove(e);
    else if (e.halcyon) this._halcyonMove(e);
    else if (e.sovereign) this._sovereignMove(e);
    else {
      const entrance = Math.min(1, e.age / 2.8), from = this.stage === 3 ? CROWN_SURFACES : -145, run = (FLAGSHIPS[this.stage].station ?? 285) - from;
      e.y = from + (e.age < 2.8 ? (1 - (1 - entrance) ** 3) * run : run);
      e.x = 270 + Math.sin((e.age - 2.8) * (0.48 + this.stage * 0.09)) * (78 + this.stage * 4);
      e.angle = Math.sin(e.age * 1.2) * 0.05;
    }
    this._updateBossGuard(e, h);
    const unlocked = this._bossUnlocked(e);
    const phase = e.phase < 3 && unlocked && e.hp < e.maxHp * this._bossGate(e.phase) ? e.phase + 1 : e.phase;
    if (phase > e.phase) {
      if (e.guard) this._dropGuard(e);
      e.phase = phase;
      e.phaseStart = e.age;
      this.flash = Math.max(this.flash, 0.35);
      this._hold('phase');
      e.fireAt = e.age + 1.15;
      this.bullets.length = 0;
      if (e.tell) e.tell = null;
      this._event('bossPhase', e.x, e.y, phase);
      if (e.leviathan) this._leviathanEnterPhase(e);
      else if (e.halcyon) this._halcyonEnterPhase(e);
      else if (e.sovereign) this._sovereignEnterPhase(e);
      if (!e.leviathan) this._phaseGifts(e);
    }
    if (e.phase === 3 && e.guard && this._bossUnlocked(e)) this._dropGuard(e);
    if (this.stage <= 3 && !e.tell && e.age > 2.8 && e.age >= e.fireAt - BOSS_TELL) {
      const next = (e.salvo || 0) + 1;
      e.tell = this.stage === 1 ? this._vesperGuns(e.phase, next) : this.stage === 2 ? this._aureliaGuns(e, next) : this._crownGuns(e, next);
    }
    if (this.stage === 2 && e.phase >= 2) this._updateReactor(e);
    if (this.stage === 3 && e.phase >= 2) this._updateBossLance(e);
    if (e.leviathan) this._leviathanFire(e, h);
    else if (e.halcyon) this._halcyonFire(e, h);
    else if (e.sovereign) this._sovereignFire(e, h);
    else if (e.age > 2.8 && e.age >= e.fireAt) {
      this._bossFire(e);
      if (e.tell) e.tell = null;
      e.fireAt = e.age + (FLAGSHIPS[this.stage].cadence[e.phase - 1] * ACT_ONE_BOSS_PACE_BASE) / (1 + ACT_ONE_BOSS_PACE_K * this.threat);
    }
  },
  _curtainGaps(e, rest) {
    e.curtainGap = this._clamp(e.curtainGap + (this._rand() < 0.5 ? -1 : 1) * this._range(40, 80), 70, 230);
    e.curtainAt = e.age + rest;
    return [e.curtainGap, e.curtainGap + 240];
  },
  _curtain(e, drop, rest) {
    const gaps = this._curtainGaps(e, rest);
    for (let x = 18; x <= 522; x += 23) if (gaps.every(g => Math.abs(x - g) > 46)) this._bullet(x, e.y + drop, Math.PI / 2, 170, 'rose', 5);
    this._event('bossShot', e.x, e.y);
  },
  _phaseGifts(e) {
    const gifts = this.stage < ACT_TWO_STAGE ? this._actOneRecovery(e, []) : [];
    if (!this.player.shield) gifts.unshift('shield');
    if (gifts.length) this._dropMany(e.x, e.y + 40, gifts);
  },
  _salvoSpeed(phase) {
    return 140 + this.stage * 14 + phase * 8;
  },
  _bossFire(e) {
    const phase = e.phase, stage = this.stage;
    const salvo = (e.salvo = (e.salvo || 0) + 1);
    const speed = this._salvoSpeed(phase);
    const sway = Math.sin(e.age * 0.8) * 0.09;
    if (stage === 1) this._vesperFire(e, salvo, speed, sway);
    else if (stage === 2) this._aureliaFire(e, salvo, speed, sway);
    else this._crownFire(e, salvo, speed, sway);
    this._event('bossShot', e.x, e.y);
  },
  _brace() {
    const { brace } = FLAGSHIPS[this.stage];
    return brace ? 1 + Math.min(brace[2], brace[1] * Math.max(0, this.player.arsenal - brace[0])) : 1;
  },
  _bossFray(e) {
    const { frays, learn } = FLAGSHIPS[this.stage], par = frays || learn[3] * FRAY_FROM;
    return 1 + (Math.max(0, e.age - par) / par) * FRAY_RATE;
  },
  _bossGate(phase) {
    return phase < 1 ? 1 : phase < 3 ? FLAGSHIPS[this.stage].gates[phase - 1] : 0;
  },
  _bossLearnEnd(e) {
    return FLAGSHIPS[this.stage].learn[e.phase];
  },
  _bossPhaseMin(e) {
    const { learn, plate } = FLAGSHIPS[this.stage];
    return (plate ? LEAST_PLATED : LEAST) * (learn[e.phase] - learn[e.phase - 1]);
  },
  _bossUnlocked(e) {
    return e.age + e.learnShift >= this._bossLearnEnd(e) && e.age >= e.phaseStart + this._bossPhaseMin(e);
  },
  _bossUnlockAt(e) {
    return Math.max(this._bossLearnEnd(e) - e.learnShift, e.phaseStart + this._bossPhaseMin(e));
  },
  _raiseGuard(e) {
    e.guard = true;
    e.guardUntil = this._bossUnlockAt(e);
    const { plate } = FLAGSHIPS[this.stage];
    if (plate) e.plate = { hp: e.maxHp * plate, span: Math.max(0.01, e.guardUntil - e.age), left: 1, cracks: 0 };
    this._event('bossGuard', e.x, e.y, e.phase);
  },
  _dropGuard(e) {
    if (e.plate) this._event('plateBreak', e.x, e.y, e.phase);
    e.guard = false;
    e.guardUntil = 0;
    e.plate = null;
    this._event('bossGuardEnd', e.x, e.y, e.phase);
  },
  _chipPlate(e) {
    const plate = e.plate, room = e.guardUntil - e.phaseStart - this._bossPhaseMin(e);
    e.learnShift += Math.max(0, Math.min(room, (e.guardAbsorb / plate.hp) * plate.span));
    e.guardAbsorb = 0;
    e.guardUntil = this._bossUnlockAt(e);
    plate.left = this._clamp((e.guardUntil - e.age) / plate.span, 0, 1);
    while (plate.left < PLATE_CRACKS[plate.cracks]) this._event('plateCrack', e.x, e.y, ++plate.cracks);
  },
  _updateBossGuard(e, h) {
    if (!(h > 0)) return;
    if (e.plate) {
      this._chipPlate(e);
      return;
    }
    const { give, par } = FLAGSHIPS[this.stage], absorbed = e.guardAbsorb;
    e.guardAbsorb = 0;
    e.absorbRate += (absorbed / e.maxHp / h - e.absorbRate) * Math.min(1, h / GUARD_SMOOTH);
    if (!e.guard) return;
    const gain = Math.max(0, e.absorbRate - par) * give * h, cap = this._bossLearnEnd(e) - e.phaseStart - this._bossPhaseMin(e);
    if (gain > 0 && e.learnShift < cap) e.learnShift = Math.min(cap, e.learnShift + gain);
    e.guardUntil = this._bossUnlockAt(e);
  },
};
