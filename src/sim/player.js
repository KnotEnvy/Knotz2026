export const SHIP_IDS = ['kestrel', 'manta', 'wraith'];
export const SHIP_DEFS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    role: 'Balanced striker',
    weapon: 'spread',
    special: 'nova',
    description: 'Wide cannons and a screen clearing nova.',
  },
  manta: {
    id: 'manta',
    name: 'MANTA',
    role: 'Armored hunter',
    weapon: 'missile',
    special: 'barrier',
    description: 'Homing missiles, layered shields, and a defensive pulse.',
  },
  wraith: {
    id: 'wraith',
    name: 'WRAITH',
    role: 'Precision wing',
    weapon: 'pierce',
    special: 'storm',
    description: 'Piercing rail fire, ghost orbitals, and a conversion storm.',
  },
};
export const SHIELD_CAP = 3;
export const MAX_BOMBS = 4;
export const SORTIE_POWER = 2;
const SCATTER_INVULN = 2;
const PACE = {
  kestrel: [[395, 470], [200, 215]],
  manta: [[355, 430], [180, 190]],
  wraith: [[440, 510], [215, 235]],
};
export const HULL_RADIUS = { kestrel: 6, manta: 8, wraith: 6 };
const ROLL_SPEED = 740, ROLL_TIME = 0.25, ROLL_TIME_CHARGED = 0.34;
const ROLL_REST = 1.6, ROLL_REST_CHARGED = 1.8;
const ROLL_TAIL = 0.12;

