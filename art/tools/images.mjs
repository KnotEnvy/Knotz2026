export const blank = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) });

export function dot(image, x, y, colour) {
  if (x >= 0 && y >= 0 && x < image.w && y < image.h) image.data.writeUInt32BE(colour, (y * image.w + x) * 4);
}

export function blit(to, from, x = 0, y = 0) {
  for (let v = Math.max(0, -y); v < from.h && v + y < to.h; v++)
    for (let u = Math.max(0, -x); u < from.w && u + x < to.w; u++) {
      const i = (v * from.w + u) * 4;
      if (from.data[i + 3]) from.data.copy(to.data, ((v + y) * to.w + u + x) * 4, i, i + 4);
    }
  return to;
}

export const crop = (image, x, y, w, h) => blit(blank(w, h), image, -x, -y);

export function box(images) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const { w, h, data } of images)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!data[(y * w + x) * 4 + 3]) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

export function trim(image) {
  const found = box([image]);
  if (!found) return null;
  const [ox, oy, w, h] = found, data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) image.data.copy(data, y * w * 4, ((y + oy) * image.w + ox) * 4, ((y + oy) * image.w + ox + w) * 4);
  return { w, h, data, ox, oy };
}

export function strip(frames) {
  const [left, top, w, h] = box(frames), out = blank(w * frames.length, h);
  frames.forEach((frame, i) => blit(out, crop(frame, left, top, w, h), i * w));
  return { ...out, frame: w, left, top };
}

export function grow(image, k) {
  const out = blank(image.w * k, image.h * k);
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++) {
      const from = (Math.floor(y / k) * image.w + Math.floor(x / k)) * 4;
      image.data.copy(out.data, (y * out.w + x) * 4, from, from + 4);
    }
  return out;
}
