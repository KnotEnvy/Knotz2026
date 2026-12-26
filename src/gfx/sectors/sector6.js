import { sector } from '../registry.js';
import { flat } from './flat.js';

sector(6, {
  pace: 60, ambient: [.86, .9, 1],
  ...flat({ base: '#080a18', stars: 90, bands: [{ tint: '#101a3a', speed: .15, count: 7, w: 120, h: 30 }] }),
});
