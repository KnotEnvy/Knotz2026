import { ACT_TWO_STAGE } from '../constants.js';
import { LEVIATHAN_HP } from './leviathan.js';
import { HALCYON_HP } from './halcyon.js';
import { SOVEREIGN_HP, SOVEREIGN_RANK_HP } from './sovereign.js';

const BOSS_LEARN_AGES = { phase2: 10, phase3: 18, defeat: 22 };
const BOSS_LEARN_BY_STAGE = [null,
  [0, BOSS_LEARN_AGES.phase2, BOSS_LEARN_AGES.phase3, BOSS_LEARN_AGES.defeat],
  [0, 12, 21, 25],
  [0, 13, 25, 30],
  [0, 24, 46, 68],
  [0, 24, 48, 74],
  [0, 30, 60, 92]];
const BOSS_PHASE_MIN = .55;
const BOSS_GUARD_K = 2.6;
const BOSS_GUARD_K_BY_STAGE = [0, BOSS_GUARD_K, 5.2, 5.2, 20, 20, 20];
const BOSS_GUARD_PAR = [0, .19, .14, .15, .016, .017, .016];
const BOSS_HP = [0, 3800, 9000, 10500, LEVIATHAN_HP, HALCYON_HP, SOVEREIGN_HP];
const BOSS_GUARD_SMOOTH = .4;
const BOSS_CADENCE = [null,[.9,.68,.6],[.78,.58,.5],[.8,.6,.52]];
const ACT_ONE_BOSS_PACE_BASE = 1.5, ACT_ONE_BOSS_PACE_K = .6;
const BOSS_SHAPES = [null, [{x:0,y:6,w:48,h:84},{x:0,y:-20,w:124,h:40}]];
const BOSS_TELL = .5;
export const LEVIATHAN_ARMOR = .25;

