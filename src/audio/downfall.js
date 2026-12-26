const burst = (at, gain, side) => [at, 'boss.burst', gain, side];
const chain = (name, blows, breaks, gain = 0) => [
  [0.04, name + '.fail', 0, 0],
  ...blows.map(([at, loud, side, rate]) => [at, name + '.blow', loud, side, rate]),
  [breaks, name + '.end', gain, 0],
];
const DEATHS = {
  1: chain('vesper', [[0.1, -4, -110, 1.1], [0.3, 0, 120, 0.8], [0.66, -3, -150, 1.12], [0.9, -0.5, 60, 0.86], [1.06, -3, -60, 1.04], [1.26, 0.5, 110, 0.76]], 1.5, 2.5),
  2: chain('aurelia', [], 1.5, 0.5),
  3: chain('crown', [[0.12, 0, 0, 0.8], [0.3, -4, 150, 1.12], [0.6, -0.5, -140, 0.86], [0.9, -3, 120, 1.06], [1.08, 0.5, 0, 0.76]], 1.3),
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
  5: chain('halcyon', [[0.06, -4, 0, 1.08], [0.2, 0, -190, 0.8], [0.5, -1.5, 190, 0.94], [0.8, 0, 0, 0.78], [1.04, -2, -120, 1]], 1.3, 2.5),
  6: chain('sovereign', [[0.02, 0, -220, 1.06], [0.09, -1.5, 220, 1.16], [0.18, 0.5, -200, 0.92], [0.3, 0, 200, 0.82]], 1.6),
};
const LAST_BLOW = { 1: 2.5, 2: 2.8, 3: 2.9, 4: 7.86, 5: 2.35, 6: 4.2 }, SETTLE = 0.6;
export const collapse = (x, stage) => ({
  x,
  quiet: (LAST_BLOW[stage] ?? LAST_BLOW[1]) + SETTLE,
  parts: [...(DEATHS[stage] ?? DEATHS[1])].sort((a, b) => a[0] - b[0]),
});
