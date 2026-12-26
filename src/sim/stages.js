import { CAMPAIGN_STAGES, ACT_TWO_STAGE, actOf, INTERLUDE, SCROLL_RATE } from './constants.js';
import { ESCORT_BERTH } from './arsenal.js';
import { SHIELD_CAP, MAX_BOMBS } from './player.js';
import { BONUS_LADDER } from './pickups.js';
import { ACT_ONE_BEATS, ACT_ONE_LANES } from './act-one.js';
import { SECTOR_FOUR_BEATS, SECTOR_FOUR_LANES } from './sector4.js';
import { SECTOR_FIVE_BEATS } from './sector5.js';
import { SECTOR_SIX_BEATS } from './sector6.js';

const SCORE_EXTENDS = [50000, 160000, 350000, 700000];
const DRILL_LOADOUTS = [
  null,
  { level: 8, escorts: 2, sidewinder: 1, signature: 1, shield: 1 },
  { level: 14, escorts: 4, sidewinder: 2, signature: 2, shield: 2 },
  { level: 20, escorts: 6, sidewinder: 3, signature: 3, shield: 3 },
  { level: 25, escorts: 6, sidewinder: 4, signature: 4, shield: 3 },
  { level: 43, escorts: 6, sidewinder: 12, signature: 12, shield: 3 },
  { level: 62, escorts: 6, sidewinder: 24, signature: 22, shield: 3 },
];
const ROUTES = { route: 'weave', fork: 'fork', plumb: 'plumb', herald: 'herald' };
const SHARED = new Set(['curtain', 'drift', 'flank']);
export const STAGE_BEATS = [null, ...ACT_ONE_BEATS, SECTOR_FOUR_BEATS, SECTOR_FIVE_BEATS, SECTOR_SIX_BEATS];
const LANE_BEATS = [null, ...ACT_ONE_LANES, SECTOR_FOUR_LANES, [], []];

