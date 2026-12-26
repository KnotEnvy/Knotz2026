const SHOT_BUDGET = 650;
const SMALL_SHOTS = new Set(["shot","lance","escort","flak","orbital","reflect"]);
const PARTICLE_CAP = 380;
const PARTICLE_HARD_CAP = 520;
const CRITICAL_PARTICLES = new Set(["boss","phase","ring","bomb","scatter","damage","shield","power","pickup","roll","explode"]);
const VOID_MIN_RADIUS = 5;
const SHARD_R = 5.4;

export const projectiles = {
  _bullet(x,y,angle,speed,kind,r) {
    if(this.bullets.length>=this.bulletCap) return null;
    if(kind==="void"&&r<VOID_MIN_RADIUS)r=VOID_MIN_RADIUS;
    const b={x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
      r,kind,color:kind,age:0,grazed:false};
    this.bullets.push(b);return b;
  },
  _aimed(x,y,tx,ty,speed,kind,r=5) {
    this._bullet(x,y,Math.atan2(ty-y,tx-x),speed,kind,r);
  },
  _spread(x,y,tx,ty,count,step,speed,kind,r=5) {
    const a=Math.atan2(ty-y,tx-x);
    for(let i=0;i<count;i++) this._bullet(x,y,a+(i-(count-1)/2)*step,speed,kind,r);
  },
  _radial(x,y,count,speed,offset,kind,r=5,from=0,to=Math.PI*2) {
    for(let i=0;i<count;i++) this._bullet(x,y,offset+from+i/count*(to-from),speed,kind,r);
  },
  _updateBullets(h) {
    let bursting=null;
    for(const b of this.bullets) {
      b.x+=b.vx*h;b.y+=b.vy*h;b.age+=h;
      if(b.ttl!==undefined&&(b.ttl-=h)<=0)b.dead=true;
      if(b.fuse!==undefined&&!b.dead&&(b.fuse-=h)<=0){b.dead=true;(bursting||=[]).push(b);}
      if(b.homing!==undefined&&b.homing>0)this._steerBullet(b,h);
    }
    if(bursting)for(const b of bursting)
      this._radial(b.x,b.y,b.burst.count,b.burst.speed,b.burst.offset||0,b.burst.kind,b.burst.r);
  },
  _steerBullet(b,h) {
    b.homing-=h;const p=this.player;
    const speed=Math.hypot(b.vx,b.vy),a=Math.atan2(b.vy,b.vx);
    let diff=Math.atan2(p.y-b.y,p.x-b.x)-a;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    const na=a+this._clamp(diff,-b.turn*h,b.turn*h);
    b.vx=Math.cos(na)*speed;b.vy=Math.sin(na)*speed;
  },
  _updateShots(h) {
    for(const shot of this.shots) {
      const homing=shot.kind==="missile"||shot.kind==="sidewinder";
      if(shot.kind==="torpedo") {
        shot.vy=Math.max(-900,shot.vy-h*1100);
        if(this._rand()<h*30)this._particle(shot.x,shot.y+10,0,60,.22,3,"cyan","engine");
      } else if(homing) {
        let target=null,nearest=null,nearestDistance=Infinity;
        for(const enemy of this.enemies) {
          if(enemy.dead||enemy.y<=-50||enemy.hidden||enemy.phasing)continue;
          if(enemy.id===shot.targetId){target=enemy;break;}
          const dx=enemy.x-shot.x,dy=enemy.y-shot.y,distance=dx*dx+dy*dy;
          if(distance<nearestDistance){nearestDistance=distance;nearest=enemy;}
        }
        if(!target){target=nearest;shot.targetId=target?.id??null;}
        if(target) {
          const dx=target.x-shot.x,dy=target.y-shot.y,len=Math.hypot(dx,dy)||1;
          const sidewinder=shot.kind==="sidewinder";
          const speed=sidewinder?680:560,turn=Math.min(1,h*(sidewinder?7:5));
          shot.vx=shot.vx*(1-turn)+dx/len*speed*turn;
          shot.vy=shot.vy*(1-turn)+dy/len*speed*turn;
          const v=Math.hypot(shot.vx,shot.vy);
          if(v>speed){shot.vx*=speed/v;shot.vy*=speed/v;}
        }
        if(this._rand()<h*(shot.kind==="sidewinder"?28:50))
          this._particle(shot.x,shot.y,0,55,shot.kind==="sidewinder"?.32:.18,3,shot.kind==="sidewinder"?"white":"amber",shot.kind==="sidewinder"?"smoke":"engine");
      }
      shot.x+=shot.vx*h;shot.y+=shot.vy*h;shot.age+=h;
    }
  },
  _enforceShotBudget() {
    let excess=this.shots.length-SHOT_BUDGET;if(excess<=0)return;
    for(const pass of [true,false]) {
      let write=0;
      for(let read=0;read<this.shots.length;read++) {
        const shot=this.shots[read];
        if(excess>0&&(!pass||SMALL_SHOTS.has(shot.kind))){excess--;continue;}
        this.shots[write++]=shot;
      }
      this.shots.length=write;if(excess<=0)return;
    }
  },
  _shard(x,y,angle,speed) {
    const b=this._bullet(x,y,angle,speed,"shard",SHARD_R);if(b)b.fragile=true;return b;
  },
  _radialShards(x,y,count,speed,angle,step) {
    for(let i=0;i<count;i++)this._shard(x,y,angle+(i-(count-1)/2)*step,speed);
  },
  _spreadShards(x,y,tx,ty,count,step,speed) {
    const a=Math.atan2(ty-y,tx-x);
    for(let i=0;i<count;i++)this._shard(x,y,a+(i-(count-1)/2)*step,speed);
  },
  _mirrorMissile(x,y,angle,speed,homing=1.8) {
    const b=this._bullet(x,y,angle,speed,"mirror",6);
    if(b){b.style="missile";b.fragile=true;b.homing=homing;b.turn=1.25;}
    return b;
  },
  _particle(x,y,vx,vy,life,size,color,kind) {
    const n=this.particles.length;
    if(n>=PARTICLE_CAP&&(n>=PARTICLE_HARD_CAP||!CRITICAL_PARTICLES.has(kind)))return;
    this.particles.push({x,y,vx,vy,life,maxLife:life,size,color,kind});
  },
  _burst(x,y,count,color,speed,kind="spark") {
    for(let i=0;i<count;i++) {
      const a=this._rand()*Math.PI*2,s=this._range(speed*.2,speed);
      this._particle(x,y,Math.cos(a)*s,Math.sin(a)*s,
        this._range(.25,.75),this._range(2,7),color,kind);
    }
  },
  _updateParticles(h) {
    for(const f of this.particles) {
      f.x+=f.vx*h;f.y+=f.vy*h;f.vx*=1-h*1.5;f.vy*=1-h*1.5;f.life-=h;
    }
  },
};
