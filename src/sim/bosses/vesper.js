export const vesper = {
  _vesperGuns(phase, salvo) {
    if (phase === 1) return salvo % 2 === 0 ? 'blr' : 'b';
    if (phase === 2) return salvo % 2 === 0 ? 'lra' : 'lr';
    return salvo % 3 === 0 ? 'ba' : 'b';
  },
  _vesperFire(e, salvo, speed, sway) {
    const p = this.player, from = this.bullets.length;
    if (e.phase === 1) {
      this._radial(e.x, e.y + 30, 17, speed, sway, 'amber', 4.8, Math.PI * 0.15, Math.PI * 0.85);
      this._own(from);
      if (salvo % 2 === 0) for (const side of [-1, 1]) this._spread(e.x + side * 58, e.y + 26, p.x, p.y, 3, 0.13, speed + 65, 'red', 4.8);
    } else if (e.phase === 2) {
      for (const side of [-1, 1])
        this._radial(e.x + side * 58, e.y + 24, 11, speed, side * 0.13 + sway, 'magenta', 4.7, Math.PI * 0.17, Math.PI * 0.83);
      if (salvo % 2 === 0) this._spread(e.x, e.y + 48, p.x, p.y, 5, 0.1, speed + 82, 'cyan', 4.6);
    } else {
      this._radial(e.x, e.y + 35, 16, speed + 18, sway, 'magenta', 4.8, Math.PI * 0.1, Math.PI * 0.9);
      if (salvo % 2 === 0) this._radial(e.x, e.y + 35, 16, speed - 24, -sway + 0.07, 'amber', 4.5, Math.PI * 0.1, Math.PI * 0.9);
      this._own(from);
      if (salvo % 3 === 0) this._spread(e.x, e.y + 48, p.x, p.y, 5, 0.105, speed + 85, 'red', 5);
    }
  },
};
