export const TILE = 256;
export const LACE = 128;

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COS = new Float32Array(TILE).map((_, i) => Math.cos((i / TILE) * Math.PI * 2));

export function waveTile(seed, angle, spread, short, long, count) {
  const rnd = random(seed), size = TILE * TILE, height = new Float32Array(size), dx = new Float32Array(size),
    dy = new Float32Array(size), used = new Set();
  for (let n = 0, tries = 0; n < count && tries < 400; tries++) {
    const length = short * (long / short) ** rnd(), a = angle + (rnd() + rnd() - 1) * spread;
    const kx = Math.round((TILE / length) * Math.cos(a)), ky = Math.round((TILE / length) * Math.sin(a)), key = kx + ',' + ky;
    if (used.has(key) || (!kx && !ky)) continue;
    used.add(key);
    n++;
    const phase = Math.floor(rnd() * TILE), amp = length / long, sx = ((kx * amp) / TILE) * 40, sy = ((ky * amp) / TILE) * 40;
    for (let y = 0, i = 0; y < TILE; y++) {
      let p = phase + ky * y;
      for (let x = 0; x < TILE; x++, i++, p += kx) {
        const c = COS[p & 255], s = COS[(p - 64) & 255];
        height[i] += c * amp;
        dx[i] -= s * sx;
        dy[i] -= s * sy;
      }
    }
  }
  const data = new Uint8Array(size * 4);
  const scale = list => {
    let sum = 0;
    for (const v of list) sum += v * v;
    return 42 / Math.sqrt(sum / size);
  };
  const hs = scale(height);
  let slope = 0;
  for (let i = 0; i < size; i++) slope += dx[i] * dx[i] + dy[i] * dy[i];
  const ss = 42 / Math.sqrt(slope / size);
  for (let i = 0; i < size; i++) {
    data[i * 4] = 128 + Math.max(-127, Math.min(127, height[i] * hs));
    data[i * 4 + 1] = 128 + Math.max(-127, Math.min(127, dx[i] * ss));
    data[i * 4 + 2] = 128 + Math.max(-127, Math.min(127, dy[i] * ss));
    data[i * 4 + 3] = 255;
  }
  return data;
}

function rank(values) {
  const order = Array.from(values.keys()).sort((a, b) => values[a] - values[b]), out = new Uint8Array(values.length);
  order.forEach((at, i) => {
    out[at] = Math.floor((i / values.length) * 256);
  });
  return out;
}

function holes(seed, count, small, large) {
  const rnd = random(seed), n = LACE, out = new Float32Array(n * n);
  for (let k = 0; k < count; k++) {
    const x = rnd() * n, y = rnd() * n, r = small + (large - small) * rnd() ** 2.2, w = r * (1 + rnd() * 0.5),
      reach = Math.ceil(w);
    for (let j = -reach; j <= reach; j++)
      for (let i = -reach; i <= reach; i++) {
        const px = Math.floor(x) + i, py = Math.floor(y) + j, deep = 1 - Math.hypot((px + 0.5 - x) / w, (py + 0.5 - y) / r),
          at = ((py + n) % n) * n + ((px + n) % n);
        if (deep > out[at]) out[at] = Math.min(1, deep * 1.8);
      }
  }
  return out;
}

function soft(seed, grid) {
  const rnd = random(seed), lattice = Float32Array.from({ length: grid * grid }, rnd), out = new Float32Array(LACE * LACE),
    step = LACE / grid;
  const ease = t => t * t * (3 - 2 * t);
  for (let y = 0; y < LACE; y++)
    for (let x = 0; x < LACE; x++) {
      const i = Math.floor(x / step), j = Math.floor(y / step), u = ease(x / step - i), v = ease(y / step - j),
        a = (i + 1) % grid, b = (j + 1) % grid;
      out[y * LACE + x] =
        (lattice[j * grid + i] * (1 - u) + lattice[j * grid + a] * u) * (1 - v) + (lattice[b * grid + i] * (1 - u) + lattice[b * grid + a] * u) * v;
    }
  return out;
}

const nearest = d => (d >= LACE / 2 ? d - LACE : d < -LACE / 2 ? d + LACE : d);

