import { Layer, color } from '../core/batch.js';

export function flat({ base, bands, stars = 0 }) {
  const layer = new Layer(256), ground = color(base), clear = [(ground & 255) / 255, (ground >> 8 & 255) / 255, (ground >> 16 & 255) / 255, 1];
  const strips = bands.flatMap(({ tint, speed, count, w, h }, b) => Array.from({ length: count }, (_, i) => ({
    x: (i * 97 + b * 53) % 290 - 20, y: (i * 173 + b * 71) % 560, w: w + i * 29 % w, h: h + i * 7 % h, tint: color(tint), speed })));
  const points = Array.from({ length: stars }, (_, i) => ({ x: i * 83 % 286, y: i * 197 % 560, tint: color(i % 3 ? '#5a6a9a' : '#c8d4f0') }));
  let batch, gpu;
  return {
    layers: [layer],
    build(g, b) { gpu = g; batch = b; },
    draw(view) {
      layer.clear();
      for (const p of points) layer.rect(p.x, p.y, 1, 1, p.tint);
      for (const s of strips) {
        const y = Math.floor(s.y + view.scroll * s.speed) % 560 - 60;
        for (let k = 0; k < s.h; k++) { const cut = Math.abs(k - s.h * .5) * 1.6 | 0; layer.rect(s.x + cut, y + k, s.w - cut * 2, 1, s.tint); }
      }
    },
    render(scene, light) { gpu.into(scene, clear); batch.draw(layer, scene, { light }); },
  };
}
