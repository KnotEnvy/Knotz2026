const THREAT_FLOOR = 6, THREAT_SPAN = 37, THREAT_MAX = 0.88;
const THREAT_RISE = 0.15, THREAT_FALL = 0.35;
export const LOW_THREAT = 0.3,
  ELITE_THREAT = 0.8;
const VOLLEY_FULL = 0.75;
export const RESCUE_THREAT = 0.5;
const RESCUE_THREAT_S5 = 0.6;
export const RESCUE_THREAT_S6 = 0.65;
const LATE_SECTORS = { 5: { speed: 1.06, pace: 1.02 }, 6: { speed: 1.1, pace: 0.9 } };
const LATE_FULL = 0.85, LATE_MERCY_FROM = 30, EASE_FROM = 0.84, EASE_SPAN = 0.24;

export const threat = {
  _threatTarget() {
    const raw = (this.player.arsenal - THREAT_FLOOR) / THREAT_SPAN;
    return Number.isFinite(raw) ? THREAT_MAX * Math.tanh(Math.max(0, raw)) : 0;
  },
  _easeThreat(h) {
    const want = this._threatTarget(), rate = want > this.threat ? THREAT_RISE : THREAT_FALL;
    this.threat += this._clamp(want - this.threat, -rate * h, rate * h);
  },
  _sectorEdge(kind) {
    const full = !this.boss && LATE_SECTORS[this.stage]?.[kind];
    if (!full) return 1;
    return 1 + (full - 1) * this._clamp((this.threat - LOW_THREAT * 0.5) / (LATE_FULL - LOW_THREAT * 0.5), 0, 1);
  },
  _pace() {
    const t = this.threat;
    return (1.8 / (1 + 1.61 * t + 0.66 * t * t)) * this._sectorEdge('pace');
  },
  _vel(speed) {
    const t = this.threat;
    return speed * (1 + 0.1 * t + 0.05 * t * t) * this._sectorEdge('speed');
  },
  _bossPace() {
    const t = this.threat;
    return 1.35 / (1 + 0.45 * t + 0.2 * t * t);
  },
  _latePace(spawn, live) {
    const ease = t => this._clamp((EASE_FROM - t) / EASE_SPAN, 0, 1);
    return this._bossPace() * (1 + spawn * ease(this.boss?.easeThreat ?? this.threat) + live * ease(this.threat));
  },
  _lateMercy(floor, full) {
    const f = (this.player.arsenal - LATE_MERCY_FROM) / (full - LATE_MERCY_FROM);
    return floor + (1 - floor) * this._clamp(Number.isFinite(f) ? f : 0, 0, 1);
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
