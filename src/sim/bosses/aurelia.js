const REACTOR_HANG = 84, REACTOR_TOLL = 0.06, NEARER = 0.9;

const eastLost = e => e.reactor?.phase === 3 && e.reactor.broken;

export const aurelia = {
  _aureliaGuns(e, salvo) {
    if (e.phase === 1) return salvo % 3 === 0 ? 'lrt' : 'lr';
    if (e.phase === 2) return 'lrf';
    return salvo % 2 === 0 ? 'fl' + (eastLost(e) ? '' : 'r') + 't' : 'f';
  },
  _aureliaFire(e, salvo, pace, sway) {
    const p = this.player, from = this.bullets.length, speed = pace * NEARER, angle = e.age * 0.34;
    const pots = (count, faster, color) => {
      for (const side of [-1, 1])
        if (side < 0 || !eastLost(e)) this._radial(e.x + side * 58, e.y + 24, count, speed + faster, angle * side, color, 4.7);
    };
    if (e.phase === 1) {
      pots(10, 0, 'cyan');
      if (salvo % 3 === 0) this._spread(e.x, e.y + 45, p.x, p.y, 5, 0.16, speed + 58, 'rose', 5);
    } else if (e.phase === 2) {
      pots(12, 7, 'magenta');
      const pour = this.bullets.length;
      this._radial(e.x, e.y + 38, 10, speed - 22, -angle, 'amber', 4.4, Math.PI * 0.12, Math.PI * 0.88);
      this._own(pour);
    } else {
      this._radial(e.x, e.y + 35, 19, speed + 13, sway, 'amber', 4.5, Math.PI * 0.08, Math.PI * 0.92);
      this._own(from);
      if (salvo % 2) return;
      pots(11, 0, 'cyan');
      this._spread(e.x, e.y + 48, p.x, p.y, 5, 0.12, speed + 72, 'red', 4.8);
    }
  },
  _updateReactor(e) {
    if (e.reactor?.phase !== e.phase) {
      const side = e.phase === 2 ? -1 : 1, maxHp = e.phase === 2 ? 120 : 160;
      e.reactor = { id: -e.id * 10 - e.phase, phase: e.phase, side, hp: maxHp, maxHp, r: 22, opensAt: e.age + 0.9 };
      this._event('reactorOpen', e.x, e.y, side);
    }
    const r = e.reactor, angle = e.angle || 0, out = 1 - (1 - this._clamp((e.age - r.opensAt + 0.9) / 0.9, 0, 1)) ** 3;
    const wingX = e.x + r.side * 126 * Math.cos(angle) - 24 * Math.sin(angle);
    const wingY = e.y + r.side * 126 * Math.sin(angle) + 24 * Math.cos(angle);
    r.x = wingX + ((r.side < 0 ? 108 : 432) - wingX) * out;
    r.y = wingY + (e.y + REACTOR_HANG - wingY) * out;
  },
  _breakReactor(boss) {
    const r = boss.reactor;
    if (!r || r.broken) return;
    r.hp = 0;
    r.broken = true;
    this.stats.reactorsBroken++;
    boss.cover = { x: r.x, y: r.y, until: boss.age + 3.2, side: r.side, width: 88 };
    this._awardScore(1000);
    this._chargeWake(0.2);
    this._event('reactorBreak', r.x, r.y, r.side);
    this._damageEnemy(boss, boss.maxHp * REACTOR_TOLL);
    if (boss.hp <= 0) this._killEnemy(boss);
    this._applyReactorCover();
  },
  _applyReactorCover() {
    const boss = this.boss, cover = boss?.cover;
    if (!cover || boss.age >= cover.until) return;
    for (const b of this.bullets) if (b.y >= cover.y - 24 && Math.abs(b.x - cover.x) < cover.width / 2) b.dead = true;
  },
};
