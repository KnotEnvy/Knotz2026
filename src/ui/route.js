import { SECTORS, STAGES, two } from '../campaign.js';
import { h } from './dom.js';

export function route() {
  const marks = STAGES.map(n => h('li', { title: SECTORS[n].name }, h('span.label', { text: two(n) })));
  const root = h('ol.route', { 'aria-hidden': 'true' }, marks);
  return {
    root,
    set(done, here) {
      marks.forEach((mark, k) => {
        mark.className = k < done ? 'done' : k === here - 1 ? 'here' : '';
      });
    },
  };
}
