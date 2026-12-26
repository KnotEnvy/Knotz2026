import { INTERLUDE, SCROLL_RATE } from './constants.js';
import { SHIP_DEFS, SHIELD_CAP, SORTIE_POWER, HULL_RADIUS } from './player.js';
import { ROLL_MAGNET_TIME } from './pickups.js';
import { THREAT_RISE, THREAT_FALL } from './threat.js';
import { STAGE_BEATS, LANE_BEATS } from './stages.js';
import { PATH_HZ, PATH_SIZE } from './sector6.js';

const TICK = 1 / 120;
export const FIRE_GAP = 0.105,
  FIRE_GAP_FOCUS = 0.092;
export const ROLL_BUFFER = 0.22;

export const core = {
  reset() {
    this.mode = 'title';
    this.practiceStage = 0;
    this.time = 0;
    this.stage = 1;
    this.stageTime = 0;
    this.scroll = 0;
    this.score = 0;
    this.combo = 1;
    this.graze = 0;
    this._nextExtend = 0;
    this.flash = 0;
    this.wave = 0;
    this.wakeConversions = 0;
    this.stageGoal = [0, 62, 73, 82, 95, 100, 105];
    this.shipId = SHIP_DEFS[this.shipId] ? this.shipId : 'kestrel';
    this.selectedShip = SHIP_DEFS[this.shipId];
    this.player = {
      x: 270,
      y: 750,
      r: HULL_RADIUS[this.shipId],
      hp: 4,
      maxHp: 4,
      lives: 3,
      bombs: 2,
      power: SORTIE_POWER,
      level: SORTIE_POWER,
      shipId: this.shipId,
      weaponType: this.selectedShip.weapon,
      specialType: this.selectedShip.special,
      shield: this.shipId === 'manta' ? 1 : 0,
      maxShield: this.shipId === 'manta' ? 1 : 0,
      shieldCap: SHIELD_CAP,
      escorts: 0,
      escortSlots: [],
      sidewinder: 0,
      reflector: 0,
      signature: 0,
      orbitals: [],
      arsenal: 0,
      magnetBoost: 0,
      focus: false,
      invuln: 0,
      roll: 0,
      rollTime: 0.25,
      rollCooldown: 0,
      rollX: 0,
      rollY: -1,
      rollCharged: false,
      wake: 0,
      firePulse: 0,
      empTime: 0,
      vx: 0,
      vy: 0,
      rollReady: true,
    };
    this.enemies = [];
    this.bullets = [];
    this.shots = [];
    this.pickups = [];
    this.hazards = [];
    this.stats = {
      kills: 0,
      grazes: 0,
      shotsFired: 0,
      shotsHit: 0,
      pickups: 0,
      powerPeak: SORTIE_POWER,
      arsenalPeak: 0,
      bombsUsed: 0,
      rolls: 0,
      conversions: 0,
      hitsTaken: 0,
      livesLost: 0,
      bossesDefeated: 0,
      reactorsBroken: 0,
      scatters: 0,
      salvageRecovered: 0,
      salvageLost: 0,
      reflected: 0,
      orbitalEats: 0,
      flakEats: 0,
      squadronBonuses: 0,
    };
    this.summary = null;
    this.boss = null;
    this.events = [];
    this._seed = 20261942;
    this._acc = 0;
    this._beatIndex = 0;
    this._laneIndex = 0;
    this._transition = 0;
    this._transitionLength = INTERLUDE;
    this._fireClock = 0;
    this._comboClock = 0;
    this._id = 0;
    this._heldBeat = null;
    this._last = {};
    this._hitAudioClock = 0;
    this._missileClock = 0;
    this._rollSerial = 0;
    this._sidewinderClock = 0;
    this._signatureClock = 0;
    this._bonusIndex = 0;
    this._squads = new Map();
    this._squadId = 0;
    this._pickupId = 0;
    this._scavengerCall = 0;
    this._scavengerFlank = false;
    this.threat = 0;
    this._hpScale = 1;
    this._hazardId = 0;
    this._flakQueue = [];
    this.tells = [];
    this.medals = [];
    this._cue = {};
    this._droneSerial = 0;
    this.path = { x: new Float64Array(PATH_SIZE), y: new Float64Array(PATH_SIZE), head: 0, count: 0, size: PATH_SIZE, hz: PATH_HZ };
    this._shardBroken = 0;
    this._voidCount = 0;
    this._resetTempo();
    this._resetReserves();
    this._syncArsenal();
  },
  _start() {
    const best = this.best, id = this.shipId;
    this.reset();
    this.shipId = id;
    this.best = best;
    this.mode = 'playing';
    this._event('stage', 270, 170, 1);
  },
  update(dt, input = {}) {
    dt = this._clamp(Number.isFinite(dt) ? dt : 0, 0, 0.08);
    this.events = [];
    const pressed = k => !!input[k] && !this._last[k];
    if (['title', 'gameover', 'victory'].includes(this.mode)) {
      if (pressed('start') || pressed('fire')) this._start();
      this._last = { ...input };
      return;
    }
    if (pressed('pause')) {
      this.mode = this.mode === 'paused' ? 'playing' : 'paused';
      this._event('pause', this.player.x, this.player.y);
    }
    if (this.mode !== 'playing') {
      this._last = { ...input };
      return;
    }
    if (pressed('bomb')) this._bomb();
    if (pressed('roll')) this._rollWanted = ROLL_BUFFER;
    this._last = { ...input };
    this._acc = Math.min(0.16, this._acc + dt);
    let ticks = 0;
    while (this._acc >= TICK && ticks++ < 16) {
      this._acc -= TICK;
      const pace = this._tempo(TICK);
      if (this._rollWanted > 0) {
        this._rollWanted -= TICK;
        if (this._roll(input)) this._rollWanted = 0;
      }
      if (pace > 0) this._step(TICK * pace, input);
      if (this.mode !== 'playing') break;
    }
  },
  _step(h, input) {
    this.time += h;
    this.stageTime += h;
    this.scroll += h * SCROLL_RATE(this.stage);
    this._hitAudioClock = Math.max(0, this._hitAudioClock - h);
    this.flash = Math.max(0, this.flash - 2.2 * h);
    const p = this.player;
    const rolling = p.roll > 0;
    p.invuln = Math.max(0, p.invuln - h);
    p.roll = Math.max(0, p.roll - h);
    p.magnetBoost = Math.max(0, (p.magnetBoost || 0) - h);
    if (rolling && p.roll <= 0) p.magnetBoost = ROLL_MAGNET_TIME;
    p.rollCooldown = Math.max(0, p.rollCooldown - h);
    p.firePulse = Math.max(0, p.firePulse - 6 * h);
    if (p.roll <= 0) p.rollCharged = false;
    if (p.rollCooldown <= 0 && !p.rollReady) {
      p.rollReady = true;
      this._event('rollReady', p.x, p.y);
    }
    const open = this._targets();
    if (open) this._comboClock -= h;
    if (open && this._comboClock <= 0 && this.combo > 1) this.combo = Math.max(1, this.combo - h * 0.9);
    this._movePlayer(h, input);
    if (this.stage === 6) this._recordPath();
    this._fireClock -= h;
    this._missileClock = Math.max(0, this._missileClock - h);
    this._sidewinderClock = Math.max(0, this._sidewinderClock - h);
    this._signatureClock = Math.max(0, this._signatureClock - h);
    const firing = !!input.fire && this._transition <= 0 && (open || !this._heralding());
    if (firing && this._fireClock <= 0) {
      this._fire();
      this._fireClock = (p.focus ? FIRE_GAP_FOCUS : FIRE_GAP) * this._fireStretch();
    }
    if (firing) this._fireSupport();
    if (!input.fire) this._fireClock = Math.min(0, this._fireClock);
    this._updateArsenal(h, firing);
    if (this._transition > 0) {
      this._transition -= h;
      if (this._transition <= 0) this._advanceStage();
    } else if (!this.boss && this.stageTime >= this.stageGoal[this.stage]) this._spawnBoss();
    else if (!this.boss) {
      const beats = STAGE_BEATS[this.stage];
      while (this._beatIndex < beats.length && this.stageTime >= beats[this._beatIndex][0]) {
        this._spawnStageBeat(beats[this._beatIndex][1], this._beatDrops(beats[this._beatIndex][2]));
        this._beatIndex++;
      }
      if (this._heldBeat) this._releaseHeldBeat();
      this._callReserves(h, beats);
      const lanes = LANE_BEATS[this.stage];
      while (this._laneIndex < lanes.length && this.stageTime >= lanes[this._laneIndex][0]) {
        this._markLane([lanes[this._laneIndex][1]]);
        this._laneIndex++;
      }
    }
    {
      const want = this._threatTarget(), rate = want > this.threat ? THREAT_RISE : THREAT_FALL;
      this.threat += this._clamp(want - this.threat, -rate * h, rate * h);
    }
    if (this._scavengerCall && this.time >= this._scavengerCall) {
      this._scavengerCall = 0;
      if (this._transition <= 0 && !this.boss) this._launchScavengers(2, null, false, this._scavengerFlank ? this._salvageHeight() : null);
    }
    if (this.mode !== 'playing') return;
    this._updateEnemies(h);
    if (this.tells.length) this._updateTells(h);
    if (this.hazards.length || this._flakQueue.length || p.empTime > 0) this._updateHazards(h);
    this._updateBullets(h);
    this._applyReactorCover();
    this._updateShots(h);
    this._updatePickups(h);
    if (this.medals.length) this._updateMedals(h);
    this._collide();
    this._cleanup();
    this._enforceShotBudget();
  },
  _rand() {
    this._seed = (Math.imul(1664525, this._seed) + 1013904223) >>> 0;
    return this._seed / 4294967296;
  },
  _range(a, b) {
    return a + (b - a) * this._rand();
  },
  _clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  },
  _event(type, x, y, value) {
    this.events.push({ type, x, y, value });
  },
  _eventCoalesced(type, x, y, value) {
    const existing = this.events.find(event => event.type === type && event.value === value);
    if (existing) {
      existing.count = (existing.count || 1) + 1;
      return existing;
    }
    const event = { type, x, y, value, count: 1 };
    this.events.push(event);
    return event;
  },
  _cueReady(name, gap) {
    if ((this._cue[name] ?? -Infinity) > this.time - gap) return false;
    this._cue[name] = this.time;
    return true;
  },
};
