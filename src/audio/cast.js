const table = moves => (c, e) => {
  for (const [name, extra] of moves[e.value] ?? moves.other) c.play(name, { x: e.x, ...extra });
};
const THROWN = { sandbag: ['fall.heavy'], scope: ['fall.metal', { rate: 1.3 }], stove: ['fall.heavy', { rate: 0.75, gain: 2 }], chair: ['fall.wood'], trousers: ['flyby.light', { rate: 1.6, gain: -7 }] };

export const CAST_CUES = {
  postman: table({
    sack: [['drop', { rate: 0.8 }], ['fall.wood', { gain: 2 }]],
    bump: [['plate.hit', { rate: 1.3 }]],
    other: [['drop', { rate: 0.8 }], ['flyby.light', { rate: 1.35, delay: 0.1 }]],
  }),
  crane: (c, e) => {
    if (e.value === 'twang') c.play('intercept', { x: e.x, gain: -9, rate: 1.5 });
    else if (e.value === 'heave') c.play('plate.hit', { x: e.x, rate: 0.5 });
    else if (e.value === 'drop') c.play('plate.crack', { x: e.x, rate: 0.7 });
    else if (e.value === 'splash') {
      c.play('water.large', { x: e.x, rate: 0.75, gain: 3 });
      if (e.crushed) c.play('boom.large', { x: e.x, gain: -2 });
    } else c.play('fall.metal', { x: e.x, rate: 0.6, gain: 3 });
  },
  sleeper: table({
    yawn: [['flyby.light', { rate: 0.7, gain: -7 }]],
    tumble: [],
    bump: [['plate.hit', { rate: 1.5, gain: -5 }]],
    glare: [['fuse', { rate: 1.5, gain: -6 }]],
    other: [['convert', { rate: 0.6 }]],
  }),
  tug: table({
    jump: [['water.small', { delay: 0.8 }]],
    panic: [['alert.dive', { rate: 1.9 }]],
    other: [['alert.dive', { rate: 1.5, gain: 2 }]],
  }),
  duckling: table({ other: [['water.small', { rate: 0.9 }]] }),
  balloonist: (c, e) => {
    const [name, extra] = THROWN[e.value] ?? ['flyby.light', { rate: e.value === 'down' ? 0.6 : 0.8, gain: -3 }];
    c.play(name, { x: e.x, ...extra });
    if (THROWN[e.value]) c.play('flyby.light', { x: e.x, rate: 0.75, gain: -8, delay: 0.12 });
  },
  copycat: table({
    glance: [['reflect', { gain: -9, rate: 1.4 }]],
    fire: [['shot.fan', { gain: -4, rate: 1.2 }]],
    try: [['roll', { rate: 1.3, gain: -2 }]],
    dizzy: [['roll', { rate: 0.6, gain: 2 }]],
    unmask: [['plate.break', {}]],
    other: [['flyby.light', { rate: 1.3 }]],
  }),
};
