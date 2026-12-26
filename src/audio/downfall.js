const burst = (at, gain, side) => [at, 'boss.burst', gain, side],
  BURSTS = [0.12, 0.3, 0.52, 0.66, 0.9, 1.02].map((at, i) => burst(at, i - 6));
const DEATHS = {
  1: [[0.05, 'vesper.fail'], ...BURSTS, [1.34, 'boss.end', 2], [2, 'water.large', 3, -90], [2.35, 'water.large', 1, 110]],
  2: [
    ...BURSTS,
    [0.3, 'aurelia.cold', 1, -126],
    [0.8, 'aurelia.cold', 1, 126, 0.88],
    [1.34, 'boss.end', 2],
    [1.5, 'aurelia.pool', 0, 0],
    [2.28, 'water.large', 3, 60],
    [2.65, 'water.large', 1, -110],
  ],
  3: [
    ...Array.from({ length: 7 }, (_, i) => burst(0.12 + 0.16 * i, i - 8, (i % 2 ? 1 : -1) * (150 - 16 * i))),
    [0.1, 'crown.sunder'],
    [1.14, 'boss.end', 2],
    [2.3, 'crown.fall'],
  ],
  4: [
    burst(0.12, -6, 120),
    burst(0.26, -4, -90),
    [0.34, 'boss.end', 1],
    burst(0.6, -2, -170),
    burst(0.8, -3, 120),
    [0.9, 'leviathan.sink', 0, -80],
    burst(1.1, -3, -60),
    burst(1.5, -5, 170),
    [1.9, 'leviathan.sink', -2, 90, 0.86],
    burst(1.9, -6, 20),
  ],
  5: [
    burst(0.2, -2, -150),
    [0.2, 'halcyon.wing', 0, -170],
    burst(0.5, -2, 150),
    [0.5, 'halcyon.wing', -1, 170, 0.9],
    burst(0.8, -1),
    [1.14, 'boss.end', 2],
    burst(1.6, -7, 30),
  ],
  6: [
    ...Array.from({ length: 5 }, (_, i) => [0.2 + 0.28 * i, 'sovereign.crack', i * 0.7 - 1, (i % 2 ? 1 : -1) * 70]),
    [0.28, 'sovereign.strain'],
    [1.44, 'boss.end', 1],
    [1.6, 'mirror.break'],
    [2.1, 'sovereign.rain'],
  ],
};
export const collapse = (x, stage) => ({ x, parts: [...(DEATHS[stage] ?? DEATHS[1])].sort((a, b) => a[0] - b[0]) });
