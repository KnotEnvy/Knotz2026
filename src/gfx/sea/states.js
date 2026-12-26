export const lagoon = {
  wind: .78, drift: 5, swellSpeed: 2.6, bob: 1.1, ripple: .11,
  swell: [[92, .3, 0, 1.3], [67, .22, .34, 1.1], [131, .24, -.3, 1.5], [48, .1, .7, .9]],
  mid: { short: 17, long: 40, spread: .3, fan: .5, speed: 11 },
  small: { short: 6, long: 15, spread: .55, fan: .7, speed: 7 },
  chop: { count: 430, lengths: [4, 6, 6, 7, 7, 9, 9, 12, 16, 21], cover: .22, speed: 7 },
  rollers: { count: 46, lengths: [22, 26, 30, 36, 44], thick: 2, bow: .8, cover: .1, speed: 11 },
  strength: [.3, .22, 0, 1.4], sun: [.6, .8], depthNoise: .05, shoal: [.075, .02],
  ramp: ['#0b2442', '#0c3454', '#0e4666', '#125b74', '#1c7180', '#308b8c', '#52a292', '#84be9e'],
  level: [7.9, 1.9],
  foam: ['#b0d6b4', '#dcecce', '#f8fae6'], spark: '#fff0c4', shade: '#7c8fb4',
  glint: [.1, .35], shore: [1, 16, 2.6, 5.5], caustic: [.4, 0],
  caps: [9, 0], fade: [.017, .0052], cloud: { speed: .05, cover: 1.75, dark: .8 }, wash: 1,
};

export const states = { lagoon };
