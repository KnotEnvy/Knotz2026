export const vesper = {
  _vesperGuns(phase,salvo) {
    return phase===1?(salvo%2===0?"blr":"b"):phase===2?(salvo%2===0?"lra":"lr"):salvo%3===0?"ba":"b";
  },
  _vesperFire(e,salvo,speed,sway) {
    const p=this.player,phase=e.phase,from=this.bullets.length;
    if(phase===1) {
      this._radial(e.x,e.y+30,17,speed,sway,"amber",4.8,Math.PI*.15,Math.PI*.85);
      this._own(from);
      if(salvo%2===0)for(const side of [-1,1])
        this._spread(e.x+side*58,e.y+26,p.x,p.y,3,.13,speed+65,"red",4.8);
    } else if(phase===2) {
      for(const side of [-1,1])
        this._radial(e.x+side*58,e.y+24,11,speed,side*.13+sway,"magenta",4.7,Math.PI*.17,Math.PI*.83);
      if(salvo%2===0)this._spread(e.x,e.y+48,p.x,p.y,5,.1,speed+82,"cyan",4.6);
    } else {
      this._radial(e.x,e.y+35,18,speed+18,sway,"magenta",4.8,Math.PI*.1,Math.PI*.9);
      if(salvo%2===0)this._radial(e.x,e.y+35,18,speed-24,-sway+.07,"amber",4.5,Math.PI*.1,Math.PI*.9);
      this._own(from);
      if(salvo%3===0)this._spread(e.x,e.y+48,p.x,p.y,5,.105,speed+85,"red",5);
    }
  },
};
