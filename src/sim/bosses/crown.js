const CROWN_FINAL_FAN = 16, CROWN_FINAL_COUNTER_EVERY = 2;
const CROWN_EYE = 24, CROWN_BROW = 72, CROWN_GATE = 190;
export const CROWN_SURFACES = 120;

export const crown = {
  _crownGuns(e,salvo) {
    return (e.phase===2?"lr":"e")+(salvo%2===0?"s":"");
  },
  _crownFire(e,salvo,speed,sway) {
    const p=this.player,phase=e.phase,from=this.bullets.length;
    const angle=e.age*.28;
    if(phase===1) {
      this._radial(e.x,e.y+CROWN_EYE,19,speed,Math.sin(e.age*.5)*.13,"amber",4.8,Math.PI*.08,Math.PI*.92);
      if(salvo%2===0)this._spread(e.x,e.y+CROWN_BROW,p.x,p.y,7,.13,speed+75,"red",5);
    } else if(phase===2) {
      this._radial(e.x-60,e.y+CROWN_EYE,14,speed,angle,"magenta",4.5);
      this._radial(e.x+60,e.y+CROWN_EYE,14,speed,-angle,"cyan",4.5);
      this._own(from);
      if(salvo%2===0)this._spread(e.x,e.y+CROWN_BROW,p.x,p.y,5,.11,speed+82,"red",5);
    } else {
      this._radial(e.x,e.y+CROWN_EYE,CROWN_FINAL_FAN,speed+20,sway,"magenta",4.6,Math.PI*.06,Math.PI*.94);
      if(salvo%CROWN_FINAL_COUNTER_EVERY===0)this._radial(e.x,e.y+CROWN_EYE,CROWN_FINAL_FAN,speed-28,-sway+.05,"amber",4.4,Math.PI*.06,Math.PI*.94);
      if(salvo%2===0)this._spread(e.x,e.y+CROWN_BROW,p.x,p.y,7,.105,speed+95,"cyan",4.5);
    }
  },
  _updateBossLance(boss) {
    let l=boss.lance;
    if(!l||l.phase!==boss.phase||boss.age>=l.nextAt){
      const startsAt=boss.age+.35;
      l=boss.lance={phase:boss.phase,x:this._clamp(this.player.x,64,476),y:boss.y+CROWN_GATE,width:48,
        startsAt,locksAt:startsAt+.65,firesAt:startsAt+1.5,endsAt:startsAt+1.95,nextAt:startsAt+(boss.phase===3?3.5:4.1)};
    }
    l.y=boss.y+CROWN_GATE;
    if(boss.age<l.locksAt)l.x=this._clamp(this.player.x,64,476);
    if(!l.cancelled&&boss.age>=l.locksAt&&!l.locked){l.locked=true;this._event('lanceLock',l.x,l.y);}
    if(!l.cancelled&&boss.age>=l.firesAt&&!l.fired){l.fired=true;this._event('lanceFire',l.x,l.y);}
    l.active=!l.cancelled&&boss.age>=l.firesAt&&boss.age<l.endsAt;
  },
};
