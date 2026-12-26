const LONGEST = 0.05;

export class FramePacer {
  constructor() {
    this.recent = [];
    this.owed = 0;
  }

  step(ms, steady) {
    const dt = Math.min(LONGEST, Math.max(0, ms / 1000));
    if (!steady || dt >= LONGEST) {
      this.recent.length = 0;
      this.owed = 0;
      return dt;
    }
    this.recent.push(dt);
    if (this.recent.length > 31) this.recent.shift();
    if (this.recent.length < 9) return dt;
    const beat = [...this.recent].sort((a, b) => a - b)[this.recent.length >> 1], whole = Math.max(1, Math.round(dt / beat));
    const even = whole * beat;
    if (Math.abs(dt - even) > beat * 0.3) return dt;
    this.owed += dt - even;
    const repay = Math.abs(this.owed) > beat * 0.5 ? this.owed : 0;
    this.owed -= repay;
    return Math.min(LONGEST, Math.max(0, even + repay));
  }
}
