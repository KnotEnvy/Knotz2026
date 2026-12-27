const REACTOR_HANG = 84, REACTOR_TOLL = .06, NEARER = .9;

export const aurelia = {
  _aureliaGuns(e,salvo) {
    const right=e.reactor?.phase===3&&e.reactor.broken?"":"r";
    return e.phase===1?(salvo%3===0?"lrt":"lr"):e.phase===2?"lrf":salvo%2===0?"fl"+right+"t":"f";
  },
  _aureliaFire(e,salvo,pace,sway) {
    const p=this.player,phase=e.phase,from=this.bullets.length,speed=pace*NEARER;
    const angle=e.age*.34;
    if(phase===1) {
      for(const side of [-1,1])
        this._radial(e.x+side*58,e.y+24,10,speed,angle*side,"cyan",4.7);
      if(salvo%3===0)this._spread(e.x,e.y+45,p.x,p.y,5,.16,speed+58,"rose",5);
    } else if(phase===2) {
      for(const side of [-1,1])
        this._radial(e.x+side*58,e.y+24,12,speed+7,angle*side,"magenta",4.7);
      const pour=this.bullets.length;
      this._radial(e.x,e.y+38,10,speed-22,-angle,"amber",4.4,Math.PI*.12,Math.PI*.88);
      this._own(pour);
    } else {
      this._radial(e.x,e.y+35,19,speed+13,sway,"amber",4.5,Math.PI*.08,Math.PI*.92);
      this._own(from);
      if(salvo%2===0)for(const side of [-1,1]){
        if(side===1&&e.reactor?.phase===3&&e.reactor.broken)continue;
        this._radial(e.x+side*58,e.y+24,11,speed,angle*side,"cyan",4.7);
      }
      if(salvo%2===0)this._spread(e.x,e.y+48,p.x,p.y,5,.12,speed+72,"red",4.8);
    }
  },
  _updateReactor(e) {
    if(e.reactor?.phase!==e.phase){
      const side=e.phase===2?-1:1,maxHp=e.phase===2?120:160;
      e.reactor={id:-e.id*10-e.phase,phase:e.phase,side,hp:maxHp,maxHp,r:22,opensAt:e.age+.9};
      this._event('reactorOpen',e.x,e.y,side);
    }
    const r=e.reactor,angle=e.angle||0;
    const extension=1-(1-this._clamp((e.age-r.opensAt+.9)/.9,0,1))**3;
    const wingX=e.x+r.side*126*Math.cos(angle)-24*Math.sin(angle);
    const wingY=e.y+r.side*126*Math.sin(angle)+24*Math.cos(angle);
    r.x=wingX+((r.side<0?108:432)-wingX)*extension;
    r.y=wingY+(e.y+REACTOR_HANG-wingY)*extension;
  },
  _breakReactor(boss) {
    const r=boss.reactor;if(!r||r.broken)return;
    r.hp=0;r.broken=true;this.stats.reactorsBroken++;
    boss.cover={x:r.x,y:r.y,until:boss.age+3.2,side:r.side,width:88};
    const previousWake=this.player.wake;this.player.wake=Math.min(1,previousWake+.2);this._awardScore(1000);
    if(previousWake<.5&&this.player.wake>=.5)this._event('wakeReady',this.player.x,this.player.y,this.player.wake);
    this._event('reactorBreak',r.x,r.y,r.side);
    this._damageEnemy(boss,boss.maxHp*REACTOR_TOLL);
    if(boss.hp<=0)this._killEnemy(boss);
    this._applyReactorCover();
  },
  _applyReactorCover() {
    const boss=this.boss,cover=boss?.cover;
    if(!cover||boss.age>=cover.until)return;
    for(const bullet of this.bullets)if(!bullet.dead&&bullet.y>=cover.y-24&&Math.abs(bullet.x-cover.x)<cover.width/2)bullet.dead=true;
  },
};
