export function decks({ Pix, ramp, value, hash, clamp }) {
  const MAIN = ramp('#2e2347', '#43305c', '#5a3c6c', '#744a78', '#93597c', '#b87078', '#e0a07a');
  const STORM = ramp('#151530', '#1e1c3c', '#2a254a', '#383058', '#4a3d68', '#61507a');
  const WISP = ramp('#8a5474', '#b87078', '#e2a07e');
  const SEA = ramp('#0c1026', '#10162f', '#161f3c', '#20304c', '#5a5464', '#c08a68');

  function field(w, h, seed) {
    const z = new Float32Array(w * h);
    let n = 0;
    const rnd = () => hash(n++, seed, 77);
    const stamp = (cx, cy, r, base, squash) => {
      const high = Math.ceil(r * squash);
      for (let y = -high; y <= high; y++) for (let x = -Math.ceil(r); x <= r; x++) {
        const d = (x * x + (y / squash) ** 2) / (r * r);
        if (d >= 1) continue;
        const i = (((Math.round(cy) + y) % h) + h) % h * w + (((Math.round(cx) + x) % w) + w) % w;
        z[i] = Math.max(z[i], base + Math.sqrt(1 - d) * r * .8);
      }
    };
    return { z, rnd, stamp };
  }

  function bank(cloud, x, y, reach, size, squash) {
    const { rnd, stamp } = cloud, count = 5 + Math.floor(rnd() * 5);
    for (let i = 0; i < count; i++) {
      const bx = x + (rnd() - .5) * reach * 2.2, by = y + (rnd() - .5) * reach * .9, r = size * (.55 + rnd() * .6), base = r * .25;
      stamp(bx, by, r, base, squash);
      for (let k = 0, kids = 5 + rnd() * 4; k < kids; k++) {
        const a = rnd() * Math.PI * 2, d = r * (.35 + rnd() * .6), s = r * (.28 + rnd() * .3), kx = bx + Math.cos(a) * d, ky = by + Math.sin(a) * d * squash;
        const up = base + r * .55 * (1 - d / r * .7);
        stamp(kx, ky, s, up, squash);
        for (let m = 0; m < 3; m++) { const b = rnd() * Math.PI * 2, t = s * (.3 + rnd() * .5); stamp(kx + Math.cos(b) * s * .8, ky + Math.sin(b) * s * .8, t, up + s * .4, squash); }
      }
    }
  }

  function soften(cloud, w, h) {
    const from = cloud.z, out = new Float32Array(from.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = (x + w - 1) % w, r = (x + 1) % w, u = (y + h - 1) % h * w, d = (y + 1) % h * w, o = y * w;
      out[o + x] = from[o + x] * .28 + (from[o + l] + from[o + r] + from[u + x] + from[d + x]) * .12 + (from[u + l] + from[u + r] + from[d + l] + from[d + r]) * .06;
    }
    cloud.z = out;
  }

  function paint(cloud, w, h, colors, { seed, top, floor }) {
    for (let i = 0; i < 3; i++) soften(cloud, w, h);
    const { z } = cloud, color = new Pix(w, h), height = new Pix(w, h), at = (x, y) => z[((y % h) + h) % h * w + ((x % w) + w) % w];
    const level = new Int8Array(w * h), n = colors.length;
    const loop = (x, y, sx, sy, s) => { const f = x / w, g = y / h, v = (a, b) => value((x + a * w) / sx, (y + b * h) / sy, s); return (v(0, 0) * (1 - f) + v(-1, 0) * f) * (1 - g) + (v(0, -1) * (1 - f) + v(-1, -1) * f) * g; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const here = at(x, y), soft = loop(x, y, 26, 15, seed) * .65 + loop(x, y, 9, 6, seed + 1) * .35;
      const nx = (at(x - 1, y) - at(x + 1, y)) / 2, ny = (at(x, y - 1) - at(x, y + 1)) / 2, len = Math.hypot(nx, ny, 1);
      let lit = (nx * -.55 + ny * -.62 + .56) / len, dark = 0;
      for (let k = 2; k < 16; k += 2) if (at(x - k, y - k) > here + k * .95 + 1) { dark = 1; break; }
      if (here <= floor) lit = .22 + soft * .5;
      level[y * w + x] = clamp(Math.round((lit * .74 + Math.min(1, here / top) * .26 - dark * .2) * (n - .7)), 0, n - 1);
      const g = Math.round(clamp(here <= floor ? soft * .42 : .3 + here / top * .7, .02, 1) * 255);
      height.set(x, y, [g, g, g, 255]);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const tally = new Int8Array(n), own = level[y * w + x];
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) tally[level[((y + j + h) % h) * w + (x + i + w) % w]]++;
      color.set(x, y, colors[tally[own] < 3 ? tally.indexOf(Math.max(...tally)) : own]);
    }
    return [{ color, height }];
  }

  function deck(name, w, h, colors, { seed, banks, reach, size, squash, top }) {
    const cloud = field(w, h, seed), rows = Math.round(Math.sqrt(banks * h / w)), cols = Math.ceil(banks / rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) bank(cloud, (i + (j % 2) * .5 + cloud.rnd() * .5) * w / cols, (j + cloud.rnd() * .6) * h / rows, reach, size, squash);
    return [name, w, h, paint(cloud, w, h, colors, { seed, top, floor: 1 })];
  }

  function streaks(name, w, h) {
    const color = new Pix(w, h), height = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = x / w, g = y / h, v = (a, b) => value((x + a * w + (y + b * h) * .8) / 46, (y + b * h) / 7, 31) * .6 + value((x + a * w) / 90, (y + b * h) / 60, 35) * .4;
      const s = .11 + (v(0, 0) * (1 - f) + v(-1, 0) * f) * (1 - g) + (v(0, -1) * (1 - f) + v(-1, -1) * f) * g, q = Math.round(clamp(s, .02, 1) * 255);
      color.set(x, y, WISP[s > .74 ? 2 : s > .66 ? 1 : 0]);
      height.set(x, y, [q, q, q, 255]);
    }
    return [name, w, h, [{ color, height }]];
  }

  function water(name, w, h) {
    const color = new Pix(w, h), height = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = y / h, e = x / w, v = (a, b, sx, sy, s) => value((x + a * w) / sx, (y + b * h) / sy, s), q = (sx, sy, s) => (v(0, 0, sx, sy, s) * (1 - e) + v(-1, 0, sx, sy, s) * e) * (1 - f) + (v(0, -1, sx, sy, s) * (1 - e) + v(-1, -1, sx, sy, s) * e) * f;
      const swell = q(60, 34, 51), chop = q(6, 2, 52);
      color.set(x, y, SEA[swell > .56 && chop > .74 ? 5 : swell > .5 && chop > .64 ? 4 : clamp(Math.floor(swell * 3 + chop * 1.6 - .4), 0, 3)]);
      height.set(x, y, [255, 255, 255, 255]);
    }
    return [name, w, h, [{ color, height }]];
  }

  return [
    deck('cloud_deck', 320, 720, MAIN, { seed: 5, banks: 26, reach: 44, size: 30, squash: .86, top: 46 }),
    deck('storm_deck', 320, 480, STORM, { seed: 19, banks: 26, reach: 40, size: 19, squash: .8, top: 30 }),
    streaks('cloud_wisps', 320, 480),
    water('far_sea', 320, 320),
  ];
}