export const bossFrame = {
  _spawnBoss() {
    for(const e of this.enemies)if(!e.dead&&e.carrying)this.stats.salvageLost+=e.carrying.value||1;
    this.enemies=[];this.bullets.length=0;this._scavengerCall=0;this._clearHazards();
    const names=["","VESPER","AURELIA","THE CROWN","LEVIATHAN","HALCYON","THE SOVEREIGN"];
    const hp=(BOSS_HP[this.stage]??LEVIATHAN_HP)*(this.stage<ACT_TWO_STAGE&&!this.practiceStage?this._actOneMercy(true):
      this.stage===5&&!this.practiceStage?this._halcyonMercy():this.stage===6&&!this.practiceStage?this._sovereignMercy():1)*
      (this.stage===6?1+SOVEREIGN_RANK_HP*this._sovereignRank():1);
    const leviathan=this.stage===4,halcyon=this.stage===5,sovereign=this.stage===6;
    this.boss={id:++this._id,type:"boss",name:names[this.stage],
      x:270,y:leviathan?-210:halcyon?-190:sovereign?-200:-145,r:leviathan?80:sovereign?75:70,
      w:leviathan?210:halcyon?220:sovereign?200:98,h:leviathan?80:halcyon?70:sovereign?80:55,
      hp,maxHp:hp,age:0,phase:1,fireAt:4.1,
      flash:0,angle:0,guard:false,guardUntil:0,learnShift:0,phaseStart:0,guardAbsorb:0,absorbRate:0,
      seed:this._rand(),value:12000*this.stage};
    if(BOSS_SHAPES[this.stage])this.boss.shapes=BOSS_SHAPES[this.stage];
    this._squads.clear();
    this.enemies.push(this.boss);
    if(leviathan)this._rigLeviathan(this.boss);
    if(halcyon)this._rigHalcyon(this.boss);
    if(sovereign)this._rigSovereign(this.boss);
    this.flash=.45;this.shake=5;this._event("bossEnter",270,285,this.stage);
  },
  _updateBoss(e,h) {
    if(e.leviathan)this._leviathanMove(e);
    else if(e.halcyon)this._halcyonMove(e);
    else if(e.sovereign)this._sovereignMove(e);
    else {
      const entrance=Math.min(1,e.age/2.8);
      e.y=-145+(e.age<2.8?(1-(1-entrance)**3)*430:430);
      e.x=270+Math.sin((e.age-2.8)*(.48+this.stage*.09))*(78+this.stage*4);
      e.angle=Math.sin(e.age*1.2)*.05;
    }
    this._updateBossGuard(e,h);
    const unlocked=this._bossUnlocked(e);
    const phase=e.phase===1&&e.hp<e.maxHp*.66&&unlocked?2:
      e.phase===2&&e.hp<e.maxHp/3&&unlocked?3:e.phase;
    if(phase>e.phase) {
      if(e.guard)this._event("bossGuardEnd",e.x,e.y,e.phase);
      e.guard=false;e.guardUntil=0;
      e.phase=phase;e.phaseStart=e.age;this.flash=Math.max(this.flash,.35);this.shake=Math.max(this.shake,6);
      e.fireAt=e.age+1.15;this.bullets.length=0;
      if(e.tell)e.tell=null;
      this._burst(e.x,e.y,50,"magenta",230,"phase");
      this._particle(e.x,e.y,0,0,.65,10,"magenta","ring");
      this._event("bossPhase",e.x,e.y,phase);
      if(e.leviathan)this._leviathanEnterPhase(e);
      else if(e.halcyon)this._halcyonEnterPhase(e);
      else if(e.sovereign)this._sovereignEnterPhase(e);
      else if(this.stage<ACT_TWO_STAGE) {
        const tokens=this._actOneRecovery(e,[]);
        if(tokens.length)this._dropMany(e.x,e.y+40,tokens);
      }
    }
    if(e.phase===3&&e.guard&&this._bossUnlocked(e)) {
      e.guard=false;e.guardUntil=0;
      this._event("bossGuardEnd",e.x,e.y,3);
    }
    if(this.stage===1&&!e.tell&&e.age>2.8&&e.age>=e.fireAt-BOSS_TELL)e.tell=this._vesperGuns(e.phase,(e.salvo||0)+1);
    if(this.stage===2&&e.phase>=2)this._updateReactor(e);
    if(this.stage===3&&e.phase>=2)this._updateBossLance(e);
    if(e.leviathan)this._leviathanFire(e,h);
    else if(e.halcyon)this._halcyonFire(e,h);
    else if(e.sovereign)this._sovereignFire(e,h);
    else if(e.age>2.8&&e.age>=e.fireAt) {
      this._bossFire(e);
      if(e.tell)e.tell=null;
      e.fireAt=e.age+BOSS_CADENCE[this.stage][e.phase-1]*ACT_ONE_BOSS_PACE_BASE/(1+ACT_ONE_BOSS_PACE_K*this.threat);
    }
  },
  _bossFire(e) {
    const phase=e.phase,stage=this.stage;
    const salvo=e.salvo=(e.salvo||0)+1;
    const speed=140+stage*14+phase*8;
    const sway=Math.sin(e.age*.8)*.09;
    if(stage===1)this._vesperFire(e,salvo,speed,sway);
    else if(stage===2)this._aureliaFire(e,salvo,speed,sway);
    else this._crownFire(e,salvo,speed,sway);
    this._burst(e.x-58,e.y+24,3,"gold",55,"muzzle");
    if(!(stage===2&&phase===3&&e.reactor?.broken))this._burst(e.x+58,e.y+24,3,"gold",55,"muzzle");
    this._event("bossShot",e.x,e.y);
  },
  _bossLearnAge(e) { return e.age+(e.learnShift||0); },
  _bossLearn() { return BOSS_LEARN_BY_STAGE[this.stage]??BOSS_LEARN_BY_STAGE[BOSS_LEARN_BY_STAGE.length-1]; },
  _bossLearnEnd(e) { return this._bossLearn()[e.phase]; },
  _bossPhaseMin(e) {
    const start=e.phase>1?this._bossLearn()[e.phase-1]:0;
    return BOSS_PHASE_MIN*(this._bossLearnEnd(e)-start);
  },
  _bossUnlocked(e) {
    return this._bossLearnAge(e)>=this._bossLearnEnd(e)&&e.age>=(e.phaseStart||0)+this._bossPhaseMin(e);
  },
  _bossUnlockAt(e) {
    return Math.max(this._bossLearnEnd(e)-(e.learnShift||0),(e.phaseStart||0)+this._bossPhaseMin(e));
  },
  _updateBossGuard(e,h) {
    if(!(h>0))return;
    const absorbed=e.guardAbsorb||0;e.guardAbsorb=0;
    e.absorbRate=(e.absorbRate||0)+(absorbed/e.maxHp/h-(e.absorbRate||0))*Math.min(1,h/BOSS_GUARD_SMOOTH);
    if(!e.guard)return;
    const par=BOSS_GUARD_PAR[this.stage]??BOSS_GUARD_PAR[BOSS_GUARD_PAR.length-1];
    const gain=Math.max(0,e.absorbRate-par)*(BOSS_GUARD_K_BY_STAGE[this.stage]??BOSS_GUARD_K)*h;
    const cap=this._bossLearnEnd(e)-(e.phaseStart||0)-this._bossPhaseMin(e);
    e.learnShift=e.learnShift||0;
    if(gain>0&&e.learnShift<cap)e.learnShift=Math.min(cap,e.learnShift+gain);
    e.guardUntil=this._bossUnlockAt(e);
  },
};
