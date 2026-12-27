import { actAt, sectorAt, two } from '../campaign.js';
import { h, icon, key, line, setText } from './dom.js';
import { route } from './route.js';
import { slider, sound } from './inputs.js';
import { kit } from './stores.js';

const LONG = 60, ASK = 4000, TWICE = 250;

export class PauseBoard {
  constructor(shell) {
    this.shell = shell;
    this.sector = h('p.label');
    this.name = h('p.label');
    this.act = h('p.label.act');
    this.advice = h('p.text.lines');
    this.route = route();
    this.kit = kit();
    this.resume = key('resumeButton', 'Resume', () => shell.resume());
    this.restart = key('retryPauseButton', 'Restart sortie', () => this.confirm(this.restart, 'restart', () => shell.launch({ drill: shell.drill })));
    this.change = key('changeShipPauseButton', 'Change aircraft', () => this.confirm(this.change, 'leave', () => shell.hangar()));
    for (const node of [this.restart, this.change]) node.addEventListener('blur', () => this.settle());
    this.root = h(
      'section',
      { id: 'pauseScreen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused', hidden: true },
      h(
        'div.pause-board',
        {},
        h(
          'div.paper',
          {},
          icon('clip'),
          icon('stamp-paused'),
          h('div.where', {}, this.sector, this.name),
          h(
            'nav',
            {},
            h('i.cursor', { 'aria-hidden': 'true' }),
            this.resume,
            this.restart,
            this.change,
            key('pauseOptionsButton', 'Options', () => shell.open('options')),
            key('pauseManualButton', 'Manual', () => shell.open('manual')),
          ),
          h(
            'div.desk',
            {},
            line('pencil'),
            slider(shell, 'pause-music', 'music', 'Music'),
            slider(shell, 'pause-effects', 'effects', 'Effects'),
            sound(shell, 'pause-sound'),
            line('double'),
            h('div.route-head', {}, h('p.label', { text: 'Route' }), this.act),
            this.route.root,
            this.advice,
            this.kit.row,
          ),
        ),
      ),
      this.kit.list,
    );
  }

  confirm(node, verb, act) {
    const { game, drill, layout } = this.shell, now = performance.now();
    if (drill || game.time < LONG || (this.asked === node && now - this.since > TWICE)) return act();
    if (this.asked === node) return;
    this.settle();
    this.asked = node;
    this.since = now;
    this.lapse = setTimeout(() => this.settle(), ASK);
    setText(node.firstChild, (layout.box.coarse ? 'Tap' : 'Press') + ' again to ' + verb);
  }

  settle() {
    clearTimeout(this.lapse);
    this.asked = null;
    setText(this.restart.firstChild, this.shell.drill ? 'Restart drill' : 'Restart sortie');
    setText(this.change.firstChild, 'Change aircraft');
  }

  enter() {
    const { game, drill } = this.shell, sector = sectorAt(game.stage);
    setText(this.sector, drill ? 'Drill' : 'Sector ' + two(game.stage));
    setText(this.name, drill ? sector.flagship : sector.name);
    setText(this.act, actAt(game.stage).name);
    this.settle();
    setText(this.advice, game.boss ? sector.advice : sector.line + ' Flagship: ' + sector.flagship + '.');
    this.kit.set(game.player);
    this.route.set(drill ? 0 : game.stage - 1, game.stage);
  }

  home() {
    return this.resume;
  }
  back() {
    this.shell.resume();
  }
  start() {
    this.shell.resume();
  }
}
