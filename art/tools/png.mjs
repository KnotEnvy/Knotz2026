import { deflateSync } from 'node:zlib';

const table = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, data.length + 8)), data.length + 8);
  return out;
}

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function filterAdaptive(pixels, width, height, bpp) {
  const stride = width * bpp, out = Buffer.alloc((stride + 1) * height);
  const cand = [Buffer.alloc(stride), Buffer.alloc(stride), Buffer.alloc(stride), Buffer.alloc(stride), Buffer.alloc(stride)];
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride, prevOff = (y - 1) * stride;
    let bestType = 0, bestScore = Infinity;
    for (let t = 0; t < 5; t++) {
      const dst = cand[t];
      let score = 0;
      for (let x = 0; x < stride; x++) {
        const v = pixels[rowOff + x];
        const a = x >= bpp ? pixels[rowOff + x - bpp] : 0;
        const b = y > 0 ? pixels[prevOff + x] : 0;
        const c = y > 0 && x >= bpp ? pixels[prevOff + x - bpp] : 0;
        let f;
        if (t === 0) f = v;
        else if (t === 1) f = (v - a) & 255;
        else if (t === 2) f = (v - b) & 255;
        else if (t === 3) f = (v - ((a + b) >> 1)) & 255;
        else f = (v - paeth(a, b, c)) & 255;
        dst[x] = f;
        score += f < 128 ? f : 256 - f;
      }
      if (score < bestScore) {
        bestScore = score;
        bestType = t;
      }
    }
    const dstOff = y * (stride + 1);
    out[dstOff] = bestType;
    cand[bestType].copy(out, dstOff + 1);
  }
  return out;
}

function filterNone(pixels, width, height, bpp) {
  const stride = width * bpp, out = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) out.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  return out;
}

function packPng(width, height, bitDepth, colorType, extraChunks, idatData) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([bitDepth, colorType, 0, 0, 0], 8);
  return Buffer.concat([SIG, chunk('IHDR', head), ...extraChunks, chunk('IDAT', idatData), chunk('IEND', Buffer.alloc(0))]);
}

function tryIndexed(width, height, rgba) {
  const count = width * height, map = new Map(), list = [];
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const key = ((rgba[o] << 24) | (rgba[o + 1] << 16) | (rgba[o + 2] << 8) | rgba[o + 3]) >>> 0;
    if (!map.has(key)) {
      if (list.length >= 256) return null;
      map.set(key, list.length);
      list.push(key);
    }
  }
  // Put entries with alpha < 255 first so tRNS can be trimmed cleanly
  list.sort((a, b) => (a & 255) - (b & 255));
  map.clear();
  for (let i = 0; i < list.length; i++) map.set(list[i], i);
  const plte = Buffer.alloc(list.length * 3);
  let lastAlpha = -1;
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    plte[i * 3] = (k >>> 24) & 255;
    plte[i * 3 + 1] = (k >>> 16) & 255;
    plte[i * 3 + 2] = (k >>> 8) & 255;
    if ((k & 255) < 255) lastAlpha = i;
  }
  const extra = [chunk('PLTE', plte)];
  if (lastAlpha >= 0) {
    const trns = Buffer.alloc(lastAlpha + 1);
    for (let i = 0; i <= lastAlpha; i++) trns[i] = list[i] & 255;
    extra.push(chunk('tRNS', trns));
  }
  const idx = Buffer.alloc(count);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const key = ((rgba[o] << 24) | (rgba[o + 1] << 16) | (rgba[o + 2] << 8) | rgba[o + 3]) >>> 0;
    idx[i] = map.get(key);
  }
  const idatNone = deflateSync(filterNone(idx, width, height, 1), { level: 9 });
  const idatAdapt = deflateSync(filterAdaptive(idx, width, height, 1), { level: 9 });
  let best = packPng(width, height, 8, 3, extra, idatNone.length <= idatAdapt.length ? idatNone : idatAdapt);
  // Try sub-byte packing (4-bit / 2-bit / 1-bit) when palette fits
  const bits = list.length <= 2 ? 1 : list.length <= 4 ? 2 : list.length <= 16 ? 4 : 8;
  if (bits < 8) {
    const perByte = 8 / bits, rowBytes = Math.ceil(width / perByte), raw = Buffer.alloc((rowBytes + 1) * height);
    for (let y = 0; y < height; y++) {
      const dstRow = y * (rowBytes + 1) + 1, srcRow = y * width;
      for (let x = 0; x < width; x++) {
        const shift = 8 - bits - (x % perByte) * bits;
        raw[dstRow + Math.floor(x / perByte)] |= idx[srcRow + x] << shift;
      }
    }
    const sub = packPng(width, height, bits, 3, extra, deflateSync(raw, { level: 9 }));
    if (sub.length < best.length) best = sub;
  }
  return best;
}

export function encodePng(width, height, rgba, { raw = false } = {}) {
  const plain = packPng(width, height, 8, 6, [], deflateSync(filterNone(rgba, width, height, 4), { level: 9 }));
  if (raw) return plain;
  let best = plain;
  const indexed = tryIndexed(width, height, rgba);
  if (indexed && indexed.length < best.length) best = indexed;
  let opaque = true;
  for (let i = 3; i < rgba.length; i += 4)
    if (rgba[i] !== 255) {
      opaque = false;
      break;
    }
  if (opaque) {
    const rgb = Buffer.alloc(width * height * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgb[j] = rgba[i];
      rgb[j + 1] = rgba[i + 1];
      rgb[j + 2] = rgba[i + 2];
    }
    const rgbNone = deflateSync(filterNone(rgb, width, height, 3), { level: 9 });
    const rgbAdapt = deflateSync(filterAdaptive(rgb, width, height, 3), { level: 9 });
    const cand = packPng(width, height, 8, 2, [], rgbNone.length <= rgbAdapt.length ? rgbNone : rgbAdapt);
    if (cand.length < best.length) best = cand;
  } else {
    const adapt = packPng(width, height, 8, 6, [], deflateSync(filterAdaptive(rgba, width, height, 4), { level: 9 }));
    if (adapt.length < best.length) best = adapt;
  }
  return best;
}
