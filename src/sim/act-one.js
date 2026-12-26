import { ACT_TWO_STAGE } from './constants.js';
import { RESCUE_THREAT } from './threat.js';

export const ACT_ONE_BEATS = [
  [[2.8,"split",{rescue:1}],[7,"drift"],
   [10,"wing",{lead:"power"}],
   [14.5,"bomber",{lead:"shield"}],
   [21.5,"drift",{lead:"escort"}],
   [24.5,"wing",{rescue:1}],
   [29,"flank"],
   [33,"split",{recover:1}],
   [37.5,"turret",{lead:"sidewinder",heavy:["power"],
     wraith:{lead:"signature"}}],
   [41.5,"mini",{heavy:["power"]}],
   [46.5,"ace",{recover:1}],
   [50.5,"drift",{lead:"signature",
     wraith:{lead:"sidewinder"}}],
   [52.5,"cross",{heavy:["power"]}],
   [57.5,"bomber",{recover:1}]],
  [[2.6,"wing",{heavy:["power"],
     wraith:{heavy:["signature"]}}],
   [6.5,"drift",{rescue:1}],
   [10.5,"turret",{heavy:["signature"],
     wraith:{heavy:["power"]}}],
   [15,"mini",{heavy:["power"]}],
   [20.5,"ace",{recover:1}],
   [24,"bomber",{lead:"escort"}],
   [28.5,"relay",{lead:"power"}],
   [33.5,"flank"],[37.5,"pincer",{rescue:1}],
   [42.5,"drift",{lead:"sidewinder",recover:1}],
   [45.5,"mini",{heavy:["power"]}],
   [51,"pincer",{recover:1}],
   [55,"wing",{recover:1}],
   [60,"relay",{heavy:["bomb"]}],[64.5,"turret",{recover:1}],[68.5,"flank",{recover:1}]],
  [[2.6,"curtain"],
   [7,"pincer",{rescue:1}],
   [11,"drift",{lead:"shield"}],
   [14,"relay",{recover:1}],
   [22,"curtain",{lead:"signature"}],
   [26.5,"mini"],
   [32,"ace",{recover:1}],
   [36,"wing",{lead:"escort",heavy:["power"]}],
   [41,"relay",{recover:1}],
   [46,"flank"],
   [50,"pincer",{lead:"reflector",rescue:1}],
   [55.5,"mini",{heavy:["power"]}],
   [61,"curtain",{recover:1}],
   [65.5,"drift",{recover:1}],[69,"ace"],[72.5,"turret"],
   [75.5,"flank",{lead:"bomb",recover:1}],
   [79,"relay"]]
];
export const ACT_ONE_LANES = [
  [[19.5,150],[32,390],[49,175]],
  [[9,385],[23,155],[41,365],[59,185]],
  [[21,380],[39.5,180],[53.5,360],[67.5,155],[77.5,375]]
];
export const ACT_ONE_HP = {scout:[18,36,60],wing:[26,50,84],ace:[50,85,150],bomber:[85,250,600],
  turret:[115,420,760],carrier:[150,650,1100],mini:[450,2000,3200]};
const ACT_ONE_STAGE_PACE = [0, 1.15, 1.1, 1];
const ACT_ONE_PACE_BASE = 1.45, ACT_ONE_PACE_K = 1.3, ACT_ONE_SPEED = .12;
const ACT_ONE_GATES = {ace:.4,carrier:.45,wing:.5,turret:.5,mini:.5,bomber:.55,scout:.6};
const ACT_ONE_SMALL = .12;
export const ACT_ONE_DROP_CHANCE = {scout:.008,wing:.01,bomber:.08,ace:.04,turret:.06,carrier:0,mini:0};
export const ACT_ONE_FLAVOUR = [["reflector",60],["power",40]];
export const ACT_ONE_SQUAD_FLAVOUR = [["reflector",1]];
export const ACT_ONE_SQUAD_ITEM = .3;
export const ACT_ONE_SQUAD_POINTS = 150;
export const ACT_ONE_SPOILS = [null,["power","shield"],["power","sidewinder"],
  ["power","power","power","power","sidewinder","signature"]];
