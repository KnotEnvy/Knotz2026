export const LEVIATHAN_HP = 145000;
const LEVIATHAN_TURRET_HP = 1800;
const LEVIATHAN_SWAY = 20;
const GUN_HASTE = 1.5;
const HEART_Y = -22;
const HEART_RIM = 32;
const STATION = 246, ASTERN = 166, CLOSING = 3.4;
export const LEVIATHAN_BERTHS = [0, 120, 1074, 1534];
const PASSAGE = [0, 0, 2.4, 1.8];
const BASIN = 124;
const STORM_LINE = -180;
const LEVIATHAN_SHAPES = [
  null,
  [[0, 30, 160, 70], [0, 76, 120, 44], [-176, -22, 44, 44], [172, -22, 44, 44], [0, -100, 200, 70]],
  [[-180, 44, 110, 34], [0, 44, 110, 34], [180, 44, 110, 34], [-250, 44, 60, 62], [250, 44, 60, 62]],
  [[0, HEART_Y, 33, 31], [-160, -10, 44, 62], [160, -10, 44, 62], [0, -112, 200, 42], [0, -190, 200, 60]],
];

export const leviathanAt = age => ASTERN + (age < 0 ? (3 * age) / CLOSING : 1 - (1 - Math.min(1, age / CLOSING)) ** 3) * (STATION - ASTERN);

