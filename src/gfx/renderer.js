import { Gpu } from './core/gl.js';
import { Atlas } from './core/atlas.js';
import { Batch, Layer } from './core/batch.js';
import { Screen } from './core/screen.js';
import { Lights } from './core/lights.js';
import { Sea, MARGIN } from './sea/sea.js';
import { states } from './sea/states.js';
import { Effects } from './fx/effects.js';
import { Gloom } from './fx/gloom.js';
import { words } from './core/text.js';
import { drawHud } from './hud.js';
import { drawSides, sidesKey } from './sides.js';
import { actorFor, sectorFor, allSectors } from './registry.js';
import { Quality } from './quality.js';
import { bossWarningProgress, lightningAt } from '../timeline.js';
import { BOSS_WARNING_LEAD, SCROLL_RATE } from '../sim/constants.js';
import { Camera } from './camera.js';
import './actors/index.js';
import './fx/index.js';
import './sectors/index.js';

const WIDTH = 270;
const HEIGHT = 450;
const FULL_W = WIDTH + MARGIN * 2;
const FULL_H = HEIGHT + MARGIN * 2;
const PASSES = [['wash', 'low'], ['air'], ['hero'], ['bursts', 'pickups', 'shots', 'bullets', 'over', 'hud']];
const ORDER = PASSES.flat();
const STEP = 1 / 120;
const SETTLED = 40;
const CRAFT_LIGHT = 0.62;
const SWING = 0.7;
const HERO_LIGHT = 0.84;
export const fieldArt = stage => ['base', 'play', 'sector' + stage];
const HELD = 0.3;
const MOST_LOSSES = 3;
const LONGEST_LOSS = 4000;
const BLACK = [0, 0, 0, 1];
const raiseInto = (ambient, k, out) => {
  out[0] = ambient[0] + (1 - ambient[0]) * k;
  out[1] = ambient[1] + (1 - ambient[1]) * k;
  out[2] = ambient[2] + (1 - ambient[2]) * k;
  return out;
};

export class Renderer {
  constructor(canvas, layout) {
    this.canvas = canvas;
    this.layout = layout;
    this.screen = new Screen(canvas);
    this.sea = new Sea();
    this.lights = new Lights(MARGIN);
    this.layers = Object.fromEntries(ORDER.map(name => [name, new Layer(name === 'bullets' || name === 'bursts' ? 1024 : 256)]));
    this.layerList = ORDER.map(name => this.layers[name]);
    for (const name of ORDER) this.layers[name].shiftX = this.layers[name].shiftY = MARGIN;
    this.passes = PASSES.map(names => ({ name: names[0], layers: names.map(name => this.layers[name]) }));
    this._all = [];
    this._base = [0, 0, 0, 1];
    this._craft = [0, 0, 0];
    this._hero = [0, 0, 0];
    this._src = { x: MARGIN, y: MARGIN, w: WIDTH, h: HEIGHT };
    this._flash = [1, 0.96, 0.86, 0];
    this._drawOpts = { light: null, ambient: null, hard: 0, gloss: 0, mirror: null };
    this._lightOpts = { light: null, blend: 'add' };
    this.wide = new Layer(512);
    this.fx = new Effects();
    this.gloom = new Gloom();
    this.camera = new Camera();
    this.reducedEffects = false;
    this.showHitbox = false;
    this.lost = false;
    this.losses = 0;
    this.trouble = () => {};
    this.words = [];
    this.stats = { frames: 0, sprites: 0, calls: 0 };
    this.view = {
      layers: this.layers,
      sea: this.sea,
      light: this.lights,
      fx: this.fx,
      gloom: this.gloom,
      camera: this.camera,
      mounts: new Map(),
      px: v => Math.round(v / 2),
      scroll: 0,
      slide: 0,
      across: 0,
      drift: 0,
      time: 0,
      dt: 0,
    };
    Object.assign(this.view, this.layers);
    this.quality = new Quality();
    this.boxAge = 0;
    this.stage = 0;
    this.lastRun = 0;
    this.flow = { ahead: 0, across: 0, wantAhead: 0, wantAcross: 0, y: 0, x: 0 };
    this.view.flow = this.flow;
    this.view.steer = (ahead, across) => {
      this.flow.wantAhead = ahead;
      this.flow.wantAcross = across;
    };
  }

