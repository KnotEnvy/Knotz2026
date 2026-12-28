import { farthest, markArrival, readDrillRecords, markEncounter, recordDrill, recordFlight, saveProgress } from './progress.js';
import { ACT_TWO_STAGE, STAGES } from './campaign.js';
import { actBreak } from './timeline.js';
import { ACT_PAGE, actPage, CARD_TIME, sectorCard, waitPage } from './gfx/transitions.js';
import { fieldArt } from './gfx/renderer.js';
import { Readout } from './readout.js';

const OUTRO = { victory: 0, gameover: 2 }, PATIENCE = 0.4;
const SLIP_READ = 1.2, LESSON = [6, 20];

export class Flight {
  constructor(shell) {
    this.shell = shell;
    this.readout = new Readout();
    this.card = this.outro = null;
  }

  launch({ ship, drill = 0, firing = false, card = false }) {
    const { game, renderer, controls, career } = this.shell;
    controls.clear();
    renderer.reset();
    this.readout.reset();
    this.drill = Math.max(0, Math.min(career.bossSeen, drill));
    this.outro = this.result = null;
    if (game.mode !== 'title') game.reset();
    game.selectShip(ship);
    if (this.drill) game.startDrill(this.drill);
    else {
      game.update(0, {});
      game.update(0, { start: true });
    }
    this.lesson =
      !this.drill && career.ships[ship] && !Object.values(career.ships).some(record => record.sorties) ? { age: 0, tried: new Set() } : null;
    this.leafed = 9;
    this.sortie = Object.values(career.ships).reduce((sum, record) => sum + record.sorties, 0);
    this.readout.update(game, 0);
    this.card = card && !this.drill ? { stage: game.stage, age: 0 } : null;
    if (!this.card) game.takeOff();
    if (firing) controls.hold('Space');
  }

  stock(paused) {
    const { game } = this.shell, stage = this.card?.stage ?? game.stage, sector = 'sector' + stage, soon = [], later = [],
      last = stage === STAGES.length || game.practiceStage;
    if (this.card) return [['route'], ['play', sector], later];
    if (this.paged && !paused && !last) return [['act'], ['play', 'route'], ['sector' + (stage + 1)]];
    if (!last) {
      later.push('sector' + (stage + 1));
      (game._transition > 0 ? soon : later).push('route', ...(stage + 1 === ACT_TWO_STAGE ? ['act'] : []));
    } else (game.boss || game._transition > 0 || this.outro ? soon : later).push(game.practiceStage ? 'title' : 'ending');
    if (paused || game.mode === 'gameover') soon.push('title');
    return [['play', sector], soon, later];
  }

  get model() {
    const { readout } = this, { field: box } = this.shell.layout;
    return Object.assign(readout, {
      wide: box.wide,
      small: box.small,
      thumb: Math.max(50, box.thumb),
      touch: box.coarse,
      pad: this.shell.hand === 'pad',
      sill: box.sill,
      deck: box.deck,
      head: box.head,
      lesson: !!this.lesson,
      known: this.known,
      sortie: this.sortie,
      leafed: this.shell.settings.reducedEffects ? 9 : this.leafed,
    });
  }

  get known() {
    return Math.max(this.shell.game.stage, farthest(this.shell.career));
  }

  setPaused(paused) {
    const { game } = this.shell;
    if ((game.mode === 'paused') === paused) return;
    game.update(0, {});
    game.update(0, { pause: true });
    game.update(0, {});
  }

  still(tone = '') {
    const { game, renderer } = this.shell;
    const drawn = renderer.draw(game, 0, Object.assign(this.model, { tone }));
    this.readout.tone = '';
    return drawn;
  }

  frame(dt, elapsed) {
    const { game, controls, audio } = this.shell, tapped = controls.tapped();
    if (this.card) this.showCard(elapsed, tapped);
    else if (!this.shell.renderer.ready(fieldArt(game.stage))) this.hold(elapsed);
    else if (this.outro) this.close(dt, elapsed, tapped);
    else this.fly(dt, tapped);
    audio.update(game, dt);
    if (this.finished) {
      game.events = [];
      this.finished = false;
    }
  }

  hold(elapsed) {
    this.held = (this.held || 0) + elapsed;
    if (this.held < PATIENCE) return;
    this.held = 0;
    this.card = { stage: this.shell.game.stage, age: 0 };
  }