function net() {
  const n = LACE, rnd = random(8), out = new Uint8Array(n * n), gate = soft(19, 6), k = (Math.PI * 2) / n;
  const points = Array.from({ length: 58 }, () => [rnd() * n, rnd() * n]);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const px = x + 2.2 * Math.sin(y * k * 4) + 1.3 * Math.sin(y * k * 9 + 1), py = y + 1.8 * Math.sin(x * k * 5 + 2);
      const g = gate[y * n + x];
      if (g <= 0.3) continue;
      let a = 1e9, b = 1e9, c = 1e9;
      for (const [qx, qy] of points) {
        const dx = nearest(px - qx), dy = nearest(py - qy) * 1.55, d = dx * dx + dy * dy;
        if (d < a) {
          c = b;
          b = a;
          a = d;
        } else if (d < b) {
          c = b;
          b = d;
        } else if (d < c) c = d;
      }
      const near = Math.sqrt(a);
      if (Math.sqrt(b) - near < 0.5 + 1.6 * g) out[y * n + x] = Math.sqrt(c) - near < 2.6 && g > 0.5 ? 255 : 128;
    }
  return out;
}

export function strokeTile(seed, { count, lengths, lie, thick = 1 }) {
  const rnd = random(seed), n = TILE, data = new Uint8Array(n * n * 4), taken = new Uint8Array(n * n),
    at = (x, y) => (((y % n) + n) % n) * n + (((x % n) + n) % n);
  for (let i = 0; i < n * n; i++) data[i * 4] = 85;
  const put = (x, y, step, phase, along) => {
    const i = at(x, y) * 4;
    data[i] = 85 * (step + 1);
    data[i + 1] = phase;
    data[i + 2] = along;
    data[i + 3] = 255;
  };
  for (let placed = 0, tries = 0; placed < count && tries < 20000; tries++) {
    const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n), length = lengths[Math.floor(rnd() ** 1.35 * lengths.length)];
    const bend = ((0.6 + rnd() * 1.8) * length) / 14, tilt = lie + (rnd() - 0.5) * 0.2, phase = Math.floor(rnd() * 256);
    const line = Array.from({ length }, (_, i) => {
      const t = (i / (length - 1)) * 2 - 1;
      return { x: x + i, y: Math.round(y + tilt * i + bend * t * t), t };
    });
    const gap = 3 + thick;
    if (
      line.some(p => {
        for (let dy = -gap; dy <= gap + 1; dy += 2) for (const dx of [-3, 0, 3]) if (taken[at(p.x + dx, p.y + dy)]) return true;
        return false;
      })
    )
      continue;
    placed++;
    for (const p of line) {
      const edge = Math.abs(p.t), along = Math.floor(edge * 255), body = length < 7 ? 0 : length < 12 ? 1 : 1 + thick;
      for (let dy = -thick; dy <= 1 + thick; dy++) taken[at(p.x, p.y + dy)] = 1;
      put(p.x, p.y, 1, phase, along);
      if (body && Math.abs(p.t + 0.1) < 0.8) put(p.x, p.y + 1, -1, phase, along);
      if (body > 1 && edge < 0.62) {
        put(p.x, p.y, 2, phase, along);
        put(p.x, p.y - 1, 1, phase, along);
        for (let k = 2; k <= body; k++) if (edge < 0.72 - k * 0.1) put(p.x, p.y + k, -1, phase, along);
        if (thick > 1 && edge < 0.4) {
          put(p.x, p.y - 1, 2, phase, along);
          put(p.x, p.y - 2, 1, phase, along);
        }
      }
    }
  }
  return data;
}

export function laceTile() {
  const n = LACE * LACE, lump = soft(8, 8), rag = soft(3, 16), curd = soft(21, 32), grit = soft(5, 64),
    wide = holes(11, 210, 1.6, 5.5), fine = holes(29, 640, 1.2, 3.2), light = net(), data = new Uint8Array(n * 4);
  const lace = rank(lump.map((v, i) => v * 0.55 + rag[i] * 0.6 + curd[i] * 0.45 + wide[i] * 0.95)),
    froth = rank(rag.map((v, i) => v * 0.5 + curd[i] * 0.55 + grit[i] * 0.3 + fine[i] * 0.8)),
    mass = rank(lump.map((v, i) => v + rag[i] * 0.5));
  for (let i = 0; i < n; i++) data.set([lace[i], froth[i], mass[i], light[i]], i * 4);
  return data;
}
