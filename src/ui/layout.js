export const FIELD = { w: 270, h: 450 };
export const WIDE = 720;
const TOUCH_SILL = 44;
const SNUG = 0.92;
const GAUGES = 38;

export function flank(x) {
  const room = x - 3, panel = Math.min(232, room - 10);
  return { panel, gap: Math.min(16, room - panel - 5) };
}

export function compose({ width, height, ratio = 1, coarse = false, even = false, inset = { top: 0, right: 0, bottom: 0, left: 0 } }) {
  const across = width * ratio, tall = height * ratio, safe = (height - inset.top - inset.bottom) * ratio;
  const upright = coarse && width - inset.left - inset.right < height * 0.8,
    room = Math.min(((width - inset.left - inset.right) * ratio) / FIELD.w, safe / (FIELD.h + (upright ? TOUCH_SILL : 0)));
  const whole = Math.floor(room + 1e-6), snug = whole / room;
  const flanked = !coarse && across / whole >= WIDE && across / room < WIDE;
  const scale = even ? Math.max(1, whole) : (whole >= 2 && (flanked || snug >= (coarse ? 0.8 : SNUG))) || (whole === 1 && room <= 1.15) ? whole : Math.max(0.25, room);
  const cells = v => Math.ceil(v / scale - 0.45), pad = side => Math.ceil((inset[side] * ratio) / scale), w = cells(across),
    h = cells(tall), top = pad('top'), bottom = pad('bottom');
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
    sill,
    deck,
    head,
    wide: w >= WIDE,
    below: h - y - FIELD.h,
    css: scale / ratio,
    getBoundingClientRect() {
      return this;
    },
  };
}

export class Layout {
  constructor(stage) {
    this.stage = stage;
    this.probe = document.createElement('div');
    this.probe.style.cssText =
      'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(this.probe);
    this.coarse = matchMedia('(pointer: coarse)');
    this.box = {};
    this.even = false;
    this.listeners = [];
    this.refresh();
    const again = () => this.refresh();
    addEventListener('resize', again);
    this.coarse.addEventListener('change', again);
  }

  shrink() {
    return compose({ ...this.view, even: true }).scale / compose({ ...this.view, even: false }).scale;
  }

  refresh() {
    const pad = getComputedStyle(this.probe), side = name => parseFloat(pad['padding' + name]) || 0;
    this.view = {
      width: innerWidth,
      height: innerHeight,
      ratio: Math.min(devicePixelRatio || 1, 4),
      coarse: this.coarse.matches,
      even: this.even,
      inset: { top: side('Top'), right: side('Right'), bottom: side('Bottom'), left: side('Left') },
    };
    Object.assign(this.box, compose(this.view));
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
    dataset.tall = !b.wide && b.h - b.top - b.bottom >= 600;
    style.setProperty('--thumb', Math.ceil(44 / b.css) + 'px');
    for (const listen of this.listeners) listen(b);
  }
}
