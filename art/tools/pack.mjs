import { createHash } from 'node:crypto';

const WIDTH = 1024, TALLEST = 1024, MOST = 16;

function lay(items, height, most) {
  const pages = [];
  for (const item of items) {
    const { w, h } = item.image;
    let spot = null;
    for (let p = 0; !spot && p < most; p++) {
      const line = (pages[p] ||= [{ x: 0, y: 0, w: WIDTH }]);
      for (let i = 0; i < line.length; i++) {
        if (line[i].x + w > WIDTH) break;
        let y = 0;
        for (let k = i, over = w; over > 0; k++) {
          y = Math.max(y, line[k].y);
          over -= line[k].w;
        }
        if (y + h <= height && (!spot || y < spot.y)) spot = { page: p, i, x: line[i].x, y };
      }
    }
    if (!spot) return null;
    const line = pages[spot.page];
    line.splice(spot.i, 0, { x: spot.x, y: spot.y + h, w });
    for (let k = spot.i + 1, right = spot.x + w; k < line.length;) {
      const over = right - line[k].x;
      if (over <= 0) break;
      if (over < line[k].w) {
        line[k].x += over;
        line[k].w -= over;
        break;
      }
      line.splice(k, 1);
    }
    for (let k = line.length - 1; k > 0; k--)
      if (line[k].y === line[k - 1].y) {
        line[k - 1].w += line[k].w;
        line.splice(k, 1);
      }
    Object.assign(item, { page: spot.page, x: spot.x, y: spot.y });
  }
  return pages.length;
}

export class Packer {
  constructor(name) {
    this.name = name;
    this.known = new Map();
  }

  add(image) {
    const key = image.w + 'x' + image.h + createHash('sha1').update(image.data).digest('hex');
    if (!this.known.has(key)) this.known.set(key, { image, page: 0, x: 0, y: 0 });
    return this.known.get(key);
  }

  pack() {
    const items = [...this.known.values()].sort((a, b) => b.image.h - a.image.h || b.image.w - a.image.w);
    for (const {
      image: { w, h },
    } of items)
      if (w > WIDTH || h > TALLEST) throw new Error('Frame of ' + w + 'x' + h + ' does not fit a page');
    let best = null;
    for (let most = 1; most <= MOST && !(best && best.most < most - 2); most++)
      for (let low = 1, high = TALLEST / 8 + 1; low < high;) {
        const mid = (low + high) >> 1, pages = lay(items, mid * 8, most);
        if (pages) {
          high = mid;
          if (!best || pages * mid * 8 < best.area) best = { most, area: pages * mid * 8, height: mid * 8 };
        } else low = mid + 1;
      }
    if (!best) throw new Error('Group ' + this.name + ' does not fit ' + MOST + ' pages');
    const count = lay(items, best.height, best.most),
      pages = Array.from({ length: count }, () => Buffer.alloc(WIDTH * best.height * 4));
    for (const {
      image: { w, h, data },
      page,
      x,
      y,
    } of items)
      for (let row = 0; row < h; row++) data.copy(pages[page], ((y + row) * WIDTH + x) * 4, row * w * 4, (row + 1) * w * 4);
    return { w: WIDTH, h: best.height, pages };
  }
}
