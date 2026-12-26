import { ACT_TWO_STAGE } from '../constants.js';
import { LEVIATHAN_HP } from './leviathan.js';
import { HALCYON_HP } from './halcyon.js';
import { SOVEREIGN_HP, SOVEREIGN_RANK_HP } from './sovereign.js';

const BOSS_LEARN_AGES = { phase2: 8, phase3: 14.5, defeat: 23.5 };
const BOSS_GATES = [null, [0.72, 0.44], [0.72, 0.44], [0.72, 0.44], [0.66, 1 / 3], [0.66, 1 / 3], [0.66, 1 / 3]];
const BOSS_LEARN_BY_STAGE = [
  null,
  [0, BOSS_LEARN_AGES.phase2, BOSS_LEARN_AGES.phase3, BOSS_LEARN_AGES.defeat],
  [0, 9, 16, 26.5],
  [0, 9.5, 18.5, 30.5],
  [0, 24, 46, 68],
  [0, 24, 48, 74],
  [0, 30, 60, 92],
];
const BOSS_PHASE_MIN = 0.55, VESPER_PHASE_MIN = [0, 0.5, 0.36, 0.33];
const BOSS_GUARD_K = 2.6;
const BOSS_GUARD_K_BY_STAGE = [0, BOSS_GUARD_K, 5.2, 5.2, 20, 20, 20];
const BOSS_GUARD_PAR = [0, 0.19, 0.14, 0.15, 0.016, 0.017, 0.016];
const BOSS_HP = [0, 6800, 19000, 23000, LEVIATHAN_HP, HALCYON_HP, SOVEREIGN_HP];
const BOSS_GUARD_SMOOTH = 0.4;
const PLATE_HP = [0, 0.5, 0.4, 0.4], PLATE_CRACKS = [2 / 3, 1 / 3];
const FRAY_FROM = 1.4, FRAY_RATE = 3;
const BOSS_CADENCE = [null, [0.9, 0.68, 0.6], [0.78, 0.58, 0.5], [0.8, 0.6, 0.52]];
const ACT_ONE_BOSS_PACE_BASE = 1.5, ACT_ONE_BOSS_PACE_K = 0.6;
const BOSS_SHAPES = [
  null,
  [[0, 6, 48, 84], [0, -20, 124, 40]],
  [
    [0, -6, 52, 86], [0, 10, 100, 36], [0, -118, 30, 34], [0, -214, 100, 12], [0, 64, 22, 26], [-126, -124, 42, 180], [-126, 14, 46, 46],
    [126, -56, 42, 112], [126, -166, 40, 40], [126, 14, 46, 46],
  ],
  [[0, 0, 116, 116], [0, 146, 20, 40]],
];
const BOSS_TELL = 0.5;
export const LEVIATHAN_ARMOR = 0.25;

