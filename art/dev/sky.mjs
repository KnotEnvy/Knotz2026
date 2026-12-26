export function orbit({ Pix, ramp, value, hash, clamp, shade }) {
  const LAND = ramp('#060915', '#080d1c', '#0b1224', '#10192e', '#172238');
  const VAPOUR = ramp('#121a3a', '#1a274e', '#263a68', '#3b568a', '#6484b4', '#9fbcd8');
  const CHROME = ramp('#0a0e1c', '#1c2740', '#3c4d6c', '#74889f', '#b4c4cf', '#f2faff');
  const loop = (w, h, x, y, sx, sy, s) => {
    x = ((x % w) + w) % w; y = ((y % h) + h) % h;
    const f = x / w, g = y / h, v = (a, b) => value((x + a * w) / sx, (y + b * h) / sy, s);
    return (v(0, 0) * (1 - f) + v(-1, 0) * f) * (1 - g) + (v(0, -1) * (1 - f) + v(-1, -1) * f) * g;
  };
  const grey = v => { const g = Math.round(clamp(v, .01, 1) * 255); return [g, g, g, 255]; };

  function earth(w, h) {
    const color = new Pix(w, h), height = new Pix(w, h), lamp = new Float32Array(w * h), land = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = land[y * w + x] = loop(w, h, x, y, 90, 80, 61) * .6 + loop(w, h, x, y, 28, 26, 62) * .28 + loop(w, h, x, y, 9, 9, 63) * .12;
      color.set(x, y, LAND[v < .47 ? (loop(w, h, x, y, 40, 12, 64) > .6 ? 1 : 0) : v < .485 ? 4 : v < .6 ? 2 : 3]);
    }
    const put = (x, y, v) => { const i = ((Math.round(y) % h) + h) % h * w + ((Math.round(x) % w) + w) % w; if (land[i] > .48) lamp[i] = Math.max(lamp[i], v); };
    const towns = [];
    for (let i = 0; towns.length < 34 && i < 900; i++) {
      const x = hash(i, 1, 9) * w, y = hash(i, 2, 9) * h, v = land[Math.floor(y) * w + Math.floor(x)];
      if (v > .485 && v < .62) towns.push([x, y, 2 + hash(i, 3, 9) ** 3 * 13]);
    }
    for (const [n, [x, y, r]] of towns.entries()) {
      for (let k = 0; k < r * r * 1.1; k++) { const a = hash(k, n, 3) * 6.283, d = hash(k, n, 4) ** 1.7 * r; put(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d, d < r * .22 ? 1 : d < r * .55 ? .6 : .3); }
      for (const [x2, y2] of towns.slice(n + 1)) {
        const far = Math.hypot(x2 - x, y2 - y);
        if (far < 74) for (let d = 0; d < far; d += 2 + hash(d, n, 5) * 7) put(x + (x2 - x) * d / far + Math.sin(d / 9) * 3, y + (y2 - y) * d / far, .2);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) height.set(x, y, grey(lamp[y * w + x]));
    return ['night_earth', w, h, [{ color, height }]];
  }

  function weather(w, h) {
    const color = new Pix(w, h), height = new Pix(w, h), v = new Float32Array(w * h), storms = [[84, 150, 74], [250, 390, 92], [210, 60, 44], [60, 560, 60]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sx = x, sy = y, boost = 0;
      for (const [cx, cy, r] of storms) {
        const dx = ((x - cx + w * 1.5) % w) - w / 2, dy = ((y - cy + h * 1.5) % h) - h / 2, d = Math.hypot(dx, dy * 1.15);
        if (d > r) continue;
        const k = 1 - d / r, a = k * k * 5.4, c = Math.cos(a), s = Math.sin(a);
        sx += dx * c - dy * s - dx; sy += dx * s + dy * c - dy;
        const arm = Math.cos(2 * Math.atan2(dy, dx) - Math.log(d + 4) * 5.2);
        boost += k * .16 + arm * .2 * Math.min(1, k * 2) * (d > 5 ? 1 : 0) - (d < 5 ? .7 : 0);
      }
      const big = loop(w, h, sx, sy, 100, 70, 71);
      v[y * w + x] = big * .5 + loop(w, h, sx, sy, 34, 13, 72) * .3 + loop(w, h, sx, sy, 11, 5, 73) * .2 + boost;
    }
    const at = (x, y) => v[((y % h) + h) % h * w + ((x % w) + w) % w];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = at(x, y), slope = a - at(x - 2, y - 2), k = (a - .56) * 9 + slope * 26;
      color.set(x, y, VAPOUR[clamp(Math.floor(k + 1), 0, 5)]);
      height.set(x, y, grey(a < .56 ? .1 : .55 + (a - .56) * 1.6));
    }
    return ['orbit_weather', w, h, [{ color, height }]];
  }

  const turning = (size, solid) => Array.from({ length: 8 }, (_, i) => {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = (size - 1) / 2;
    return { color: shade((px, py) => { const dx = px - m, dy = py - m; return solid(dx * c + dy * s, -dx * s + dy * c); }, () => CHROME.slice(0, 5), size, size) };
  });
  const box = (x, y, w, h) => Math.abs(x) <= w && Math.abs(y) <= h;
  function wreckage(name, size) {
    const r = size / 2 - 1;
    const panel = (x, y) => box(x, y, r * .8, r * .42) && !(x > r * .3 && y > r * .1) ? (Math.abs(((x + 60) % (r * .5)) - 1) < .6 ? 1 : 2.4) : box(x + r * .1, y - r * .6, r * .1, r * .25) ? 1.4 : 0;
    const truss = (x, y) => box(x, y, r * .94, r * .3) && (Math.abs(Math.abs(y) - r * .22) < 1 || Math.abs(((x + 80) % (r * .5)) - r * .25 - y * .8) < .9) ? 2 : box(x - r * .6, y, r * .22, r * .42) ? 4 : 0;
    const tank = (x, y) => box(x, y, r * .8, r * .4) ? Math.sqrt(Math.max(0, 1 - (y / (r * .42)) ** 2)) * r * .45 + (Math.abs(x) < 1 ? 1 : 0) : box(x + r * .88, y, r * .1, r * .2) ? 1.5 : 0;
    return [name, size, size, [panel, truss, tank].flatMap(f => turning(size, f)), ['a', 'b', 'c'].map((tag, i) => ({ name: tag, from: i * 8, to: i * 8 + 7 }))];
  }

  function flagship() {
    const w = 200, h = 84, cx = 99.5;
    const plane = (x, y) => {
      const d = Math.abs(x - cx), wing = 14 + d * .22, back = 66 - d * .28 + (d > 60 ? (d - 60) * .5 : 0);
      if (d < 16 && y > 4 && y < 80 - d * .5) return 16 - d * .55 + (y < 24 ? (y - 24) * .3 : 0);
      if (d < 97 && y > wing && y < back) return 7 - Math.abs(y - (wing + back) / 2) * .16 + (Math.floor(d / 17) % 2 ? 1.6 : 0);
      return 0;
    };
    return ['mirror_flagship', w, h, [{ color: shade(plane, () => CHROME, w, h) }]];
  }

  return [earth(320, 480), weather(320, 640), wreckage('debris_far', 13), wreckage('debris_mid', 25), wreckage('debris_near', 41), flagship()];
}
