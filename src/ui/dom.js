import { PAD } from '../gfx/core/text.js';

export function h(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.'), node = document.createElement(name || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === undefined || value === null) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

export const icon = name => h('i.art.' + name, { 'aria-hidden': 'true' });
export const line = kind => h('i.rule-' + kind, { 'aria-hidden': 'true' });
export const key = (id, label, press, props = {}) => h('button.key', { id, type: 'button', onclick: press, ...props }, h('span', { text: label }));
export const hints = pairs =>
  h(
    'p.hints',
    { 'aria-hidden': 'true' },
    pairs.map(([keys, pad, label]) =>
      h(
        'span',
        {},
        h(
          'b',
          {},
          keys.split(' ').map(k => h('kbd', { text: k })),
        ),
        h('i', { text: PAD[pad] || '' }),
        ' ' + label,
      ),
    ),
  );

export function setText(node, value) {
  value = String(value);
  if (node && node.textContent !== value) node.textContent = value;
}
export function restart(node, name) {
  node.classList.remove(name);
  void node.offsetWidth;
  node.classList.add(name);
}

export function focusable(root) {
  return [...root.querySelectorAll('button:not([disabled]),input:not([disabled])')].filter(
    node => !node.closest('[hidden],[inert]') && node.getClientRects().length,
  );
}

const middle = box => [box.left + box.width / 2, box.top + box.height / 2];
export function neighbour(root, from, direction) {
  const flat = direction === 'left' || direction === 'right', sign = direction === 'right' || direction === 'down' ? 1 : -1,
    here = from.getBoundingClientRect(), [hx, hy] = middle(here), group = from.closest('[role=radiogroup]');
  let best = null, least = Infinity;
  for (const node of focusable(root)) {
    if (node === from) continue;
    const other = node.closest('[role=radiogroup]');
    if (other && other !== group && node.getAttribute('aria-checked') !== 'true') continue;
    const box = node.getBoundingClientRect(), [x, y] = middle(box), ahead = (flat ? x - hx : y - hy) * sign;
    const clear = flat
      ? sign > 0
        ? box.left >= here.right - 2
        : box.right <= here.left + 2
      : sign > 0
        ? box.top >= here.bottom - 2
        : box.bottom <= here.top + 2;
    if (ahead <= 0 || !clear) continue;
    const overlap = flat
      ? Math.max(0, Math.max(box.top, here.top) - Math.min(box.bottom, here.bottom))
      : Math.max(0, Math.max(box.left, here.left) - Math.min(box.right, here.right));
    const aside = Math.abs(flat ? y - hy : x - hx),
      far = ahead + overlap * 4 + aside * 0.3 - (group && other === group ? 1e4 : 0);
    if (far < least) {
      least = far;
      best = node;
    }
  }
  return best;
}

export function wrapAround(root, from, direction) {
  const all = focusable(root).filter(node => node.getAttribute('role') !== 'radio' || node.getAttribute('aria-checked') === 'true'),
    i = all.indexOf(from);
  if (!all.length) return null;
  const back = direction === 'up' || direction === 'left';
  return i < 0 ? all[0] : back ? all[(i + all.length - 1) % all.length] : all[(i + 1) % all.length];
}