export const bossFrame = {
  _spawnBoss() {
    for (const e of this.enemies) if (!e.dead && e.carrying) this.stats.salvageLost += e.carrying.value || 1;
    this.enemies = [];
    this.bullets.length = 0;
    this._scavengerCall = 0;
    this._clearHazards();
    const names = ['', 'VESPER', 'AURELIA', 'THE CROWN', 'LEVIATHAN', 'HALCYON', 'THE SOVEREIGN'];
    const hp =
      (BOSS_HP[this.stage] ?? LEVIATHAN_HP) *
      (this.stage < ACT_TWO_STAGE && !this.practiceStage
        ? this._actOneMercy(true)
        : this.stage === 5 && !this.practiceStage
          ? this._halcyonMercy()
          : this.stage === 6 && !this.practiceStage
            ? this._sovereignMercy()
            : 1) *
      (this.stage === 6 ? 1 + SOVEREIGN_RANK_HP * this._sovereignRank() : 1);
    const leviathan = this.stage === 4, halcyon = this.stage === 5, sovereign = this.stage === 6;
    this.boss = {
      id: ++this._id,
      type: 'boss',
      name: names[this.stage],
      x: 270,
      y: leviathan ? -210 : halcyon ? -190 : sovereign ? -200 : -145,
      r: leviathan ? 80 : sovereign ? 75 : 70,
      w: leviathan ? 210 : halcyon ? 220 : sovereign ? 200 : 98,
      h: leviathan ? 80 : halcyon ? 70 : sovereign ? 80 : 55,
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
      seed: this._rand(),
      value: 12000 * this.stage,
    };
    if (BOSS_SHAPES[this.stage]) this.boss.shapes = BOSS_SHAPES[this.stage];
    this._squads.clear();
    this.enemies.push(this.boss);
    if (leviathan) this._rigLeviathan(this.boss);
    if (halcyon) this._rigHalcyon(this.boss);
    if (sovereign) this._rigSovereign(this.boss);
    this.flash = 0.45;
    this._event('bossEnter', 270, 285, this.stage);
  },
  _updateBoss(e, h) {
    if (e.leviathan) this._leviathanMove(e);
    else if (e.halcyon) this._halcyonMove(e);
    else if (e.sovereign) this._sovereignMove(e);
    else {
      const entrance = Math.min(1, e.age / 2.8);
      e.y = -145 + (e.age < 2.8 ? (1 - (1 - entrance) ** 3) * 430 : 430);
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
      else if (this.stage < ACT_TWO_STAGE) {
        const tokens = this._actOneRecovery(e, []);
        if (tokens.length) this._dropMany(e.x, e.y + 40, tokens);
      }
    }
    if (e.phase === 3 && e.guard && this._bossUnlocked(e)) {
      this._dropGuard(e);
    }
    if (this.stage <= 3 && !e.tell && e.age > 2.8 && e.age >= e.fireAt - BOSS_TELL)
      e.tell =
        this.stage === 1
          ? this._vesperGuns(e.phase, (e.salvo || 0) + 1)
          : this.stage === 2
            ? this._aureliaGuns(e, (e.salvo || 0) + 1)
            : this._crownGuns(e, (e.salvo || 0) + 1);
    if (this.stage === 2 && e.phase >= 2) this._updateReactor(e);
    if (this.stage === 3 && e.phase >= 2) this._updateBossLance(e);
    if (e.leviathan) this._leviathanFire(e, h);
    else if (e.halcyon) this._halcyonFire(e, h);
    else if (e.sovereign) this._sovereignFire(e, h);
    else if (e.age > 2.8 && e.age >= e.fireAt) {
      this._bossFire(e);
      if (e.tell) e.tell = null;
      e.fireAt = e.age + (BOSS_CADENCE[this.stage][e.phase - 1] * ACT_ONE_BOSS_PACE_BASE) / (1 + ACT_ONE_BOSS_PACE_K * this.threat);
    }
  },
  _bossFire(e) {
    const phase = e.phase, stage = this.stage;
    const salvo = (e.salvo = (e.salvo || 0) + 1);
    const speed = 140 + stage * 14 + phase * 8;
    const sway = Math.sin(e.age * 0.8) * 0.09;
    if (stage === 1) this._vesperFire(e, salvo, speed, sway);
    else if (stage === 2) this._aureliaFire(e, salvo, speed, sway);
    else this._crownFire(e, salvo, speed, sway);
    this._event('bossShot', e.x, e.y);
  },
  _bossFray(e) {
    const par = this._bossLearn()[3] * FRAY_FROM;
    return 1 + (Math.max(0, e.age - par) / par) * FRAY_RATE;
  },
  _bossGate(phase) {
    return phase < 1 ? 1 : phase < 3 ? (BOSS_GATES[this.stage] ?? BOSS_GATES[BOSS_GATES.length - 1])[phase - 1] : 0;
  },
  _bossLearnAge(e) {
    return e.age + (e.learnShift || 0);
  },
  _bossLearn() {
    return BOSS_LEARN_BY_STAGE[this.stage] ?? BOSS_LEARN_BY_STAGE[BOSS_LEARN_BY_STAGE.length - 1];
  },
  _bossLearnEnd(e) {
    return this._bossLearn()[e.phase];
  },
  _bossPhaseMin(e) {
    const start = e.phase > 1 ? this._bossLearn()[e.phase - 1] : 0;
    return (this.stage === 1 ? VESPER_PHASE_MIN[e.phase] : BOSS_PHASE_MIN) * (this._bossLearnEnd(e) - start);
  },
  _bossUnlocked(e) {
    return this._bossLearnAge(e) >= this._bossLearnEnd(e) && e.age >= (e.phaseStart || 0) + this._bossPhaseMin(e);
  },
  _bossUnlockAt(e) {
    return Math.max(this._bossLearnEnd(e) - (e.learnShift || 0), (e.phaseStart || 0) + this._bossPhaseMin(e));
  },
  _raiseGuard(e) {
    e.guard = true;
    e.guardUntil = this._bossUnlockAt(e);
    if (PLATE_HP[this.stage]) e.plate = { hp: e.maxHp * PLATE_HP[this.stage], span: Math.max(0.01, e.guardUntil - e.age), left: 1, cracks: 0 };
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
    const plate = e.plate, room = e.guardUntil - (e.phaseStart || 0) - this._bossPhaseMin(e);
    e.learnShift = (e.learnShift || 0) + Math.max(0, Math.min(room, (e.guardAbsorb / plate.hp) * plate.span));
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
    const absorbed = e.guardAbsorb || 0;
    e.guardAbsorb = 0;
    e.absorbRate = (e.absorbRate || 0) + (absorbed / e.maxHp / h - (e.absorbRate || 0)) * Math.min(1, h / BOSS_GUARD_SMOOTH);
    if (!e.guard) return;
    const par = BOSS_GUARD_PAR[this.stage] ?? BOSS_GUARD_PAR[BOSS_GUARD_PAR.length - 1];
    const gain = Math.max(0, e.absorbRate - par) * (BOSS_GUARD_K_BY_STAGE[this.stage] ?? BOSS_GUARD_K) * h;
    const cap = this._bossLearnEnd(e) - (e.phaseStart || 0) - this._bossPhaseMin(e);
    e.learnShift = e.learnShift || 0;
    if (gain > 0 && e.learnShift < cap) e.learnShift = Math.min(cap, e.learnShift + gain);
    e.guardUntil = this._bossUnlockAt(e);
  },
};