export const leviathan = {
  _rigLeviathan(boss) {
    Object.assign(boss, {
      leviathan: true,
      y: ASTERN,
      shapes: LEVIATHAN_SHAPES[1],
      along: LEVIATHAN_BERTHS[1],
      from: LEVIATHAN_BERTHS[1],
      turrets: [],
      turretsAlive: 0,
      broadside: 0,
      broadsideSide: 1,
      core: 0,
      wallAt: 0,
      wallRowAt: Infinity,
      wallGap: 270,
      torpedoAt: 0,
      voidAt: 0,
      spiralAt: 0,
      scavAt: 0,
      curtainAt: 0,
      curtainGap: 150,
    });
    const deck = [[-176, -22, 'triple'], [-84, 32, 'fan'], [84, 32, 'flak'], [168, -22, 'broadside']];
    deck.forEach(([ox, oy, gun], i) => {
      this._enemy('hullTurret', boss.x + ox, boss.y + oy, {
        parent: boss,
        ox,
        oy,
        gun,
        hp: LEVIATHAN_TURRET_HP,
        fireAt: 4 + i * 0.45,
        drop: 'power',
        bonusDrops: 1,
        value: 3000,
      }).home = oy;
    });
  },
  _leviathanMove(e) {
    e.y = leviathanAt(e.age);
    e.x = 270 + Math.sin(Math.max(0, e.age - CLOSING) * 0.32) * LEVIATHAN_SWAY;
    e.angle = Math.sin(e.age * 0.7) * 0.015;
    const k = e.phase > 1 ? Math.min(1, (e.age - e.phaseStart) / PASSAGE[e.phase]) : 1, berth = LEVIATHAN_BERTHS[e.phase];
    e.along = e.from + (berth - e.from) * k * k * (3 - 2 * k);
    const base = LEVIATHAN_SHAPES[e.phase], off = e.along - berth;
    e.shapes = off ? base.map(([ox, oy, w, h]) => [ox, oy + off, w, h]) : base;
    for (const id of e.turrets) {
      const t = this._enemyById(id);
      if (!t || t.dead) continue;
      t.oy = t.home + e.along - LEVIATHAN_BERTHS[1];
      if (e.y + t.oy > 960) {
        t.dead = true;
        e.turretsAlive--;
      }
    }
  },
  _deckGunLost(e) {
    if (e.dead || e.phase > 1) return;
    e.learnShift += GUN_HASTE;
    this._woundBoss(e, Math.max(0, e.hp - e.maxHp * this._bossGate(1) + 1) / (e.turretsAlive + 1));
  },
  _leviathanEnterPhase(e) {
    e.from = e.along;
    const arrive = e.age + PASSAGE[e.phase];
    if (e.phase === 2) {
      e.wallAt = arrive + 0.3;
      e.torpedoAt = arrive + 1.4;
      e.voidAt = arrive + 2.2;
    } else if (e.phase === 3) {
      e.spiralAt = arrive;
      e.voidAt = arrive + 1.4;
      e.scavAt = e.age + 2;
      e.curtainAt = 0;
      this._event('coreExposed', e.x, e.y, 3);
    }
  },
  _leviathanFire(e, h) {
    const p = this.player;
    if (e.phase === 2) e.broadside = Math.min(1, e.broadside + h / 1.4);
    else if (e.phase === 3) {
      e.broadside = Math.max(0, e.broadside - h / 1.2);
      if (e.age > e.phaseStart + 0.7) e.core = Math.min(1, e.core + h / 1.1);
    }
    if (e.age < 3.6) return;
    if (e.phase === 1) {
      if (e.age >= e.fireAt) {
        const bare = !e.turretsAlive, salvo = (e.salvo = (e.salvo || 0) + 1);
        this._radial(e.x, e.y + 62, 11, this._vel(185), Math.sin(e.age * 0.7) * 0.12, 'amber', 4.6, Math.PI * 0.18, Math.PI * 0.82);
        if (bare && salvo % 2 === 0) this._spread(e.x, e.y + 70, p.x, p.y, this.threat > 0.4 ? 5 : 3, 0.12, this._vel(260), 'red', 4.8);
        e.fireAt = e.age + (bare ? 1.25 : 1.5) * this._bossPace();
        this._event('bossShot', e.x, e.y);
      }
    } else if (e.phase === 2) {
      if (e.age >= e.wallAt) {
        e.broadsideSide = -e.broadsideSide;
        const lo = e.broadsideSide < 0 ? 16 : 236, hi = lo + 288;
        e.wallGap = lo + 70 + this._rand() * (hi - lo - 140);
        this._broadsideRow(e, lo, hi, e.wallGap);
        e.wallRowAt = this.threat > 0.6 ? e.age + 0.5 : Infinity;
        e.wallAt = e.age + 3 * this._bossPace();
        this._event('broadside', e.x + e.broadsideSide * 170, e.y + 60, e.broadsideSide);
      }
      if (e.age >= e.wallRowAt) {
        const lo = e.broadsideSide < 0 ? 16 : 236, hi = lo + 288, shift = e.wallGap < (lo + hi) / 2 ? 64 : -64;
        this._broadsideRow(e, lo, hi, e.wallGap + shift);
        e.wallRowAt = Infinity;
      }
      if (e.age >= e.torpedoAt) {
        for (const side of [-1, 1])
          this._enemy('torpedoEnemy', e.x + side * 96, e.y + 86, { heading: Math.PI / 2 + side * 0.45, speed: 65, rescue: side < 0, pen: BASIN });
        e.torpedoAt = e.age + 3.6 * this._bossPace();
        this._eventCoalesced('torpedoLaunch', e.x, e.y + 86, 'enemy');
      }
      if (e.age >= e.voidAt) {
        this._spread(e.x, e.y + 66, p.x, p.y, this.threat > 0.6 ? 5 : 3, 0.15, this._vel(205), 'void', 5.6);
        e.voidAt = e.age + 2.3 * this._bossPace();
        this._event('bossShot', e.x, e.y);
      }
    } else {
      const desperate = e.guard;
      if (e.age >= e.spiralAt) {
        const spin = e.age * 1.05, from = this.bullets.length;
        for (let k = 0; k < 2; k++) {
          for (const [a, color] of [[spin + k * Math.PI, 'magenta'], [-spin + k * Math.PI + 0.5, 'cyan']])
            this._bullet(e.x + Math.cos(a) * HEART_RIM, e.y + HEART_Y + Math.sin(a) * HEART_RIM, a, 152, color, 4.5);
        }
        this._own(from);
        e.spiralAt = e.age + (desperate ? 0.3 : 0.15) * this._bossPace();
      }
      if (e.age >= e.voidAt) {
        this._spread(e.x, e.y + 12, p.x, p.y, 3, 0.16, this._vel(215), 'void', 5.6);
        e.voidAt = e.age + (desperate ? 3.2 : 2.6) * this._bossPace();
        this._event('bossShot', e.x, e.y);
      }
      if (e.age >= e.scavAt) {
        if (this.pickups.some(item => item.salvage && !item.dead)) this._launchScavengers(2, e);
        e.scavAt = e.age + 3.8;
      }
      if (desperate && e.age >= e.curtainAt) {
        e.curtainGap = this._clamp(e.curtainGap + (this._rand() < 0.5 ? -1 : 1) * this._range(40, 80), 70, 230);
        const gaps = [e.curtainGap, e.curtainGap + 240];
        for (let x = 18; x <= 522; x += 23) if (gaps.every(g => Math.abs(x - g) > 46)) this._bullet(x, e.y + STORM_LINE, Math.PI / 2, 170, 'rose', 5);
        e.curtainAt = e.age + 0.8;
        this._event('bossShot', e.x, e.y);
      }
    }
  },
  _broadsideRow(e, lo, hi, gap) {
    for (let x = lo; x <= hi; x += 22) if (Math.abs(x - gap) > 56) this._bullet(x, e.y + 74, Math.PI / 2, this._vel(150), 'rose', 5);
  },
};
