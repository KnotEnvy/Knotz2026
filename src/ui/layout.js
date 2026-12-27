export const FIELD = { w: 270, h: 450 };
export const WIDE = 720;
const TOUCH_SILL = 44;
const SPARE = 0.8, SNUG = 0.92;
const GAUGES = 38;
const TABLET = 0.8;
const LOW = { w: 506, h: 292 };

export function flank(x) {
  const room = x - 3, panel = Math.min(232, room - 10);
  return { panel, gap: Math.min(16, room - panel - 5) };
}

const clear = ({ width, height, inset }) => [width - inset.left - inset.right, height - inset.top - inset.bottom];
const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

function frame({ width, height, ratio, coarse, inset, pixels }, scale, upright, low = false) {
  const cells = v => Math.ceil((v * ratio) / scale - 0.45), pad = side => Math.ceil((inset[side] * ratio) / scale), w = cells(width),
    h = cells(height), top = pad('top'), bottom = pad('bottom');
  const spare = h - top - bottom - FIELD.h, sill = upright && spare >= 32, left = pad('left'), right = pad('right');
  const thumb = Math.ceil((44 * ratio) / scale), strip = Math.max(40, thumb + 7),
    deck = sill && spare >= strip + GAUGES + thumb + 6, head = deck ? strip : 0;
  const x = left + ((w - left - right - FIELD.w) >> 1),
    y = sill ? top + head + Math.max(0, spare - head - 160) : top + (Math.max(0, spare) >> 1);
  return {
    scale,
    ratio,
    w,
    h,
    x,
    y,
    top,
    bottom,
    left,
    right,
    coarse,
    upright,
    sill,
    deck,
    head,
    thumb,
    low,
    wide: w >= WIDE && !low,
    small: scale / ratio < 1,
    below: h - y - FIELD.h,
    css: scale / ratio,
    even: Number.isInteger(scale) && (!coarse || pixels === 'always'),
  };
}

export function compose({ ratio = 1, coarse = false, pixels = 'automatic', inset = NONE, ...size }) {
  const view = { ratio, coarse, inset, pixels, ...size }, across = size.width * ratio, [open, safe] = clear(view);
  const upright = coarse && open < size.height * 0.8,
    room = Math.min((open * ratio) / FIELD.w, (safe * ratio) / (FIELD.h + (upright ? TOUCH_SILL : 0)));
  const whole = Math.floor(room + 1e-6), snug = whole / room, narrow = across / room < WIDE;
  const fine = snug >= (coarse && room < ratio ? SNUG : SPARE);
  const scale =
    pixels === 'always'
      ? Math.max(1, whole)
      : (coarse || pixels === 'never') && !upright && narrow && across / WIDE >= room * TABLET
        ? across / WIDE
        : pixels === 'automatic' && whole >= 1 && fine
          ? whole
          : Math.max(0.25, room);
  return frame(view, scale, upright);
}

export function leaf({ ratio = 1, coarse = false, pixels = 'automatic', inset = NONE, ...size }) {
  const view = { ratio, coarse, inset, pixels, ...size }, field = compose(view), [open, safe] = clear(view);
  if (field.upright || safe >= FIELD.h) return field;
  const room = Math.min((safe * ratio) / LOW.h, (open * ratio) / LOW.w), whole = Math.floor(room + 1e-6),
    scale = whole >= 1 && (pixels === 'always' || (pixels === 'automatic' && whole / room >= 0.9)) ? whole : room;
  return scale > field.scale * 1.05 ? frame(view, scale, false, true) : field;
}

export class Layout {
  constructor(stage) {
    this.stage = stage;
    this.probe = document.createElement('div');
    this.probe.style.cssText =
      'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(this.probe);
    this.coarse = matchMedia('(pointer: coarse)');
    this.field = {};
    this.leaf = {};
    this.box = this.leaf;
    this.pixels = 'automatic';
    this.listeners = [];
    this.refresh();
    const again = () => this.refresh();
    addEventListener('resize', again);
    this.coarse.addEventListener('change', again);
  }

  share(pixels) {
    return compose({ ...this.view, pixels }).scale / compose({ ...this.view, pixels: 'never' }).scale;
  }

  refresh() {
    const pad = getComputedStyle(this.probe), side = name => parseFloat(pad['padding' + name]) || 0;
    this.view = {
      width: innerWidth,
      height: innerHeight,
      ratio: Math.min(devicePixelRatio || 1, 4),
      coarse: this.coarse.matches,
      pixels: this.pixels,
      inset: { top: side('Top'), right: side('Right'), bottom: side('Bottom'), left: side('Left') },
    };
    Object.assign(this.field, compose(this.view));
    Object.assign(this.leaf, leaf(this.view));
    this.dress();
    for (const listen of this.listeners) listen();
  }

  lay(name) {
    if (this.box === this[name]) return;
    this.box = this[name];
    this.dress();
  }

  dress() {
    const { style, dataset } = this.stage, b = this.box;
    style.transform = `scale(${b.css})`;
    for (const [name, value] of Object.entries({
      w: b.w,
      h: b.h,
      fx: b.x,
      fy: b.y,
      top: b.top,
      bottom: b.bottom,
      right: b.right,
      left: b.left,
      below: b.below,
      head: b.head,
      ...flank(b.x),
    }))
      style.setProperty('--' + name, value + 'px');
    dataset.wide = b.wide;
    dataset.snug = b.wide && b.w < 792;
    dataset.margin = b.x >= 50;
    dataset.touch = b.coarse;
    dataset.sill = b.sill;
    dataset.deck = b.deck;
    dataset.tight = b.below - b.bottom < 108;
    dataset.vast = b.w >= 1000 && b.wide;
    dataset.low = b.low;
    dataset.small = b.small;
    dataset.tall = !b.wide && b.h - b.top - b.bottom >= 600;
    style.setProperty('--thumb', b.thumb + 'px');
  }
}
