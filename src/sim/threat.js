const THREAT_FLOOR = 6, THREAT_SPAN = 37, THREAT_MAX = 0.88;
export const THREAT_RISE = 0.15,
  THREAT_FALL = 0.35;
export const LOW_THREAT = 0.3;
const VOLLEY_FULL = 0.75;
export const RESCUE_THREAT = 0.5;
const RESCUE_THREAT_S5 = 0.6;
export const RESCUE_THREAT_S6 = 0.65;
const SECTOR_FIVE_SPEED = 1.06, SECTOR_FIVE_PACE = 1.02;
const SECTOR_SIX_SPEED = 1.1, SECTOR_SIX_PACE = 0.9;

export const threat = {
  _threatTarget() {
    const raw = (this.player.arsenal - THREAT_FLOOR) / THREAT_SPAN;
    return Number.isFinite(raw) ? THREAT_MAX * Math.tanh(Math.max(0, raw)) : 0;
  },
  _pace() {
    const t = this.threat;
    return (1.8 / (1 + 1.61 * t + 0.66 * t * t)) * this._sectorFive(SECTOR_FIVE_PACE) * this._sectorSix(SECTOR_SIX_PACE);
  },
  _vel(speed) {
    const t = this.threat;
    return speed * (1 + 0.1 * t + 0.05 * t * t) * this._sectorFive(SECTOR_FIVE_SPEED) * this._sectorSix(SECTOR_SIX_SPEED);
  },
  _bossPace() {
    const t = this.threat;
    return 1.35 / (1 + 0.45 * t + 0.2 * t * t);
  },
  _volley() {
    return Math.min(1, this.threat / VOLLEY_FULL);
  },
  _rescueThreat() {
    return this.stage === 6 ? RESCUE_THREAT_S6 : this.stage === 5 ? RESCUE_THREAT_S5 : RESCUE_THREAT;
  },
  _voidAware() {
    const p = this.player;
    return p.orbitals.length >= 2 || p.reflector > 0;
  },
  _voidVolley() {
    if (!this._voidAware()) return 'red';
    this._voidCount = (this._voidCount || 0) + 1;
    return this._voidCount % 3 === 0 ? 'void' : 'red';
  },
};
