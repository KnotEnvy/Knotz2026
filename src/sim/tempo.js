const FRAME = 2;
export const STOPS = { shield: 3, wing: 4, hit: 7, life: 12, bomb: 6, heavy: 3, capital: 5, phase: 8, flagship: 14 };
const KILL_REST = 0.45;
const HEAVY = new Set(['bomber', 'carrier', 'turret', 'boxBomber', 'satellite', 'foundryBay', 'mirrorEscort', 'fireboat', 'periscope', 'giantPart']);
const CAPITAL = new Set(['mini', 'hull', 'foundry', 'station', 'giant']);
const SLOW = { flagship: { rate: 0.3, time: 1.3 }, last: { rate: 0.45, time: 0.7 }, rise: { rate: 0.2, time: 1.5 } };

export const tempo = {
  _resetTempo() {
    this.tempo = 1;
    this._stop = 0;
    this._slow = 0;
    this._slowTime = 0;
    this._slowRate = 1;
    this._killStopAt = -9;
    this._rollWanted = 0;
  },
  _hold(kind) {
    if (!this.steady) this._stop = Math.max(this._stop, STOPS[kind] * FRAME);
  },
  _drag(kind) {
    if (this.steady) return;
    const { rate, time } = SLOW[kind];
    this._slow = this._slowTime = time;
    this._slowRate = rate;
  },
  _tempo(tick) {
    if (this._stop > 0) {
      this._stop--;
      return (this.tempo = 0);
    }
    if (this._slow <= 0) return (this.tempo = 1);
    this._slow = Math.max(0, this._slow - tick);
    const k = 1 - this._slow / this._slowTime, ease = k < 0.6 ? 0 : (k - 0.6) / 0.4;
    return (this.tempo = this._slowRate + (1 - this._slowRate) * ease * ease);
  },
  _killStop(e) {
    const kind = CAPITAL.has(e.type) ? 'capital' : HEAVY.has(e.type) ? 'heavy' : null;
    if (!kind || (kind === 'heavy' && this.time - this._killStopAt < KILL_REST)) return;
    this._killStopAt = this.time;
    this._hold(kind);
  },
};