  showCard(elapsed, tapped) {
    const { card, shell } = this, { renderer, settings } = shell;
    if (!renderer.ready(['base', 'route'])) {
      card.held = (card.held || 0) + elapsed;
      if (card.held > PATIENCE) renderer.page(waitPage);
      return;
    }
    const ready = renderer.atlas.has(fieldArt(card.stage));
    card.age += elapsed;
    const step = Math.floor(card.age * 20);
    if (step !== card.step)
      renderer.page((layer, w, h) =>
        sectorCard(layer, w, h, card.stage, card.age, {
          still: settings.reducedEffects,
          touch: shell.layout.field.coarse,
          pad: shell.hand === 'pad',
          left: shell.layout.leaf.left,
          right: shell.layout.leaf.right,
          waiting: !ready && card.age > CARD_TIME,
          known: this.known,
          game: shell.game,
        }),
      );
    card.step = step;
    card.skip ||= tapped && card.age > 0.2;
    if (!ready || (card.age < CARD_TIME && !card.skip)) return;
    this.card = null;
    this.held = 0;
    shell.game.takeOff();
    shell.controls.shots.clear();
    shell.sweep();
    this.still();
  }

  fly(dt, tapped) {
    const { game, renderer, controls, settings, career } = this.shell, { stage } = game;
    const input = controls.read(settings.autoFire), slip = this.readout.slip;
    input.tap = tapped;
    this.teach(input, dt);
    if (tapped && slip?.age > SLIP_READ && !actBreak(game)) this.depart();
    game.update(dt, input);
    const left = Number(game._transition) || 0, paged = actBreak(game) && left <= ACT_PAGE && renderer.atlas.has(['act']);
    if (paged && tapped && left < ACT_PAGE - 0.3) this.depart();
    this.readout.update(game, dt);
    if (this.readout.stamped && !paged) this.shell.audio.stamped?.('cleared');
    if (game.boss && !game.practiceStage && markEncounter(career, game.stage)) saveProgress(career);
    if (game.stage !== stage && game.mode === 'playing') {
      this.card = { stage: game.stage, age: 0 };
      this.lesson = null;
      if (markArrival(career, game.stage)) saveProgress(career);
      this.shell.sweep();
      renderer.page((layer, w, h) => sectorCard(layer, w, h, game.stage, 0, { ...this.shell.layout.leaf, game, known: this.known }), ['base', 'route']);
      return;
    }
    if (paged) {
      if (!this.paged) this.shell.sweep();
      renderer.page(
        (layer, w, h) => actPage(layer, w, h, stage + 1, ACT_PAGE - left, { still: settings.reducedEffects, top: this.shell.layout.leaf.top, ship: game.shipId }),
        ['base', 'act'],
      );
    } else renderer.draw(game, dt, this.model);
    this.paged = paged;
    if (game.mode === 'victory' || game.mode === 'gameover') this.land();
  }

  depart() {
    const { game } = this.shell;
    while (game._transition > 0) game.update(1 / 60, {});
  }

  teach(input, dt) {
    const { lesson } = this;
    this.leafed += dt;
    if (!lesson || this.shell.game._onDeck()) return;
    lesson.age += dt;
    if (input.left || input.right || input.up || input.down || input.moveX || input.moveY || input.pointerActive) lesson.tried.add('move');
    for (const name of ['fire', 'roll']) if (input[name]) lesson.tried.add(name);
    if (lesson.age < (lesson.tried.size === 3 ? LESSON[0] : LESSON[1])) return;
    this.lesson = null;
    this.leafed = 0;
  }

  land() {
    const { game, career, drills } = this.shell, { summary } = game;
    this.result = { summary, drill: game.practiceStage, best: null };
    if (game.practiceStage) {
      recordDrill(drills, summary);
      Object.assign(drills, readDrillRecords());
    } else {
      this.readout.saveHighScore(game.score);
      this.result.best = recordFlight(career, summary);
      saveProgress(career);
      if (this.result.best && career.ships[summary.shipId].bestScore > summary.score) this.result.best.newBest = false;
    }
    this.finished = true;
    this.outro = { age: 0, hold: OUTRO[game.mode] };
    if (game.mode === 'gameover') this.readout.say('SORTIE LOST', 9, { tone: 'alert', rank: 9 });
  }

  close(dt, elapsed, tapped) {
    const { game, renderer } = this.shell, { outro, readout } = this;
    outro.age += elapsed;
    if (readout.strip) readout.strip.age += dt;
    renderer.draw(game, dt, this.model);
    if (outro.age < outro.hold && !(tapped && outro.age > 0.5)) return;
    if (outro.age < 3 && !renderer.atlas.has(['base', game.mode === 'victory' && !game.practiceStage ? 'ending' : 'title'])) return;
    this.outro = null;
    this.shell.record(this.result);
  }

  get onPage() {
    return !!this.card || (actBreak(this.shell.game) && this.shell.game._transition <= ACT_PAGE);
  }
}