  async load(progress = () => {}) {
    this.gpu = new Gpu(this.canvas);
    this.canvas.addEventListener('webglcontextlost', event => {
      this.lost = true;
      clearTimeout(this.waiting);
      if (++this.losses > MOST_LOSSES) return this.trouble(true);
      event.preventDefault();
      this.waiting = setTimeout(() => this.trouble(true), LONGEST_LOSS);
    });
    this.canvas.addEventListener('webglcontextrestored', () => this.restore());
    this.atlas = new Atlas(new URL('../../assets/atlas/', import.meta.url));
    this.buildUi();
    await this.atlas.load(this.gpu, ['base', 'title'], progress);
    await this.atlas.landed;
    this.gpu.link([this.batch.program, this.screen.program]);
    this.warmUi();
    this.scheduleField();
    const moved = () => {
      this.boxAge = 0;
    };
    addEventListener('resize', moved);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(moved).observe(this.canvas);
    return this;
  }

  restore() {
    clearTimeout(this.waiting);
    clearTimeout(this.prepTimer);
    this.trouble(false);
    this.gpu.reset();
    if (this.atlas?.none) this.atlas.recover();
    if (this.batch) {
      const wasPlaying = this.stage > 0 || this.fieldWarmed;
      this.buildUi();
      this.gpu.link([this.batch.program, this.screen.program]);
      this.warmUi();
      if (wasPlaying) this.ensureField();
      else this.scheduleField();
    }
    this.lost = false;
    this.redraw?.();
  }

  buildUi() {
    const gpu = this.gpu;
    this.batch = new Batch(gpu, this.atlas);
    this.screen.build(gpu);
    this.scene = gpu.target(FULL_W, FULL_H, { linear: true });
    this.light = gpu.target(FULL_W >> 1, FULL_H >> 1);
    this.backdrop = gpu.target(FULL_W, FULL_H);
    this.wideTarget = null;
    this.fieldBuilt = false;
    this.fieldWarmed = false;
    this.stage = 0;
  }

  scheduleField() {
    clearTimeout(this.prepTimer);
    this.prepTimer = setTimeout(() => {
      if (!this.lost && this.gpu && !this.fieldBuilt) this.prepareField();
    }, 0);
  }

  prepareField() {
    if (this.fieldBuilt || !this.gpu) return;
    const gpu = this.gpu;
    this.sea.prepare(states);
    this.gloom.build(gpu);
    this.sea.state = states.lagoon;
    for (const entry of allSectors()) entry.build?.(gpu, this.batch, FULL_W, FULL_H);
    this.sea.build(gpu, this.batch, FULL_W, FULL_H);
    this.fieldBuilt = true;
  }

  ensureField() {
    if (!this.fieldBuilt) this.prepareField();
    if (this.fieldWarmed) return;
    this.gpu.link();
    this.warmField();
    this.fieldWarmed = true;
  }

  build() {
    this.buildUi();
    this.prepareField();
    this.gpu.link();
    this.warm();
    this.fieldWarmed = true;
  }

  warmUi() {
    this.layers.over.clear();
    this.layers.over.rect(0, 0, 1, 1, 0xffffffff);
    this.batch.upload([this.layers.over]);
    this.batch.draw(this.layers.over, this.scene, { light: this.light });
    this.fit();
    this.screen.show(this.scene, this.screen.field, { x: 0, y: 0, w: 1, h: 1 });
    this.check();
  }

