const LONG = 24;
const WINDOW = 75;
const PAUSED = 400;
const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];

export class Quality {
  constructor(lowest = 2) {
    this.lowest = lowest;
    this.level = 0;
    this.locked = false;
    this.gaps = [];
    this.calm = 0;
    this.patience = 25000;
    this.sinceRise = Infinity;
    this.first = 0;
  }

  set(level) {
    this.level = level;
    this.gaps.length = 0;
    this.calm = 0;
  }

  step(gap) {
    if (this.locked || !(gap > 0) || gap > PAUSED) return this.level;
    this.gaps.push(gap);
    this.calm += gap;
    this.sinceRise += gap;
    if (this.gaps.length < WINDOW) return this.level;
    const long = this.gaps.filter(g => g > LONG).length / this.gaps.length, usual = middle(this.gaps);
    const even = this.gaps.filter(g => Math.abs(g - usual) < usual * 0.12).length / this.gaps.length;
    this.gaps.length = 0;
    if (long > 0.2) {
      if (this.level === 0) this.first = usual;
      if (this.level < this.lowest) {
        if (this.sinceRise < 10000) this.patience = Math.min(240000, this.patience * 2);
        this.set(this.level + 1);
      } else if (even > 0.92 && usual > this.first * 0.92) {
        this.set(0);
        this.locked = true;
      } else this.calm = 0;
    } else if (long > 0.03) this.calm = 0;
    else if (this.level && this.calm > this.patience) {
      this.set(this.level - 1);
      this.sinceRise = 0;
    }
    return this.level;
  }
}
