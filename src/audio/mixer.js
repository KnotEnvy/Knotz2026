export const amp = db => Math.pow(10, db / 20);
const taper = v => v * v;
const TILT = [['peaking', 260, -2], ['highshelf', 2800, 5]], LIMIT = -3, KNEE = amp(-3), ROOF = amp(-1);
const rounded = v => {
  const size = Math.abs(v), over = (size - KNEE) / (ROOF - KNEE);
  return Math.sign(v) * (over > 0 ? KNEE + (ROOF - KNEE) * Math.tanh(over) : size);
};
const MUSIC = 1.95, EFFECTS = 1.45, AMBIENCE = 2.6;
const YIELD = { gun: { by: 4.5, from: -27, pace: 5 }, place: { by: 7, from: -26, pace: 1.2 } };

export class Mixer {
  constructor(ctx, muted) {
    this.ctx = ctx;
    this.groups = new Map();
    this.levels = [1, 1, 0.6];
    this.paused = false;
    const gain = (value, to) => {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };
    const squeeze = (threshold, ratio, attack, release, to) => {
      const makeup = gain(amp(0.6 * threshold * (1 - 1 / ratio)), to), node = ctx.createDynamicsCompressor();
      node.threshold.value = threshold;
      node.knee.value = 0;
      node.ratio.value = ratio;
      node.attack.value = attack;
      node.release.value = release;
      node.connect(makeup);
      return node;
    };
    const turned = to => {
      const from = ctx.createGain(), split = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2);
      from.channelCount = 2;
      from.channelCountMode = 'explicit';
      from.connect(split);
      for (const [left, right] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const leg = ctx.createGain();
        leg.gain.value = left && right ? -Math.SQRT1_2 : Math.SQRT1_2;
        split.connect(leg, left);
        leg.connect(join, 0, right);
      }
      join.connect(to);
      return from;
    };
    const tilted = to =>
      TILT.reduceRight((next, [type, frequency, db]) => {
        const node = ctx.createBiquadFilter();
        node.type = type;
        node.frequency.value = frequency;
        node.Q.value = 0.6;
        node.gain.value = db;
        node.connect(next);
        return node;
      }, to);
    this.master = gain(muted ? 0 : 1, ctx.destination);
    const roof = ctx.createWaveShaper();
    roof.curve = Float32Array.from({ length: 8193 }, (_, i) => rounded(i / 4096 - 1));
    roof.connect(this.master);
    this.limiter = tilted(turned(squeeze(LIMIT, 20, 0.001, 0.08, turned(roof))));
    this.music = gain(0, this.limiter);
    this.ambience = gain(0, this.limiter);
    this.effects = gain(0, this.limiter);
    this.ui = gain(0, this.limiter);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 20000;
    this.filter.Q.value = 0.4;
    this.filter.connect(this.music);
    this.melody = ctx.createBiquadFilter();
    this.melody.type = 'peaking';
    this.melody.frequency.value = 1250;
    this.melody.Q.value = 0.45;
    this.melody.gain.value = 0;
    this.melody.connect(this.filter);
    this.gate = gain(1, this.effects);
    const pass = (type, to) =>
      [0, 1].reduce(next => {
        const node = ctx.createBiquadFilter();
        node.type = type;
        node.frequency.value = 150;
        node.Q.value = -3;
        node.connect(next);
        return node;
      }, to);
    this.glue = gain(1, pass('lowpass', squeeze(-17, 12, 0.003, 0.16, this.gate)));
    this.glue.connect(pass('highpass', squeeze(-9, 3, 0.004, 0.12, this.gate)));
    for (const [name, to] of [
      ['music', this.melody], ['ambience', this.ambience], ['gun', this.gate], ['enemy', this.glue], ['combat', this.glue], ['player', this.gate],
      ['alert', this.gate],
    ])
      this.groups.set(name, { node: gain(1, to), holds: [], target: 0 });
    this.groups.set('bells', { node: gain(1, this.groups.get('player').node), holds: [], target: 0 });
    const ambience = this.groups.get('ambience').node;
    this.groups.set('place', { node: gain(1, ambience), holds: [], target: 0 });
    this.yield('gun', gain(1, this.gate));
    this.yield('place', gain(1, ambience));
    this.groups.set('melody', { node: this.melody, level: db => db, holds: [], target: 0 });
    this.groups.set('ui', { node: this.ui, holds: [], target: 0 });
  }
  yield(name, node) {
    const { ctx } = this, { by, from, pace } = YIELD[name], source = this.groups.get(name).node, tap = ctx.createGain(),
      band = ctx.createBiquadFilter(), size = ctx.createWaveShaper(), smooth = ctx.createBiquadFilter(),
      bend = ctx.createWaveShaper();
    tap.channelCount = 1;
    tap.channelCountMode = 'explicit';
    tap.gain.value = 4;
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.5;
    smooth.type = 'lowpass';
    smooth.frequency.value = pace;
    smooth.Q.value = -3;
    size.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.abs(i / 512 - 1));
    bend.curve = Float32Array.from(
      { length: 1025 },
      (_, i) => amp(-Math.max(0, Math.min(by, 0.7 * (20 * Math.log10(Math.max(1e-4, i / 512 - 1)) - from)))) - 1,
    );
    source.disconnect();
    source.connect(node);
    this.music.connect(tap);
    [tap, band, size, smooth, bend].reduce((a, b) => (a.connect(b), b));
    bend.connect(node.gain);
  }
  bus(name) {
    return this.groups.get(name).node;
  }
  set(param, value, t, tc) {
    param.setTargetAtTime(value, t, tc);
  }
  apply(t, now = false) {
    const [music, effects, ambience] = this.levels, tc = now ? 0.02 : 0.08;
    this.set(this.music.gain, taper(music) * MUSIC * (this.paused ? 0.5 : 1), t, tc);
    this.set(this.effects.gain, taper(effects) * EFFECTS, t, tc);
    this.set(this.ui.gain, taper(effects) * EFFECTS, t, tc);
    this.set(this.ambience.gain, taper(ambience) * AMBIENCE * (this.paused ? 0.35 : 1), t, tc);
    this.set(this.gate.gain, this.paused ? 0 : 1, t, this.paused ? 0.012 : 0.05);
    this.set(this.filter.frequency, this.paused ? 620 : 20000, t, this.paused ? 0.07 : 0.16);
  }
  setLevels(levels, t) {
    this.levels = levels;
    this.apply(t, true);
  }
  setPaused(paused, t) {
    if (paused !== this.paused) {
      this.paused = paused;
      this.apply(t);
    }
  }
  setMuted(muted, t) {
    this.set(this.master.gain, muted ? 0 : 1, t, 0.015);
  }
  duck(spec, t) {
    for (const [name, [db, hold, release = 0.35, attack = 0.007]] of Object.entries(spec)) {
      this.groups.get(name)?.holds.push({ db, until: t + hold, release, attack });
    }
    this.tick(t);
  }
  tick(t) {
    for (const [name, g] of this.groups) {
      const holds = g.holds;
      if (name === 'ui' || (!holds.length && !g.target)) continue;
      let release = 0.3, attack = 0.007, target = 0, w = 0;
      for (let i = 0; i < holds.length; i++) {
        const h = holds[i];
        if (h.until > t) {
          holds[w++] = h;
          if (h.db < target) {
            target = h.db;
            attack = h.attack;
          }
        } else if (h.release > release) release = h.release;
      }
      holds.length = w;
      if (target === g.target) continue;
      this.set(g.node.gain, (g.level ?? amp)(target), t, target < g.target ? attack : release / 3);
      g.target = target;
    }
  }
}
