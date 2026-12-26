const burst = (at, gain, side) => [at, 'boss.burst', gain, side];
const twice = (name, fails, breaks, gain = 0) => [
  [fails, name + '.fail', 0, 0],
  [breaks, name + '.end', gain, 0],
];
const DEATHS = {
  1: twice('vesper', 0.18, 1.5, 2.5),
  2: twice('aurelia', 0.18, 1.5, 0.5),
  3: twice('crown', 0.2, 1.3),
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
    [6.2, 'leviathan.close', 1.5, 0],
    [6.9, 'water.large', 3, -240],
    [6.96, 'water.large', 2, 240, 0.88],
  ],
  5: twice('halcyon', 0.2, 1.3, 2.5),
  6: twice('sovereign', 0.2, 1.6),
};
const LAST_BLOW = { 1: 2.5, 2: 2.8, 3: 2.9, 4: 6.9, 5: 2.35, 6: 4.2 }, SETTLE = 0.6;
export const collapse = (x, stage) => ({
  x,
  quiet: (LAST_BLOW[stage] ?? LAST_BLOW[1]) + SETTLE,
  parts: [...(DEATHS[stage] ?? DEATHS[1])].sort((a, b) => a[0] - b[0]),
});
