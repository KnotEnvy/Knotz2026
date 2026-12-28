import { margin } from './gfx/backdrop.js';
import { shore } from './gfx/ending.js';
import { trim } from './gfx/kit.js';
import { waitPage } from './gfx/transitions.js';
import { FramePacer } from './gfx/pacer.js';
import { Controls, DIRECTIONS } from './controls.js';
import { Flight } from './flight.js';
import { readDrillRecords, readProgress } from './progress.js';
import { readSettings, writeSettings } from './settings.js';
import { focusable, h, neighbour, restart, wrapAround } from './ui/dom.js';
import { Cockpit } from './ui/cockpit.js';
import { FlightRecord } from './ui/record.js';
import { Hangar } from './ui/hangar.js';
import { Manual } from './ui/manual.js';
import { Options } from './ui/options.js';
import { PauseBoard } from './ui/pause.js';
import { Title } from './ui/title.js';

const MUTED = '2026-muted';
const PAINT = 60;

export class Shell {
  constructor({ game, audio, renderer, layout }) {
    Object.assign(this, {
      game,
      audio,
      renderer,
      layout,
      settings: readSettings(),
      career: readProgress(),
      drills: readDrillRecords(),
      ship: game.shipId,
      drill: 0,
      sheet: null,
      listeners: [],
      last: 0,
      painted: 0,
    });
    this.root = document.getElementById('app');
    this.pacer = new FramePacer();
    this.controls = new Controls(renderer.canvas, (x, y) => renderer.toField(x, y));
    this.controls.live = () => this.screen === 'play' && !this.sheet;
    this.controls.player = () => game.player;
    this.flight = new Flight(this);
    game.best = this.flight.readout.best;
    this.screens = {
      title: new Title(this),
      hangar: new Hangar(this),
      play: new Cockpit(this),
      pause: new PauseBoard(this),
      end: new FlightRecord(this),
    };
    this.sheets = { options: new Options(this), manual: new Manual(this) };
    this.curtain = h('div', { id: 'curtain', 'aria-hidden': 'true' });
    layout.stage.append(...[...Object.values(this.screens), ...Object.values(this.sheets)].map(screen => screen.root), this.curtain);
    try {
      if (localStorage.getItem(MUTED) === '1') audio.setMuted(true);
    } catch {}
  }