const ACT_ONE_ENTRY = [null,
  {power:2,escort:0,sidewinder:0,signature:0},
  {power:9,escort:1,sidewinder:1,signature:1},
  {power:16,escort:2,sidewinder:3,signature:2}];
const ACT_ONE_RECOVER_SLACK = 3, ACT_ONE_RECOVER_STEP = 2, ACT_ONE_RECOVER_MAX = 4;
const ACT_ONE_RECOVER_ORDER = ["escort","signature","sidewinder"];
const ACT_ONE_RECOVER_ORDER_WRAITH = ["signature","escort","sidewinder"];
const ACT_ONE_MERCY_PER_LEVEL = .045, ACT_ONE_MERCY_FLOOR = .4;

export const actOne = {
  _spawnWave(pattern,drops) {
    this.wave++;
    const s=this.stage;
    let lead=null,heavy=null;
    if(pattern==="split") {
      const squad=this._newSquad();
      for(let i=0;i<8+s;i++) {
        const x=46+i*(448/(7+s));
        this._enemy("scout",x,-25-Math.abs(i-(7+s)/2)*32,
          {amp:(x<270?1:-1)*27,phase:i*.28,fireAt:1.35+i*.065,squad});
      }
      lead=this._enemy("wing",100,-115,{vx:55,amp:20,fireAt:1.65,squad});
      this._enemy("wing",440,-115,{vx:-55,amp:-20,fireAt:1.65,squad});
    } else if(pattern==="wing") {
      const squad=this._newSquad(),centre=Math.floor((6+s)/2);
      for(let i=0;i<6+s;i++) {
        const x=70+i*(400/(5+s));
        const e=this._enemy("wing",x,-28-Math.abs(i-(5+s)/2)*24,
          {vx:(270-x)*.11,amp:22,phase:i*.54,fireAt:1.4,squad});
        if(i===centre)lead=e;
      }
      heavy=this._enemy("carrier",270,-125,{fireAt:1.75});
    } else if(pattern==="bomber") {
      const squad=this._newSquad();
      lead=this._enemy("bomber",132,-42,{amp:42,fireRate:2.05,fireAt:1.35,squad});
      heavy=this._enemy("bomber",408,-88,{amp:-42,phase:2,fireRate:2.05,fireAt:1.6,squad});
      for(let i=0;i<5+s;i++)
        this._enemy("scout",58+i*(424/(4+s)),-80-i*21,{amp:i%2?32:-32,phase:i*.7,fireAt:1.55,squad});
    } else if(pattern==="ace") {
      const squad=this._newSquad();
      lead=this._enemy("ace",80,-42,{vx:90,turnAt:2.2,turnVx:-145,amp:24,fireRate:1.38,squad});
      this._enemy("ace",460,-76,{vx:-90,turnAt:2.2,turnVx:145,amp:-24,phase:2,fireRate:1.38,squad});
      for(let i=0;i<5+s;i++)
        this._enemy("wing",65+i*(410/(4+s)),-90-i*24,{fireAt:1.6,squad});
    } else if(pattern==="turret") {
      for(let i=0;i<3;i++) {
        const e=this._enemy("turret",95+i*175,-45-i*48,{fireRate:1.9});
        if(i===1)heavy=e;
      }
      for(let i=0;i<6+s;i++) {
        const e=this._enemy("scout",45+i*(450/(5+s)),-138-i*26,{amp:55,phase:i*.48});
        if(!i)lead=e;
      }
    } else if(pattern==="mini") {
      heavy=this._enemy("mini",this._range(170,370),-85,{fireRate:1.35});
      for(let i=0;i<6+s;i++)
        this._enemy("scout",50+i*(440/(5+s)),-45-i*27,{amp:i%2?33:-33,fireAt:1.6});
    } else if(pattern==="cross") {
      const squad=this._newSquad();
      for(let i=0;i<9+s;i++) {
        const side=i%2?1:-1;
        const e=this._enemy("wing",side>0?485:55,-22-i*31,
          {vx:-side*95,turnAt:2,turnVx:side*135,amp:side*23,fireAt:1.55+i*.08,squad});
        if(!i)lead=e;
      }
      heavy=this._enemy("carrier",270,-205,{});
    } else if(pattern==="pincer") {
      for(const side of [-1,1])
        for(let i=0;i<3;i++) {
          const e=this._enemy("ace",side<0?-25:565,-30-i*70,
            {vx:-side*(94+i*9),vy:105,turnAt:2.5,turnVx:side*125,fireAt:1.55+i*.2,fireRate:2.15});
          if(i===1&&side<0)lead=e;
        }
    } else if(pattern==="relay") {
      for(let i=0;i<6;i++) {
        const side=i%2?-1:1;
        const e=this._enemy("wing",side>0?425:115,-30-i*59,
          {vx:-side*38,amp:side*26,fireAt:1.45+i*.13,fireRate:2.75});
        if(!i)lead=e;
      }
      heavy=this._enemy("carrier",270,-440,{fireAt:2.3,fireRate:3.2});
    } else if(pattern==="curtain") {
      for(let i=0;i<7;i++) {
        const e=this._enemy("wing",55+i*72,-28-i*57,
          {amp:i%2?18:-18,fireAt:1.35+i*.12,fireRate:2.65});
        if(i===3)lead=e;
      }
      heavy=this._enemy("turret",270,-500,{fireAt:2.2,fireRate:2.8});
    }
    this._authorDrops(lead,heavy,drops);
  },
  _spawnDrift(drops) {
    const left=this._range(75,175),right=540-left,squad=this._newSquad();
    this._enemy("scout",left,-26,{amp:24,phase:this._rand()*3,fireAt:99,squad});
    const lead=this._enemy("scout",270,-72,{amp:this._range(-22,22),fireAt:1.85,fireRate:3.6,squad});
    this._enemy("scout",right,-46,{amp:-24,phase:this._rand()*3,fireAt:99,squad});
    this._authorDrops(lead,null,drops);
  },
  _spawnFlank(drops) {
    const y=310+this._range(-30,35);
    const lead=this._enemy("ace",-28,y,{vy:92,vx:126,turnAt:2.5,turnVx:-165,
      amp:10,fireAt:1.65,fireRate:3.5});
    this._enemy("ace",568,y+35,{vy:92,vx:-126,turnAt:2.5,turnVx:165,
      amp:-10,fireAt:1.85,fireRate:3.5});
    this._authorDrops(lead,null,drops);
    this._event("flank",270,y,0);
  },
  _spawnLaneSweep(gap) {
    const color=this.stage>=4?"rose":this.stage===3?"magenta":this.stage===2?"rose":"amber";
    const speed=138+this.stage*11;
    const next=this._clamp(gap+(gap<270?90:-90),95,445);
    for(let row=0;row<2;row++) {
      const opening=row?next:gap,y=row?-165:-40;
      for(let x=24;x<=516;x+=28)
        if(Math.abs(x-opening)>68)
          this._bullet(x,y,Math.PI/2,speed,color,5.2);
    }
    this.events.push({type:"lane",x:gap,y:-40,value:next,speed,rows:[{x:gap,y:-40},{x:next,y:-165}]});
  },
  _authorDrops(lead,heavy,drops) {
    if(!drops)return;
    if(lead&&drops.lead)lead.drop=drops.lead;
    if(lead&&drops.rescue)lead.rescue=true;
    if(lead&&drops.recover)lead.recover=true;
    if(heavy&&drops.heavy)heavy.drop=drops.heavy.length===1?drops.heavy[0]:[...drops.heavy];
  },
  _updateActOneEnemy(e,h,p) {
    e.x=e.baseX+e.vx*e.age+e.turnVx*Math.max(0,e.age-e.turnAt)+e.amp*Math.sin(e.age*e.freq+e.phase);
    e.y+=e.vy*h;
    e.angle=Math.atan2(e.vx+(e.age>e.turnAt?e.turnVx:0)+e.amp*e.freq*Math.cos(e.age*e.freq+e.phase),e.vy)*.35;
    if(e.age>=e.fireAt&&e.y>20&&e.y<680) {
      this._enemyFire(e,p);
      e.fireAt=e.age+e.fireRate*(this.stage<ACT_TWO_STAGE?ACT_ONE_STAGE_PACE[this.stage]*this._actOnePace():1-(this.stage-1)*.08);
    }
  },
  _enemyFire(e,p) {
    const actOne=this.stage<ACT_TWO_STAGE,t=actOne?this.threat:0;
    const speed=(160+this.stage*18)*(1+ACT_ONE_SPEED*t);
    const big=actOne&&t>=(ACT_ONE_GATES[e.type]??9),small=actOne&&t<ACT_ONE_SMALL;
    if(e.type==="scout") {
      if(big)this._spread(e.x,e.y+14,p.x,p.y,2,.09,speed,"red",4.5);
      else this._aimed(e.x,e.y+14,p.x,p.y,speed,"red",4.5);
    }
    else if(e.type==="wing") this._spread(e.x,e.y+15,p.x,p.y,big?7:small?3:5,big?.1:small?.14:.115,speed+5,"amber",4.5);
    else if(e.type==="bomber") this._spread(e.x,e.y+20,p.x,p.y,big?9:small?5:7,big?.105:.12,speed-20,"rose",5);
    else if(e.type==="ace") this._spread(e.x,e.y+20,p.x,p.y,big?5:3,big?.085:.1,speed+75,"cyan",4);
    else if(e.type==="turret") this._spread(e.x,e.y+15,p.x,p.y,big?7:small?3:5,big?.18:.22,speed-35,"magenta",5);
    else if(e.type==="carrier") this._radial(e.x,e.y,big?12:small?7:9,speed-35,e.age*.7,"amber",5);
    else if(e.type==="mini") {
      this._radial(e.x,e.y,big?16:small?9:12,speed-15,e.age*.5,"magenta",5);
      this._spread(e.x,e.y+20,p.x,p.y,big?5:3,.12,speed+25,"red",5);
    }
  },
  _actOnePace() { return ACT_ONE_PACE_BASE/(1+ACT_ONE_PACE_K*this.threat); },
  _beatDrops(drops) { return drops?.wraith&&this.player.shipId==="wraith"?{...drops,...drops.wraith}:drops; },
  _actOneOwed(wholeSector=false) {
    const owed={...ACT_ONE_ENTRY[this.stage]},beats=this._stageBeats();
    for(let i=0;i<(wholeSector?beats.length:this._beatIndex)&&i<beats.length;i++) {
      const d=this._beatDrops(beats[i][2]);if(!d)continue;
      for(const type of [].concat(d.lead||[],d.heavy||[]))if(type in owed)owed[type]++;
      if(d.rescue)owed.power++;
    }
    return owed;
  },
  _actOneHeld(pending=[]) {
    const p=this.player,held={power:p.level,escort:p.escorts/2,sidewinder:p.sidewinder,signature:p.signature};
    const add=(type,n)=>{if(type in held)held[type]+=n;};
    for(const item of this.pickups)if(!item.dead)add(item.type,Math.max(1,Math.floor(item.value||1)));
    for(const e of this.enemies) {
      if(e.dead)continue;
      if(e.drop)for(const type of [].concat(e.drop))add(type,1);
      if(e.rescue&&this.threat<RESCUE_THREAT)add("power",1);
    }
    for(const entry of pending)add(entry.type||entry,entry.value||1);
    return held;
  },
  _actOneMercy(wholeSector=false) {
    if(!ACT_ONE_ENTRY[this.stage])return 1;
    const owed=this._actOneOwed(wholeSector),held=this._actOneHeld();
    const level=k=>k.power+2*k.escort+1.5*k.sidewinder+1.5*k.signature;
    return Math.max(ACT_ONE_MERCY_FLOOR,1-ACT_ONE_MERCY_PER_LEVEL*Math.max(0,level(owed)-level(held)));
  },
  _actOneRecovery(e,pending) {
    if(this.practiceStage||!ACT_ONE_ENTRY[this.stage])return [];
    const owed=this._actOneOwed(),held=this._actOneHeld(pending),out=[];
    const order=this.player.shipId==="wraith"?ACT_ONE_RECOVER_ORDER_WRAITH:ACT_ONE_RECOVER_ORDER;
    const type=order.find(t=>held[t]<owed[t]);
    if(type)out.push({type,recovery:true});
    const short=owed.power-held.power;
    if(short>ACT_ONE_RECOVER_SLACK)out.push({type:"power",value:Math.min(ACT_ONE_RECOVER_MAX,Math.ceil((short-ACT_ONE_RECOVER_SLACK)/ACT_ONE_RECOVER_STEP)),recovery:true});
    return out;
  },
};
