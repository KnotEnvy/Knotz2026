import { PAD } from '../gfx/core/text.js';
import { h, icon, key, line } from './dom.js';
import { keyTable } from './options.js';

const PAGES = [
  ['The keys', ['On a touch screen, drag anywhere to fly. The guns fire while your finger is down.'], 'keys'],
  [
    'Flying',
    [
      'Only the small core of the aircraft can be hit, so pass the wings through gaps you would not dare to fly.',
      'FOCUS slows you down for narrow gaps. ROLL goes the way you are moving, and nothing touches you while you turn.',
      'The hull is repaired between sectors. A special comes back too.',
    ],
    'flying',
  ],
  [
    'Wake and chain',
    [
      'Every shot that passes close fills the WAKE gauge. Past the red mark, your next roll is charged: it turns the fire around you into score.',
      'Each aircraft you bring down adds to the chain, and the chain multiplies the score. It runs out in four seconds, and a hit breaks it.',
      'Every special clears the shots around you: NOVA for KESTREL, BARRIER for MANTA, STORM for WRAITH.',
    ],
    'wake',
  ],
  [
    'The arsenal',
    [
      'Fallen aircraft leave these, and they stack.',
      'A hit scatters part of the arsenal over the field. Fly through it to catch it again. From Act II, scavengers try to carry it off.',
      'Violet shots cannot be reflected. The rest can.',
    ],
    'stores',
  ],
];

const PLATED = new Set(['flying', 'wake']);
const STORES = [
  ['power', 'Stronger guns'],
  ['escort', 'Wingmen'],
  ['sidewinder', 'Homing missiles'],
  ['signature', 'A second gun'],
  ['shield', 'Stops one hit'],
  ['reflector', 'Turns shots back'],
];
const stores = () =>
  h(
    'ul.stores',
    {},
    STORES.map(([name, use]) => h('li', {}, icon('pickup-' + name), h('b.label', { text: name }), h('span.text', { text: use }))),
  );

export class Manual {
  constructor(shell) {
    this.shell = shell;
    this.leaves = PAGES.map(([title, lines, extra]) =>
      h(
        'div.leaf',
        {},
        h('h3.label', { text: title }),
        PLATED.has(extra) && icon('figure-' + extra),
        h('p.text.lines', { text: lines[0] }),
        extra === 'stores' && stores(),
        lines.slice(1).map(text => h('p.text.lines', { text })),
        extra === 'keys' && [line('pencil'), keyTable(PAD)],
      ),
    );
    this.drag = this.leaves[0].querySelector('p');
    this.order = [0, 1, 2, 3];
    this.count = h('p.label.count', { role: 'status' });
    this.next = key('manualNextButton', 'Next page', () => this.turn((this.page + 1) % PAGES.length));
    this.done = key('manualDoneButton', 'Done', () => shell.close());
    this.root = h(
      'section.sheet',
      { id: 'manualDialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Manual', hidden: true },
      h('div.folder', {}, h('div.paper', {}, h('h2.display', { text: 'Manual' }), this.count, line('double'), this.leaves, this.next, this.done)),
    );
    this.turn(0, true);
  }

  turn(page, silent) {
    this.page = page;
    this.leaves.forEach((leaf, k) => {
      leaf.hidden = k !== this.order[page];
    });
    this.count.textContent = 'Page ' + (page + 1) + ' of ' + PAGES.length;
    if (!silent) this.shell.audio.ui('select');
  }

  enter() {
    const touch = this.shell.layout.box.coarse, [keys, flying] = this.leaves;
    this.order = touch ? [1, 2, 3, 0] : [0, 1, 2, 3];
    this.root.classList.toggle('touch', touch);
    (touch ? flying : keys).firstChild.after(this.drag);
    this.turn(0, true);
  }
  home() {
    return this.next;
  }
  back() {
    this.shell.close();
  }
}
