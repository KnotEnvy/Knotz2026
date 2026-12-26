import { backdrop } from '../gfx/backdrop.js';
import { actAt, comma, sectorAt } from '../campaign.js';
import { commendations } from '../commendations.js';
import { drillClearTier, flightAdvice, flightTime } from '../progress.js';
import { SHIPS } from '../ships.js';
import { h, icon, key, line, restart, setText } from './dom.js';
import { route } from './route.js';

const AIRCRAFT = { kestrel: 'hero_kestrel', manta: 'slot_manta', wraith: 'slot_wraith' };
const DRILL = { flawless: ['Clean flight', 'No-hit clear'], controlled: ['Pattern learned', 'All lives kept'], survived: ['Flagship down', 'Clear secured'], null: ['One more approach', 'Flagship standing'] };
const ROWS = [['Score', 'endScore'], ['Grazes', 'endGrazes'], ['Rolls', 'endRolls'], ['Lives kept', 'endLives'], ['Hits taken', 'endHits'], ['Accuracy', 'endAccuracy'], ['Flight time', 'endFlightTime']];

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
    this.values = Object.fromEntries(ROWS.map(([, id]) => [id, h('dd.num', { id })]));
    this.best = h('p.label', { id: 'personalRecord' });
    this.medals = h('ul', { 'aria-label': 'Commendations' });
    this.route = route();
    this.advice = h('p.text.lines', { id: 'flightAdvice' });
    this.again = key('retryButton', 'Fly again', () => shell.launch({ drill: shell.drill }));
    this.coda = h('p.coda.label', { id: 'endCoda' });
    this.root = h('section', { id: 'endScreen', 'aria-label': 'Flight record', hidden: true },
      h('header', {}, this.heading, this.line),
      h('div.record.paper', {}, h('h3.label', { text: 'Flight record' }), this.who, line('double'), this.stamp, this.lockup,
        h('dl', {}, ROWS.map(([label, id]) => h('div', {}, h('dt.label', { text: label }), this.values[id]))), this.best, line('pencil'),
        h('h3.label.medals', { text: 'Commendations' }), this.medals, this.advice, line('pencil'), h('div.track-made', {}, h('h3.label', { text: 'Route' }), this.route.root)),
      h('div.actions', {}, this.again, key('changeShipButton', 'Hangar', () => shell.hangar())), this.coda);
  }

  show({ summary: s, best }) {
    const won = s.outcome === 'victory', drill = s.practiceStage, sector = sectorAt(s.stage), ship = SHIPS[s.shipId], record = this.shell.career.ships[s.shipId], tier = drill ? DRILL[drillClearTier(s)] : null;
    this.won = won;
    this.ship = s.shipId;
    this.root.dataset.outcome = won ? 'victory' : 'defeat';
    setText(this.heading, drill ? tier[0] : won ? 'The storm breaks' : 'Sortie lost');
    setText(this.line, drill ? sector.flagship + ' drill. ' + tier[1] + '.' : won ? 'Six sectors charted. The meridian is open.' : 'Down over ' + sector.name + '. The page stays open.');
    setText(this.who, ship.name + (drill ? '   Unranked' : '   ' + actAt(s.stage).name));
    this.stamp.className = 'art stamp-' + (best?.newBest ? 'new-record' : won ? 'cleared' : 'lost');
    this.lockup.hidden = !!drill;
    this.lockup.setAttribute('aria-label', 'Grade ' + s.grade);
    this.grade.className = 'art grade-' + s.grade.toLowerCase();
    const values = { endScore: comma(s.score), endGrazes: comma(s.grazes), endRolls: s.rolls, endLives: Math.max(0, s.livesRemaining), endHits: s.hitsTaken, endAccuracy: Math.round(Math.min(1, s.accuracy) * 100) + '%', endFlightTime: flightTime(s.time) };
    for (const [id, value] of Object.entries(values)) setText(this.values[id], value);
    const drilled = this.shell.drills[s.shipId + '-' + drill];
    setText(this.best, drill ? drilled ? 'Unranked. Best ' + flightTime(drilled.bestTime) + ', fewest hits ' + drilled.fewestHits : 'Unranked drill' :
      best?.newBest ? 'New ' + ship.name + ' best, up ' + comma(s.score - best.previous.bestScore) : ship.name + ' best ' + comma(record.bestScore));
    const list = commendations(s);
    this.medals.replaceChildren(...list.map(({ tone, name, note }) => h('li', {}, icon('ribbon-' + tone), h('b.label', { text: name }), h('span.text', { text: note }))));
    this.medals.hidden = this.medals.previousSibling.hidden = !list.length;
    setText(this.advice, flightAdvice(s));
    this.route.root.parentNode.hidden = !!drill;
    this.route.set(s.bossesDefeated, won ? 0 : s.stage);
    setText(this.again.firstChild, drill ? 'Retry drill' : 'Fly again');
    setText(this.coda, won && !drill ? 'Beyond the meridian, the signal carries.' : '');
  }

  enter() {
    this.armed = performance.now() + 700;
    this.root.scrollTop = 0;
    if (!this.shell.settings.reducedEffects) restart(this.root, 'filed');
  }

  home() { return this.again; }
  back() { if (performance.now() >= this.armed) this.shell.hangar(); }
  paint(layer, w, high, time) {
    const { settings, layout } = this.shell, { wide } = layout.box;
    const lone = { [AIRCRAFT[this.ship]]: wide ? [Math.min(w * .36 | 0, w - 480), (high >> 1) + 95] : [(w >> 1) + 5, high - 175] };
    backdrop(layer, w, high, { time, still: settings.reducedEffects, strike: !this.won, away: this.won && (wide || high >= 560), lone });
  }
}
