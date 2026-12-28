import { h, icon, key, line, setText } from './dom.js';
import { keyTable } from './options.js';
import { stores } from './stores.js';

const PAGES = [
  ['The keys', ['On a touch screen, drag anywhere to fly. The guns fire while your finger is down.', 'A gamepad works too, with the buttons shown here.'], 'keys'],
  [
    'Flying',
    [
      'Only the small core of the aircraft can be hit, so pass the wings through gaps you would not dare to fly.',
      'FOCUS slows you down for narrow gaps. ROLL goes the way you are moving, and nothing touches you while you turn.',
      'Every special clears the shots around you: NOVA for KESTREL, BARRIER for MANTA, STORM for WRAITH.',
    ],
    'flying',
  ],
  [
    'Wake and chain',
    [
      'Every shot that passes close fills the WAKE gauge. Past the red mark, your next roll is charged: it turns the fire around you into score.',
      'Each aircraft you bring down adds to the chain, and the chain multiplies the score. It runs out in four seconds, and a hit takes most of it.',
      'KESTREL also builds it with shots its flak stops, MANTA with craft its missiles hunt down, WRAITH fastest of all with one rail through two in a line.',
    ],
    'wake',
  ],
  [
    'The arsenal',
    [
      'Fallen aircraft leave these, and they stack. Pause counts them.',
      'A hit scatters part of the arsenal over the field. Fly through it to catch it again. From Act II, scavengers try to carry it off.',
      'Wingmen can be shot down: three hits each. In quiet air they mend.',
      'Violet shots cannot be reflected. The rest can.',
      'The hull is repaired between sectors. A special comes back too.',
    ],
    'stores',
  ],
];

const PLATED = new Set(['flying', 'wake']);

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
        extra === 'keys' && [line('pencil'), keyTable()],
      ),
    );
    this.drag = this.leaves[0].querySelector('p');
    this.order = [0, 1, 2, 3];
    this.count = h('p.label.count', { role: 'status' });
    this.previous = key('manualPreviousButton', 'Previous', () => this.turn(this.page - 1));
    this.next = key('manualNextButton', 'Next page', () => this.turn((this.page + 1) % PAGES.length));
    this.done = key('manualDoneButton', 'Done', () => shell.close());
    this.root = h(
      'section.sheet',
      { id: 'manualDialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Manual', hidden: true },
      h('div.folder', {}, h('div.paper', {}, h('h2.display', { text: 'Manual' }), this.count, line('double'), this.leaves, this.previous, this.next, this.done)),
    );
    this.turn(0, true);
  }

  turn(page, silent) {
    this.page = page;
    this.leaves.forEach((leaf, k) => {
      leaf.hidden = k !== this.order[page];
    });
    if (!page && document.activeElement === this.previous) this.shell.focus(this.next);
    this.previous.disabled = !page;
    setText(this.next.firstChild, page < PAGES.length - 1 ? 'Next page' : 'First page');
    this.count.textContent = 'Page ' + (page + 1) + ' of ' + PAGES.length;
    if (!silent) this.shell.audio.ui('select');
  }

  enter() {
    const touch = this.shell.layout.box.coarse, [keys, flying] = this.leaves;
    this.order = touch ? [1, 2, 3, 0] : [0, 1, 2, 3];
    (touch ? flying : keys).firstChild.after(this.drag);
    this.drag.hidden = !touch && !matchMedia('(any-pointer: coarse)').matches;
    this.turn(0, true);
  }
  home() {
    return this.next;
  }
  back() {
    this.shell.close();
  }
}
