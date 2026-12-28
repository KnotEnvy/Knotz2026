const RATES = [0.94, 1.045, 0.985, 1.015, 0.955, 1.07], NEAR = 210, LOW = -30, FADE = 5.5, GOING = -9, LEAD = 1.9, DRIFT = 0.00022, BEND = 0.07, SPREAD = 1.15;
const COUGHS = [0.8, 1.14, 0.92, 1.3, 1.03, 1.45], APART = 0.5, BEATS = 5.4, ROUND = [0, 3, 1, 4, 2, 5], PITCH = [0.8, 1.12, 0.92, 1.26, 1, 1.4], CARRIES = 0.4;
const COUGH = 0.9, CHOKES = 0.22, CHOKED = -11, FLUNG = new Set([1, 4]), CHUTES = new Set(['back', 'tail']);
const BLASTS = [[0, 0, 0], [0.3, -96, -4], [0.6, 80, -1], [1, 8, -1]];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Giant {
  constructor(sounds) {
    this.sounds = sounds;
    this.engines = new Map();
    this.time = 0;
    this.y = null;
    this.beat = this.coughed = 0;
  }
  hush(t, fade = 0.08) {
    for (const voice of this.engines.values()) this.sounds.voices.stop(voice, t, fade);
    this.engines.clear();
  }
  comes({ x }) {
    const { sounds } = this;
    sounds.play('giant.loom', { x });
    for (const [after, side] of [[0.25, -150], [0.95, 120], [1.7, -40]]) sounds.later(after, 'near.startle', { x: x + side, gain: -1 });
  }
  hurt({ x, value, slot }) {
    const { sounds } = this;
    if (value === 'hull') {
      sounds.play('boom.large', { x, rate: 0.85, gain: -3.5 });
      sounds.play('fate.break', { x, rate: 0.7, gain: -3 });
    } else if (value === 'engine') {
      const wait = Math.max(0.03, this.coughed + APART - this.time);
      this.coughed = this.time + wait;
      sounds.play('boom.small', { x, gain: 1, rate: 0.8 });
      sounds.later(wait, 'giant.seize', { x, take: slot % 2, rate: COUGHS[slot] });
      if (FLUNG.has(slot)) sounds.later(wait + 0.2, 'giant.screw', { x });
    } else {
      sounds.play('boom.medium', { x });
      sounds.play('giant.glass', { x });
      if (CHUTES.has(value)) sounds.later(0.45, 'escort.chute', { x, gain: -2 });
    }
  }
  breaks({ x, roll }) {
    const { sounds } = this;
    sounds.play('giant.tear', { x: x + 40 * roll });
    for (const [after, side, gain] of BLASTS) sounds.later(after, after ? 'boom.large' : 'boom.huge', { x: x + side, gain, rate: 0.9 });
    this.roll = roll;
  }
  falls({ x, value }) {
    const { sounds } = this, side = 90 * (this.roll ?? 1);
    if (value === 'dip') {
      sounds.play('giant.wall', { sweep: [clamp(side / 160, -0.6, 0.6), 0] });
      sounds.later(0.4, 'fate.break', { x: x + side, rate: 0.82 });
    } else if (value === 'break') {
      sounds.play('giant.snap', { x });
      sounds.later(0.5, 'fate.sink', { x: x - side, rate: 0.9 });
    } else if (value === 'float') {
      sounds.play('fate.oil', { x: x - 40, gain: 3 });
      sounds.later(0.35, 'fate.oil', { x: x + 50, gain: 1, rate: 0.84 });
    } else {
      sounds.play('giant.rear', { x });
      sounds.later(0.7, 'fate.sink', { x, rate: 0.6, gain: 3 });
      sounds.later(1.3, 'giant.bubble', { x });
    }
  }
  watch(game, s, t) {
    const { sounds } = this, e = s.stage === 1 && game.enemies.find(o => o.type === 'giant' && !o.dead);
    if (!e) {
      if (this.engines.size) this.hush(t, 0.5);
      this.y = null;
      return;
    }
    const step = s.time - this.time, py = game.player?.y ?? 700, speed = this.y === null || step <= 0 ? 0 : (e.y - this.y) / step;
    const away = Math.abs(e.y - py) / NEAR, coming = e.state === 'shadow' ? LOW * (1 - clamp((e.age - e.since) / LEAD, 0, 1)) ** 1.4 : 0;
    this.y = e.y;
    if (step < 0) this.coughed = 0;
    this.time = s.time;
    const loud = coming - FADE * Math.log2(1 + away) + (e.state === 'leave' ? GOING : 0), toward = Math.sign(e.y - py) * speed, bend = 1 - clamp(toward * DRIFT, -BEND, BEND);
    const beat = Math.floor(s.time * BEATS), slot = ROUND[beat % ROUND.length], turning = e.parts.filter(part => part.kind === 'engine')[slot];
    if (beat !== this.beat && turning && !turning.lost) sounds.play('giant.beat', { x: e.x + turning.ox * SPREAD, gain: coming * 0.25 + (loud - coming) * CARRIES, rate: PITCH[slot] * bend });
    this.beat = beat;
    for (const [slot, part] of e.parts.entries()) {
      if (part.kind !== 'engine') continue;
      let voice = this.engines.get(slot);
      if (part.lost) {
        if (voice) sounds.voices.stop(voice, t, 0.04);
        this.engines.delete(slot);
        continue;
      }
      const own = game.enemies.find(o => o.id === part.id), sick = own && own.hp < own.maxHp / 2, chokes = sick && (s.time + slot * 0.31) % COUGH < CHOKES;
      const how = { x: e.x + part.ox * SPREAD, gain: loud + (chokes ? CHOKED : 0), rate: RATES[slot] * bend * (sick ? 0.96 : 1) };
      if (!voice || voice.stopped) {
        voice = sounds.play('giant.engine', { ...how, hold: 0.12 });
        if (voice) this.engines.set(slot, voice);
      } else sounds.voices.steer(voice, t, how);
    }
  }
}
