import { h, icon, key, line, setText } from './dom.js';
import { choice, slider, sound, toggle } from './inputs.js';

const KEYS = [
  ['W A S D', 'stick', 'Move'], ['SPACE', 'a', 'Fire'], ['SHIFT', 'lb', 'Focus'], ['C', 'x', 'Roll'], ['X', 'b', 'Special'], ['ESC', 'menu', 'Pause'],
  ['M', '', 'Sound'],
];

export function keyTable() {
  return h(
    'dl.keys',
    {},
    KEYS.map(([keys, pad, label]) => [
      h(
        'dt',
        {},
        keys.split(' ').map(k => h('kbd', { text: k })),
      ),
      h('dd', { 'aria-hidden': 'true' }, pad && icon('pad-' + pad)),
      h('dd.label', { text: label }),
    ]),
  );
}

export class Options {
  constructor(shell) {
    this.shell = shell;
    this.whole = choice(shell, 'setting-wholePixels', 'Whole pixels', { name: 'wholePixels', values: { automatic: 'Auto', always: 'Always', never: 'Never' } });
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
            toggle(shell, 'setting-autoFire', 'Continuous fire', { name: 'autoFire', note: 'Fires by itself while you fly.' }),
            toggle(shell, 'setting-hitbox', 'Show hitbox', { name: 'hitbox', note: 'Outlines the part of your aircraft that shots can hit.' }),
            line('pencil'),
            toggle(shell, 'setting-reducedEffects', 'Reduced effects', { name: 'reducedEffects', note: 'No shake, flashes or moving menus.' }),
            this.whole,
          ),
          this.done,
        ),
      ),
    );
    shell.layout.listeners.push(() => this.measure());
    shell.listeners.push(() => this.measure());
  }

  measure() {
    const { layout, settings } = this.shell, mode = settings.wholePixels, share = Math.min(100, Math.round(layout.share('always') * 100)),
      size = share > 99 ? 'at full size' : 'at ' + share + '% of full size', off = Math.abs(layout.share(mode) - layout.share('always')) > 0.01;
    setText(
      this.whole.lastChild,
      mode === 'never' && off
        ? 'The picture is as large as it can be.\nSome pixels are wider than others.'
        : mode === 'automatic' && off
          ? 'Off for this window: the picture would\nshrink to ' + share + '%.'
          : (mode === 'automatic' ? 'On for this window: every pixel is equal,\n' : 'Every pixel is equal,\n') + 'and the picture ' + size + '.',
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
