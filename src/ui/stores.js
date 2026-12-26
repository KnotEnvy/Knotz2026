import { h, icon } from './dom.js';

const STORES = [
  ['power', 'Stronger guns'],
  ['escort', 'Wingmen'],
  ['sidewinder', 'Homing missiles'],
  ['signature', 'A second gun'],
  ['shield', 'Stops one hit'],
  ['reflector', 'Turns shots back'],
];
export const stores = () =>
  h(
    'ul.stores',
    {},
    STORES.map(([name, use]) => h('li', {}, icon('pickup-' + name), h('b.label', { text: name }), h('span.text', { text: use }))),
  );
