import { h, icon, setText } from './dom.js';

const STORES = [
  ['power', 'Stronger guns', 'level'],
  ['escort', 'Wingmen', 'escorts'],
  ['sidewinder', 'Homing missiles', 'sidewinder'],
  ['signature', 'A second gun', 'signature'],
  ['shield', 'Stops one hit', 'shield'],
  ['reflector', 'Turns shots back', 'reflector'],
];
const entry = ([name, use], count) =>
  h('li', {}, icon('pickup-' + name), h('b.label', { text: name }), h('span.text', { text: use }), count);

export const stores = () => h('ul.stores', {}, STORES.map(store => entry(store)));

export function kit() {
  const counts = STORES.map(() => [h('b.num'), h('b.num')]);
  return {
    list: h('ul.stores', {}, STORES.map((store, k) => entry(store, counts[k][0]))),
    row: h(
      'ul.kit',
      { 'aria-hidden': 'true' },
      STORES.map(([name], k) => h('li', {}, icon('pickup-' + name), counts[k][1])),
    ),
    set(player) {
      STORES.forEach(([, , key], k) => counts[k].forEach(node => setText(node, Math.ceil(player[key] || 0))));
    },
  };
}