  warmField() {
    for (const state of Object.values(states)) {
      this.sea.configure(state);
      this.sea.begin(0, 0);
      this.sea.splat(20, 20, 4, 4, { foam: 1 });
      this.sea.update(0.05);
      this.lights.clear();
      this.batch.upload([...this.sea.layers]);
      this.sea.render(this.scene, this.light, [1, 1, 1]);
    }
    for (const entry of allSectors()) entry.warm?.(this.scene, this.light);
    this.gloom.warm(this.scene);
    this.check();
  }

  warm() {
    this.warmField();
    this.warmUi();
  }

  check() {
    if (!this.lost && !this.gpu.answers()) this.trouble(true);
  }

  fit(box = this.layout.field) {
    this.screen.fit(box, WIDTH, HEIGHT);
    this.boxAge = SETTLED;
  }

  toField(clientX, clientY) {
    const { x, y, css } = this.layout.field;
    return { x: (clientX / css - x) * 2, y: (clientY / css - y) * 2 };
  }

  reset() {
    this.held = 0;
    this.camera.reset();
    this.fx.reset();
    this.lights.reset();
    this.gloom.reset();
    this.stage = 0;
  }

  enter(game) {
    if (this.batch && !this.fieldWarmed) this.ensureField();
    this.stage = game.stage;
    this.sector = sectorFor(game.stage);
    this.fx.reset();
    this.lights.reset();
    this.sea.configure(this.sector.sea || states.lagoon);
    this.view.sector = this.sector;
    this.lastRun = this.runOf(game);
    const { pace } = this.sector;
    Object.assign(this.flow, { ahead: pace, across: 0, wantAhead: pace, wantAcross: 0, y: this.lastRun, x: 0 });
    this.view.across = 0;
    this.view.scroll = this.lastRun;
    this.sector.enter?.(this.view);
  }

  runOf(game) {
    const units = SCROLL_RATE(game.stage), ahead = Math.min(STEP, Math.max(0, game._acc || 0)) * units;
    return Math.floor((game.scroll + ahead) * (this.sector.pace / units) + 1e-4);
  }

  travel(game) {
    const { flow, view, sector } = this, run = this.runOf(game), beats = (run - this.lastRun) / sector.pace,
      ease = 1 - Math.exp(-beats / SWING);
    this.lastRun = run;
    flow.ahead = Math.abs(flow.wantAhead - flow.ahead) < 0.3 ? flow.wantAhead : flow.ahead + (flow.wantAhead - flow.ahead) * ease;
    flow.across = Math.abs(flow.wantAcross - flow.across) < 0.3 ? flow.wantAcross : flow.across + (flow.wantAcross - flow.across) * ease;
    flow.wantAhead = sector.pace;
    flow.wantAcross = 0;
    flow.y += flow.ahead * beats;
    flow.x += flow.across * beats;
    const scroll = Math.floor(flow.y + 1e-4), across = Math.floor(flow.x + 1e-4);
    view.slide = scroll - view.scroll;
    view.drift = view.across - across;
    view.scroll = scroll;
    view.across = across;
  }

  ready(names) {
    if (this.lost || !this.gpu) return false;
    if (this.atlas.has(names)) return true;
    this.atlas.want(names);
    return false;
  }

