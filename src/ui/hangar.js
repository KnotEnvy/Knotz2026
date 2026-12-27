import { chartTable } from '../gfx/kit.js';
import { farthest, flightTime } from '../progress.js';
import { comma, plural, SECTORS, STAGES, two } from '../campaign.js';
import { SHIPS, SHIP_IDS } from '../ships.js';
import { route } from './route.js';
import { h, hints, icon, key, line, restart, setText } from './dom.js';

const METERS = ['speed', 'fire', 'hull'], ARMS = ['guns', 'signature', 'special'];

export class Hangar {
  constructor(shell) {
    this.shell = shell;
    this.cards = SHIP_IDS.map(id => this.card(id));
    this.badges = STAGES.map(n => this.badge(n));
    this.name = h('h3.display', { id: 'shipName' });
    this.role = h('p.label.role');
    this.number = h('p.label.number');
    this.text = h('p.text.lines');
    this.portraits = ['wide', 'phone'].map(cut => h('i', { 'aria-hidden': 'true', 'data-cut': cut }));
    this.pips = Object.fromEntries(METERS.map(name => [name, Array.from({ length: 5 }, () => icon('pip-empty'))]));
    this.meters = METERS.map(name => h('div', { role: 'img' }, h('span.label', { text: name }), this.pips[name]));
    this.arms = ARMS.map(name => h('figure', { 'data-arm': name }, icon('arms-kestrel-' + name), h('b.label', { text: name }), h('span.text')));
    this.sorties = h('p.label');
    this.route = route();
    this.farthest = h('p.text');
    this.drilled = h('p.text');
    this.best = h('p.text', { id: 'shipRecord' });
    this.note = h('p.text', { id: 'drillNote', role: 'status' });
    this.go = key('launchButton', 'Launch', () => this.launch(0));
    const cycle = (label, sign, step) =>
      h(
        'button.key.turn',
        { type: 'button', 'aria-label': label, onclick: () => this.choose(SHIP_IDS[(SHIP_IDS.indexOf(shell.ship) + step + 3) % 3]) },
        h('span.text', { text: sign }),
      );
    this.plate = h(
      'div.plate.chart',
      {},
      this.number,
      this.role,
      this.name,
      h('div.roundel', {}, this.portraits),
      line('pencil'),
      h('div.ratings', {}, this.meters),
      this.text,
      h('div.arms', {}, this.arms),
    );
    this.root = h(
      'section',
      { id: 'hangarScreen', 'aria-label': 'Hangar', hidden: true },
      h(
        'div.page',
        {},
        icon('logo-dark'),
        h('header', {}, h('h2.display', { text: 'Flight line' }), h('p.text', { text: 'Pick the one that suits the storm.' })),
        h(
          'div.selector',
          {},
          cycle('Previous aircraft', '◀', -1),
          h('div.cards', { role: 'radiogroup', 'aria-label': 'Aircraft' }, this.cards),
          cycle('Next aircraft', '▶', 1),
        ),
        h('div.logbook.paper', {}, h('h3.label', { text: 'Logbook' }), this.sorties, line('double'), this.route.root, this.farthest, this.drilled),
        this.plate,
        h('div.best.tag', {}, this.best),
        h('div.drills', {}, h('h3.label', { text: 'Flagship drills' }), this.note, h('div.range', {}, this.badges)),
        h(
          'div.deck',
          {},
          this.go,
          key('hangarBackButton', 'Back', () => this.back()),
          key('hangarOptionsButton', 'Options', () => shell.open('options')),
        ),
        hints([['^ v', 'dpad', 'aircraft'], ['ENTER', 'a', 'launch'], ['ESC', 'b', 'back']]),
      ),
    );
    this.show();
  }

  card(id) {
    const ship = SHIPS[id];
    return h(
      'button.card.paper',
      { type: 'button', role: 'radio', 'data-ship': id, 'aria-label': ship.name + ', ' + ship.role.toLowerCase(), onclick: () => this.choose(id) },
      h('i.cursor', { 'aria-hidden': 'true' }),
      icon('badge-' + id),
      h('b.display', { text: ship.name }),
      h('span.label', { text: ship.role }),
      h('span.text', { text: 'Special: ' + ship.special[0] + ship.special.slice(1).toLowerCase() }),
    );
  }

  badge(n) {
    const tell = () => this.describe(n);
    return h(
      'button.badge',
      {
        type: 'button',
        'data-drill': n,
        onclick: () => this.launch(n),
        onfocus: tell,
        onblur: () => this.describe(0),
        onpointerenter: tell,
        onpointerleave: () => this.describe(0),
      },
      h('i.art', { 'aria-hidden': 'true' }),
      h('span.label'),
      h('span.text'),
    );
  }