export const player = {
  selectShip(id) {
    if (!SHIP_DEFS[id] || !['title', 'gameover', 'victory'].includes(this.mode)) return false;
    this.shipId = id;
    this.selectedShip = SHIP_DEFS[id];
    const p = this.player;
    p.shipId = id;
    p.weaponType = this.selectedShip.weapon;
    p.specialType = this.selectedShip.special;
    p.shield = id === 'manta' ? 1 : 0;
    p.maxShield = id === 'manta' ? 1 : 0;
    p.shieldCap = SHIELD_CAP;
    p.r = HULL_RADIUS[id];
    p.level = p.power = SORTIE_POWER;
    p.escorts = 0;
    p.escortSlots = [];
    p.sidewinder = 0;
    p.signature = 0;
    p.reflector = 0;
    p.orbitals = [];
    p.magnetBoost = 0;
    this._syncEscortSlots();
    this._syncOrbitals();
    this._syncArsenal();
    this._event('shipSelect', p.x, p.y, id);
    return true;
  },
  _movePlayer(h, input) {
    const p = this.player;
    p.focus = !!input.focus;
    const oldX = p.x, oldY = p.y;
    const edge = p.shipId === 'wraith' ? 62 : p.shipId === 'manta' ? 52 : 46;
    let dx = Number(!!input.right) - Number(!!input.left), dy = Number(!!input.down) - Number(!!input.up);
    const len = Math.hypot(dx, dy);
    if (len) {
      dx /= len;
      dy /= len;
    } else {
      dx = this._clamp(Number(input.moveX) || 0, -1, 1);
      dy = this._clamp(Number(input.moveY) || 0, -1, 1);
      const analogLength = Math.hypot(dx, dy);
      if (analogLength > 1) {
        dx /= analogLength;
        dy /= analogLength;
      }
    }
    if (p.roll > 0) {
      const speed = ROLL_SPEED * (1.42 - 0.84 * (1 - p.roll / p.rollTime));
      p.x += p.rollX * speed * h;
      p.y += p.rollY * speed * h;
    } else if (input.pointerActive && Number.isFinite(input.pointerX) && Number.isFinite(input.pointerY)) {
      const tx = this._clamp(input.pointerX, edge, 540 - edge), ty = this._clamp(input.pointerY, 230, 820);
      const dist = Math.hypot(tx - p.x, ty - p.y);
      const speed = PACE[p.shipId][p.focus ? 1 : 0][1];
      const t = dist ? Math.min(1, (speed * h) / dist) : 1;
      p.x += (tx - p.x) * t;
      p.y += (ty - p.y) * t;
    } else {
      const speed = PACE[p.shipId][p.focus ? 1 : 0][0];
      p.x += dx * speed * h;
      p.y += dy * speed * h;
    }
    p.x = this._clamp(p.x, edge, 540 - edge);
    p.y = this._clamp(p.y, 230, 820);
    if (Math.hypot(p.x - oldX, p.y - oldY) > 0.01) {
      p.headingX = p.x - oldX;
      p.headingY = p.y - oldY;
    }
    p.vx = (p.x - oldX) / h;
    p.vy = (p.y - oldY) / h;
    p.bank = (p.bank || 0) + (this._clamp((p.x - oldX) / (h * 360), -1, 1) - (p.bank || 0)) * Math.min(1, h * 10);
  },
  _roll(input) {
    const p = this.player;
    if (p.rollCooldown > 0 || p.roll > 0) return false;
    let dx = Number(!!input.right) - Number(!!input.left), dy = Number(!!input.down) - Number(!!input.up);
    if (!dx && !dy) {
      dx = Number(input.moveX) || 0;
      dy = Number(input.moveY) || 0;
    }
    if (!dx && !dy && input.pointerActive) {
      dx = (Number(input.pointerX) || p.x) - p.x;
      dy = (Number(input.pointerY) || p.y) - p.y;
      if (Math.hypot(dx, dy) < 1) {
        dx = p.headingX || 0;
        dy = p.headingY || 0;
      }
    }
    const len = Math.hypot(dx, dy);
    if (len < 0.1) {
      dx = 0;
      dy = -1;
    } else {
      dx /= len;
      dy /= len;
    }
    const charged = p.wake >= 0.5;
    if (charged) p.wake -= 0.5;
    this.stats.rolls++;
    this._rollSerial++;
    p.rollCharged = charged;
    p.rollX = dx;
    p.rollY = dy;
    p.roll = p.rollTime = charged ? ROLL_TIME_CHARGED : ROLL_TIME;
    p.rollCooldown = charged ? ROLL_REST_CHARGED : ROLL_REST;
    p.rollReady = false;
    p.invuln = Math.max(p.invuln, p.roll + ROLL_TAIL);
    this._event('roll', p.x, p.y);
    if (charged) this._event('wakeRoll', p.x, p.y, p.wake);
    return true;
  },
  _hurtPlayer(x, y) {
    const p = this.player;
    if (p.invuln > 0) return;
    if (p.shield > 0) {
      p.shield--;
      this.stats.hitsTaken++;
      p.invuln = 0.9;
      this._hold('shield');
      this._event('shieldHit', x, y, p.shield);
      if (p.shield === 0) this._event('shieldBreak', p.x, p.y, 0);
      this._syncArsenal();
      return;
    }
    this._scatterArsenal(x, y);
    p.hp--;
    this.stats.hitsTaken++;
    p.invuln = SCATTER_INVULN;
    this.combo = 1;
    this._comboClock = 0;
    this.flash = 0.5;
    this._hold('hit');
    this._event('playerHit', x, y, p.hp);
    if (p.hp <= 0) {
      p.lives--;
      this.stats.livesLost++;
      this._event('lifeLost', p.x, p.y, p.lives);
      this._hold('life');
      if (p.lives === 1) this._drag('last');
      if (p.lives <= 0) {
        this.mode = 'gameover';
        if (!this.practiceStage) this.best = Math.max(this.best, this.score);
        this._finishRun('defeat');
        this._event('gameover', p.x, p.y, this.score);
      } else {
        this._scatterArsenal(p.x, p.y);
        p.hp = p.maxHp;
        p.level = p.power = 1;
        p.shield = p.maxShield = p.shipId === 'manta' ? 1 : 0;
        p.shieldCap = SHIELD_CAP;
        p.x = 270;
        p.y = 750;
        p.invuln = 3.2;
        this.bullets = this.bullets.filter(b => Math.hypot(b.x - p.x, b.y - p.y) > 190);
        this._syncArsenal();
      }
    }
  },
};
