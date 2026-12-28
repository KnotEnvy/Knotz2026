const burst = (at, gain, side) => [at, 'boss.burst', gain, side];
const chain = (name, parts, breaks, gain, breath) => [
  [0.04, name + '.fail', 0, 0],
  ...parts.map(([at, part, ...how]) => [at, (part === 'plunge' ? 'water.' : name + '.') + part, ...how]),
  ...(breath ? [[breaks - breath, 'hush', breath]] : []),
  [breaks, name + '.end', gain, 0],
];
const DEATHS = {
  1: chain(
    'vesper',
    [
      [0.1, 'blow', -1.5, -110, 1.08],
      [0.42, 'wire', -2, 150],
      [0.58, 'blow', 0, 90, 0.84],
      [0.88, 'blow', 0.5, -60, 0.94],
      [2, 'wash', -3, 20, 1.22],
      [2.2, 'wash', -1.5, -140, 1.02],
      [2.24, 'plunge', 0, -140, 1.08],
      [2.38, 'wash', -1.5, 150, 0.92],
      [2.62, 'wash', 1.5, 0, 0.74],
      [2.64, 'plunge', 2.5, 0, 0.78],
    ],
    1.5,
    2.5,
    0.26,
  ),
  2: chain(
    'aurelia',
    [
      [0.05, 'blow', -3, -170, 1.08],
      [0.28, 'blow', 0, 170, 0.84],
      [0.6, 'blow', -2, -120, 1],
      [0.88, 'blow', 0, 90, 0.78],
      [2.3, 'plunge', -6, 60, 1.12],
      [2.45, 'plunge', -4, -150, 0.96],
      [2.8, 'plunge', -1, 30, 0.7],
    ],
    1.5,
    0.5,
    0.17,
  ),
  3: chain(
    'crown',
    [
      [0.12, 'blow', 0, 0, 0.8],
      [0.3, 'blow', -4, 150, 1.12],
      [0.54, 'blow', -0.5, -140, 0.86],
      [0.76, 'blow', 0.5, 90, 0.76],
      [2, 'plunge', -5, 90, 1.34],
      [2.34, 'plunge', -3, -160, 1.14],
      [2.6, 'plunge', -1.5, 140, 0.98],
      [2.92, 'plunge', 1, 0, 0.8],
    ],
    1.3,
    0,
    0.38,
  ),
  4: [
    [0.02, 'leviathan.strain', 0, 0],
    [0.03, 'boss.burst', -11, -130, 0.72],
    [0.17, 'boss.burst', -11, 180, 0.76],
    [0.31, 'boss.burst', -12, -220, 0.82],
    [0.44, 'boss.end', -8.5],
    [0.6, 'leviathan.rend', -3.5, 0],
    burst(0.95, -13, -240),
    [0.95, 'leviathan.roll', 0, 0],
    burst(1.3, -12, 240),
    burst(1.75, -13, -160),
    [6.2, 'leviathan.close', 2, 0],
    [6.9, 'water.large', 3, -240],
    [6.96, 'water.large', 2, 240, 0.88],
  ],
  5: [
    ...chain(
      'halcyon',
      [
        [0.06, 'blow', -2, 0, 1.06],
        [0.2, 'shear', -1.5, [-60, -260]],
        [0.47, 'shear', 0, [60, 260], 0.94],
      ],
      1.3,
      3.5,
    ),
    [2.06, 'hush', 0.28],
  ],
  6: chain(
    'sovereign',
    [
      [0.02, 'blow', 1.5, -220, 1.06],
      [0.09, 'blow', 0, 220, 1.16],
      [0.18, 'blow', 2, -200, 0.92],
      [0.3, 'blow', 1.5, 200, 0.82],
      [2.8, 'blow', -8, -170, 0.74],
      [3.1, 'blow', -7, 190, 0.66],
      [3.55, 'blow', -6, -60, 0.6],
      [5, 'blow', -4, 30, 0.5],
    ],
    2.4,
    0,
  ),
};
const LAST_BLOW = { 1: 2.62, 2: 2.8, 3: 2.9, 4: 7.86, 5: 2.35, 6: 5 }, SETTLE = 0.6;
export const CHEERS = { 1: 3.4, 2: 3.6, 3: 3.7, 4: 5.2, 5: 3.2 };
export const collapse = (x, stage) => ({
  x,
  voices: [],
  quiet: (LAST_BLOW[stage] ?? LAST_BLOW[1]) + SETTLE,
  parts: [...(DEATHS[stage] ?? DEATHS[1])].sort((a, b) => a[0] - b[0]),
});