  describe(n) {
    const { career, drills, ship } = this.shell, met = n <= career.bossSeen, record = drills[ship + '-' + n];
    this.aim = met ? n : 0;
    setText(
      this.note,
      !n
        ? 'Practise against one you have met.'
        : !met
          ? 'Not met yet. She waits at the end of sector ' + n + '.'
          : record
            ? 'Best ' + flightTime(record.bestTime) + ', ' + plural(record.fewestHits, 'hit') + '.'
            : 'Unranked. Arrival loadout.',
    );
  }

  stock() {
    return [[], ['title', 'route', 'play', 'sector' + (this.aim || 1)], []];
  }
  enter() {
    this.show();
  }
  home() {
    return this.cards[SHIP_IDS.indexOf(this.shell.ship)];
  }
  back() {
    this.shell.audio.ui('back');
    this.shell.turn('title');
  }
  start() {
    this.launch(0);
  }
  accept(active, code) {
    if (active?.getAttribute('role') !== 'radio') return false;
    this.launch(0, code === 'Space');
    return true;
  }

  launch(drill, firing = false) {
    this.shell.launch({ drill, firing, card: true });
  }

  choose(id) {
    if (id !== this.shell.ship) this.shell.audio.ui('select');
    this.shell.ship = id;
    this.show();
    restart(this.plate, 'dealt');
  }

  show() {
    const { career, drills, ship: id } = this.shell, ship = SHIPS[id], record = career.ships[id], at = SHIP_IDS.indexOf(id);
    this.cards.forEach((card, k) => {
      card.setAttribute('aria-checked', k === at);
      card.tabIndex = k === at ? 0 : -1;
    });
    setText(this.number, 'Plate ' + two(at + 1));
    setText(this.role, ship.role);
    setText(this.name, ship.name);
    setText(this.text, ship.text);
    this.arms.forEach((arm, k) => {
      const [face, label, use] = arm.children;
      face.className = 'art arms-' + id + '-' + ARMS[k];
      if (k === 2) setText(label, ship.special);
      setText(use, ship.arms[k]);
    });
    for (const portrait of this.portraits) portrait.className = `plate-${id}-${portrait.dataset.cut}`;
    METERS.forEach((name, i) => {
      this.meters[i].setAttribute('aria-label', name + ' ' + ship[name] + ' of 5');
      this.pips[name].forEach((pip, k) => {
        pip.className = 'art pip-' + (k < ship[name] ? 'full' : 'empty');
      });
    });
    const flown = SHIP_IDS.reduce((sum, name) => sum + career.ships[name].sorties, 0), cleared = Math.max(...SHIP_IDS.map(name => career.ships[name].bestClears));
    const done = STAGES.filter(n => SHIP_IDS.some(name => drills[name + '-' + n])).length;
    setText(this.sorties, plural(flown, 'sortie', 'sorties'));
    this.route.set(cleared, Math.min(STAGES.length, cleared + 1));
    setText(this.farthest, cleared === STAGES.length ? 'Every sector cleared.' : 'Next to clear: ' + SECTORS[cleared + 1].name);
    setText(this.drilled, 'Flagships beaten in drills: ' + done + ' of ' + STAGES.length);
    this.best.replaceChildren(
      ...(record.sorties
        ? [
            h('span', { text: 'Best ' + comma(record.bestScore) }),
            h('em', { text: record.bestClears ? plural(record.bestClears, 'sector') + ' cleared' : plural(record.sorties, 'sortie', 'sorties') }),
          ]
        : [h('span', { text: 'No sorties flown yet.' })]),
    );
    const known = farthest(career);
    STAGES.forEach(n => {
      const badge = this.badges[n - 1], met = n <= career.bossSeen, best = drills[id + '-' + n],
        [face, label, note] = badge.children;
      badge.disabled = !met;
      face.className = 'art badge-' + SECTORS[n].badge + (met ? '-met' : '-locked');
      setText(label, n <= known ? SECTORS[n].flagship : 'Sector ' + two(n));
      setText(note, !met ? (n <= known ? 'Sector ' + n + ', not met yet' : '') : best ? 'Best ' + flightTime(best.bestTime) : 'Sector ' + n + ', not drilled yet');
      badge.setAttribute(
        'aria-label',
        met
          ? SECTORS[n].flagship + ' drill' + (best ? ', best ' + flightTime(best.bestTime) + ', ' + plural(best.fewestHits, 'hit') : '')
          : (n <= known ? SECTORS[n].flagship : 'Flagship ' + n) + ', not met',
      );
    });
    this.describe(0);
  }

  paint(layer, w, high) {
    chartTable(layer, w, high);
  }
}
