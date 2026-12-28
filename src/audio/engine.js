import { STAGES } from '../campaign.js';
import { STORMS, bossWarningProgress, interludeProgress, interludeLength } from '../timeline.js';
import { SHIP_IDS } from '../game.js';
import { MANIFEST } from './manifest.js';
import { Bank, prefetch } from './bank.js';
import { Mixer } from './mixer.js';
import { Voices } from './voices.js';
import { Events } from './events.js';
import { MIDBOSS } from './tells.js';
import { SECTORS, Score, filesFor } from './score.js';
import { Scape, placeFiles } from './scape.js';

const STAMPS = {
  cleared: [1, 0],
  'new-record': [0.94, 1],
  lost: [0.82, 0],
  'grade-s': [0.88, 1.5],
  'grade-a': [0.95, 0.5],
  'grade-b': [1.02, 0],
  'grade-c': [1.08, -1.5],
  'grade-d': [1.15, -3],
};
const CLEARED = [1, 1, 0.94, 0.88, 0.97, 0.82, 1.08];
const TAXI = 0.05;
const unit = v => Math.min(1, Math.max(0, Number(v) || 0));
function same(a, b) {
  if (a.size !== b.size) return false;
  for (const key of a) if (!b.has(key)) return false;
  return true;
}
const wall = () => globalThis.performance?.now() ?? Date.now();
const HEAVIES = new Set(['mini', 'bomber', 'carrier', 'turret', 'hull', 'foundry', 'station', 'boxBomber', 'satellite']);
const EFFECT_FILES = ['sfx-ui', 'sfx-ui-wide', 'sfx-combat', 'sfx-wide', 'sfx-finds'], BOSS_LEAD = 10, RISING = 14;
const HEAT = { calm: 0, engaged: 0.35, full: 1 }, EMPTY = [];
const bank = name => (name ? ['sfx-' + name, `sfx-${name}-wide`].filter(file => MANIFEST.files[file]) : []);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    this.screen = 'title';
    this.state = null;
    this.levels = [1, 1, 0.6];
    this.game = null;
    this.events = null;
    this.lastTick = 0;
    this.pendingUi = null;
    this.manual = null;
    this.stage = 0;
    this.time = 0;
    this.warned = new Set();
    this._musicA = new Set();
    this._musicB = new Set();
    this._state = {
      screen: 'title',
      mode: 'title',
      paused: false,
      live: false,
      outcome: null,
      time: 0,
      stage: 1,
      stageTime: 0,
      card: false,
      warning: -1,
      interlude: -1,
      interludeLength: 0,
      near: false,
      boss: false,
      bossPhase: 0,
      bossAge: 0,
      enemies: 0,
      heavies: 0,
      guest: false,
      charged: false,
      bullets: 0,
      player: null,
      ship: undefined,
      practice: false,
      critical: false,
      hurt: false,
      thrust: 0,
      still: false,
      ringing: 0,
      falling: false,
      piece: null,
      section: null,
      music: 'engaged',
    };
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => this._visibility());
    for (const type of ['pointerup', 'touchend', 'click'])
      window.addEventListener(
        type,
        () => {
          if (this.ctx?.state !== 'running') this.unlock();
        },
        { capture: true, passive: true },
      );
    for (const file of ['sfx-ui', 'sfx-ui-wide', 'music-title']) prefetch(file);
  }

  warm() {
    if (typeof document === 'undefined' || this.warmed) return;
    this.warmed = true;
    for (const file of [...EFFECT_FILES.slice(2), 'sfx-boss', ...SHIP_IDS.map(g => 'sfx-gun-' + g)]) prefetch(file);
  }

  async unlock() {
    if (!this.ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        this.attach(new Context({ latencyHint: 'interactive' }));
      } catch (error) {
        this._warn('context', error);
        return;
      }
    }
    if (this.ctx.state === 'running' || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      await this.ctx.resume?.();
    } catch (error) {
      this._warn('resume', error);
    }
  }
  attach(ctx, { manualClock = false } = {}) {
    this.ctx = ctx;
    this.manual = manualClock ? 0 : null;
    this.mixer = new Mixer(ctx, this.muted);
    this.mixer.setLevels(this.levels, this.now);
    this.bank = new Bank(ctx, (file, error) => this._warn(file, error));
    this.voices = new Voices(ctx, this.mixer, this.bank);
    this.sounds = new Events(this.voices);
    this.score = new Score(ctx, this.mixer, this.bank);
    this.scape = new Scape(ctx, this.mixer, this.bank);
    this.ready = true;
    this.loaded = this._stream(this.game?.stage || 1);
    if (typeof window !== 'undefined' && !this.pump)
      this.pump = setInterval(() => {
        if (this.ready && !document.hidden && wall() - this.lastTick > 140) this._tick(this.game, 0, false);
      }, 100);
    return this.loaded;
  }
  get now() {
    return this.manual ?? this.ctx.currentTime;
  }
  async _stream(stage) {
    this.stage = stage;
    const first = this.score.needs({ screen: this.screen, stage, warning: -1, interlude: -1 }, this._musicA),
      interfaceReady = this.bank.hold(new Set(EFFECT_FILES.slice(0, 2)));
    interfaceReady.then(() => this._flushUi());
    this.music = first;
    await this.bank.hold(new Set([...EFFECT_FILES.slice(0, 2), ...first]));
    await this.bank.hold(new Set([...this._files(this.stage), ...(this.music ?? [])]));
    for (const f of [...filesFor(stage), 'music-gameover']) prefetch(f);
  }
  _files(stage) {
    const flying = this.screen === 'play' || this.screen === 'pause';
    return [
      ...EFFECT_FILES.filter(f => !flying || f !== 'sfx-ui-wide'),
      'sfx-gun-' + (this.ship ?? 'kestrel'),
      ...placeFiles(flying ? stage : 1, this.near),
      ...(flying ? [...bank(STORMS[stage] && 'weather'), ...bank((!this.near || this.guest) && MIDBOSS[stage])] : []),
      ...(flying && this.charged ? bank('dread') : []),
      ...(flying ? ['wings', 'fates', 'field-folk', 'cast-' + stage, stage === 1 && !this.near && 'giant'].flatMap(bank) : []),
      ...(flying && !this.near ? bank('field-' + stage) : []),
      ...(!flying || stage < 3 ? ['sfx-gull'] : []),
      ...(this.near || !flying ? ['sfx-boss'] : []),
      ...(this.leaving || this.arriving || !flying || (this.near && stage === STAGES.length) ? ['sfx-place'] : []),
      ...(!flying || (this.arriving && stage === 1) ? bank('deck') : []),
      ...(this.near || this.arriving || !flying ? bank('card-' + stage) : []),
      ...(this.leaving ? bank('card-' + (stage + 1)) : []),
      ...bank(this.near && SECTORS[stage]?.boss),
    ];
  }
  _chapter(state) {
    let stageChanged = false;
    if (state.stage !== this.stage) {
      stageChanged = true;
      this.stage = state.stage;
      this.bank.retry();
      this.music = null;
      for (const f of filesFor(state.stage)) prefetch(f);
      for (const f of filesFor(state.stage + 1)) prefetch(f);
    }
    const nextMusic = this.music === this._musicA ? this._musicB : this._musicA;
    this.score.needs(state, nextMusic);
    const near = state.near, guest = state.guest, arriving = state.stageTime < 2, leaving = state.interlude >= 0,
      charged = state.charged, ship = SHIP_IDS.includes(state.ship) ? state.ship : 'kestrel';
    const unchanged =
      this.music &&
      this._sceneSet &&
      this.ship === ship &&
      this._lastScreen === this.screen &&
      this.near === near &&
      this.guest === guest &&
      this.arriving === arriving &&
      this.leaving === leaving &&
      this.charged === charged &&
      same(nextMusic, this.music);
    if (unchanged) return;
    this.near = near;
    this.guest = guest;
    this.arriving = arriving;
    this.leaving = leaving;
    this.charged = charged;
    this.ship = ship;
    this._lastScreen = this.screen;
    this._sceneSet = true;
    this.music = nextMusic;
    const files = this._files(this.stage);
    const hold = new Set(files);
    for (const k of nextMusic) hold.add(k);
    this.bank.hold(hold);
    if (stageChanged && state.stage > 1) {
      const keep = new Set(files);
      for (const f of filesFor(state.stage)) keep.add(f);
      for (const f of filesFor(state.stage + 1)) keep.add(f);
      this.bank.pruneDownloads(keep);
    }
  }
  settle() {
    return this.bank.settle();
  }
  _warn(key, error) {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    console.warn('[audio] ' + key + ':', error);
  }
  _visibility() {
    if (!this.ctx || this.manual !== null) return;
    if (document.hidden) this.ctx.suspend?.()?.catch?.(() => {});
    else this.ctx.resume?.()?.catch?.(() => {});
  }

  setLevels(music, effects, ambience = this.levels[2]) {
    this.levels = [unit(music), unit(effects), unit(ambience)];
    if (this.ready) this.mixer.setLevels(this.levels, this.now);
  }
  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ready) this.mixer.setMuted(this.muted, this.now);
    return this.muted;
  }
  toggleMute() {
    return this.setMuted(!this.muted);
  }
  setScreen(screen) {
    screen = String(screen || 'title');
    if (screen === this.screen) return;
    const fresh = screen === 'play' && this.screen !== 'pause';
    this.screen = screen;
    if (this.ready && (fresh || screen === 'title' || screen === 'hangar')) {
      this.voices.silence(this.now);
      if (fresh) this.score.restart(this.now);
    }
  }
  ui(name) {
    const cue = 'ui.' + name;
    if (!MANIFEST.cues[cue]) return;
    if (!this.ready || !this.bank.has([MANIFEST.cues[cue].file])) {
      this.pendingUi = { name, at: wall() };
      return;
    }
    if (name === 'focus' && this.now - (this.lastUi ?? -9) < 0.12) return;
    this.lastUi = this.now;
    this.voices.play(cue, this.now);
  }
  stamped(name) {
    const [rate, gain] = STAMPS[name] ?? STAMPS.cleared;
    if (!this.ready) return;
    const stage = name === 'cleared' ? this.stage : 0;
    if (!name.startsWith('grade')) this.sounds.stamped = this.now;
    this.voices.play('stamp', this.now, { rate: rate * (CLEARED[stage] ?? 1), gain });
    if (stage) this.voices.play('place.' + stage, this.now, { x: 270, gain: -7 });
  }
  _flushUi() {
    const p = this.pendingUi;
    this.pendingUi = null;
    if (p && wall() - p.at < 450) this.ui(p.name);
  }

  update(game, dt = 0) {
    if (this.manual !== null) this.manual += Math.max(0, dt);
    this._tick(game, dt, true);
  }
  _tick(game, dt, fresh) {
    this.game = game;
    this.lastTick = wall();
    if (!this.ready || !game) return;
    const t = this.now, batch = fresh && Array.isArray(game.events) && game.events !== this.events ? game.events : EMPTY;
    if (fresh) this.events = game.events;
    const s = (this.state = this.read(game, dt));
    if (fresh && dt > 0) this.still = s.live && s.time === this.time && game.tempo !== 0;
    s.still = this.still;
    s.ringing = Math.max(0, this.score.rest - t);
    s.falling = Boolean(this.sounds.falling?.parts.length);
    this.voices.heat = HEAT[this.score.level];
    this.mixer.setPaused(s.paused, t);
    this.voices.tick(t);
    if (s.time < this.time - 0.001) {
      this.voices.silence(t);
      this.score.restart(t);
    }
    this.time = s.time;
    if (s.paused && !this.wasPaused) this.voices.silence(t);
    this.wasPaused = s.paused;
    if (batch.length) {
      try {
        this.sounds.dispatch(batch, game, t);
      } catch (error) {
        this._warn('events', error);
      }
    }
    try {
      this.sounds.watch(game, dt, s, t);
    } catch (error) {
      this._warn('watch', error);
    }
    try {
      this.score.update(s, t);
    } catch (error) {
      this._warn('music', error);
    }
    try {
      this.scape.update(s, t);
    } catch (error) {
      this._warn('ambience', error);
    }
    this._chapter(s);
    this.mixer.tick(t);
    const deck = this.score.deck;
    if (deck && !deck.over && deck.parts.length) {
      s.piece = deck.piece;
      s.section = deck.part(t).section;
    } else {
      s.piece = null;
      s.section = null;
    }
    s.music = this.score.level;
  }
  read(g, dt) {
    const mode = g.mode || 'title', boss = g.boss || null, player = g.player || null, enemies = g.enemies || EMPTY,
      ended = this.screen === 'end' && g.summary;
    const outcome = mode === 'victory' || (ended && g.summary.outcome === 'victory') ? 'victory' : mode === 'gameover' || ended ? 'gameover' : null,
      inside = this.screen === 'play' || this.screen === 'pause' || this.screen === 'end';
    const paused = this.screen === 'pause' || mode === 'paused', live = mode === 'playing' && this.screen === 'play';
    let near = 0, heavies = 0, guest = false;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.y > -40 && e.y < 780 && !e.dead) {
        near++;
        if (HEAVIES.has(e.type)) heavies++;
        if (e.type === 'mini') guest = true;
      }
    }
    const stage = Math.max(1, Math.floor(Number(g.stage) || 1)), stageTime = Number(g.stageTime) || 0, s = this._state;
    s.screen = this.screen;
    s.mode = mode;
    s.paused = paused;
    s.live = live;
    s.outcome = inside ? outcome : null;
    s.time = Number(g.time) || 0;
    s.stage = stage;
    s.stageTime = stageTime;
    s.card = live && !g.practiceStage && stageTime >= 0 && stageTime < TAXI;
    s.warning = bossWarningProgress(g);
    s.interlude = interludeProgress(g);
    s.interludeLength = interludeLength(g);
    s.near = Boolean(boss) || (Number(g._transition) || 0) > 0 || (g.stageGoal?.[g.stage] ?? 0) - stageTime < BOSS_LEAD;
    s.boss = Boolean(boss);
    s.bossPhase = boss ? Math.min(3, Math.max(1, Number(boss.phase) || 1)) : 0;
    s.bossAge = Number(boss?.age) || 0;
    s.enemies = near;
    s.heavies = heavies;
    s.guest = guest;
    s.charged = Boolean(g.dread) || stage > 2 || (player?.level ?? 1) >= RISING;
    s.bullets = g.bullets?.length || 0;
    s.player = player;
    s.ship = player?.shipId;
    s.practice = Boolean(g.practiceStage);
    s.critical = live && player?.hp === 1;
    s.hurt = player?.hp <= 1;
    s.thrust = dt > 0 ? Math.min(1, Math.hypot(player?.vx || 0, player?.vy || 0) / 460) : 0;
    return s;
  }
}
