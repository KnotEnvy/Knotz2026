const LONGEST = 0.05;
const RING = 31;

export class FramePacer {
  constructor() {
    this.ring = new Float64Array(RING);
    this.scratch = new Float64Array(RING);
    this.count = 0;
    this.head = 0;
    this.owed = 0;
  }

  step(ms, steady) {
    const dt = Math.min(LONGEST, Math.max(0, ms / 1000));
    if (!steady || dt >= LONGEST) {
      this.count = 0;
      this.head = 0;
      this.owed = 0;
      return dt;
    }
    this.ring[this.head] = dt;
    this.head = (this.head + 1) % RING;
    if (this.count < RING) this.count++;
    if (this.count < 9) return dt;
    const n = this.count, s = this.scratch;
    for (let i = 0; i < n; i++) s[i] = this.ring[i];
    for (let i = 1; i < n; i++) {
      const v = s[i];
      let j = i - 1;
      while (j >= 0 && s[j] > v) {
        s[j + 1] = s[j];
        j--;
      }
      s[j + 1] = v;
    }
    const beat = s[n >> 1], whole = Math.max(1, Math.round(dt / beat));
    const even = whole * beat;
    if (Math.abs(dt - even) > beat * 0.3) return dt;
    this.owed += dt - even;
    const repay = Math.abs(this.owed) > beat * 0.5 ? this.owed : 0;
    this.owed -= repay;
    return Math.min(LONGEST, Math.max(0, even + repay));
  }
}
