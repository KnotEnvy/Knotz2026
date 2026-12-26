import { SHIELD_CAP } from './player.js';

const STREAM_CEILING = 8;
const OVERPOWER_DAMAGE = .06;
export const MAX_ESCORTS = 6;
const ORBIT_RADIUS = 46;
export const ORBITAL_COOL = .6;
const ORBITALS_SHOWN = 6;
export function overpowerGrowth(over) { return over>0?1.6*Math.log1p(over/6):0; }

export const arsenal = {
  _increasePower(amount=1) {
    const p=this.player;amount=Math.max(1,Math.floor(amount));
    p.level+=amount;p.power=p.level;p.drones=0;
    this.stats.powerPeak=Math.max(this.stats.powerPeak,p.level);
    this.flash=Math.max(this.flash,.25);
    this._burst(p.x,p.y,25,"cyan",125,"power");
    this._event("powerUp",p.x,p.y,p.level);
    this._syncArsenal();
    return true;
  },
  _addEscorts(pairs=1) {
    const p=this.player;let converted=0;
    for(let i=0;i<pairs;i++) {
      if(p.escorts<MAX_ESCORTS)p.escorts+=2;else converted++;
    }
    this._syncEscortSlots(true);
    if(pairs>converted)this._event("escortJoin",p.x,p.y,p.escorts);
    if(converted)this._increasePower(converted);
    this._syncArsenal();
  },
  _addShield(pickups=1,perPickup=1) {
    const p=this.player,charges=Math.max(0,pickups*perPickup);
    const gained=Math.min(charges,Math.max(0,SHIELD_CAP-p.shield)),overflow=charges-gained;
    p.shield+=gained;
    p.maxShield=Math.max(p.maxShield,p.shield);
    if(gained)this._event("shieldUp",p.x,p.y,p.shield);
    if(overflow)this._increasePower(overflow);
    this._syncArsenal();
  },
  _addReflector(seconds) {
    const p=this.player,was=p.reflector;p.reflector+=seconds;
    if(was<=0)this._event("reflectorUp",p.x,p.y,p.reflector);
  },
  _addSignature(levels) {
    const p=this.player;p.signature+=levels;
    this._syncOrbitals();this._event("signatureUp",p.x,p.y,p.signature);this._syncArsenal();
  },
  _syncArsenal() {
    const p=this.player;
    p.shield=Math.min(p.shield,SHIELD_CAP);p.maxShield=Math.min(p.maxShield,SHIELD_CAP);
    p.arsenal=p.level-1+p.escorts+p.sidewinder*1.5+p.signature*1.5+p.shield;
    if(this.stats)this.stats.arsenalPeak=Math.max(this.stats.arsenalPeak||0,p.arsenal);
  },
  _syncOrbitals() {
    const p=this.player,count=p.shipId==="wraith"?Math.min(ORBITALS_SHOWN,p.signature):0;
    while(p.orbitals.length>count)p.orbitals.pop();
    while(p.orbitals.length<count)p.orbitals.push({x:p.x,y:p.y,angle:0,cool:0,fire:0});
    p.orbitals.forEach((o,i)=>{o.angle=(p.orbitAngle||0)+i/count*Math.PI*2;});
  },
  _syncEscortSlots(snapNew=false) {
    const p=this.player;
    while(p.escortSlots.length>p.escorts)p.escortSlots.pop();
    while(p.escortSlots.length<p.escorts) {
      const i=p.escortSlots.length,side=i%2?1:-1;
      p.escortSlots.push({x:p.x+side*90,y:Math.min(900,p.y+110),side,rank:Math.floor(i/2)});
    }
  },
  _bomb() {
    const p=this.player;if(p.bombs<=0)return;
    const special=p.specialType;
    p.bombs--;this.stats.bombsUsed++;
    p.invuln=Math.max(p.invuln,2.4);this.shake=special==="storm"?18:15;this.flash=.85;
    const erased=this.bullets.length;
    const specialColor=special==="barrier"?"cyan":special==="storm"?"magenta":"gold";
    for(const b of this.bullets) this._particle(b.x,b.y,0,0,.28,3,specialColor,"spark");
    this.bullets.length=0;
    if(this.hazards.length){let w=0;for(const hz of this.hazards)if(hz.kind==="emp")this.hazards[w++]=hz;this.hazards.length=w;}
    if(this.boss?.lance){this.boss.lance.cancelled=true;this.boss.lance.active=false;this._event('lanceCancel',this.boss.lance.x,this.boss.lance.y);}
    if(special==="barrier") {
      p.shield=Math.min(Math.max(1,p.maxShield),p.shield+1);this._syncArsenal();
      this._event("shieldRestore",p.x,p.y,p.shield);
    } else if(special==="storm" && erased) {
      const points=erased*120;
      this._awardScore(points);
      p.wake=Math.min(1,p.wake+Math.min(.5,erased*.025));
      this.stats.conversions+=erased;this.wakeConversions+=erased;
      this.events.push({type:"wakeConvert",x:p.x,y:p.y,value:erased,points,resource:Math.min(.5,erased*.025)});
    }
    const damage=special==="barrier"?120:special==="storm"?260:400;
    const bossDamage=special==="barrier"?100:special==="storm"?300:390;
    for(const e of [...this.enemies]) {
      this._damageEnemy(e,e.type==="boss"?bossDamage:damage);e.flash=1;
      if(e.hp<=0)this._killEnemy(e,true);
    }
    this._burst(p.x,p.y,special==="barrier"?20:special==="storm"?36:48,
      specialColor,special==="barrier"?220:special==="storm"?440:540,"bomb");
    this._event("bomb",p.x,p.y,special);
    this._event("special",p.x,p.y,special);
  },
  _shot(shot) { this.shots.push(shot); this.stats.shotsFired++; return shot; },
  _fire() {
    const p=this.player,level=p.level,structural=Math.min(level,STREAM_CEILING);
    const over=Math.max(0,level-STREAM_CEILING),scale=1+over*OVERPOWER_DAMAGE,grow=overpowerGrowth(over);
    const hitGrow=grow*.5;
    if(p.weaponType==="spread") {
      const n=structural+1,center=(n-1)/2,core=Math.max(1.5,center-1);
      for(let i=0;i<n;i++) {
        const off=i-center,fan=Math.max(0,Math.abs(off)-core)*Math.sign(off);
        this._shot({x:p.x+off*(p.focus?6:8),y:p.y-20,
          vx:fan*(p.focus?16:62),vy:-870,r:(level>=4?4.5:3.5)+grow,hitR:(level>=4?4.5:3.5)+hitGrow,
          damage:(p.focus?8:7)*scale,kind:p.focus?"lance":"shot",age:0});
      }
    } else if(p.weaponType==="missile") {
      const n=Math.min(4,1+Math.ceil(structural/2)),center=(n-1)/2;
      for(let i=0;i<n;i++) {
        const off=i-center;
        this._shot({x:p.x+off*13,y:p.y-20,vx:off*(p.focus?12:48),vy:-800,
          r:3.8+grow,hitR:3.8+hitGrow,damage:(p.focus?8:7)*scale,kind:"shot",age:0});
      }
      if(this._missileClock<=0) {
        const count=Math.min(4,1+Math.floor((structural-1)/2));
        for(let i=0;i<count;i++) {
          const side=count===1?0:(i%2?1:-1)*(1+Math.floor(i/2));
          this._shot({x:p.x+side*17,y:p.y-12,vx:side*80,vy:-460,
            r:6+grow*.5,hitR:6+hitGrow*.5,damage:(25+structural*2)*scale,kind:"missile",age:0,targetId:null});
        }
        this._missileClock=Math.max(.42,.62-structural*.025);
        this._event("missileLaunch",p.x,p.y,p.shipId);
      }
    } else {
      const n=level>=14?5:level>=10?4:structural>=6?3:structural>=3?2:1;
      const damage=((p.focus?14:12)+(structural-1)*1.6)*scale*(n>3?3/n:1);
      for(let i=0;i<n;i++) {
        const off=n===1?0:n===2?(i?9:-9):(i-(n-1)/2)*12;
        this._shot({x:p.x+off,y:p.y-22,vx:0,vy:-1020,
          r:4+structural*.15+grow,hitR:4+structural*.15+hitGrow,damage,kind:"pierce",age:0,pierceRemaining:2+Math.floor(structural/2),hitIds:[]});
      }
    }
    this._fireEscorts();
    p.firePulse=1;this._event("shoot",p.x,p.y-20);
  },
  _fireEscorts() {
    const p=this.player;if(!p.escorts||p.empTime>0)return;
    const scale=1+(p.level-1)*.04;
    this._escortVolley++;
    for(const slot of p.escortSlots) {
      const spread=p.focus?0:slot.side*(.035+slot.rank*.02);
      if(p.shipId==="kestrel") {
        for(const dx of [-3,3])this._shot({x:slot.x+dx,y:slot.y-12,vx:spread*870,vy:-880,
          r:2.8,damage:4*scale,kind:"escort",style:"cannon",age:0});
      } else if(p.shipId==="manta") {
        this._shot({x:slot.x,y:slot.y-12,vx:spread*700,vy:-700,
          r:3.4,damage:8*scale,kind:"escort",style:"rocket",age:0});
      } else {
        this._shot({x:slot.x,y:slot.y-14,vx:0,vy:-1000,r:2.6,damage:6.5*scale,
          kind:"escort",style:"rail",age:0,pierceRemaining:2,hitIds:[]});
      }
    }
  },
  _fireSupport() {
    const p=this.player;
    if(p.sidewinder>0&&this._sidewinderClock<=0) {
      const count=2*Math.min(p.sidewinder,3);
      const damage=14*(1+Math.max(0,p.sidewinder-3)*.25);
      for(let i=0;i<count;i++) {
        const side=i%2?1:-1,rank=Math.floor(i/2);
        this._shot({x:p.x+side*(24+rank*9),y:p.y+2+rank*4,vx:side*(150+rank*45),vy:-240+rank*30,
          r:4,damage,kind:"sidewinder",age:0,targetId:null});
      }
      this._sidewinderClock=Math.max(.35,1.05-(p.sidewinder-1)*.14);
      this._event("sidewinderLaunch",p.x,p.y,count);
    }
    if(p.signature>0&&this._signatureClock<=0) {
      if(p.shipId==="kestrel")this._fireFlak();
      else if(p.shipId==="manta")this._fireTorpedoes();
    }
  },
  _fireFlak() {
    const p=this.player,sig=p.signature,pairs=Math.min(4,sig);
    const damage=6*(1+Math.max(0,sig-4)*.1);
    const mounts=[[.38,20],[Math.PI-.5,12],[.72,28],[Math.PI-.2,6]];
    for(let k=0;k<pairs;k++) {
      const [angle,wing]=mounts[k];
      for(const side of [-1,1]) {
        const a=side*angle;
        this._shot({x:p.x+side*wing,y:p.y+(angle>1.6?12:-6),vx:Math.sin(a)*760,vy:-Math.cos(a)*760,
          r:3.2,damage,kind:"flak",age:0});
      }
    }
    this._signatureClock=Math.max(.1,.3-sig*.025);
  },
  _fireTorpedoes() {
    const p=this.player,sig=p.signature,count=Math.min(3,1+Math.floor((sig-1)/2));
    for(let i=0;i<count;i++) {
      const off=count===1?0:count===2?(i?16:-16):(i-1)*22;
      this._shot({x:p.x+off,y:p.y-4,vx:0,vy:-120,r:6.5,damage:55*(1+(sig-1)*.15),
        kind:"torpedo",age:0,pierceRemaining:99,hitIds:[]});
    }
    this._signatureClock=Math.max(.55,1.5-sig*.12);
    this._event("torpedoLaunch",p.x,p.y,count);
  },
  _updateArsenal(h,firing) {
    const p=this.player;
    if(p.reflector>0) {
      p.reflector=Math.max(0,p.reflector-h);
      if(p.reflector<=0)this._event("reflectorDown",p.x,p.y,0);
    }
    this._syncEscortSlots();
    for(const slot of p.escortSlots) {
      const tx=p.focus?p.x+slot.side*(20+slot.rank*13):p.x+slot.side*(42+slot.rank*30);
      const ty=p.focus?p.y-8-slot.rank*12:p.y+14+slot.rank*16;
      const k=Math.min(1,h*(10-slot.rank*2));
      slot.x+=(this._clamp(tx,12,528)-slot.x)*k;slot.y+=(ty-slot.y)*k;
    }
    if(p.orbitals.length) {
      const haste=1+Math.max(0,p.signature-ORBITALS_SHOWN)*.15;
      p.orbitAngle=((p.orbitAngle||0)+h*2.4)%(Math.PI*2);
      const n=p.orbitals.length,scale=1+(p.level-1)*.04;
      p.orbitals.forEach((o,i)=>{
        o.angle=p.orbitAngle+i/n*Math.PI*2;
        o.x=p.x+Math.cos(o.angle)*ORBIT_RADIUS;o.y=p.y+Math.sin(o.angle)*ORBIT_RADIUS*.82;
        o.cool=Math.max(0,o.cool-h*haste);o.fire=Math.max(0,(o.fire||0)-h);
        if(firing&&o.fire<=0) {
          for(const dx of [-3,3])this._shot({x:o.x+dx,y:o.y-6,vx:0,vy:-960,r:2.2,damage:3*scale,kind:"orbital",age:0});
          o.fire=.32/haste;
        }
      });
    }
  },
};
