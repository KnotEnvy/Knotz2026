import { backdrop } from '../gfx/backdrop.js';
import { ending, LIGHT } from '../gfx/ending.js';
import { actAt, comma, sectorAt } from '../campaign.js';
import { commendations } from '../commendations.js';
import { drillClearTier, flightAdvice, flightTime, nextGrade } from '../progress.js';
import { SHIPS } from '../ships.js';
import { h, icon, key, line, restart, setText } from './dom.js';
import { route } from './route.js';

const AIRCRAFT = { kestrel: 'hero_kestrel', manta: 'slot_manta', wraith: 'slot_wraith' };
const DRILL = {
  flawless: ['Clean flight', 'No-hit clear'],
  controlled: ['Pattern learned', 'All lives kept'],
  survived: ['Flagship down', 'Clear secured'],
  null: ['One more approach', 'Flagship standing'],
};
const ROWS = [
  ['Score', 'endScore'], ['Shot down', 'endDowned'], ['Grazes', 'endGrazes'], ['Rolls', 'endRolls'], ['Lives kept', 'endLives'], ['Hits taken', 'endHits'],
  ['Accuracy', 'endAccuracy'], ['Flight time', 'endFlightTime'],
];
const WORDS = 2.8, RESULTS = 7, NIGHT = RESULTS + 10, BACK = NIGHT + LIGHT + 8, GRACE = 1200, ASK = 2.5, SHUT = 400;

export class FlightRecord {
  constructor(shell) {
    this.shell = shell;
    this.alive = true;
    this.heading = h('h2.display', { id: 'endHeading' });
    this.line = h('p.text', { id: 'endNarrative' });
    this.who = h('p.label', { id: 'endEyebrow' });
    this.stamp = h('i.art');
    this.grade = h('i.art');
    this.lockup = h('div', { id: 'gradeLockup', role: 'img' }, this.grade, h('span.label', { text: 'Grade' }));
    this.next = h('p.text', { id: 'gradeNext' });
    this.values = Object.fromEntries(ROWS.map(([, id]) => [id, h('dd.num', { id })]));
    this.best = h('p.text', { id: 'personalRecord' });
    this.medals = h('ul', { 'aria-label': 'Commendations' });
    this.route = route();
    this.advice = h('p.text.lines', { id: 'flightAdvice' });
    const open = act => () => performance.now() >= this.shut && act();
    this.again = key('retryButton', 'Fly again', open(() => shell.launch({ drill: shell.drill })));
    this.coda = h('p.coda.label', { id: 'endCoda' });
    this.landing = h(
      'div.landing',
      {},
      h('p.label', { text: 'Operation Long Meridian' }),
      h('h2.display', { text: 'Every storm has a shore' }),
      h('p.text', { text: 'Six sectors charted. The meridian is open.' }),
    );
    this.skip = h('p.skip.text', { role: 'status' });
    this.root = h(
      'section',
      { id: 'endScreen', 'aria-label': 'Flight record', hidden: true },
      this.landing,
      this.skip,
      h('header', {}, this.heading, this.line),
      h(
        'div.record.paper',
        {},
        h('h3.label', { text: 'Flight record' }),
        this.who,
        line('double'),
        this.stamp,
        this.lockup,
        this.next,
        h(
          'dl',
          {},
          ROWS.map(([label, id]) => h('div', {}, h('dt.label', { text: label }), this.values[id])),
        ),
        this.best,
        line('pencil'),
        h('h3.label.medals', { text: 'Commendations' }),
        this.medals,
        this.advice,
        line('pencil'),
        h('div.track-made', {}, h('h3.label', { text: 'Route' }), this.route.root),
      ),
      h(
        'div.actions',
        {},
        this.again,
        key('changeShipButton', 'Hangar', open(() => shell.hangar())),
      ),
      this.coda,
    );
    this.stamp.addEventListener('animationend', () => this.struck(this.stamp));
    this.lockup.addEventListener('animationend', () => this.struck(this.grade));
    addEventListener('pointerdown', () => {
      if (shell.screen === 'end') this.press();
    });
  }

