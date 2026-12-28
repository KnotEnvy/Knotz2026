const DECKS = [
  null,
  ['low', 'file', 'skimL', 'split', 'shoeL', 'skimR'],
  ['split', 'shoeL', 'fold', 'skimR', 'roundL', 'low'],
  ['fold', 'hookL', 'low', 'split', 'hookR', 'roundR'],
  [['sweep', 1], ['shoe', -1], ['rise', 1], ['skim', -1], ['swoop', 1], ['chase', -1]],
  [['rise', -1], ['hook', 1], ['shoe', -1], ['sweep', 1], ['chase', -1], ['stoop', 1]],
  [['hook', -1], ['rise', 1], ['skim', 1], ['shoe', -1], ['sweep', -1], ['chase', 1]],
];
const QUIET = 0.2, REST = 1.9, ROOM = 0.4, OPENING = 3.4, BREATH = 7.5, STRAY = [16, 16, 16, 34, 34, 16, 16];

export const reserves = {
  _resetReserves() {
    this._reserveCard = 0;
    this._quiet = 0;
    this._reserveAt = 0;
  },
  _callReserves(h, beats) {
    const next = beats[this._beatIndex]?.[0] ?? Infinity, t = this.stageTime;
    const busy = this.bullets.length > STRAY[this.stage] || this.hazards.length || this.enemies.some(e => !e.dead && this._inSight(e));
    this._quiet = busy ? 0 : this._quiet + h;
    if (this._quiet < QUIET || t < OPENING || t < this._reserveAt || next - t < ROOM || t > this.stageGoal[this.stage] - BREATH) return;
    this._quiet = 0;
    this._reserveAt = t + REST;
    const deck = DECKS[this.stage], card = deck[this._reserveCard++ % deck.length];
    if (typeof card === 'string') this._spawnPattern(card);
    else this._spawnSquadron(card[0], card[1], 5, { bonus: false, rescue: false, y0: card[0] === 'sweep' ? 170 : undefined });
  },
};
