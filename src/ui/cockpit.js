import { SHIPS } from '../ships.js';
import { over } from '../gfx/hud.js';
import { h, icon, key, setText } from './dom.js';

export class Cockpit {
  constructor(shell) {
    this.shell = shell;
    const { controls } = shell,
      touch = (id, action, label, art) => {
        const node = h('button.touch', { id, type: 'button', tabindex: '-1' }, art && icon('icon-' + art), h('span.label', { text: label }));
        if (action) controls.button(node, action);
        else node.addEventListener('click', () => shell.pause());
        return node;
      };
    this.roll = touch('touchRoll', 'roll', 'Roll', 'roll');
    this.special = touch('touchBomb', 'bomb', 'Nova', 'nova');
    this.signal = h('p.unseen', { id: 'flightSignal', role: 'status' });
    this.keys = h(
      'div.touch-controls',
      {},
      h('div.triggers', {}, this.roll, touch('touchFocus', 'focus', 'Focus', 'focus'), this.special),
      touch('touchPause', '', 'Pause', 'pause'),
    );
    this.root = h(
      'section',
      { id: 'playScreen', 'aria-label': 'Sortie', hidden: true },
      this.keys,
      key('pauseButton', 'Pause', () => shell.pause(), { tabindex: '-1' }),
      this.signal,
    );
  }

  home() {
    return this.shell.renderer.canvas;
  }
  back() {
    this.shell.pause();
  }

  update() {
    const { flight, game } = this.shell, page = flight.onPage;
    if (this.page !== page) {
      this.page = page;
      this.root.toggleAttribute('data-page', page);
    }
    this.root.toggleAttribute('data-over', over(game));
    const p = game.player, { special } = SHIPS[p.shipId];
    this.roll.toggleAttribute('data-lit', p.wake >= 0.5 && !(p.rollCooldown > 0));
    this.roll.toggleAttribute('data-spent', p.rollCooldown > 0);
    this.special.toggleAttribute('data-spent', !p.bombs);
    if (this.named !== special) {
      this.named = special;
      setText(this.special.lastChild, special);
      this.special.firstChild.className = 'art icon-' + special.toLowerCase();
    }
    setText(this.signal, page ? '' : flight.readout.signal);
  }
}
