const EDGE = 26;

export const patrols = {
  _tell(x,y,dx,dy,life=.9,spread=0) { this.tells.push({x,y,dx,dy,age:0,life,spread}); },
  _updateTells(h) {
    let w=0;for(const t of this.tells){t.age+=h;if(t.age<t.life)this.tells[w++]=t;}
    this.tells.length=w;
  },
  _spawnPatrol(pattern) {
    const s=this.stage;
    if(pattern==="file")return this._spawnFile(6+s,this.wave%2?1:-1);
    if(pattern==="vee") {
      const squad=this._newSquad(),n=5+2*(s>1);let lead=null;
      for(let i=0;i<n;i++) {
        const off=i-(n-1)/2;
        const e=this._enemy(s>1?"wing":"scout",270+off*46,-24-Math.abs(off)*34,{vy:205,vx:off*7,fireAt:Math.abs(off)===1?.95:99,squad});
        if(!off)lead=e;
      }
      return [lead,null];
    }
    if(pattern==="swarm") {
      const squad=this._newSquad(),n=13+s;let lead=null;
      for(let i=0;i<n;i++) {
        const e=this._enemy("scout",54+(i*173)%432,-20-i*24,{vy:165,amp:34,freq:1.9,phase:i*1.3,fireAt:i%5===2?1.5:99,squad});
        if(i===n>>1)lead=e;
      }
      return [lead,null];
    }
    if(pattern==="climb") {
      const squad=this._newSquad();let lead=null;
      for(const side of [-1,1]) {
        const x=side<0?68:472;
        this._tell(x,900-EDGE,0,-1,1.1);
        for(let i=0;i<4;i++) {
          const e=this._enemy("scout",x,1130+i*52,{vy:-290,vx:-side*16,amp:side*20,freq:1.6,fireAt:2.1+i*.12,fireRate:9,squad});
          if(!i&&side<0)lead=e;
        }
      }
      return [lead,null];
    }
    if(pattern==="flotilla") {
      const {xs,step}=this._berths(3),boats=[];
      for(let i=0;i<3;i++)boats.push(this._enemy("turret",xs[i],-50-i*step,{fireAt:1.2+i*.35,fireRate:2.2}));
      const squad=this._newSquad();let lead=null;
      for(let i=0;i<8+s;i++) {
        const side=i%2?1:-1,e=this._enemy("scout",270+side*(58+(i>>1)*36),-150-(i>>1)*46,{amp:side*26,phase:i*.4,fireAt:i%4?99:1.9,squad});
        if(!i)lead=e;
      }
      return [lead,boats[1]];
    }
    if(pattern==="twins") {
      const pair=[-1,1].map(side=>this._enemy("mini",270+side*128,-85+side*34,{amp:side*26,freq:.9,fireAt:2.1+(side>0?.7:0),fireRate:1.9,hold:[190+side*22,8]}));
      const squad=this._newSquad();let lead=null;
      for(let i=0;i<4+s;i++) {
        const e=this._enemy("scout",270+(i%2?1:-1)*(i>>1)*24,-190-i*38,{fireAt:i%3?99:1.9,squad});
        if(!i)lead=e;
      }
      return [lead,pair[0]];
    }
    return null;
  },
  _spawnFile(n,side,type="scout") {
    const squad=this._newSquad(),gap=40,vy=150,freq=1.35;let lead=null;
    for(let i=0;i<n;i++) {
      const e=this._enemy(type,270-side*20,-24-i*gap,{vy,amp:side*165,freq,phase:-i*gap/vy*freq,fireAt:i%3===1?1.3+i*.12:99,fireRate:3.4,squad});
      if(!i)lead=e;
    }
    return [lead,null];
  },
};
