import { sector } from '../registry.js';
import { flat } from './flat.js';

sector(5, {
  pace: 60, ambient: [1, .92, .86],
  ...flat({ base: '#5a3a5c', bands: [
    { tint: '#7c4a60', speed: .4, count: 12, w: 90, h: 22 }, { tint: '#b0685e', speed: .7, count: 9, w: 70, h: 16 }, { tint: '#e0a070', speed: 1.1, count: 5, w: 60, h: 10 }] }),
});