  draw(game, dt = 0, model = {}) {
    if (!this.ready(fieldArt(game.stage))) return false;
    if (this.batch && !this.fieldWarmed) this.ensureField();
    if (game.stage !== this.stage || game.scroll < (this.lastGameScroll || 0)) this.enter(game);
    this.lastGameScroll = game.scroll;
    dt = Math.min(0.05, dt);
    this.glare = this.glaring(game, dt);
    this.flashed = game.flash;
    this.camera.update(dt, this.reducedEffects);
    const real = dt;
    if (game.mode === 'playing') dt *= Math.max(HELD, game.tempo);
    const view = this.view, { sea, lights, fx, sector, layers } = this;
    const now = performance.now(), quality = this.quality.step(now - this.lastDraw);
    this.lastDraw = now;
    sea.half = quality > 0;
    fx.thin = quality ? 0.5 : 1;
    this.travel(game);
    Object.assign(view, { game, dt, model, time: game.time, reduced: this.reducedEffects, showHitbox: this.showHitbox });
    for (const name of ORDER) layers[name].clear();
    lights.clear();
    words.length = 0;
    view.mounts.clear();
    sea.begin(view.scroll, game.time, view.across);
    view.sky = sector.sky || null;
    view.sky?.begin(view);
    view.blaze = 0;
    view.dusk = 0;
    sector.draw(view);
    const boss = game.boss, warned = bossWarningProgress(game);
    if (boss && !boss.dead) actorFor('boss:' + boss.name)(boss, view);
    else if (warned >= 0) actorFor('herald:' + game.stage)?.(warned * BOSS_WARNING_LEAD, view);
    if (game.deck) actorFor('deck')(game.deck, view);
    for (const s of game.shades) if (s.age > 0) actorFor('shade')(s, view);
    for (const e of game.enemies) if (!e.dead && !e.hidden && e.type !== 'boss') actorFor(e.type)(e, view);
    if (game.mode !== 'gameover') actorFor('player')(game.player, view);
    actorFor('shots')(game.shots, view);
    actorFor('bullets')(game.bullets, view);
    actorFor('hazards')(game.hazards, view);
    actorFor('pickups')(game.pickups, view);
    fx.update(view);
    this.gloom.update(real, view);
    lights.step(dt, view.slide, view.drift);
    drawHud(view);
    this.words = words.slice();
    this.compose(game, dt);
    return true;
  }

  glaring(game, dt) {
    if (game.events.some(e => e.type === 'bossDown')) return 0;
    if (game.flash > (this.flashed || 0)) return game.flash;
    return Math.max(0, (this.glare || 0) - dt * 9);
  }

  compose(game, dt) {
    const { gpu, batch, sea, sector, lights, view } = this, usesSea = !!sector.sea;
    if (usesSea) sea.update(dt);
    this.batch.calls = 0;
    const all = this._all;
    all.length = 0;
    all.push(lights.layer);
    if (usesSea) for (let i = 0; i < sea.layers.length; i++) all.push(sea.layers[i]);
    if (sector.layers) for (let i = 0; i < sector.layers.length; i++) all.push(sector.layers[i]);
    const layerList = this.layerList;
    for (let i = 0; i < layerList.length; i++) all.push(layerList[i]);
    batch.upload(all);
    const strike = this.reducedEffects ? null : lightningAt(game.time, game.stage),
      blaze = sector.lightning && !this.reducedEffects ? Math.max(strike ? strike.flash : 0, view.blaze) : 0;
    const lit = sector.lightning, base = this._base;
    if (lit && blaze) {
      base[0] = lit[0] * blaze;
      base[1] = lit[1] * blaze;
      base[2] = lit[2] * blaze;
    } else base[0] = base[1] = base[2] = 0;
    gpu.into(this.light, base);
    this._lightOpts.light = this.scene;
    batch.draw(lights.layer, this.light, this._lightOpts);
    const craft = raiseInto(sector.ambient, CRAFT_LIGHT, this._craft), reuse = this.quality.level > 1 && !this.reused && this.held === this.stage;
    if (reuse) gpu.copy(this.backdrop, this.scene, view.drift * (sector.still ? 0 : 1), view.slide * (sector.still ? 0 : 1));
    if (!usesSea) sector.render(this.scene, this.light, view, reuse);
    else if (!reuse) sea.render(this.scene, this.light, sector.ambient, craft);
    if (this.quality.level > 1 && !reuse) {
      gpu.copy(this.scene, this.backdrop);
      this.held = this.stage;
    }
    this.reused = reuse;
    gpu.into(this.scene);
    const { hard, gloss = 0 } = sector, mirror = sector.mirror?.(), hero = raiseInto(sector.ambient, HERO_LIGHT, this._hero);
    const opts = this._drawOpts;
    opts.light = this.light;
    opts.hard = hard;
    opts.mirror = mirror;
    this.gloom.render(this.scene, MARGIN);
    for (let i = 0; i < this.passes.length; i++) {
      const pass = this.passes[i], name = pass.name;
      opts.ambient = name === 'hero' ? hero : craft;
      opts.gloss = name === 'air' ? gloss : gloss * 0.35;
      batch.draw(pass.layers, this.scene, opts);
      if (name !== 'air') continue;
      sector.veil?.(this.scene, this.light, view);
      this.gloom.render(this.scene, MARGIN, true);
    }
    this.stats.calls = batch.calls;
    let sprites = 0;
    for (let i = 0; i < all.length; i++) sprites += all[i].count;
    this.stats.sprites = sprites;
    this.stats.frames++;
    this.present();
  }

