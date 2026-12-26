import { PAD } from '../gfx/core/text.js';
import { h, key, line, setText } from './dom.js';
import { slider, sound, toggle } from './inputs.js';

const KEYS = [
  ['W A S D', 'stick', 'Move'], ['SPACE', 'a', 'Fire'], ['SHIFT', 'LB', 'Focus'], ['C', 'x', 'Roll'], ['X', 'b', 'Special'], ['ESC', 'menu', 'Pause'],
  ['M', '', 'Sound'],
];

export function keyTable() {
  return h(
    'dl.keys',
    {},
    KEYS.map(([keys, pad, label]) => [
      h(
        'dt.text',
        {},
        keys.split(' ').map(k => h('kbd', { text: k })),
        pad && h('i', { 'aria-hidden': 'true', text: PAD[pad] || pad }),
      ),
      h('dd.label', { text: label }),
    ]),
  );
}

export class Options {
  constructor(shell) {
    this.shell = shell;
    this.whole = toggle(shell, 'setting-wholePixels', 'Whole pixels', { name: 'wholePixels', note: ' ' });
    this.first = slider(shell, 'setting-music', 'music', 'Music');
    this.done = key('optionsDoneButton', 'Done', () => shell.close());
    this.root = h(
      'section.sheet',
      { id: 'optionsSheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Options', hidden: true },
      h(
        'div.folder',
        {},
        h(
          'div.paper',
          {},
          h('h2.display', { text: 'Options' }),
          line('double'),
          h(
            'div.half',
            {},
            this.first,
            slider(shell, 'setting-effects', 'effects', 'Effects'),
            slider(shell, 'setting-ambience', 'ambience', 'Weather'),
            sound(shell, 'setting-sound'),
          ),
          line('pencil'),
          h(
            'div.half',
            {},
            toggle(shell, 'setting-autoFire', 'Continuous fire', { name: 'autoFire', note: 'The guns never stop.' }),
            toggle(shell, 'setting-hitbox', 'Show hitbox', { name: 'hitbox', note: 'Marks the point that shots must hit.' }),
            line('pencil'),
            toggle(shell, 'setting-reducedEffects', 'Reduced effects', { name: 'reducedEffects', note: 'No shake, flashes or moving menus.' }),
            this.whole,
          ),
          this.done,
        ),
      ),
    );
    shell.layout.listeners.push(() => this.measure());
  }

  measure() {
    const share = Math.round(this.shell.layout.shrink() * 100);
    setText(
      this.whole.querySelector('.text'),
      share > 99 ? 'Every pixel the same size,\nas on this screen now.' : 'Every pixel the same size. Here the picture\nshrinks to ' + share + '% and gets a chart border.',
    );
  }

  enter() {
    this.measure();
  }
  home() {
    return this.first.querySelector('input');
  }
  back() {
    this.shell.close();
  }
}
