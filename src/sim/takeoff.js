import { GROUND, SCROLL_RATE } from './constants.js';

export const DECK = { ready: 0.9, run: 1.3, clear: 1.8, x: 270, start: 428, spot: 624, away: 560, long: 712 };
const LENGTH = DECK.ready + DECK.run + DECK.clear;
const SLIDE = 250, WATER = 56;
const PARTING = (2 * SLIDE) / DECK.run, ASTERN = GROUND - WATER;
const KEYS = ['left', 'right', 'up', 'down', 'fire', 'focus', 'bomb', 'roll', 'pointerActive', 'tap'];
const leaning = input => Math.hypot(Number(input.moveX) || 0, Number(input.moveY) || 0) > 0.3;

function slid(age) {
  const run = Math.min(1, Math.max(0, (age - DECK.ready) / DECK.run)), t = Math.min(DECK.clear, Math.max(0, age - DECK.ready - DECK.run)),
    u = t / DECK.clear;
  return SLIDE * run * run + ASTERN * t + (PARTING - ASTERN) * DECK.clear * (u - (2 * u ** 3) / 3 + u ** 5 / 5);
}
const SAILED = WATER * LENGTH + slid(LENGTH);

export const takeoff = {
  takeOff() {
    if (this.mode !== 'playing' || this.practiceStage || this.stage > 1 || this.stageTime > 0) return;
    this.stageTime = -LENGTH;
    this.deck = { state: 'ready', x: DECK.x, y: DECK.start, waiting: true, told: false };
    this._sail();
  },
  _onDeck() {
    return !!this.deck && this.deck.state !== 'away';
  },
  _watchDeck(input, last) {
    const d = this.deck, fresh = KEYS.some(key => input[key] && !last[key]) || (leaning(input) && !leaning(last));
    if (fresh && !d.waiting) this._leaveDeck(-DECK.clear);
    d.waiting = false;
  },
  _leaveDeck(at) {
    const p = this.player;
    this.stageTime = at;
    this.deck.state = 'away';
    this._sail();
    Object.assign(p, { x: DECK.x, y: DECK.away });
    this._event('deckAway', p.x, p.y);
  },
  _sail() {
    const d = this.deck, age = this.stageTime + LENGTH, to = SCROLL_RATE(this.stage) / GROUND;
    if (age < LENGTH) this.scroll = (WATER * age + slid(age) - SAILED) * to;
    d.y = DECK.start + this.scroll / to + SAILED - WATER * age;
    if (d.y - DECK.long / 2 > this.height + 40) this.deck = null;
  },
  _rideDeck(h) {
    const d = this.deck, p = this.player, age = this.stageTime + LENGTH, was = p.y;
    if (!d.told) {
      d.told = true;
      this._event('deckReady', DECK.x, DECK.spot);
    }
    if (d.state === 'ready' && age >= DECK.ready) {
      d.state = 'run';
      this._event('deckRun', p.x, p.y);
    }
    if (age >= DECK.ready + DECK.run) return this._leaveDeck(this.stageTime);
    const run = Math.max(0, (age - DECK.ready) / DECK.run);
    p.x = DECK.x;
    p.y = DECK.spot + (DECK.away - DECK.spot) * run * run;
    p.vx = 0;
    p.vy = (p.y - was) / h;
    p.bank = 0;
    p.focus = false;
  },
};