export const stages = {
  startDrill(stage) {
    stage = Math.max(1, Math.min(CAMPAIGN_STAGES, Math.floor(Number(stage) || 1)));
    this._start();
    this.practiceStage = stage;
    this.stage = stage;
    this.stageTime = this.stageGoal[stage];
    const p = this.player, kit = DRILL_LOADOUTS[stage];
    p.level = p.power = kit.level;
    p.escorts = kit.escorts;
    p.sidewinder = kit.sidewinder;
    p.signature = kit.signature;
    const manta = p.shipId === 'manta';
    p.shield = p.maxShield = stage < ACT_TWO_STAGE && manta ? Math.min(SHIELD_CAP, kit.shield + 2) : kit.shield;
    this._syncEscortSlots();
    for (const slot of p.escortSlots) {
      slot.x = p.x + slot.side * (ESCORT_BERTH[p.shipId] + slot.rank * 22);
      slot.y = p.y + 14;
    }
    this._syncOrbitals();
    this._syncArsenal();
    p.invuln = 2;
    this.stats.powerPeak = p.level;
    this.threat = this._threatTarget();
    this.scroll = this.stageTime * SCROLL_RATE(stage);
    this.events = [];
    this._spawnBoss();
    return true;
  },
  _advance(h) {
    if (this._transition > 0) {
      this._transition -= h;
      if (this._transition <= 0) this._advanceStage();
    } else if (!this.boss) {
      if (this.stageTime >= this.stageGoal[this.stage]) this._spawnBoss();
      else this._callBeats(h);
    }
  },
  _callBeats(h) {
    const beats = STAGE_BEATS[this.stage], lanes = LANE_BEATS[this.stage];
    while (this.stageTime >= beats[this._beatIndex]?.[0]) {
      const [, pattern, drops] = beats[this._beatIndex];
      this._spawnStageBeat(pattern, this._beatDrops(drops));
      this._beatIndex++;
    }
    if (this._heldBeat) this._releaseHeldBeat();
    this._callReserves(h, beats);
    while (this.stageTime >= lanes[this._laneIndex]?.[0]) this._markLane([lanes[this._laneIndex++][1]]);
  },
  _spawnStageBeat(pattern, drops) {
    if (pattern === 'hush') {
      this._reserveAt = this.stageTime + drops.lasts;
      return;
    }
    if (ROUTES[pattern]) {
      this._layRoute(ROUTES[pattern]);
      return;
    }
    if (this.stage < ACT_TWO_STAGE) this._hpScale = this._actOneMercy();
    if (this.stage >= ACT_TWO_STAGE && !SHARED.has(pattern)) this._spawnActTwoBeat(pattern, drops);
    else if (pattern === 'drift') this._spawnDrift(drops);
    else if (pattern === 'flank') this._spawnFlank(drops);
    else this._spawnWave(pattern, drops);
    this._hpScale = 1;
    this._event('wave', 270, 0, pattern);
  },
  _spawnActTwoBeat(pattern, drops) {
    if (this.stage === 6) this._spawnSectorSixBeat(pattern, drops);
    else if (this.stage === 5) this._spawnSectorFiveBeat(pattern, drops);
    else this._spawnSectorFourBeat(pattern);
  },
  _advanceStage() {
    if (this.practiceStage) {
      this.mode = 'victory';
      this._finishRun('victory');
      this._event('victory', 270, 320, this.score);
      return;
    }
    if (this.stage >= CAMPAIGN_STAGES) {
      this.mode = 'victory';
      this.score += this.player.lives * 5000 + this.player.bombs * 1500 + this.player.hp * 1000;
      this.best = Math.max(this.best, this.score);
      this._finishRun('victory');
      if (this.stage === 6) this._event('actTwoComplete', 270, 320, 2);
      this._event('victory', 270, 320, this.score);
      return;
    }
    for (const item of this.pickups) if (item.salvage && !item.dead) this.stats.salvageLost += item.value || 1;
    this.pickups.length = 0;
    this.medals.length = 0;
    this._squads.clear();
    this._scavengerCall = 0;
    this._transitionLength = INTERLUDE;
    this.stage++;
    this.stageTime = 0;
    this.scroll = 0;
    this.wave = 0;
    this._beatIndex = 0;
    this._laneIndex = 0;
    this.threat = 0;
    if (this.stage === ACT_TWO_STAGE) this._bonusIndex = Math.max(this._bonusIndex, BONUS_LADDER.length);
    this._awardScore(0);
    this.enemies.length = 0;
    this.shades.length = 0;
    this.bullets.length = 0;
    this._clearHazards();
    this.player.hp = this.stage === ACT_TWO_STAGE ? Math.min(this.player.maxHp, this.player.hp + 1) : this.player.maxHp;
    this.player.bombs = Math.min(MAX_BOMBS, this.player.bombs + 1);
    this.player.invuln = 3;
    this._resetReserves();
    this._event('stage', 270, 170, this.stage);
  },
  _awardScore(points) {
    this.score += points;
    if (this.practiceStage) return;
    this.best = Math.max(this.best, this.score);
    while (this._nextExtend < SCORE_EXTENDS.length && this.score >= SCORE_EXTENDS[this._nextExtend]) {
      this._nextExtend++;
      const p = this.player;
      let reward;
      if (p.lives < 4) {
        p.lives++;
        reward = 'life';
      } else if (p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        reward = 'shield';
      } else if (p.bombs < 2) {
        p.bombs++;
        reward = 'bomb';
      } else {
        this.score += 2500;
        reward = 'score';
      }
      this.flash = Math.max(this.flash, 0.28);
      if (reward !== 'score') this._event('pickup', p.x, p.y, reward);
      this._event('extend', p.x, p.y, SCORE_EXTENDS[this._nextExtend - 1]);
    }
  },
  _finishRun(outcome) {
    const p = this.player, s = this.stats;
    const accuracy = s.shotsFired ? Math.min(1, s.shotsHit / s.shotsFired) : 0;
    const merit =
      (outcome === 'victory' ? 40 : 0) +
      Math.min(20, this.score / 12000) +
      Math.min(12, s.grazes / 30) +
      Math.min(10, s.kills / 12) +
      Math.min(10, accuracy * 12) +
      Math.min(8, p.lives * 2) -
      Math.min(24, s.hitsTaken * 0.65) -
      s.livesLost * 2;
    const grade = merit >= 84 ? 'S' : merit >= 68 ? 'A' : merit >= 50 ? 'B' : merit >= 32 ? 'C' : 'D';
    this.summary = {
      outcome,
      shipId: this.shipId,
      score: this.score,
      grade,
      stage: this.stage,
      act: actOf(this.stage),
      livesRemaining: p.lives,
      practiceStage: this.practiceStage,
      bombsRemaining: p.bombs,
      time: this.time,
      kills: s.kills,
      grazes: s.grazes,
      shotsFired: s.shotsFired,
      shotsHit: s.shotsHit,
      accuracy,
      pickups: s.pickups,
      powerPeak: s.powerPeak,
      arsenalPeak: s.arsenalPeak,
      scatters: s.scatters,
      salvageRecovered: s.salvageRecovered,
      bombsUsed: s.bombsUsed,
      rolls: s.rolls,
      conversions: s.conversions,
      hitsTaken: s.hitsTaken,
      livesLost: s.livesLost,
      bossesDefeated: s.bossesDefeated,
      reactorsBroken: s.reactorsBroken,
    };
    this._event('summary', 270, 320, grade).summary = this.summary;
  },
};
