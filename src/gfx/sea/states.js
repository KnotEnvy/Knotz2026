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
  caps: [9, 0], fade: [.0075, .013], cloud: { speed: .05, cover: 1.95, dark: .6 }, wash: 1,
  roll: { length: 132, heading: .72, speed: 23, height: 1, lag: .22 },
  dawn: {
    ramp: ['#0f2042', '#112e52', '#154064', '#1d5670', '#2e6c79', '#4c8685', '#7da18e', '#bdb394'],
    foam: ['#b49aa8', '#e4beb6', '#ffead6'], spark: '#ffdcb0', shade: '#7a80b4', cool: '#9a9cd2',
    light: '#e0948c', warmth: [.42, .1], gild: ['#e29a80', '#ffe2b4'], path: [22, 24, 240, .72, .3],
  },
};

export const harbour = {
  wind: .62, drift: 8, swellSpeed: 3.4, bob: 1.3, ripple: .11,
  swell: [[84, .4, 0, 1.4], [58, .3, .4, 1.1], [120, .34, -.3, 1.5], [41, .18, .8, .9]],
  mid: { short: 15, long: 38, spread: .35, fan: .6, speed: 16 },
  small: { short: 6, long: 14, spread: .6, fan: .8, speed: 11 },
  chop: { count: 560, lengths: [4, 5, 6, 7, 7, 9, 11, 14], lie: -.32, cover: .26, speed: 12 },
  rollers: { count: 58, lengths: [20, 24, 28, 34], thick: 1, bow: 1.2, lie: -.3, cover: .14, speed: 16 },
  strength: [.42, .34, 0, 1.6], sun: [.5, .8], depthNoise: .05, shoal: [.085, .01], streak: .55,
  ramp: ['#090e14', '#0f171f', '#16232c', '#1f313a', '#2d454e', '#446067', '#678582', '#9ab2a8'],
  level: [4.6, 2.6],
  foam: ['#6d8886', '#a7bcb4', '#e2eadc'], spark: '#fff0c4', shade: '#6a7698',
  lustre: .8, glint: [0, 0], shore: [1.5, 28, 5, 12], caustic: [0, 0],
  roll: { length: 118, heading: .62, speed: 25, height: 1, lag: 0 },
  dawn: {
    ramp: ['#101a28', '#172838', '#20394a', '#2c4e5a', '#40666a', '#61827c', '#8fa28c', '#c8c49c'],
    foam: ['#8c9c90', '#c8ceb4', '#f8eccc'], spark: '#ffe6b0', shade: '#7480a4', cool: '#ffffff',
    light: '#b88a68', warmth: [.3, 0], gild: ['#a8845e', '#ffdc9c'], path: [24, 10, 250, .74, 0],
  },
  caps: [2.2, .1], fade: [.012, .014], cloud: { speed: .09, cover: 1.7, dark: .8 }, wash: 1.2, rain: [.5, 1.7, .3, .3],
};

export const maelstrom = {
  wind: 1.1, drift: 9, swellSpeed: 3.4, bob: 1.6, ripple: .12,
  swell: [[110, .5, 0, 1.8], [76, .36, .4, 1.4], [150, .4, -.4, 1.8], [52, .18, .8, 1]],
  mid: { short: 17, long: 42, spread: .4, fan: .7, speed: 15 },
  small: { short: 6, long: 15, spread: .6, fan: .9, speed: 10 },
  chop: { count: 420, lengths: [5, 7, 8, 10, 13, 17], lie: .12, cover: .2, speed: 11 },
  rollers: { count: 50, lengths: [24, 30, 38, 46], thick: 2, lie: .1, cover: .12, speed: 15 },
  strength: [.42, .3, 0, 1.7], streak: .6, sun: [.6, .8], depthNoise: .05, shoal: [.07, .02],
  ramp: ['#03060c', '#060c16', '#0a1522', '#0f2131', '#163244', '#20495a', '#336b78', '#5f9da3'],
  level: [5.6, 1.9],
  foam: ['#2f5a68', '#5a9298', '#a9d4cf'], spark: '#d8ecff', shade: '#5a6c90',
  lustre: .75, glint: [0, 0], shore: [1, 22, 3, 7], caustic: [0, 0],
  roll: { length: 146, heading: .72, speed: 19, height: .8, lag: .2 },
  dawn: {
    ramp: ['#060b16', '#0a1424', '#102036', '#182f48', '#24465e', '#386478', '#5c8c9a', '#94bcc2'],
    foam: ['#5c7f94', '#9fbfca', '#e6f2f0'], spark: '#eef6ff', shade: '#5a6c98', cool: '#ffffff',
    light: '#6f8fae', warmth: [.2, 0], gild: ['#7d9fb6', '#eaf4f8'], path: [34, 60, 300, .8, 0],
  },
  caps: [2.1, .1], fade: [.014, .013], cloud: { speed: .06, cover: 1.75, dark: .8 }, wash: 1.1,
  land: [.8, .84, .94],
  bloom: { power: .8, crest: .8, crests: .5, colors: ['#17788a', '#74ecd8'] },
  eye: { x: 135, y: 200, radius: 96, power: 1 },
};

export const typhoon = {
  wind: 1.2, drift: 13, swellSpeed: 5, bob: 3.2, ripple: .12,
  swell: [[168, 1.05, 0, 2.2], [118, .8, .34, 1.8], [230, .7, -.24, 2.4], [74, .4, .7, 1.2]],
  mid: { short: 18, long: 46, spread: .3, fan: .6, speed: 22 },
  small: { short: 6, long: 16, spread: .55, fan: .8, speed: 15 },
  chop: { count: 460, lengths: [5, 7, 9, 11, 14, 19], lie: -.12, cover: .42, speed: 17 },
  rollers: { count: 44, lengths: [30, 38, 48, 60], thick: 3, bow: .7, lie: -.1, cover: .34, speed: 24 },
  strength: [.52, .4, 0, 2.4], streak: .3, sun: [-.2, .95], depthNoise: .05, shoal: [.05, 0],
  ramp: ['#081317', '#0c1d22', '#132b30', '#1c3d41', '#295253', '#3e6e6a', '#619086', '#93b5a2'],
  level: [4.6, 2.35],
  foam: ['#4f736f', '#86a69c', '#c6d4c6'], spark: '#f2f6dc', shade: '#6d8494',
  lustre: .45, glint: [0, 0], shore: [1.4, 22, 6, 7], caustic: [0, 0],
  mountain: { length: 190, heading: 1.36, speed: 26, height: 1.25, breaks: .7 },
  roll: null,
  dawn: {
    ramp: ['#0b1614', '#13221d', '#1f342b', '#33493a', '#53634a', '#7c835e', '#a5a276', '#cbc295'],
    foam: ['#747c66', '#b4b08c', '#efe4be'], spark: '#fff0c4', shade: '#6f7c86', cool: '#ffffff',
    light: '#c08a4e', warmth: [.46, 0], gild: ['#7f6c46', '#b8965e'], path: [90, 150, 330, .74, 0],
  },
  caps: [2.9, .12], fade: [.009, .014], cloud: { speed: .1, cover: 1.4, dark: .9 }, wash: 1.5, rain: [.8, 1.9, .42, .5],
};

export const states = { lagoon, harbour, maelstrom, typhoon };
