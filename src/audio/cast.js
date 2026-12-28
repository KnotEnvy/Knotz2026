const table = moves => (c, e) => {
  for (const [name, extra] of moves[e.value] ?? moves.other) c.play(name, { x: e.x, ...extra });
};
const BREATH = 2.6, SWELLS = 0.55, FRESH = 0.3, SEEN = [-20, 760], ROW = 1.12, STAIR = 0.055, AFTER = 0.34, FLING = 0.12;
const THROWN = {
  sandbag: ['fall.heavy', { rate: 0.9 }],
  scope: ['fall.metal', { rate: 1.3, gain: 2 }],
  stove: ['balloonist.stove'],
  chair: ['fall.wood', { gain: 3 }],
  trousers: ['balloonist.trousers'],
};
const GRUNTS = { sandbag: [{}, { rate: 0.86 }], scope: [{ rate: 1.36, cut: 0.16 }], stove: [{ rate: 0.68, gain: 2 }], chair: [{ rate: 1.12, cut: 0.3 }], trousers: [{ offset: 0.17, rate: 0.6, gain: 6 }] };

export const CAST_CUES = {
  postman: table({
    bump: [['postman.horn', { rate: 1.1 }]],
    sack: [['postman.sack'], ['postman.horn', { delay: AFTER }]],
    away: [['postman.sack'], ['postman.horn', { delay: AFTER, rate: 1.14 }], ['flyby.light', { delay: 0.1, rate: 1.3, gain: 2 }]],
    other: [['postman.horn']],
  }),
  crane: (c, e) => {
    const { x, value } = e;
    if (value === 'twang') c.play('crane.twang', { x, gain: -5 * c.tire('twang', 0.2, 1.5) });
    else if (value === 'drop') c.play('crane.snap', { x });
    else if (value !== 'splash') c.play('crane.winch', { x, rate: value === 'heave' ? 1 : 0.88, gain: value === 'heave' ? 0 : -3 });
    else {
      c.play('crane.box', { x });
      c.play('water.large', { x, rate: 0.72, gain: 3 });
      if (e.crushed) c.play('boom.large', { x, gain: -2 });
      c.later(0.8, 'fate.sink', { x, gain: -2 });
    }
  },
  sleeper: (c, e) => {
    const { x, value } = e;
    if (value === 'yawn') {
      c.stirred = c.now - (c.stirredAt ?? -9) < ROW ? c.stirred + 1 : 0;
      c.stirredAt = c.now;
      c.play('sleeper.yawn', { x, rate: 0.86 + STAIR * c.stirred });
    } else if (value === 'bump') c.play('sleeper.bonk', { x });
    else if (value === 'glare') c.play('sleeper.bonk', { x, gain: -7, rate: 1.7 });
    else if (value === 'lull') c.play('sleeper.settle', { x });
  },
  tug: table({ run: [['tug.toots', { rate: 0.94 }]], panic: [['tug.toots']], jump: [['tug.toots', { rate: 1.12, gain: -3 }], ['water.small', { delay: 0.8, gain: 3 }]], other: [['tug.whistle']] }),
  duckling: (c, e) => c.play('duckling.squeak', { x: e.x, rate: 0.9 + 0.06 * (e.rank ?? 0) }),
  balloonist: (c, e) => {
    const { x, value } = e, thrown = THROWN[value];
    if (value === 'down') c.play('balloonist.burst', { x });
    else {
      const grunts = GRUNTS[value] ?? [{ rate: 1.22, gain: -3 }];
      c.heaves = (c.heaves ?? -1) + 1;
      c.play('balloonist.heave', { x, ...grunts[c.heaves % grunts.length] });
    }
    if (thrown) c.play(thrown[0], { x, delay: FLING, ...thrown[1] });
  },
  copycat: table({
    glance: [['copycat.ping']],
    fire: [['shot.fan', { gain: -4, rate: 1.2 }]],
    try: [['copycat.wobble']],
    dizzy: [['copycat.dizzy']],
    leave: [['flyby.light', { rate: 1.5 }]],
    unmask: [['copycat.shell']],
    other: [['copycat.ping']],
  }),
};

export class Snores {
  constructor(sounds) {
    this.sounds = sounds;
    this.turn = -1;
    this.voice = null;
  }
  watch(game, s, t) {
    const sleeper = s.stage === 3 && game.enemies.find(e => e.snores && e.asleep && !e.dead && e.y > SEEN[0] && e.y < SEEN[1]);
    if (!sleeper) {
      this.sounds.voices.stop(this.voice, t, 0.03);
      this.voice = null;
      this.turn = -1;
      return;
    }
    const breath = (sleeper.age - SWELLS) / BREATH, turn = Math.floor(breath);
    if (turn > this.turn && (breath - turn) * BREATH < FRESH) this.voice = this.sounds.play('sleeper.snore', { x: sleeper.x });
    this.turn = turn;
  }
}
