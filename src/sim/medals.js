const BURST = .32, PULL = 2600, SPEED = 1150, REACH = 26, MOST = 16;
const POINTS = [0,50,100,200,400];
const CAPITAL_MEDALS = {mini:4,hull:8,foundry:8,station:8,boss:MOST};

export const medals = {
  _medalTier() { return this.combo>=6?4:this.combo>=4?3:this.combo>=2?2:1; },
  _payMedals(e,squad=0) {
    const n=Math.min(MOST,Math.max(squad,CAPITAL_MEDALS[e.type]||0)),tier=this._medalTier();
    for(let i=0;i<n;i++) {
      const a=i*2.39996,speed=110+i/n*190;
      this.medals.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-40,age:-i*.035,tier});
    }
  },
  _updateMedals(h) {
    const p=this.player;let w=0;
    for(const m of this.medals) {
      m.age+=h;
      if(m.age<BURST){const k=1-3.4*h;m.vx*=k;m.vy*=k;}
      else {
        const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||1;
        if(d<REACH) {
          this._awardScore(POINTS[m.tier]);
          this._event("medal",m.x,m.y,m.tier);
          continue;
        }
        const speed=Math.min(SPEED,(m.age-BURST)*PULL+120);
        m.vx=dx/d*speed;m.vy=dy/d*speed;
      }
      m.x+=m.vx*h;m.y+=m.vy*h;this.medals[w++]=m;
    }
    this.medals.length=w;
  },
};