  present() {
    const { screen, view } = this;
    if (--this.boxAge <= 0) this.fit();
    const { x, y } = this.camera;
    const flash = this.reducedEffects ? 0 : (Math.round(Math.max(0, this.glare - 0.3) * 6) / 6) * 0.5;
    const { w, h, x: ax, y: ay } = screen.around, s = screen.scale, f = screen.field;
    const hasWide = w > WIDTH + 2 || h > HEIGHT + 2;
    const covered =
      hasWide && f.x - ax * s <= 0 && f.y - ay * s <= 0 && f.x + (w - ax) * s >= this.canvas.width && f.y + (h - ay) * s >= this.canvas.height;
    this.gpu.into(null, covered ? null : BLACK);
    this.wide.clear();
    if (hasWide) this.scenery(layer => drawSides(layer, view, screen.around));
    const src = this._src, fl = this._flash;
    src.x = MARGIN + x;
    src.y = MARGIN + y;
    fl[3] = flash;
    screen.show(this.scene, screen.field, src, fl, view.model.tone === 'dusk' ? 1 : 0);
  }

  sizeWide(w, h) {
    if (this.wideTarget?.w === w && this.wideTarget.h === h) return;
    this.gpu.free(this.wideTarget);
    this.wideTarget = this.gpu.target(w, h, { linear: true });
    this.wideKey = '';
  }

  paintWide() {
    this.batch.upload([this.wide]);
    this.gpu.into(this.wideTarget, [0, 0, 0, 1]);
    this.batch.draw(this.wide, this.wideTarget, { light: this.light });
  }

  scenery(paint) {
    const { screen, wide } = this, { w, h, x, y } = screen.around;
    if (w <= WIDTH + 2 && h <= HEIGHT + 2) return;
    const key = sidesKey(this.view, screen.around);
    this.sizeWide(w, h);
    if (this.wideKey !== key) {
      this.wideKey = key;
      wide.clear();
      paint(wide);
      this.paintWide();
    }
    const s = screen.scale, field = screen.field;
    screen.show(this.wideTarget, { x: field.x - x * s, y: field.y - y * s, w: w * s, h: h * s }, { x: 0, y: 0, w, h }, undefined, 0, screen.beside());
  }

  page(paint, names = ['base']) {
    if (!this.ready(names)) return false;
    const { wide, screen } = this;
    this.fit(this.layout.leaf);
    this.boxAge = 0;
    const { w, h } = screen.around, s = screen.scale;
    this.sizeWide(w, h);
    this.wideKey = '';
    words.length = 0;
    wide.clear();
    paint(wide, w, h);
    this.words = words.slice();
    this.paintWide();
    screen.show(this.wideTarget, { x: 0, y: 0, w: w * s, h: h * s }, { x: 0, y: 0, w, h });
    return true;
  }
}
