import { h, key, line } from './dom.js';
import { slider, sound, toggle } from './inputs.js';

const KEYS = [
  ['W A S D', 'stick', 'Move'], ['SPACE', 'a', 'Fire'], ['SHIFT', '', 'Focus'], ['C', 'x', 'Roll'], ['X', 'b', 'Special'], ['ESC', 'menu', 'Pause'],
  ['M', '', 'Sound'],
];

export function keyTable(pads, rows = KEYS) {
  return h(
    'dl.keys',
    {},
    rows.map(([keys, pad, label]) => [
      h(
        'dt.text',
        {},
        keys.split(' ').map(k => h('kbd', { text: k })),
        pad ? h('i', { 'aria-hidden': 'true', text: pads[pad] }) : pad === '' ? h('em', { text: 'LB' }) : null,
      ),
      h('dd.label', { text: label }),
    ]),
  );
}

export class Options {
  constructor(shell) {
    this.shell = shell;
    const pages = {
      sound: [
        slider(shell, 'setting-music', 'music', 'Music'),
        slider(shell, 'setting-effects', 'effects', 'Effects'),
        slider(shell, 'setting-ambience', 'ambience', 'Weather'),
        line('pencil'),
        sound(shell, 'setting-sound'),
      ],
      flying: [
        toggle(shell, 'setting-autoFire', 'Continuous fire', { name: 'autoFire', note: 'The guns never stop.' }),
        toggle(shell, 'setting-hitbox', 'Show hitbox', { name: 'hitbox', note: 'Marks the point that shots must hit.' }),
      ],
      display: [
        toggle(shell, 'setting-reducedEffects', 'Reduced effects', { name: 'reducedEffects', note: 'No shake, flashes or moving menus.' }),
        toggle(shell, 'setting-wholePixels', 'Whole pixels', { name: 'wholePixels', note: 'Every pixel the same size. The picture\nmay be smaller, in a chart border.' }),
      ],
    };
    this.tabs = Object.keys(pages).map(name =>
      h(
        'button.tab',
        { type: 'button', role: 'tab', id: 'tab-' + name, 'aria-controls': 'options-' + name, onclick: () => this.turn(name) },
        h('span.label', { text: name }),
      ),
    );
    this.pages = Object.entries(pages).map(([name, rows]) =>
      h('div.leaf', { id: 'options-' + name, role: 'tabpanel', 'aria-labelledby': 'tab-' + name }, rows),
    );
    this.done = key('optionsDoneButton', 'Done', () => shell.close());
    this.root = h(
      'section.sheet',
      { id: 'optionsSheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Options', hidden: true },
      h(
        'div.folder',
        {},
        h('div.tabs', { role: 'tablist' }, this.tabs),
        h('div.paper', {}, h('h2.display', { text: 'Options' }), line('double'), this.pages, this.done),
      ),
    );
    this.turn('sound', true);
  }

  turn(name, silent) {
    this.tabs.forEach((tab, k) => {
      const on = tab.id === 'tab-' + name;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
      this.pages[k].hidden = !on;
    });
    if (!silent) this.shell.audio.ui('select');
  }

  home() {
    return this.tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
  }
  back() {
    this.shell.close();
  }
}
