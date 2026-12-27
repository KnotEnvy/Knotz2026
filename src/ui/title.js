import { backdrop } from '../gfx/backdrop.js';
import { h, hints } from './dom.js';

export class Title {
  constructor(shell) {
    this.shell = shell;
    this.alive = true;
    const entry = (id, label, press, main) =>
      h(
        'button.entry',
        { id, type: 'button', onclick: press, 'data-main': main },
        h('i.cursor', { 'aria-hidden': 'true' }),
        h('span', { text: label }),
      );
    this.begin = entry('enterHangarButton', 'Start sortie', () => shell.hangar('confirm'), true);
    this.root = h(
      'section',
      { id: 'titleScreen', 'aria-label': 'Title' },
      h('h1.wordmark', {}, h('span.unseen', { text: 'Storm Atlas' })),
      h('p.motto.label', { text: 'Every storm has a shore' }),
      h(
        'nav.menu',
        {},
        this.begin,
        entry('optionsButton', 'Options', () => shell.open('options')),
        entry('helpButton', 'Manual', () => shell.open('manual')),
      ),
      hints([['ENTER', 'a', 'start'], ['^ v', 'dpad', 'choose']]),
      h('p.act.label', {}, h('b', { text: 'Act I' }), 'Operation Long Meridian'),
    );
  }

  stock() {
    return [['title'], [], ['play', 'route', 'sector1']];
  }
  home() {
    return this.begin;
  }
  back() {}
  paint(layer, w, high, time) {
    backdrop(layer, w, high, { time, still: this.shell.settings.reducedEffects, away: !this.shell.sheet });
  }
}
