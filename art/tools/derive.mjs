export const CELL = 3;
const THIN = 4, SHORE_RANGE = 48;

function spans(count, across, wet, start, side) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    let low = -1, high = -1;
    for (let j = 0; j < across; j++)
      if (wet(i, j)) {
        if (low < 0) low = j;
        high = j;
      }
    if (low >= 0) lines.push([i + start, low + side, high + side]);
  }
  return lines;
}

export function outline(mask, pivot) {
  const { w, h, data } = mask, left = mask.ox - pivot[0], top = mask.oy - pivot[1], wet = (x, y) => data[(y * w + x) * 4 + 3] > 0;
  return { rows: spans(h, w, (i, j) => wet(j, i), top, left), columns: spans(w, h, wet, left, top) };
}

export function shores(cut, pivot) {
  const { w, h, data } = cut, cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL),
    solid = Buffer.alloc(Math.ceil((cols * rows) / 8)), sides = Array.from({ length: 8 }, () => []);
  const land = (x, y) => {
    const at = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
    return data[at + 3] > 0 && data[at + 1] === 0;
  };
  const around = sides.map((_, k) => {
    const a = (k * Math.PI) / 4, dx = Math.cos(a), dy = Math.sin(a);
    return [1, 5, -3].map(d => [Math.round(dx * d), Math.round(dy * d)]);
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!land(x, y)) continue;
      const at = ((y / CELL) | 0) * cols + ((x / CELL) | 0);
      solid[at >> 3] |= 1 << (at & 7);
      around.forEach(([near, far, back], k) => {
        if (!land(x + near[0], y + near[1]) && !land(x + far[0], y + far[1]) && land(x + back[0], y + back[1]))
          sides[k].push([x + cut.ox - pivot[0], y + cut.oy - pivot[1]]);
      });
    }
  if (!sides.some(s => s.length)) return null;
  return {
    left: cut.ox - pivot[0],
    top: cut.oy - pivot[1],
    cols,
    rows,
    cells: solid.toString('base64'),
    sides: sides.map(s => s.filter((_, i) => i % THIN === 0).flat()),
  };
}

function distances(solid, w, h) {
  const far = 1e6, column = new Float64Array(w * h), result = new Float32Array(w * h);
  for (let x = 0; x < w; x++) {
    let d = far;
    for (let y = 0; y < h; y++) column[y * w + x] = d = solid[y * w + x] ? 0 : d + 1;
    d = far;
    for (let y = h - 1; y >= 0; y--) {
      d = solid[y * w + x] ? 0 : d + 1;
      if (d < column[y * w + x]) column[y * w + x] = d;
    }
  }
  const reach = SHORE_RANGE + 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = far;
      for (let k = Math.max(0, x - reach); k <= Math.min(w - 1, x + reach); k++) {
        const v = column[y * w + k];
        best = Math.min(best, v * v + (k - x) * (k - x));
      }
      result[y * w + x] = Math.sqrt(best);
    }
  return result;
}

export function terrain(land, depth) {
  const { w, h } = land, solid = new Uint8Array(w * h), data = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) solid[i] = land.data[i * 4 + 3] > 127 && (!depth.data[i * 4 + 3] || depth.data[i * 4] >= 250) ? 1 : 0;
  const shore = distances(solid, w, h);
  for (let i = 0; i < w * h; i++) {
    const range = Math.min(255, Math.round((shore[i] / SHORE_RANGE) * 255));
    const deep = solid[i] ? 0 : depth.data[i * 4 + 3] ? 255 - depth.data[i * 4] : 255;
    if (deep < 255 || range < 255) data.set([deep, range, 255, 255], i * 4);
  }
  return { w, h, data };
}

export function relief(color, height) {
  const data = Buffer.from(color.data);
  for (let i = 3; i < data.length; i += 4) data[i] = height.data[i - 3];
  return { w: color.w, h: color.h, data };
}