  start() {
    document.getElementById('boot').remove();
    this.apply();
    addEventListener('keydown', event => this.keydown(event));
    addEventListener('keyup', event => this.controls.keyup(event));
    addEventListener('blur', () => {
      this.controls.clear();
      this.pause();
    });
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now();
      if (document.hidden) {
        this.flushScore();
        this.pause();
      }
    });
    addEventListener('pagehide', () => this.flushScore());
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => this.audio.unlock(), { capture: true });
    this.renderer.canvas.addEventListener('webglcontextlost', () => this.pause());
    this.renderer.redraw = () => this.repaint();
    const settle = () => {
      trim.even = this.layout.field.even;
      const { w } = this.layout.leaf;
      for (const [name, inset] of [['title', margin(w)], ['shore', shore(w)]])
        this.layout.stage.style.setProperty('--' + name + '-mount', inset + 'px');
    };
    settle();
    let { upright } = this.layout.field;
    this.layout.listeners.push(settle, () => {
      const turned = upright !== this.layout.field.upright;
      upright = this.layout.field.upright;
      if (turned) this.pause();
      this.controls.anchor();
      this.repaint();
      if (this.stale) this.renderer.page(waitPage);
    });
    this.go('title');
    this.last = performance.now();
    requestAnimationFrame(now => this.frame(now));
  }

  get surface() {
    return this.sheet || this.screens[this.screen];
  }

  go(name) {
    this.sheet?.root.setAttribute('hidden', '');
    this.sheet = null;
    this.screen = this.root.dataset.screen = name;
    this.layout.lay(name === 'play' ? 'field' : 'leaf');
    for (const [key, { root }] of Object.entries(this.screens)) root.hidden = key !== name && !(key === 'play' && name === 'pause');
    this.screens.play.root.inert = name !== 'play';
    this.controls.clear();
    this.last = performance.now();
    this.surface.enter?.();
    this.audio.setScreen(name);
    this.audio.update(this.game, 0);
    this.stock();
    this.repaint();
    this.focus(this.surface.home());
  }

  flushScore() {
    if (this.screen === 'play' && !this.game.practiceStage && this.flight.readout.best > 0) this.flight.readout.saveHighScore();
  }

  stock() {
    const { screen, game, flight, renderer } = this;
    const atlas = renderer.atlas;
    if (screen === 'play' && !flight.card && !flight.outro && atlas.key) {
      const key = `${game.stage}|${game._transition > 0 ? 1 : 0}|${game.boss ? 1 : 0}|${game.practiceStage ? 1 : 0}|${flight.paged ? 1 : 0}`;
      if (key === this._stockKey) {
        atlas.step();
        return;
      }
      this._stockKey = key;
    } else this._stockKey = '';
    const [now, soon, later] =
      screen === 'play' || screen === 'pause' ? flight.stock(screen === 'pause') : this.screens[screen].stock();
    atlas.keep(['base', ...now], soon, later);
    atlas.step();
  }

  sweep() {
    if (!this.settings.reducedEffects) restart(this.curtain, 'open');
  }
  turn(name) {
    this.go(name);
    this.sweep();
  }
  focus(node) {
    node?.focus({ preventScroll: true });
  }

  open(name) {
    if (this.sheet) return;
    this.origin = document.activeElement;
    this.screens[this.screen].root.hidden = true;
    this.sheet = this.sheets[name];
    this.sheet.root.hidden = false;
    this.sheet.enter?.();
    this.audio.ui('open');
    this.painted = 0;
    this.focus(this.sheet.home());
  }

  close() {
    if (!this.sheet) return;
    this.sheet.root.hidden = true;
    this.sheet = null;
    const { root } = this.screens[this.screen];
    root.hidden = false;
    this.audio.ui('close');
    this.painted = 0;
    this.focus(root.contains(this.origin) ? this.origin : this.surface.home());
  }

  repaint() {
    this.painted = 0;
    this.stale = false;
    if (this.screen === 'play' || this.screen === 'pause') {
      if (!this.flight.onPage || this.screen === 'pause') this.stale = !this.flight.still(this.screen === 'pause' ? 'dusk' : '');
    } else this.surfacePaint(performance.now());
  }

  surfacePaint(now) {
    const screen = this.screens[this.screen];
    this.stale = !this.renderer.page((layer, w, high) => screen.paint(layer, w, high, now / 1000), ['base', ...screen.stock()[0]]);
    this.painted = now;
  }

  frame(now) {
    requestAnimationFrame(later => this.frame(later));
    const elapsed = Math.min(0.25, (now - this.last) / 1000), playing = this.screen === 'play' && !this.sheet,
      dt = this.pacer.step(now - this.last, playing);
    this.last = now;
    const pressed = this.controls.poll();
    if (pressed.length) this.handle('pad');
    this.stock();
    if (this.stale) this.repaint();
    if (playing) {
      if (pressed.includes('start')) this.pause();
      else this.flight.frame(dt, elapsed);
      this.screens.play.update?.();
      return;
    }
    for (const command of pressed) this.command(command);
    this.audio.update(this.game, dt);
    if (this.screens[this.screen].alive && now - this.painted >= (this.screens[this.screen].pace ?? PAINT)) this.surfacePaint(now);
  }

  handle(hand) {
    if (this.hand === hand) return;
    this.hand = this.root.dataset.hand = hand;
  }

  keydown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    this.handle('keys');
    const { code, repeat } = event;
    if (code === 'KeyM' && !repeat) {
      this.toggleMute();
      return;
    }
    if (!repeat && this.surface.recall?.()) {
      event.preventDefault();
      return;
    }
    if (this.screen === 'play' && !this.sheet) {
      if (code === 'Tab') return;
      if (code === 'Escape' || code === 'KeyP') {
        event.preventDefault();
        if (!repeat) this.pause();
        return;
      }
      const native = document.activeElement?.tagName === 'BUTTON' && (code === 'Enter' || code === 'Space');
      if (this.controls.keydown(event) && !native) event.preventDefault();
      return;
    }
    if (code === 'Tab') {
      this.trap(event);
      return;
    }
    if (DIRECTIONS[code]) {
      event.preventDefault();
      this.command(DIRECTIONS[code]);
      return;
    }
    if (code === 'Escape' || (code === 'KeyP' && this.screen === 'pause')) {
      event.preventDefault();
      if (!repeat) this.command('back');
      return;
    }
    if (code !== 'Enter' && code !== 'Space') return;
    if (repeat || performance.now() < (this.surface.armed || 0)) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (this.surface.accept?.(active, code)) event.preventDefault();
    else if (!this.surface.root.contains(active)) {
      event.preventDefault();
      this.command('accept');
    } else if (code === 'Enter' && active.tagName === 'INPUT') {
      event.preventDefault();
      active.click();
    }
  }

  command(name) {
    if (this.surface.recall?.()) return;
    const { surface } = this, active = surface.root.contains(document.activeElement) ? document.activeElement : null;
    if (name === 'back') {
      surface.back();
      return;
    }
    if (name === 'accept' || name === 'start') {
      if (performance.now() < (surface.armed || 0)) return;
      if (name === 'start' && surface.start) surface.start();
      else if (!surface.accept?.(active, 'Enter')) (active || surface.home())?.click();
      return;
    }
    if (!['up', 'down', 'left', 'right'].includes(name)) return;
    if (!active) {
      this.focus(surface.home());
      return;
    }
    if (active.type === 'range' && (name === 'left' || name === 'right')) {
      active.value = Number(active.value) + (name === 'right' ? 5 : -5);
      active.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const next = neighbour(surface.root, active, name) || (name === 'up' || name === 'down' ? wrapAround(surface.root, active, name) : null);
    if (!next || next === active) return;
    this.focus(next);
    if (['radio', 'tab'].includes(next.getAttribute('role')) && next.parentNode === active.parentNode) next.click();
    else this.audio.ui('focus');
  }

  trap(event) {
    const nodes = focusable(this.surface.root), i = nodes.indexOf(document.activeElement), next = i + (event.shiftKey ? -1 : 1);
    if (!nodes.length) return;
    event.preventDefault();
    this.focus(i < 0 ? nodes[0] : nodes[(next + nodes.length) % nodes.length]);
    this.audio.ui('focus');
  }

  apply() {
    const { game, settings, renderer, audio, layout } = this;
    renderer.reducedEffects = settings.reducedEffects;
    game.steady = settings.reducedEffects;
    renderer.showHitbox = settings.hitbox;
    if (layout.pixels !== settings.wholePixels) {
      layout.pixels = settings.wholePixels;
      layout.refresh();
    }
    trim.even = layout.field.even;
    this.root.dataset.still = settings.reducedEffects;
    audio.setLevels(settings.music / 100, settings.effects / 100, settings.ambience / 100);
    for (const listen of this.listeners) listen();
  }

  set(name, value) {
    this.settings[name] = value;
    writeSettings(this.settings);
    this.apply();
    this.audio.ui('tick');
  }

  toggleMute() {
    this.audio.toggleMute();
    try {
      localStorage.setItem(MUTED, this.audio.muted ? '1' : '0');
    } catch {}
    for (const listen of this.listeners) listen();
  }

  launch({ drill = 0, firing = false, card = false } = {}) {
    this.audio.unlock();
    this.audio.ui('launch');
    this.drill = drill;
    this.go('play');
    this.flight.launch({ ship: this.ship, drill, firing, card });
    this.screens.play.update();
    this.audio.update(this.game, 0);
    this.renderer.check();
    this.repaint();
    this.sweep();
  }

  pause() {
    if (this.screen !== 'play' || this.game.mode !== 'playing') return;
    this.flushScore();
    this.flight.card = null;
    this.flight.setPaused(true);
    this.audio.ui('pause');
    this.go('pause');
  }

  resume() {
    if (this.screen !== 'pause') return;
    this.flight.setPaused(false);
    this.audio.ui('resume');
    this.go('play');
  }

  record(result) {
    this.screens.end.show(result);
    this.turn('end');
  }

  hangar(cue = 'back') {
    if (this.screen === 'pause') this.game.reset();
    this.audio.ui(cue);
    this.turn('hangar');
  }
}