  show({ summary: s, best }) {
    const won = s.outcome === 'victory', drill = s.practiceStage, sector = sectorAt(s.stage), ship = SHIPS[s.shipId],
      record = this.shell.career.ships[s.shipId], tier = drill ? DRILL[drillClearTier(s)] : null;
    this.won = won;
    this.ship = s.shipId;
    this.scene = won && !drill ? 'ending' : 'title';
    this.root.dataset.outcome = won ? 'victory' : 'defeat';
    setText(this.heading, drill ? tier[0] : won ? 'Every storm has a shore' : 'Sortie lost');
    setText(
      this.line,
      drill
        ? sector.flagship + ' drill. ' + tier[1] + '.'
        : won
          ? 'Six sectors charted. The meridian is open.'
          : 'Down over ' + sector.name + '. The page stays open.',
    );
    setText(this.who, ship.name + (drill ? '   Unranked' : '   ' + actAt(s.stage).name));
    this.stamp.className = 'art stamp-' + (best?.newBest ? 'new-record' : won ? 'cleared' : 'lost');
    this.lockup.hidden = !!drill;
    this.lockup.setAttribute('aria-label', 'Grade ' + s.grade);
    this.grade.className = 'art grade-' + s.grade.toLowerCase();
    const values = {
      endScore: comma(s.score),
      endDowned: comma(s.downed) + '/' + comma(s.entered),
      endGrazes: comma(s.grazes),
      endRolls: comma(s.rolls),
      endLives: Math.max(0, s.livesRemaining),
      endHits: s.hitsTaken,
      endAccuracy: Math.round(Math.min(1, s.accuracy) * 100) + '%',
      endFlightTime: flightTime(s.time),
    };
    for (const [id, value] of Object.entries(values)) setText(this.values[id], value);
    const drilled = this.shell.drills[s.shipId + '-' + drill];
    setText(
      this.best,
      drill
        ? drilled
          ? 'Unranked. Best ' + flightTime(drilled.bestTime) + ', fewest hits ' + drilled.fewestHits
          : 'Unranked drill'
        : best?.newBest
          ? 'New ' + ship.name + ' best, ' + (best.previous.bestScore ? comma(s.score - best.previous.bestScore) + ' above the last' : 'the first on record')
          : ship.name + ' best ' + comma(record.bestScore),
    );
    const list = commendations(s);
    this.medals.replaceChildren(
      ...list.map(({ tone, name, note }) => h('li', {}, icon('ribbon-' + tone), h('b.label', { text: name }), h('span.text', { text: note }))),
    );
    this.medals.hidden = this.medals.previousSibling.hidden = !list.length;
    setText(this.advice, flightAdvice(s));
    (won ? this.medals : this.best).after(this.advice);
    const goal = nextGrade(s);
    setText(this.next, goal ? goal.next + ' needs\n' + goal.need : '');
    this.route.root.parentNode.hidden = !!drill;
    this.route.set(s.bossesDefeated, won ? 0 : s.stage);
    setText(this.again.firstChild, drill ? 'Retry drill' : 'Fly again');
    setText(this.coda, won && !drill ? 'Beyond the meridian, the signal carries.' : '');
  }

  stock() {
    return [[this.scene], ['play', 'route', 'sector' + (this.shell.drill || 1)], []];
  }
  get landed() {
    return this.scene !== 'ending' || this.clock >= RESULTS;
  }
  get pace() {
    return this.scene === 'ending' ? 0 : 60;
  }

  enter() {
    this.clock = 0;
    this.seen = performance.now() / 1000;
    this.asked = -9;
    this.shut = 0;
    this.kept = false;
    this.root.scrollTop = 0;
    this.phase('');
    if (this.landed) this.file();
    else this.turn();
  }

  file() {
    this.armed = performance.now() + 700;
    if (!this.shell.settings.reducedEffects) restart(this.root, 'filed');
    else this.struck(this.stamp);
  }

  struck(mark) {
    this.shell.audio.stamped?.(mark.className.match(/(?:stamp|grade)-\S+/)[0].replace('stamp-', ''));
  }

  phase(name) {
    if (this.root.dataset.phase === name) return false;
    this.root.dataset.phase = name;
    return true;
  }

  get away() {
    return this.scene === 'ending' && !this.kept && this.clock >= NIGHT && this.clock < BACK;
  }

  recall() {
    if (!this.away) return false;
    this.kept = true;
    this.shut = performance.now() + SHUT;
    this.turn();
    return true;
  }

  turn() {
    const { clock } = this, lit = clock >= NIGHT + LIGHT,
      name = clock < WORDS ? 'day' : clock < RESULTS ? 'words' : clock < NIGHT ? 'results' : this.away ? (lit ? 'signal' : 'night') : lit ? 'after' : 'kept';
    setText(this.skip, clock < RESULTS && clock - this.asked < ASK ? (this.shell.layout.box.coarse ? 'Tap' : 'Press') + ' again to skip' : '');
    if ((name === 'after' || name === 'kept') && !this.root.contains(document.activeElement)) this.shell.focus(this.again);
    if (!this.phase(name)) return;
    if (name === 'day') this.armed = performance.now() + GRACE;
    if (name === 'results') {
      this.file();
      this.shell.focus(this.again);
    }
    if (name === 'night') this.root.classList.remove('filed');
  }

  press() {
    if (this.recall() || this.landed || performance.now() < this.armed) return;
    if (this.clock - this.asked < ASK) {
      this.clock = RESULTS;
      this.shell.sweep();
    } else this.asked = this.clock;
    this.turn();
  }

  accept() {
    if (this.landed) return false;
    this.press();
    return true;
  }

  home() {
    return this.landed && !this.away ? this.again : null;
  }
  back() {
    if (!this.landed) this.press();
    else if (performance.now() >= this.armed) this.shell.hangar();
  }
  paint(layer, w, high, time) {
    const { settings, layout } = this.shell, { wide, low } = layout.box, still = settings.reducedEffects;
    if (this.scene === 'ending') {
      this.clock += Math.max(0, Math.min(0.25, time - this.seen));
      this.seen = time;
      this.turn();
      ending(layer, w, high, this.clock, this.clock - NIGHT, { still });
      return;
    }
    const lone = { [AIRCRAFT[this.ship]]: low ? [(w * 0.78) | 0, high - 122] : wide ? [Math.min((w * 0.36) | 0, w - 480), (high >> 1) + 95] : [(w >> 1) + 5, high - 175] };
    backdrop(layer, w, high, { time, still, strike: !this.won, away: this.won && (wide || low || high >= 560), lone });
  }
}
