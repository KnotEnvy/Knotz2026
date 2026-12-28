const CROWN_AIMED_FAN = 0.16, CROWN_FINAL_FAN = 16;
const CROWN_FAN_PACE = 95, CROWN_RING_PACE = -28;
const CROWN_EYE = 24, CROWN_BROW = 72, CROWN_GATE = 190;
const LANCE_REST = 0.35, LANCE_LOCK = 0.45, LANCE_FIRE = 1.5, LANCE_END = 1.95, LANCE_CLEAR = 0.1;
export const CROWN_SURFACES = 120;

export const crown = {
  _crownGuns(e, salvo) {
    if (e.phase < 3) return (e.phase === 2 ? 'lr' : 'e') + (salvo % 2 === 0 ? 's' : '');
    const pace = this._salvoSpeed(3);
    if (salvo % 2 === 0) {
      e.owesBrow = (e.owesBrow || 0) + 1;
      e.owesEye = (e.owesEye || 0) + 1;
    }
    e.browReady = e.owesBrow > 0 && !this._meetsLance(e, CROWN_BROW, pace + CROWN_FAN_PACE);
    e.eyeReady = e.owesEye > 0 && !this._meetsLance(e, CROWN_EYE, pace + CROWN_RING_PACE);
    return e.browReady ? 'es' : 'e';
  },
  _meetsLance(e, muzzle, speed) {
    const l = e.lance, at = e.fireAt + (this.player.y - e.y - muzzle) / (speed * this._haste());
    if (!l) return false;
    const meets = start => at > start + LANCE_LOCK - LANCE_CLEAR && at < start + LANCE_END + LANCE_CLEAR;
    return (!l.cancelled && meets(l.startsAt)) || meets(l.nextAt + LANCE_REST);
  },
  _crownFire(e, salvo, speed, sway) {
    const p = this.player, from = this.bullets.length, angle = e.age * 0.28, eye = e.y + CROWN_EYE, brow = e.y + CROWN_BROW;
    if (e.phase === 1) {
      this._radial(e.x, eye, 19, speed, Math.sin(e.age * 0.5) * 0.13, 'amber', 4.8, Math.PI * 0.08, Math.PI * 0.92);
      if (salvo % 2 === 0) this._spread(e.x, brow, p.x, p.y, 7, 0.13, speed + 75, 'red', 5);
    } else if (e.phase === 2) {
      this._radial(e.x - 60, eye, 14, speed, angle, 'magenta', 4.5);
      this._radial(e.x + 60, eye, 14, speed, -angle, 'cyan', 4.5);
      this._own(from);
      if (salvo % 2 === 0) this._spread(e.x, brow, p.x, p.y, 5, 0.11, speed + 82, 'red', 5);
    } else {
      this._radial(e.x, eye, CROWN_FINAL_FAN, speed + 20, sway, 'magenta', 4.6, Math.PI * 0.06, Math.PI * 0.94);
      if (e.eyeReady) {
        e.owesEye--;
        this._radial(e.x, eye, CROWN_FINAL_FAN, speed + CROWN_RING_PACE, -sway + 0.05, 'amber', 4.4, Math.PI * 0.06, Math.PI * 0.94);
      }
      if (e.browReady) {
        e.owesBrow--;
        this._spread(e.x, brow, p.x, p.y, 7, CROWN_AIMED_FAN, speed + CROWN_FAN_PACE, 'cyan', 4.5);
      }
    }
  },
  _updateBossLance(boss) {
    let l = boss.lance;
    if (!l || l.phase !== boss.phase || boss.age >= l.nextAt) {
      const startsAt = boss.age + LANCE_REST;
      l = boss.lance = {
        phase: boss.phase,
        x: 0,
        y: 0,
        width: 48,
        startsAt,
        locksAt: startsAt + LANCE_LOCK,
        firesAt: startsAt + LANCE_FIRE,
        endsAt: startsAt + LANCE_END,
        nextAt: startsAt + (boss.phase === 3 ? 3.5 : 4.1),
      };
    }
    const locks = boss.age >= l.locksAt, fires = boss.age >= l.firesAt;
    l.y = boss.y + CROWN_GATE;
    if (!locks) l.x = this._clamp(this.player.x, 64, 476);
    if (!l.cancelled && locks && !l.locked) {
      l.locked = true;
      this._event('lanceLock', l.x, l.y);
    }
    if (!l.cancelled && fires && !l.fired) {
      l.fired = true;
      this._event('lanceFire', l.x, l.y);
    }
    l.active = !l.cancelled && fires && boss.age < l.endsAt;
  },
};
