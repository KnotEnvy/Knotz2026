import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MANIFEST } from '../src/audio/manifest.js';
import { SCROLL_RATE, interludeAfter } from '../src/sim/constants.js';
import { BREATH } from '../src/timeline.js';
import { sectorAt } from '../src/campaign.js';
import { STAGES } from '../src/campaign.js';

const root = resolve(import.meta.dirname, '..'), RATE = 48000;
const names = Object.keys(MANIFEST.files), fetched = [];
globalThis.fetch = async url => {
  const file = String(url).split('/').at(-1).replace('.mp3', '');
  fetched.push(file);
  return { ok: true, arrayBuffer: async () => new Uint8Array(MANIFEST.files[file].bytes).fill(names.indexOf(file)).buffer };
};
const { AudioEngine } = await import('../src/audio/engine.js');
const { CUES } = await import('../src/audio/cues.js');
const { HANDLERS, PRIORITY } = await import('../src/audio/handlers.js');
const { MAX_VOICES, panOf } = await import('../src/audio/voices.js');
const { SECTORS, filesFor, keysOf } = await import('../src/audio/score.js');
const { findStart } = await import('../src/audio/bank.js');
const { nearAt } = await import('../src/audio/near.js');
const { ringOut } = await import('../src/audio/passes.js');
const { arrange } = await import('../src/gfx/core/atlas.js');
const listen = e => {
  const heard = [], play = e.audio.voices.play;
  e.audio.voices.play = function (name, ...rest) {
    const v = play.call(this, name, ...rest);
    if (v) heard.push(name);
    return v;
  };
  return { heard, count: n => heard.filter(x => x === n).length };
};

class Param {
  constructor(value) {
    this.value = value;
    this.calls = [];
  }
  setTargetAtTime(value, t, tc) {
    assert.ok(Number.isFinite(value) && Number.isFinite(t) && tc > 0);
    this.value = value;
    this.calls.push({ value, t });
  }
  setValueAtTime(value, t) {
    assert.ok(Number.isFinite(value) && t >= 0);
    this.value = this.set = value;
  }
  linearRampToValueAtTime(value, t) {
    assert.ok(Number.isFinite(value) && t >= 0);
    this.value = value;
  }
}
class Node {
  constructor(ctx, kind, params = {}) {
    this.ctx = ctx;
    this.kind = kind;
    this.outs = new Set();
    for (const [k, v] of Object.entries(params)) this[k] = new Param(v);
  }
  connect(to) {
    assert.ok(to);
    this.outs.add(to);
    return to;
  }
  disconnect() {
    this.outs.clear();
  }
}
class Source extends Node {
  start(at, offset = 0, length) {
    assert.ok(at >= this.ctx.currentTime - 1e-6, 'never scheduled in the past');
    assert.ok(offset >= 0 && (length === undefined || length > 0));
    Object.assign(this, { at, offset, length });
    this.ctx.started.push(this);
  }
  stop(at) {
    this.stopAt = at;
  }
}
class Context {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = RATE;
    this.state = 'suspended';
    this.destination = new Node(this, 'destination');
    this.started = [];
    this.resumes = 0;
    Context.made.push(this);
  }
  static made = [];
  createGain() {
    return new Node(this, 'gain', { gain: 1 });
  }
  createStereoPanner() {
    return new Node(this, 'pan', { pan: 0 });
  }
  createBiquadFilter() {
    return new Node(this, 'filter', { frequency: 350, Q: 1, gain: 0 });
  }
  createChannelSplitter() {
    return new Node(this, 'splitter', {});
  }
  createChannelMerger() {
    return new Node(this, 'merger', {});
  }
  createWaveShaper() {
    return new Node(this, 'shaper', {});
  }
  createDynamicsCompressor() {
    return new Node(this, 'compressor', { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 });
  }
  createBufferSource() {
    return new Source(this, 'source', { playbackRate: 1 });
  }
  decodeAudioData(data) {
    const file = names[new Uint8Array(data)[0]];
    return Promise.resolve({
      file,
      sampleRate: 8000,
      numberOfChannels: 2,
      length: Math.round(data.byteLength),
      duration: 999,
      getChannelData: () => silence,
    });
  }
  async resume() {
    this.resumes++;
    if (this.refuse) throw new Error('not allowed');
    this.state = 'running';
  }
  async suspend() {
    this.state = 'suspended';
  }
}
const silence = new Float32Array(1500),
  player = extra => ({ x: 270, y: 700, vx: 0, vy: 0, hp: 3, shipId: 'kestrel', level: 1, ...extra });
const field = extra => ({
  mode: 'playing',
  time: 5,
  stage: 1,
  stageTime: 5,
  stageGoal: [0, 60, 60, 60, 60, 60, 60],
  _transition: 0,
  player: player(),
  enemies: [],
  bullets: [],
  pickups: [],
  events: [],
  boss: null,
  ...extra,
});
async function engine({ screen = 'play', stage = 1 } = {}) {
  const audio = new AudioEngine(), ctx = new Context();
  ctx.state = 'running';
  audio.screen = screen;
  audio.game = field({ stage });
  await audio.attach(ctx);
  audio.update(audio.game, 0);
  await audio.settle();
  const names = () => audio.voices.live.map(v => v.name);
  const run = async (game, seconds) => {
    for (let i = 0; i < seconds * 4; i++) {
      step(game, 0.25);
      await audio.settle();
    }
  };
  const step = (game, seconds = 1 / 60) => {
    const frames = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < frames; i++) {
      ctx.currentTime += 1 / 60;
      if (game.mode === 'playing') {
        game.time += 1 / 60;
        game.stageTime += 1 / 60;
      }
      audio.update(game, 1 / 60);
      game.events = [];
    }
  };
  return { audio, ctx, names, step, run };
}
const send = (e, game, ...events) => {
  game.events = events;
  e.step(game);
};

test('every cue has a render, a level and a bus; every render has a cue', async () => {
  const { audio } = await engine();
  assert.deepEqual(Object.keys(CUES).sort(), Object.keys(MANIFEST.cues).sort());
  for (const [name, cue] of Object.entries(CUES)) {
    assert.ok(audio.mixer.groups.has(cue.bus), name);
    assert.ok(cue.level <= -7 && cue.level >= -30, name);
    assert.ok(cue.max >= 1, name);
    for (const bus of Object.keys(cue.duck ?? {})) assert.ok(audio.mixer.groups.has(bus), name);
    for (const [at, seconds] of MANIFEST.cues[name].takes)
      assert.ok(at >= MANIFEST.sync.start && at + seconds <= MANIFEST.files[MANIFEST.cues[name].file].seconds, name);
  }
});

test('sounds that repeat constantly have several takes and never play the same one twice running', async () => {
  const { audio } = await engine();
  for (const name of ['gun.kestrel', 'gun.manta', 'gun.wraith', 'hit.chip', 'hit.rail', 'boom.small', 'aurelia.shot']) {
    const count = MANIFEST.cues[name].takes.length;
    assert.ok(count >= 4, name);
    let last = -1;
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const take = audio.voices.take(name, count);
      assert.notEqual(take, last);
      seen.add(take);
      last = take;
    }
    assert.equal(seen.size, count, name);
  }
});

const QUIET = new Set([
  'hit', 'graze', 'rollReady', 'enemyDown', 'special', 'shipSelect', 'stage', 'pause', 'summary', 'gameover', 'victory', 'actTwo', 'actTwoComplete',
  'stationTurretDown', 'mirrorEscortDown', 'empClear', 'shardCurtain', 'wingBreak', 'mirrorShatter',
]);
test('every event the game emits is voiced or deliberately silent', () => {
  const source = [
      'src/game.js',
      ...readdirSync(join(root, 'src/sim'), { recursive: true })
        .filter(f => f.endsWith('.js'))
        .map(f => join('src/sim', f)),
    ]
      .map(f => readFileSync(join(root, f), 'utf8'))
      .join('\n'),
    emitted = new Set([...source.matchAll(/(?:_event\(|events\.push\(\{type:)["'](\w+)["']/g)].map(m => m[1]));
  assert.ok(emitted.size > 40);
  for (const type of emitted) assert.ok(HANDLERS[type] || QUIET.has(type), 'unhandled event: ' + type);
  for (const type of PRIORITY) assert.ok(HANDLERS[type], type);
});

test('every handler plays without error and only known cues', async () => {
  for (const type of Object.keys(HANDLERS)) {
    if (type === 'wreckDown' || type === 'sleeper') continue;
    const home = { reactorOpen: 2, reactorBreak: 2, broadside: 4, empPulse: 5, mirrorCopy: 6, mirrorMemory: 6, mirrorEscortDown: 6, tetherLaunch: 6, sovereignGrow: 6, sluice: 2, fullPower: 4, fullStrike: 4, powerFade: 4, hunters: 4, crane: 2, sleeper: 3, tug: 4, duckling: 4, balloonist: 5, copycat: 6 }[type],
      boss = /^boss/.test(type) || home, e = await engine({ stage: home ?? 1 }),
      game = field({ stage: e.audio.game.stage, stageTime: boss ? 50 : /^deck/.test(type) ? 1 : 5 }), warn = console.warn, warnings = [];
    e.step(game);
    await e.audio.settle();
    console.warn = (...a) => warnings.push(a.join(' '));
    try {
      send(e, game, { type, x: 200, y: 300, value: 1 });
    } finally {
      console.warn = warn;
    }
    assert.deepEqual(warnings, [], type);
    assert.ok(e.names().length, type + ' is silent');
  }
});

test('danger is served first and survives a flood of combat', async () => {
  const e = await engine(), game = field(),
    noise = Array.from({ length: 80 }, (_, i) => ({ type: ['chipHit', 'explode', 'missileHit', 'graze'][i % 4], x: i * 6, y: 200, value: 'ace' }));
  for (let i = 0; i < 40; i++) {
    send(e, game, ...noise);
    assert.ok(e.audio.voices.live.length <= MAX_VOICES);
  }
  send(e, game, ...noise, { type: 'lane', x: 270, y: 0, value: 0 }, { type: 'playerHit', x: 270, y: 700 });
  assert.ok(e.names().includes('alert.lane') && e.names().includes('player.hit'));
  assert.ok(
    e.audio.mixer.groups.get('gun').node.gain.value < 0.5 && e.audio.mixer.groups.get('music').node.gain.value < 0.5,
    'danger ducks the gun and the music',
  );
  e.step(game, 3);
  assert.equal(e.audio.mixer.groups.get('gun').node.gain.value, 1);
});

test('an event batch plays once however often it is presented', async () => {
  const e = await engine(), game = field();
  game.events = [{ type: 'extend', x: 270, y: 300 }];
  e.audio.update(game, 0);
  e.audio.update(game, 0);
  assert.equal(e.names().filter(n => n === 'extend').length, 1);
});

test('position on screen becomes position in stereo', () => {
  assert.ok(panOf(0) < -0.5 && panOf(540) > 0.5 && panOf(270) === 0 && panOf(NaN) === 0);
});

test('the siren is locked to the boss warning and stops with it', async () => {
  const e = await engine(), game = field({ time: 48, stageTime: 48 });
  await e.run(game, 9.5);
  assert.equal(e.names().filter(n => n === 'alert.boss').length, 1);
  assert.equal(e.audio.state.piece, 'warning');
  const siren = e.audio.voices.live.find(v => v.name === 'alert.boss');
  game.mode = 'paused';
  e.audio.setScreen('pause');
  e.step(game);
  assert.ok(siren.stopped);
  game.mode = 'playing';
  e.audio.setScreen('play');
  e.step(game, 0.1);
  const again = e.audio.voices.live.find(v => v.name === 'alert.boss' && !v.stopped);
  assert.ok(again && again.source.offset > MANIFEST.cues['alert.boss'].takes[0][0] + 0.3, 'resumes where the warning is');
});

test('a boss with a picture of her arrival is heard coming, once, and again after a pause', async () => {
  for (const [stage, name] of [[1, 'vesper'], [2, 'aurelia'], [3, 'crown'], [4, 'leviathan'], [5, 'halcyon'], [6, 'sovereign']]) {
    const e = await engine({ stage }), game = field({ stage, time: 50, stageTime: 50 }), { count } = listen(e), cue = name + '.arrive';
    await e.run(game, 6.5);
    assert.equal(count(cue), 0);
    await e.run(game, 2.75);
    assert.equal(count(cue), name ? 1 : 0);
    if (name) {
      game.mode = 'paused';
      e.audio.setScreen('pause');
      e.step(game);
      game.mode = 'playing';
      e.audio.setScreen('play');
      e.step(game, 0.1);
      const again = e.audio.voices.live.find(v => v.name === cue && !v.stopped);
      assert.ok(again.source.offset > MANIFEST.cues[cue].takes[0][0] + 0.1, 'and picks up where the warning is');
    }
    game.stageTime = 60;
    game.boss = { x: 270, y: -145, hp: 100, phase: 1, age: 0 };
    send(e, game, { type: 'bossEnter', x: 270, y: 285, value: stage });
    assert.equal(count('boss.enter'), name ? 0 : 1);
  }
});

test('LEVIATHAN is seen twice by lightning, and heard with it: thunder, then thunder that is her hull', async () => {
  const e = await engine({ stage: 4 }), game = field({ stage: 4, time: 56, stageTime: 56 }), heard = [], play = e.audio.voices.play;
  e.audio.voices.play = function (name, ...rest) {
    if (/^(alert.boss|leviathan.arrive)$/.test(name) || (name === 'thunder' && rest[1].gain > 0)) heard.push([name, game.stageTime]);
    return play.call(this, name, ...rest);
  };
  await e.run(game, 3.8);
  assert.deepEqual(heard.map(h => h[0]), ['alert.boss', 'thunder', 'leviathan.arrive']);
  const [siren, first, second] = heard.map(h => h[1]);
  assert.ok(Math.abs(first - siren - 0.9) < 0.05 && Math.abs(second - siren - 2.2) < 0.05, [first - siren, second - siren].join());
});

test('it rains over the harbour, harder as the storm comes up, and nowhere else', async () => {
  const rain = async (stage, stageTime) => {
    const e = await engine({ stage }), game = field({ stage, time: stageTime, stageTime });
    await e.run(game, 0.5);
    return e.audio.scape.loops.get('downpour')?.db ?? -60;
  };
  const [early, late, reef] = [await rain(2, 12), await rain(2, 60), await rain(1, 60)];
  assert.ok(early > -28 && late > early + 3 && late <= -22, [early, late].join());
  assert.equal(reef, -60);
});

test('each letter of the flagship on the warning ticks once, and none when effects are reduced', async () => {
  for (const steady of [false, true]) {
    const e = await engine(), game = field({ time: 48, stageTime: 48, steady }), play = e.audio.voices.play;
    let ticks = 0;
    e.audio.voices.play = function (name, ...rest) {
      ticks += name === 'ui.tick';
      return play.call(this, name, ...rest);
    };
    await e.run(game, 14);
    assert.equal(ticks, steady ? 0 : sectorAt(game.stage).flagship.replace(/\s/g, '').length);
  }
});

test('a chain that falls is heard falling; a chain too short to lose is not', async () => {
  for (const [combo, notes] of [[6, 3], [1.2, 0]]) {
    const e = await engine(), game = field({ combo }), rates = [], play = e.audio.voices.play;
    await e.run(game, 0.5);
    e.audio.voices.play = function (name, now, options) {
      if (name === 'medal') rates.push(options.rate);
      return play.call(this, name, now, options);
    };
    game.combo = 1 + (combo - 1) * 0.4;
    send(e, game, { type: 'shieldHit', x: 200, y: 600, value: 1 });
    assert.equal(rates.length, notes);
    assert.ok(rates.every((r, i) => !i || r < rates[i - 1]));
  }
});

test('music follows its form to the sample with whole-sample bars at 44.1 and 48 kHz', async () => {
  for (const [name, piece] of Object.entries(MANIFEST.music))
    for (const s of Object.values(piece.sections)) {
      for (const c of s.chunks) {
        for (const rate of [44100, 48000]) assert.ok(Math.abs(c.seconds * rate - Math.round(c.seconds * rate)) < 1e-3, name);
        assert.ok(c.full > c.seconds, 'overlaps what follows');
      }
      assert.ok(Math.abs(s.chunks.reduce((a, c) => a + c.seconds, 0) - s.seconds) < 1e-5);
    }
  const e = await engine(), game = field({ time: 0, stageTime: -9999 }), parts = new Map(),
    { order, loop } = MANIFEST.music.sector1;
  for (let i = 0; i < 4 * 150; i++) {
    await e.run(game, 0.25);
    for (const p of e.audio.score.deck.parts) parts.set(p.from, p);
  }
  const played = [...parts.values()].sort((a, b) => a.from - b.from),
    sections = played.filter((p, i) => !i || p.start !== played[i - 1].start).map(p => p.section);
  assert.deepEqual(sections.slice(0, order.length + 2), [...order, ...order.slice(loop, loop + 2)]);
  for (let i = 1; i < played.length; i++) assert.ok(Math.abs(played[i].from - played[i - 1].end) < 1e-9);
  for (const p of played) {
    assert.equal(p.sources.length, 2);
    assert.equal(new Set(p.sources.map(s => s.source.at)).size, 1, 'stems start together');
  }
});

test('only the music in use stays decoded', async () => {
  const e = await engine(), game = field({ time: 0, stageTime: -9999 }), { bank } = e.audio,
    held = () => [...bank.ready.keys()].filter(k => k.startsWith('music-sector1')).length,
    total = Object.values(MANIFEST.music.sector1.sections).reduce((a, s) => a + s.chunks.length * 2, 0);
  let most = 0;
  for (let i = 0; i < 60; i++) {
    await e.run(game, 1);
    most = Math.max(most, held());
  }
  assert.ok(most <= 6 && most < total, 'held ' + most + ' of ' + total);
  assert.ok(![...bank.ready.keys()].some(k => k.startsWith('music-title')));
});

test('a chunk that arrives late joins in time instead of shifting the music', async () => {
  const e = await engine(), game = field({ time: 0, stageTime: -9999 });
  await e.run(game, 2);
  const { deck } = e.audio.score, bank = e.audio.bank, has = bank.has;
  bank.has = () => false;
  e.step(game, 5.5);
  bank.has = has;
  e.step(game, 0.1);
  const [first, second] = deck.parts;
  assert.equal(second.section, 'verse');
  assert.ok(second.from > first.end);
  assert.ok(Math.abs(second.start - first.end) < 1e-9);
});

test('the music rises with the action and settles afterwards', async () => {
  const e = await engine(), game = field({ time: 0, stageTime: -9999 });
  e.step(game, 5);
  assert.equal(e.audio.score.level, 'calm');
  const calm = e.audio.score.deck.stems.fire.gain.value;
  game.enemies = Array.from({ length: 12 }, () => ({ y: 200, type: 'dart' }));
  game.bullets = Array.from({ length: 20 }, () => ({ x: 1, y: 1, age: 9, kind: 'red' }));
  e.step(game, 3);
  assert.equal(e.audio.score.level, 'full');
  assert.ok(e.audio.score.deck.stems.fire.gain.value > calm * 3);
  game.enemies = [];
  game.bullets = [];
  e.step(game, 1);
  assert.equal(e.audio.score.level, 'full', 'does not flap');
  e.step(game, 5);
  assert.equal(e.audio.score.level, 'calm');
});

test('each boss theme follows the boss phases, then a breath, the fanfare and the next piece in turn', async () => {
  for (const stage of [1, 2, 3, 4, 5]) {
    const { boss: piece } = SECTORS[stage], next = SECTORS[stage + 1].field;
    const e = await engine({ stage }), game = field({ stage, time: 58, stageTime: 58 }),
      { phases, order } = MANIFEST.music[piece];
    await e.run(game, 1);
    game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 0 };
    await e.run(game, 0.5);
    assert.equal(e.audio.state.piece, stage === 3 ? 'warning' : piece, 'THE CROWN breaks the water before her music');
    game.boss.age = 1;
    await e.run(game, 0.5);
    assert.equal(e.audio.state.piece, piece);
    assert.equal(e.audio.state.section, order[0]);
    await e.run(game, 6);
    assert.equal(e.audio.state.section, phases[1][0]);
    for (const phase of [2, 3]) {
      game.boss.phase = phase;
      await e.run(game, 1);
      assert.equal(e.audio.state.section, phases[phase][0]);
    }
    game.boss = null;
    for (let i = 0; i < 11; i++) {
      game._transition = 3.5 - i * 0.25;
      await e.run(game, 0.25);
      assert.ok(!/^clear/.test(e.audio.score.stinger?.piece), 'the explosion is left alone');
    }
    game._transition = 0.55;
    await e.run(game, 0.5);
    assert.equal(e.audio.score.stinger?.piece, fanfare(stage));
    assert.equal(e.audio.state.piece, null);
    game.stage = stage + 1;
    game.stageTime = 0;
    game._transition = 0;
    await e.run(game, 1);
    assert.equal(e.audio.state.piece, null, 'the fanfare finishes');
    await e.run(game, 4);
    assert.equal(e.audio.state.piece, next);
  }
});

test('a boss started cold from the hangar opens with its entrance even when its music arrives late', async () => {
  for (const [stage, { boss: piece }] of Object.entries(SECTORS).map(([k, v]) => [Number(k), v])) {
    const e = await engine({ screen: 'hangar', stage: 1 }), { bank } = e.audio,
      game = field({ stage, time: 0, stageTime: 60, practiceStage: stage, boss: { x: 270, y: 150, hp: 100, phase: 1, age: 0 } }),
      has = bank.has;
    bank.has = keys => !keys.some(k => k.startsWith('music-' + piece)) && has.call(bank, keys);
    e.audio.setScreen('play');
    game.events = [{ type: 'bossEnter', x: 270, y: 100, value: 1 }];
    e.step(game);
    assert.ok(e.names().includes('boss.enter'), 'the arrival is heard');
    const wait = async seconds => {
      for (let i = 0; i < seconds * 4; i++) {
        game.boss.age += 0.25;
        await e.run(game, 0.25);
      }
    };
    await wait(2.5);
    assert.equal(e.audio.state.piece, null);
    bank.has = has;
    await wait(0.25);
    assert.equal(e.audio.state.piece, piece);
    assert.equal(e.audio.state.section, MANIFEST.music[piece].order[0]);
  }
});

test('sounds that belong to a boss are only held while one is near', async () => {
  const e = await engine({ stage: 2 }), game = field({ stage: 2, stageTime: 10 }), held = f => e.audio.bank.ready.has(f);
  await e.run(game, 0.5);
  assert.ok(held('sfx-weather') && held('amb-harbour') && !held('sfx-boss') && !held('sfx-aurelia') && !held('amb-reef'));
  game.stageTime = 50;
  await e.run(game, 0.5);
  assert.ok(held('sfx-boss') && held('sfx-aurelia') && held('amb-furnace'));
});

test('the sounds of a mid-boss stay as long as it can be heard and make room for the boss', async () => {
  const e = await engine({ stage: 2 }), game = field({ stage: 2, stageTime: 10 }), held = () => e.audio.bank.ready.has('sfx-dropforge') && e.audio.bank.ready.has('sfx-dropforge-wide');
  await e.run(game, 0.5);
  assert.ok(held());
  game.stageTime = 50;
  game.enemies = [{ type: 'mini', x: 270, y: 200, age: 5, fireAt: 99 }];
  await e.run(game, 0.5);
  assert.ok(held() && e.audio.bank.ready.has('sfx-aurelia'));
  game.enemies = [];
  await e.run(game, 0.5);
  assert.ok(!e.audio.bank.ready.has('sfx-dropforge') && !e.audio.bank.ready.has('sfx-dropforge-wide'));
});

test('a boss with nothing left keeps her music until she falls, and the sector does not strike up again', async () => {
  for (const practiceStage of [0, 2]) {
    const e = await engine({ stage: 2 }), boss = { x: 270, y: 150, hp: 100, phase: 3, age: 9 }, game = field({ stage: 2, stageTime: 60, practiceStage, boss });
    await e.run(game, 2);
    assert.equal(e.audio.state.piece, 'aurelia');
    boss.hp = 0;
    e.step(game, 0.05);
    assert.equal(e.audio.state.piece, 'aurelia');
    game.boss = null;
    game._transition = 6;
    send(e, game, { type: 'bossDown', x: 270, y: 150, value: 2 });
    await e.run(game, 1);
    assert.equal(e.audio.state.piece, null);
  }
});

test('thunder follows each lightning strike once', async () => {
  const e = await engine({ stage: 2 }), game = field({ stage: 2, time: 0, stageTime: 0 }), strikes = new Set(),
    { lightningAt } = await import('../src/timeline.js'), play = e.audio.voices.play;
  let heard = 0;
  e.audio.voices.play = function (name, ...rest) {
    if (name === 'thunder') heard++;
    return play.call(this, name, ...rest);
  };
  for (let i = 0; i < 120; i++) {
    e.step(game, 0.25);
  }
  for (let t = 0; t <= game.time; t += 1 / 60) {
    const s = lightningAt(t, 2);
    if (s) strikes.add(s.id);
  }
  assert.ok(strikes.size > 2);
  assert.equal(heard, strikes.size);
});

test('ordinary combat never ducks the music; danger and large blasts do', () => {
  for (const [name, { duck }] of Object.entries(CUES))
    if (/^(gun|hit|shot|pick|water|missile|graze)|boom\.(small|medium)|power\.up|squadron/.test(name)) assert.ok(!duck?.music, name);
  for (const name of ['alert.lane', 'alert.charge', 'crown.lock', 'halcyon.lattice', 'halcyon.charge']) {
    const { duck } = CUES[name];
    assert.ok(duck.melody[0] <= -8 && duck.music[0] >= -3 && duck.player[0] < -4, name + ' clears the tune and the rewards, not the band');
  }
  for (const name of ['player.hit', 'player.lost', 'boom.large', 'boom.boss', 'bomb.nova'])
    assert.ok(CUES[name].duck.music[0] < -2, name);
});

test('warnings are few: each has a cooldown and the last hull point is announced once', async () => {
  const e = await engine(), game = field(), heard = [];
  const play = e.audio.voices.play;
  e.audio.voices.play = function (name, ...rest) {
    const v = play.call(this, name, ...rest);
    if (v) heard.push(name);
    return v;
  };
  for (let i = 0; i < 20; i++) {
    send(e, game, { type: 'lane', x: 200, y: 0 }, { type: 'lanceLock', x: 200, y: 90 });
    e.step(game, 0.5);
  }
  assert.deepEqual(
    [heard.filter(n => n === 'alert.lane').length, heard.filter(n => n === 'alert.charge').length],
    [2, 20],
    'lanes are rare, every lock-on is heard',
  );
  game.player.hp = 1;
  e.step(game, 8);
  assert.equal(heard.filter(n => n === 'critical').length, 1);
  game.player.hp = 3;
  e.step(game, 10);
  game.player.hp = 1;
  e.step(game, 1);
  assert.equal(heard.filter(n => n === 'critical').length, 2);
});

test('rewards never pile up and step back in heavy fighting; a new blast shortens the last', async () => {
  const e = await engine(), game = field(), rewards = () => e.audio.voices.live.filter(v => v.kind === 'reward' && !v.stopped),
    level = v => v.level.gain.value / 10 ** (v.base / 20);
  send(e, game, { type: 'pickup', x: 200, y: 0, value: 'power' });
  const loud = level(rewards()[0]);
  for (let i = 0; i < 12; i++) {
    send(
      e,
      game,
      { type: 'pickup', x: 200, y: 0, value: 'score' },
      { type: 'salvageRecover', x: 200, y: 0 },
      { type: 'pickup', x: 200, y: 0, value: 'power' },
    );
    assert.ok(rewards().length <= 3);
    e.step(game, 0.05);
  }
  game.enemies = Array.from({ length: 14 }, () => ({ y: 200, type: 'dart' }));
  e.step(game, 4);
  send(e, game, { type: 'pickup', x: 200, y: 0, value: 'power' });
  assert.ok(level(rewards()[0]) < loud * 0.8);
  send(e, game, { type: 'explode', x: 1, y: 1, value: 'mini' });
  e.step(game, 0.6);
  const first = e.audio.voices.live.find(q => q.name === 'boom.huge');
  send(e, game, { type: 'explode', x: 1, y: 1, value: 'mini' });
  assert.ok(first.stopped);
});

test('rewards that come together are one figure: the first is whole, the next follow lower, the rest are folded in', async () => {
  const e = await engine(), game = field(), heard = [], play = e.audio.voices.play;
  e.audio.voices.play = function (name, now, options) {
    heard.push([name, options?.delay ?? 0, options?.gain ?? 0]);
    return play.call(this, name, now, options);
  };
  await e.run(game, 0.5);
  heard.length = 0;
  send(e, game, ...['power', 'shield', 'score', 'bomb', 'escort'].map(value => ({ type: 'pickup', x: 200, y: 0, value })));
  assert.deepEqual(heard.map(h => h[0]), ['pick.power', 'pick.shield', 'pick.score']);
  assert.deepEqual(heard.map(h => h[2]), [0, -4, -4]);
  heard.forEach((h, i) => assert.ok(Math.abs(h[1] - 0.12 * i) < 1e-6));
  e.step(game, 2);
  heard.length = 0;
  send(e, game, { type: 'powerUp', x: 200, y: 0, value: 2 }, { type: 'pickup', x: 200, y: 0, value: 'power' });
  assert.deepEqual(heard.map(h => h[0]), ['pick.power', 'power.up'], 'the gain comes after what gave it');
  e.step(game, 2);
  heard.length = 0;
  send(e, game, { type: 'pickup', x: 200, y: 0, value: 'power' });
  e.step(game, 0.4);
  send(e, game, { type: 'pickup', x: 200, y: 0, value: 'power' }, { type: 'extend', x: 200, y: 0 });
  assert.deepEqual(heard.filter(h => h[0] !== 'medal').map(h => [h[0], h[2]]), [['pick.power', 0], ['extend', 0], ['pick.power', -4]]);
});

test('the first pickup speaks whole after a squadron bonus, and what comes with it does not cut it short', async () => {
  const e = await engine(), game = field(), { voices } = e.audio, gains = {}, play = voices.play;
  await e.run(game, 0.5);
  voices.play = function (name, now, options) {
    gains[name] = options.gain;
    return play.call(this, name, now, options);
  };
  send(e, game, { type: 'squadronBonus', x: 200, y: 0, value: 5 });
  e.step(game, 0.6);
  send(e, game, ...['power', 'shield', 'score'].map(value => ({ type: 'pickup', x: 200, y: 0, value })));
  const first = voices.live.find(v => v.name === 'pick.power');
  assert.deepEqual([gains['pick.power'], gains['pick.shield'], gains['pick.score']], [0, -4, -4]);
  assert.ok(first.end - first.start > 0.4, 'the first keeps its two notes');
  const loud = n => voices.live.find(v => v.name === n), start = loud('pick.shield');
  assert.ok(start.level.gain.calls[0].t > start.start + 0.08 && start.level.gain.calls[0].value < start.level.gain.set, 'a shield behind it keeps its edge');
  assert.equal(loud('pick.score').level.gain.set, undefined);
});

test('lines that will burn are marked low and dark the moment they show', async () => {
  const e = await engine({ stage: 6 }), game = field({ stage: 6, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 2, age: 9, mirrorAt: 99 } });
  await e.run(game, 0.3);
  send(e, game, { type: 'laserWarn', x: 270, y: 450, count: 4 });
  const [mark, run] = ['alert.lines', 'alert.charge'].map(n => e.audio.voices.live.find(v => v.name === n));
  assert.ok(mark.start <= e.ctx.currentTime && mark.source.playbackRate.value < 1);
  const [tone] = run.source.outs;
  assert.ok(tone.type === 'lowpass' && tone.frequency.value < 600 && tone.outs.has(run.level));
});

test('the mirror grips what it aims with, and four beams at once open with the full blast and fall', async () => {
  const e = await engine({ stage: 6 }),
    boss = { x: 270, y: 150, hp: 100, phase: 2, age: 9, mirrorAt: 99, weapons: [{ type: 'power', ox: -60, oy: 0, fireAt: 9.3 }, { type: 'escort', ox: 60, oy: 0, fireAt: 9.3 }] },
    game = field({ stage: 6, stageTime: 60, boss }), heard = [], play = e.audio.voices.play;
  await e.run(game, 0.3);
  assert.equal(e.names().filter(n => n === 'alert.aim').length, 1);
  e.audio.voices.play = function (name, now, options) {
    const v = play.call(this, name, now, options);
    if (v && name === 'sovereign.beam') heard.push([options.take, v]);
    return v;
  };
  send(e, game, { type: 'laserFire', x: 270, y: 450, count: 4 });
  assert.deepEqual(heard.map(h => h[0]), [0, 3]);
  assert.ok(heard[0][1].stopped && heard[1][1].start > heard[0][1].start);
});

test('what a boss was winding up ends with it, and nothing new is announced', async () => {
  for (const [stage, warn, cue] of [[3, 'lanceLock', 'crown.lock'], [5, 'laserWarn', 'halcyon.lattice'], [5, 'empCharge', 'halcyon.charge'], [6, 'laserWarn', 'alert.charge']]) {
    const e = await engine({ stage }), game = field({ stage, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 3, age: 9 } });
    await e.run(game, 0.5);
    const { count } = listen(e);
    send(e, game, { type: warn, x: 270, y: 150 });
    const rising = e.audio.voices.live.find(v => v.name === cue);
    assert.ok(rising && !rising.stopped, cue);
    send(e, game, { type: 'bossDown', x: 270, y: 150, value: stage }, { type: warn, x: 270, y: 150 });
    assert.ok(rising.stopped, cue + ' is cut');
    assert.equal(count(cue), 1);
  }
});

test('shots that do not get through LEVIATHAN glance off', async () => {
  const e = await engine({ stage: 4 }), game = field({ stage: 4, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 1, age: 9, turretsAlive: 2 } });
  await e.run(game, 0.5);
  const { count } = listen(e);
  send(e, game, { type: 'bossArmorHit', x: 270, y: 150, value: 'boss' });
  assert.deepEqual([count('leviathan.deflect'), count('hit.armour'), count('hit.core')], [1, 0, 0]);
  e.step(game, 1);
  send(e, game, { type: 'bossCoreHit', x: 270, y: 150, value: 'boss' });
  assert.deepEqual([count('leviathan.deflect'), count('hit.core')], [1, 1]);
  const ring = () => e.audio.voices.live.findLast(v => v.name === 'hit.core'), first = ring(), loud = first.level.gain.value;
  for (let i = 0; i < 12; i++) {
    e.step(game, 0.09);
    send(e, game, { type: 'chipHit', x: 200, y: 150, value: 'hullTurret' });
  }
  assert.ok(count('hit.core') > 1 && count('hit.chip') === 0, 'her guns are hurt like her core');
  assert.ok(ring().level.gain.value < loud * 0.7 && ring().source.playbackRate.value > first.source.playbackRate.value, 'the first rings longest');
});

test('beams answer one warning in several ways, and the last bay of HALCYON tears', async () => {
  for (const [stage, beam, warning] of [[5, 'halcyon.beam', 'halcyon.lattice'], [6, 'sovereign.beam', 'alert.charge']]) {
    const e = await engine({ stage }), game = field({ stage, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 2, age: 9, baysAlive: 1 } }),
      takes = [], play = e.audio.voices.play;
    await e.run(game, 0.5);
    e.audio.voices.play = function (name, now, options) {
      if (name === beam) takes.push(options.take);
      return play.call(this, name, now, options);
    };
    const { count } = listen(e);
    for (let i = 0; i < 6; i++) {
      send(e, game, { type: 'laserWarn', x: 270, y: 150 });
      e.step(game, 0.9);
      send(e, game, { type: 'laserFire', x: 200, y: 150 }, { type: 'laserFire', x: 340, y: 150 });
      e.step(game, 1.1);
    }
    assert.equal(takes.length, 6);
    assert.equal(new Set(takes).size, MANIFEST.cues[beam].takes.length);
    assert.ok(takes.every((take, i) => take !== takes[i - 1]));
    assert.equal(count(warning), 6);
    if (stage === 6) {
      takes.length = 0;
      game.boss.phase = 1;
      for (let i = 0; i < 5; i++) {
        send(e, game, { type: 'laserFire', x: 200, y: 150 });
        e.step(game, 1.9);
      }
      assert.ok(takes.length === 5 && !takes.includes(2), 'no glass falls before the glass is broken');
      continue;
    }
    send(e, game, { type: 'bayDown', x: 200, y: 150, value: 'boss' });
    game.boss.baysAlive = 0;
    send(e, game, { type: 'bayDown', x: 200, y: 150, value: 'boss' });
    assert.deepEqual([count('halcyon.bay'), count('halcyon.tear')], [1, 1]);
  }
});

test('the route chart is left to the sting and the air of the place, and flight starts the sector at once', async () => {
  const e = await engine(), { count } = listen(e),
    game = field({ time: 58, stageTime: 58 }),
    still = async s => {
      for (let i = 0; i < s * 60; i++) {
        e.ctx.currentTime += 1 / 60;
        e.audio.update(game, 1 / 60);
        if (i % 15 === 0) await e.audio.settle();
      }
    };
  await e.run(game, 1);
  game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 0 };
  await e.run(game, 2);
  game.boss = null;
  for (let i = 0; i < 14; i++) {
    game._transition = 3.5 - i * 0.25;
    await e.run(game, 0.25);
  }
  Object.assign(game, { stage: 2, stageTime: 0, _transition: 0 });
  await still(3.4);
  assert.equal(e.audio.state.piece, null);
  assert.equal(count('card.2'), 1);
  assert.ok(e.audio.scape.loops.get('harbour').db > -20, 'the harbour is heard alone');
  await still(3);
  assert.equal(e.audio.state.piece, 'interlude', 'a chart that has to wait gets music');
  e.step(game, 0.1);
  assert.equal(e.audio.state.piece, 'sector2');
  assert.ok(e.ctx.currentTime - e.audio.score.deck.parts[0].start < 0.1);
  assert.equal(count('card.2'), 1);
});

test('Act I closes with its own interlude', async () => {
  const e = await engine({ stage: 3 }), length = 6.5,
    game = field({ stage: 3, time: 58, stageTime: 58, _transitionLength: length }), seen = [];
  await e.run(game, 1);
  game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 0 };
  await e.run(game, 2);
  game.boss = null;
  for (let left = length; left > 0; left -= 0.25) {
    game._transition = left;
    await e.run(game, 0.25);
    seen.push(e.audio.state.piece);
  }
  Object.assign(game, { stage: 4, stageTime: 0, _transition: 0, _transitionLength: 0 });
  e.step(game);
  seen.push(e.audio.state.piece);
  for (let i = 0; i < 144; i++) {
    e.ctx.currentTime += 1 / 60;
    e.audio.update(game, 1 / 60);
    if (i % 15 === 0) await e.audio.settle();
    seen.push(e.audio.state.piece);
  }
  for (let i = 0; i < 24; i++) {
    await e.run(game, 0.25);
    seen.push(e.audio.state.piece);
  }
  assert.deepEqual(
    seen.filter((x, i) => x !== seen[i - 1]),
    [null, 'actbreak', null, 'sector4'],
  );
});

test('beating the last boss leads from the fanfare into the ending, which resolves and stops; practice does not', async () => {
  for (const [practiceStage, piece] of [[0, 'ending'], [6, 'interlude']]) {
    const e = await engine({ stage: 6 }), game = field({ stage: 6, time: 58, stageTime: 58, practiceStage });
    await e.run(game, 1);
    game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 0 };
    await e.run(game, 2);
    assert.equal(e.audio.state.piece, 'sovereign');
    game.boss = null;
    game._transitionLength = 9.5;
    let dawn = null;
    for (let i = 0; i < 37; i++) {
      game._transition = 9.5 - i * 0.25;
      await e.run(game, 0.25);
      if (e.audio.score.stinger?.piece === 'dawn') dawn ??= i * 0.25;
    }
    assert.ok(dawn > 1.5 && dawn < 2.6, 'the sunrise has its own music');
    game._transition = 0;
    game.mode = 'victory';
    game.summary = { outcome: 'victory' };
    await e.run(game, 2);
    assert.equal(e.audio.score.stinger?.piece, 'victory');
    assert.equal(e.audio.state.piece, null);
    await e.run(game, 9);
    assert.equal(e.audio.state.piece, piece);
    if (piece === 'ending') {
      const seen = new Set();
      for (let i = 0; i < 60; i++) {
        await e.run(game, 1);
        seen.add(e.audio.state.section);
      }
      assert.deepEqual([...seen], [...MANIFEST.music.ending.order.slice([...seen][0] === 'home' ? 0 : 1), null]);
      await e.run(game, 20);
      assert.equal(e.audio.state.piece, null, 'nothing starts after it');
    }
  }
});

test('a held trigger opens, settles into a darker run, opens again on contact or a power rise, and rings out on release', async () => {
  const e = await engine(), game = field(),
    gun = n => e.audio.voices.live.filter(v => v.name === 'gun.kestrel' + n && !v.stopped),
    level = v => 20 * Math.log10(v.level.gain.value) - v.base;
  const fire = (seconds, ...also) => {
    for (let i = 0; i < seconds * 10; i++) {
      send(e, game, { type: 'shoot', x: 270, y: 700 }, ...also);
      e.step(game, 5 / 60);
    }
  };
  fire(0.2);
  assert.equal(gun('').length, 1);
  const [front] = gun('.loop'), [run] = gun('.run');
  assert.ok(front.source.loop && run.source.loop);
  assert.ok(level(front) > -1 && level(run) < -20, 'bright at first');
  fire(3);
  assert.equal(gun('').length, 0, 'the opening shot is not repeated');
  assert.deepEqual([gun('.loop'), gun('.run')], [[front], [run]]);
  assert.ok(level(front) < -30 && level(run) > -3, 'then settled');
  const hit = { type: 'bossArmorHit', x: 270, y: 200, value: 'boss' };
  fire(0.1, hit);
  assert.ok(level(front) > -6, 'contact opens it');
  fire(3, hit);
  assert.ok(level(front) < -30, 'constant contact does not');
  fire(0.1, { type: 'powerUp', x: 270, y: 700, value: 3 });
  assert.ok(level(front) > -1, 'a power rise opens it');
  game.player.level = 8;
  fire(0.3);
  assert.ok(front.stopped);
  assert.equal(gun('.loop.hi').length, 1);
  game.tempo = 0;
  e.step(game, 0.4);
  assert.equal(gun('.loop.hi').length, 1, 'a hit-stop does not let go');
  game.tempo = 1;
  e.step(game, 0.3);
  assert.equal(gun('.loop.hi').length + gun('.run').length, 0);
  assert.equal(gun('.tail').length, 1);
  fire(0.3);
  assert.equal(gun('').length, 1, 'pulling again starts with a shot');
  game.mode = 'paused';
  e.audio.setScreen('pause');
  e.step(game);
  assert.ok(
    e.audio.voices.live.every(v => v.stopped),
    'pausing cuts the gun without a tail',
  );
});

test('near misses are placed beside the ship, medals climb, and repeated hits step back', async () => {
  const e = await engine(), game = field(), last = n => e.audio.voices.live.filter(v => v.name === n).at(-1), rates = [],
    gains = [];
  send(e, game, { type: 'brush', x: 262, y: 700, value: 0.9 });
  assert.ok(last('brush').pan.pan.value < -0.5);
  await e.run(game, 0.5);
  send(e, game, { type: 'brush', x: 278, y: 700, value: 0.1 });
  assert.ok(last('brush').pan.pan.value > 0.5);
  for (let i = 0; i < 8; i++) {
    send(e, game, { type: 'medal', x: 270, y: 700, value: 1 });
    rates.push(last('medal').source.playbackRate.value);
    e.step(game, 0.07);
  }
  const mean = list => list.reduce((x, y) => x + y) / list.length;
  assert.ok(mean(rates.slice(4)) > mean(rates.slice(0, 4)) * 1.2 && Math.max(...rates) === rates.at(-1), 'a chain climbs');
  e.step(game, 1);
  send(e, game, { type: 'medal', x: 270, y: 700, value: 1 });
  assert.equal(last('medal').source.playbackRate.value, rates[0], 'a new chain starts low');
  for (let i = 0; i < 12; i++) {
    send(e, game, { type: 'bossArmorHit', x: 270, y: 100, value: 'boss' });
    gains.push(last('hit.armour').level.gain.value / 10 ** (last('hit.armour').base / 20));
    e.step(game, 0.14);
  }
  assert.ok(Math.max(...gains.slice(6)) < 0.85 && gains[0] > 0.5);
});

const fanfare = stage => (stage > 1 ? 'clear' + stage : 'clear');
const LAST = { 1: ['vesper', 1.5], 2: ['aurelia', 1.5], 3: ['crown', 1.3], 5: ['halcyon', 1.3] };
test('a boss comes apart in stages on the game clock, each in its own way, and leaves room before the fanfare', async () => {
  for (const stage of STAGES.slice(0, 5)) {
    const length = interludeAfter(stage);
    const e = await engine({ stage }), game = field({ stage, time: 58, stageTime: 58 }), heard = [], play = e.audio.voices.play;
    await e.run(game, 1);
    game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 0 };
    await e.run(game, 1);
    e.audio.voices.play = function (name, ...rest) {
      if (name !== 'thunder') heard.push([name, length - game._transition]);
      return play.call(this, name, ...rest);
    };
    game.boss = null;
    game._transitionLength = game._transition = length;
    send(e, game, { type: 'bossDown', x: 270, y: 150, value: 1 });
    e.step(game, 1);
    assert.deepEqual(
      heard.map(h => h[0]),
      ['boom.boss'],
      'held while the game holds',
    );
    let clear = null, band = null;
    while (game._transition > 0.1) {
      game._transition -= 1 / 60;
      e.step(game);
      await e.audio.settle();
      if (e.audio.score.stinger?.piece === fanfare(stage)) {
        if (clear === null) band = { calls: e.audio.score.stinger.out.gain.calls, from: e.ctx.currentTime };
        clear ??= length - game._transition;
      }
    }
    const gap = band.calls.find(c => c.value > 0 && c.value < 0.2);
    if (stage === 3 || stage === 4) assert.equal(gap, undefined);
    else assert.ok(Math.abs(clear + gap.t - band.from - (length - 1.4)) < 0.14, 'and steps aside for the stamp');
    assert.deepEqual(
      heard.map(h => h[1]),
      heard.map(h => h[1]).sort((a, b) => a - b),
    );
    assert.ok(clear < length - (stage === 4 ? 1 : 2), 'the fanfare has time to finish');
    if (stage !== 4) {
      const [name, at] = LAST[stage], [fail, end] = ['.fail', '.end'].map(part => heard.find(h => h[0] === name + part)[1]),
        long = part => MANIFEST.cues[name + part].takes[0][1];
      assert.ok(end - fail > 1 && end > fail + long('.fail') * 0.6, 'it fails first, then breaks');
      assert.ok(Math.abs(end - at) < 0.04, 'and breaks with the picture');
      const rest = Math.max(...heard.filter(h => (h[0].startsWith(name) || h[0] === 'water.plunge') && h[1] >= end).map(([cue, from]) => from - end + MANIFEST.cues[cue].takes[0][1]));
      assert.ok(rest > 3 && clear - end > 1.7, 'and the fanfare waits for the last blow');
    }
    if (stage === 4)
      for (const [name, at] of [['boss.end', 0.44], ['leviathan.rend', 0.6], ['leviathan.roll', 0.95], ['leviathan.close', 6.2], ['water.large', 6.9]])
        assert.ok(Math.abs(heard.find(h => h[0] === name)[1] - at) < 0.04, 'the ship goes down with the picture: ' + name);
    if (stage === 4) assert.ok(clear > 7.5, 'the fanfare waits for the stamp');
  }
  const e = await engine(), game = field();
  game.boss = null;
  game._transition = game._transitionLength = 3.5;
  send(e, game, { type: 'bossDown', x: 270, y: 150, value: 1 });
  game._transition = 0;
  e.step(game);
  assert.equal(e.audio.sounds.falling, null, 'a skipped interlude drops the rest');
});

test('bosses say what they are about to fire, and an aimed volley says so in every fight', async () => {
  const aimed = {
    1: [{ phase: 1, tell: 'blr' }, { phase: 1, tell: 'b' }],
    2: [{ phase: 1, tell: 'lrt' }, { phase: 1, tell: 'lr' }],
    3: [{ phase: 1, tell: 'es' }, { phase: 1, tell: 'e' }],
    4: [{ phase: 1, fireAt: 9.9, salvo: 1, turretsAlive: 0 }, { phase: 1, fireAt: 9.9, salvo: 1, turretsAlive: 2 }],
    5: [{ phase: 1, fireAt: 9.9, salvo: 1, baysAlive: 1 }, { phase: 1, fireAt: 9.9, salvo: 0, baysAlive: 1 }],
    6: [{ phase: 2, mirrorAt: 9.9, volley2: 2 }, { phase: 2, mirrorAt: 9.9, volley2: 0 }],
  };
  for (const [stage, cases] of Object.entries(aimed))
    for (const [i, state] of cases.entries()) {
      const e = await engine({ stage: Number(stage) }),
        game = field({ stage: Number(stage), stageTime: 60, boss: { x: 270, y: 150, hp: 100, age: 9, phase: 1 } });
      await e.run(game, 0.5);
      const before = e.names().length;
      Object.assign(game.boss, state, { age: 9.5 });
      e.step(game);
      e.step(game);
      const said = e.names().slice(before);
      assert.equal(said.filter(n => n === 'alert.aim').length, i ? 0 : 1, stage + ' aim');
      assert.equal(said.filter(n => n.startsWith(SECTORS[stage].boss + '.')).length > 0, true, stage + ' tell');
    }
});

test('a flagship fails slowly, then faster, and what was failing stops when it breaks', async () => {
  for (const [stage, name, blows, breath] of [[1, 'vesper', 4, 0.26], [2, 'aurelia', 4, 0.17], [3, 'crown', 4, 0.38], [5, 'halcyon', 3, 0], [6, 'sovereign', 4, 0]]) {
    const e = await engine(), game = field({ stage }), struck = [], play = e.audio.voices.play;
    let broke = null, held = null;
    await e.run(game, 0.5);
    e.audio.voices.play = function (cue, now, options) {
      if (cue === name + '.end') broke = 6 - game._transition;
      else if (broke === null && cue.startsWith(name + '.') && cue !== name + '.fail') struck.push(now);
      return play.call(this, cue, now, options);
    };
    game.boss = null;
    game._transitionLength = game._transition = 6;
    send(e, game, { type: 'bossDown', x: 270, y: 150, value: stage });
    await e.audio.settle();
    let bed = null;
    for (let i = 0; i < 130; i++) {
      game._transition -= 0.02;
      e.step(game, 0.02);
      const own = e.audio.voices.live.filter(v => v.name.startsWith(name + '.'));
      bed ??= own.find(v => v.name === name + '.fail');
      if (broke === null && own.length && own.every(v => v.stopped)) held ??= 6 - game._transition;
    }
    assert.equal(struck.length, blows, name);
    if (blows) assert.ok(struck[1] - struck[0] <= struck.at(-1) - struck[1]);
    assert.ok(bed?.stopped, name + ' keeps failing after it broke');
    if (breath) assert.ok(held !== null && Math.abs(broke - held - breath) < 0.05, name + ' does not hold its breath');
  }
});

test('what is gathered while a boss comes apart is held until its last blow', async () => {
  const e = await engine(), game = field(), heard = [], play = e.audio.voices.play;
  e.audio.voices.play = function (name, now, options) {
    heard.push([name, options?.gain ?? 0]);
    return play.call(this, name, now, options);
  };
  const gather = () => {
    heard.length = 0;
    for (const type of ['medal', 'drop']) send(e, game, { type, x: 200, y: 0, value: 1 });
    send(e, game, { type: 'pickup', x: 200, y: 0, value: 'power' });
    return heard.map(h => h[0]);
  };
  await e.run(game, 0.5);
  assert.deepEqual(gather(), ['medal', 'drop', 'pick.power']);
  heard.length = 0;
  game.boss = null;
  game._transitionLength = game._transition = 6;
  send(e, game, { type: 'bossDown', x: 270, y: 150, value: 1 }, { type: 'drop', x: 270, y: 150 });
  assert.ok(!heard.some(h => h[0] === 'drop'));
  heard.length = 0;
  send(e, game, { type: 'pickup', x: 270, y: 150, value: 'life' });
  assert.ok(heard.length && heard.every(h => h[1] <= -24), 'even a life is all but silent');
  for (const at of [0.8, 1.6, 2.4]) {
    game._transition = 6 - at;
    e.step(game);
    assert.deepEqual(gather(), [], 'at ' + at);
  }
  game._transition = 2;
  e.step(game);
  assert.deepEqual(gather(), ['medal', 'drop', 'pick.power']);
  assert.ok(heard.every(h => h[1] <= -8), 'and stays under the tail');
});

test('a mid-boss winds up once before each heavy blow, and dives are called as they are marked', async () => {
  const e = await engine({ stage: 2 }), mini = { type: 'mini', x: 270, y: 200, age: 4, fireAt: 6, volley: 0 },
    game = field({ stage: 2, stageTime: 20, enemies: [mini], tells: [] }), heard = [], play = e.audio.voices.play,
    count = n => heard.filter(x => x === n).length;
  e.audio.voices.play = function (name, ...rest) {
    const v = play.call(this, name, ...rest);
    if (v) heard.push(name);
    return v;
  };
  await e.run(game, 0.5);
  assert.deepEqual([count('dropforge.come'), count('dropforge.tell')], [1, 0], 'arrival');
  await e.run(game, 2);
  Object.assign(mini, { volley: 1, age: 5.4 });
  e.step(game);
  e.step(game);
  assert.equal(count('dropforge.tell'), 1);
  mini.volley = 2;
  e.step(game);
  assert.equal(count('dropforge.fire'), 1);
  mini.hurt = 1;
  e.step(game);
  e.step(game);
  assert.equal(count('dropforge.reel'), 1, 'a stagger is heard once');
  game.tells.push({ x: 100, y: 874, dx: 0, dy: -1 }, { x: 300, y: 874, dx: 0, dy: -1, kind: 'heron' }, { x: 200, y: 26, dx: 0, dy: 1 });
  e.step(game);
  e.step(game);
  assert.deepEqual([count('alert.behind'), count('alert.dive')], [1, 1]);
});

test('herons call before they show, in the key of the sector, and answer for how it went', async () => {
  const e = await engine(), heard = [], play = e.audio.voices.play, sent = (stage, event) => send(e, field({ stage, time: 5 + stage }), { x: 200, y: 26, ...event });
  await e.audio.settle();
  e.audio.voices.play = function (name, t, how) {
    if (/heron|flyby|squadron/.test(name)) heard.push([name, how.gain ?? 0, how.rate]);
    return play.call(this, name, t, how);
  };
  sent(1, { type: 'flightEnter', value: 5 });
  sent(1, { type: 'flightWiped', value: 'medals', count: 5 });
  sent(3, { type: 'flightEscaped', value: 3, downed: 2 });
  sent(3, { type: 'flightEscaped', value: 5, downed: 0 });
  assert.deepEqual(heard.map(h => h[0]), ['heron.enter', 'heron.wiped', 'heron.escaped', 'heron.escaped']);
  assert.ok(heard[3][1] < heard[2][1], 'a flight nobody touched leaves more quietly');
  assert.ok(heard[2][2] < heard[0][2], 'the third sector lies a half step lower');
});

const mate = extra => ({ x: 200, y: 740, vx: 0, side: -1, rank: 0, hp: 3, guard: 0, mend: 0, age: 5, ...extra });
test('one engine sputters for every wingman with one hit left, and stops with the last of them', async () => {
  const e = await engine(), crew = [mate(), mate({ x: 340, side: 1 })], game = field({ player: player({ escorts: 2, escortSlots: crew }) }), smoke = () => e.audio.voices.live.filter(v => v.name === 'escort.smoke' && !v.stopped), { count } = listen(e);
  e.step(game, 0.5);
  assert.equal(smoke().length, 0);
  crew[0].hp = crew[1].hp = 1;
  e.step(game, 1);
  assert.equal(smoke().length, 1);
  assert.equal(count('escort.smoke'), 1);
  assert.ok(smoke()[0].source.loop);
  game.mode = 'paused';
  e.step(game, 0.2);
  assert.equal(smoke().length, 0, 'a pause is quiet');
  game.mode = 'playing';
  e.step(game, 0.2);
  assert.equal(smoke().length, 1);
  crew[0].hp = 2;
  e.step(game, 1);
  assert.deepEqual([count('escort.mend'), smoke().length], [1, 1]);
  crew[1].hp = 2;
  e.step(game, 1);
  assert.deepEqual([count('escort.mend'), smoke().length], [2, 0]);
  game.stage = 2;
  crew[0].hp = crew[1].hp = 3;
  e.step(game, 1);
  assert.equal(count('escort.mend'), 2, 'a crew rested between sectors says nothing');
});

const shotDown = (id, value, fate, life, extra) => ({ event: { type: 'explode', x: 270, y: 300, value, fate, wreck: id }, wreck: { id, type: value, fate, x: 270, y: 300, age: 0, life, ...extra } });
test('a craft that falls is heard all the way and ends where it lands, whenever that is', async () => {
  const ends = {};
  for (const [stage, value, fate] of [[1, 'scout', 'clip'], [1, 'wing', 'burn'], [2, 'ace', 'glide'], [5, 'interceptor', 'knock'], [6, 'drone', 'tumble'], [1, 'bomber', 'founder']]) {
    const e = await engine({ stage }), { event, wreck } = shotDown(9, value, fate, 1.2), game = field({ stage, scroll: 900, wrecks: [wreck] }), { heard, count } = listen(e), fall = stage === 6 ? 'escort.tumble' : 'fate.' + fate;
    await e.audio.settle();
    e.step(game);
    send(e, game, event);
    const [voice] = e.audio.voices.live.filter(v => v.name === fall);
    assert.ok(voice && count(fall) === 1, fall);
    for (let i = 0; i < 4; i++) {
      wreck.age += 0.3;
      wreck.x += 40;
      e.step(game, 0.3);
    }
    assert.ok(voice.pan.pan.value > 0.2, 'it moves with the wreck');
    assert.equal(count('fate.break'), value === 'bomber' ? 1 : 0);
    const before = heard.length;
    game.wrecks = [];
    send(e, game, { type: 'wreckDown', x: 430, y: 380, value, wreck: 9, fate, early: false });
    ends[value] = heard[before];
    assert.equal(voice.stopped, stage < 6);
    e.step(game, 1.2);
    assert.deepEqual([count('fate.oil'), count('fate.sink')], value === 'bomber' ? [1, 1] : [0, 0]);
    const last = heard.length;
    send(e, game, { type: 'wreckDown', x: 430, y: 380, value, wreck: 8, fate, early: false });
    assert.equal(heard.length, last, 'a wreck nobody saw fall makes no sound');
  }
  assert.deepEqual(ends, { scout: 'water.small', wing: 'water.small', ace: 'fate.skip', interceptor: 'fate.below', drone: undefined, bomber: 'water.large' });
});

test('a bomber adrift in orbit hisses from one engine until its single blast at the end', async () => {
  const e = await engine({ stage: 6 }), { event, wreck } = shotDown(9, 'boxBomber', 'founder', 5), game = field({ stage: 6, wrecks: [wreck] }), { heard, count } = listen(e);
  await e.audio.settle();
  e.step(game);
  send(e, game, event);
  for (; wreck.age < 4.8; wreck.age += 0.1) e.step(game, 0.1);
  assert.ok(count('fate.vent') >= 7, 'it vents all the way: ' + count('fate.vent'));
  assert.equal(heard.filter(name => /^boom.(medium|large)|^fate.break/.test(name)).length, 0);
  game.wrecks = [];
  send(e, game, { type: 'wreckDown', x: 300, y: 380, value: 'boxBomber', wreck: 9, fate: 'founder', early: false });
  assert.equal(count('boom.large'), 1);
});

test('a sky full of wrecks never becomes a choir, and the plain burst stays what it was', async () => {
  const e = await engine(), game = field({ wrecks: [] }), whines = () => e.audio.voices.live.filter(v => /^fate/.test(v.name) && !v.stopped).length;
  let most = 0;
  for (let id = 1; id < 60; id++) {
    const { event, wreck } = shotDown(id, 'scout', id % 2 ? 'clip' : 'burn', 1.3);
    for (const w of game.wrecks) w.age += 0.15;
    game.wrecks = [...game.wrecks.filter(w => w.age < w.life), wreck];
    send(e, game, event);
    e.step(game, 0.15);
    most = Math.max(most, whines());
  }
  assert.ok(most >= 2 && most <= 4, String(most));
  game.wrecks = [];
  e.step(game, 0.5);
  assert.equal(whines(), 0, 'nothing whines on without its wreck');
  const { count } = listen(e);
  send(e, game, { type: 'explode', x: 270, y: 300, value: 'scout', fate: 'burst', wreck: 0 });
  assert.equal(count('boom.small'), 1);
  assert.equal(whines(), 0);
});

test('a gunboat, a satellite and the crane ship go down in their own time, and a restart forgets them', async () => {
  const e = await engine(), game = field(), { heard, count } = listen(e);
  send(e, game, { type: 'explode', x: 270, y: 300, value: 'turret', fate: 'founder' });
  e.step(game, 1);
  assert.equal(count('fate.sink'), 0);
  e.step(game, 1.5);
  assert.deepEqual([count('fate.sink'), count('water.small')], [1, 3]);
  send(e, game, { type: 'satelliteDown', x: 270, y: 300 });
  assert.deepEqual([count('fate.fold'), count('boom.large')], [1, 0]);
  e.step(game, 0.5);
  assert.equal(count('boom.large'), 1);
  send(e, game, { type: 'explode', x: 270, y: 300, value: 'mini', fate: 'founder' });
  game.time = 0;
  e.step(game, 0.1);
  const before = heard.length;
  e.step(game, 4);
  assert.deepEqual(heard.slice(before), []);
});

test('a take-off roars down the deck, lets go early when the pilot does, and only then says where we are', async () => {
  const e = await engine(), game = field({ stageTime: -4, deck: {}, _onDeck: () => game.stageTime < -1.8 }), { count } = listen(e), roar = () => e.audio.voices.live.find(v => v.name === 'deck.run');
  e.step(game);
  await e.audio.settle();
  assert.ok(e.audio.bank.ready.has('sfx-deck') && e.audio.bank.ready.has('sfx-deck-wide'));
  send(e, game, { type: 'deckReady', x: 270, y: 624 });
  e.step(game, 0.5);
  send(e, game, { type: 'deckRun', x: 270, y: 624 });
  e.step(game, 0.3);
  assert.equal(roar().stopped, false);
  assert.equal(count('place.1'), 0);
  game.stageTime = -1.8;
  send(e, game, { type: 'deckAway', x: 270, y: 560 });
  assert.equal(roar()?.stopped ?? true, true);
  e.step(game, 1);
  assert.deepEqual(['deck.ready', 'deck.run', 'deck.away', 'place.1'].map(count), [1, 1, 1, 1]);
  await e.run(Object.assign(game, { stageTime: 12, deck: null }), 1);
  assert.ok(!e.audio.bank.ready.has('sfx-deck-wide'), 'and the deck is let go');
});

test('the hunters call and pulse as a pair, crackle before each volley, and lose one pulse with each that is seized', async () => {
  const e = await engine({ stage: 5 }), pair = [-1, 1].map((side, i) => ({ type: 'hunter', id: 4 + i, x: 270 + 170 * side, y: 200, side, state: 'circle', age: 1, fireAt: 9 })),
    [hunter] = pair, game = field({ stage: 5, dread: { age: 20, struck: true }, enemies: [...pair] }), { heard, count } = listen(e);
  const taken = one => {
    game.enemies.splice(game.enemies.indexOf(one), 1);
    send(e, game, { type: 'explode', x: one.x, y: 200, value: 'hunter', fate: 'burst' });
  }, sides = [], play = e.audio.voices.play, pulses = seconds => {
    sides.length = 0;
    e.step(game, seconds);
    return new Set(sides).size;
  };
  e.audio.voices.play = function (name, now, options) {
    if (name === 'hunter.pulse') sides.push(options.take);
    return play.call(this, name, now, options);
  };
  e.step(game);
  await e.audio.settle();
  send(e, game, { type: 'hunters', x: 270, y: 874, value: 'call' });
  assert.deepEqual([count('hunter.call'), count('hunter.charge')], [1, 0]);
  assert.equal(pulses(4), 2, 'two beats while both live');
  for (const fireAt of [2, 3.7]) {
    hunter.age = fireAt - 0.3;
    hunter.fireAt = fireAt;
    e.step(game, 0.25);
  }
  assert.equal(count('hunter.charge'), 2, 'once for each volley');
  hunter.fireAt = 1;
  taken(hunter);
  assert.deepEqual(['hunter.snap', 'hunter.charge', 'power.strike', 'boom.small'].map(count), [1, 3, 0, 0]);
  e.step(game, 1.2);
  assert.deepEqual([count('power.strike'), count('hunter.fall')], [1, 0], 'the hollow tail waits for the last');
  assert.equal(pulses(4), 1, 'the one that is left beats alone');
  taken(pair[1]);
  e.step(game, 1.2);
  assert.deepEqual([count('power.strike'), count('hunter.fall')], [2, 1]);
  assert.equal(pulses(3), 0);
  send(e, game, { type: 'hunters', x: 60, y: 0, value: 'home' });
  assert.deepEqual(heard.slice(-2), ['hunter.pulse', 'hunter.pulse']);
});

test('each of the six characters has a voice of its own', async () => {
  const says = {
    1: [['postman', 'sack', 'postman.sack', 'postman.horn'], ['postman', 'bump', 'postman.horn']],
    2: [['crane', 'heave', 'crane.winch'], ['crane', 'twang', 'crane.twang'], ['crane', 'drop', 'crane.snap'], ['crane', 'splash', 'crane.box', 'water.large']],
    3: [['sleeper', 'yawn', 'sleeper.yawn'], ['sleeper', 'bump', 'sleeper.bonk'], ['sleeper', 'lull', 'sleeper.settle']],
    4: [['tug', 'toot', 'tug.whistle'], ['tug', 'panic', 'tug.toots'], ['duckling', 'pop', 'duckling.squeak']],
    5: [['balloonist', 'point', 'balloonist.heave'], ['balloonist', 'stove', 'balloonist.heave', 'balloonist.stove'], ['balloonist', 'trousers', 'balloonist.heave', 'balloonist.trousers'], ['balloonist', 'down', 'balloonist.burst']],
    6: [['copycat', 'glance', 'copycat.ping'], ['copycat', 'try', 'copycat.wobble'], ['copycat', 'dizzy', 'copycat.dizzy'], ['copycat', 'unmask', 'copycat.shell']],
  };
  for (const [stage, lines] of Object.entries(says)) {
    const e = await engine({ stage: Number(stage) }), game = field({ stage: Number(stage), stageTime: 53 });
    e.step(game);
    await e.audio.settle();
    for (const [type, value, ...cues] of lines) {
      const { heard } = listen(e);
      send(e, game, { type, value, x: 200, y: 300, rank: 1 });
      assert.deepEqual(heard, cues, type + ' ' + value);
      e.step(game, 2);
    }
  }
  const e = await engine({ stage: 3 }), bat = { type: 'sleeper', snores: true, asleep: true, age: 0, x: 200, y: 300 }, game = field({ stage: 3, enemies: [bat] }), { count } = listen(e);
  await e.audio.settle();
  for (; bat.age < 3.5; bat.age += 0.1) e.step(game, 0.1);
  assert.equal(count('sleeper.snore'), 2, 'one snore to each bubble');
  bat.asleep = false;
  e.step(game, 3);
  assert.equal(count('sleeper.snore'), 2, 'nobody snores awake');
  assert.ok(!e.audio.voices.live.some(v => v.name === 'sleeper.snore' && !v.stopped));
});

test('a hurt hull spits sparks now and then, more often the worse it is', async () => {
  const sparks = async hp => {
    const e = await engine(), game = field({ player: player({ hp }) }), { count } = listen(e);
    e.step(game, 40);
    return count('hull.spark');
  };
  const [well, hurt, last] = [await sparks(4), await sparks(2), await sparks(1)];
  assert.equal(well, 0);
  assert.ok(hurt >= 5 && last > 1.5 * hurt && last < 40, [hurt, last].join());
});

test('the ringer answers the warning once, and the people below cheer when the flagship is down', async () => {
  const e = await engine({ stage: 3 }), game = field({ stage: 3, time: 50, stageTime: 50 }), { count } = listen(e);
  await e.run(game, 9.5);
  assert.equal(count('folk.bell'), 5);
  game.stageTime = 80;
  game._transition = 7;
  send(e, game, { type: 'bossDown', x: 270, y: 150, value: 3 });
  e.step(game, 3);
  assert.equal(count('folk.cheer'), 0);
  e.step(game, 1);
  assert.equal(count('folk.cheer'), 1);
});

test('ALBATROSS drones on six engines, one voice fewer for each she loses, and leaves a quiet when she is gone', async () => {
  const e = await engine(), parts = [-120, -82, -44, 44, 82, 120].map((ox, slot) => ({ kind: 'engine', ox, id: 20 + slot, lost: 0 })), giant = { type: 'giant', id: 9, x: 405, y: 1060, age: 0, since: 0, state: 'shadow', parts },
    game = field({ enemies: [giant] }), { heard, count } = listen(e), engines = () => e.audio.voices.live.filter(v => v.name === 'giant.engine' && !v.stopped), loud = () => engines()[0].level.gain.value;
  send(e, game, { type: 'giantShadow', x: 405, y: 900, value: 1 });
  assert.deepEqual([count('giant.loom'), engines().length], [1, 6]);
  assert.equal(new Set(engines().map(v => v.source.playbackRate.value)).size, 6, 'no two turn alike');
  const far = loud();
  for (let i = 0; i < 30; i++) {
    Object.assign(giant, { age: 2 + i / 10, state: 'pass', y: 1060 - 12 * i });
    e.step(game, 0.1);
  }
  assert.ok(loud() > 5 * far, 'she swells as she comes');
  assert.ok(count('near.startle') > 0);
  parts[1].lost = 5;
  send(e, game, { type: 'giantHurt', x: 330, y: 400, value: 'engine', slot: 1, left: 9 });
  assert.equal(engines().length, 5);
  parts[4].lost = 5;
  send(e, game, { type: 'giantHurt', x: 480, y: 400, value: 'engine', slot: 4, left: 8 });
  e.step(game, 0.25);
  assert.deepEqual([engines().length, count('giant.seize')], [4, 1], 'two that die together cough one after the other');
  e.step(game, 0.4);
  assert.equal(count('giant.seize'), 2);
  const beats = seconds => {
    const before = count('giant.beat');
    e.step(game, seconds);
    return count('giant.beat') - before;
  }, four = beats(3);
  parts[0].lost = parts[2].lost = 5;
  const two = beats(3);
  assert.ok(four > 1.6 * two && two > 0, `${four} beats on four engines, ${two} on two`);
  game.mode = 'paused';
  e.audio.setScreen('pause');
  e.step(game);
  assert.equal(engines().length, 0);
  game.mode = 'playing';
  e.audio.setScreen('play');
  e.step(game);
  assert.equal(engines().length, 2, 'a pause does not kill her');
  game.enemies = [];
  send(e, game, { type: 'giantDown', x: 405, y: 220, value: 6.1, side: 1, roll: -1 });
  assert.equal(engines().length, 0);
  for (const [value, lasts] of [['dip', 1.1], ['break', 0.9], ['float', 1.3], ['sink', 3]]) {
    send(e, game, { type: 'giantFall', x: 400, y: 300, value });
    e.step(game, lasts);
  }
  assert.deepEqual(['tear', 'wall', 'snap', 'rear', 'bubble'].map(name => count('giant.' + name)), [1, 1, 1, 1, 1]);
  assert.equal(heard.at(-1), 'giant.bubble');
});

test('a wingman that goes down whines to where it lands: water, land, cloud or nothing', async () => {
  const ends = {};
  for (const stage of [1, 2, 5, 6]) {
    const e = await engine({ stage }), game = field({ stage, scroll: 900, player: player({ escorts: 1, escortSlots: [mate()] }) }), { heard, count } = listen(e);
    await e.audio.settle();
    send(e, game, { type: 'escortDown', x: 270, y: 640, value: 1, slot: 0, side: -1 });
    assert.equal(count('escort.down'), 1);
    assert.equal(count(stage === 6 ? 'escort.tumble' : 'escort.fall'), 1);
    assert.equal(count('escort.hit'), 3, 'it is hit, and knocks twice more');
    e.step(game, 0.5);
    assert.equal(count('escort.chute'), stage < 5 ? 1 : 0);
    const before = heard.length;
    e.step(game, 1.1);
    ends[stage] = heard.slice(before)[0];
    e.step(game, 3);
    assert.equal(count('boom.small'), stage < 5 ? 0 : 1);
  }
  assert.deepEqual(Object.values(ends), ['water.small', 'water.small', 'boom.small', undefined], 'nothing to hit above the air until it breaks up');
  const { landAt } = await import('../src/gfx/sectors/stage.js'), { CELL } = await import('../src/gfx/core/atlas.js'),
    isle = { loop: null, pieces: [{ x: 100, y: 300, sprite: { h: 80, solid: { left: -CELL, top: -CELL, cols: 2, rows: 2, cells: [1, 0, 1, 1] } } }] };
  assert.deepEqual([[99, 149], [101, 149], [101, 151], [99, 170]].map(([x, y]) => landAt(isle, 0, x, y)), [true, false, true, false]);
});

test('wingmen waggle as they join and roll in salute over a beaten boss, each heard as one soft sweep', async () => {
  const e = await engine(), crew = [mate({ age: 0 }), mate({ x: 340, side: 1, age: 0 }), mate({ rank: 1 })], game = field({ player: player({ escorts: 3, escortSlots: crew }) }), { count } = listen(e);
  const fly = seconds => {
    for (let i = 0; i < seconds * 60; i++) {
      for (const slot of crew) slot.age += 1 / 60;
      e.step(game);
    }
  };
  fly(1);
  assert.equal(count('escort.wave'), 1, 'a pair that joins together waggles together');
  send(e, game, { type: 'bossDown', x: 270, y: 200, value: 1 });
  fly(1.5);
  assert.equal(count('escort.wave'), 3, 'one for each rank');
});

test('armour drains, cracks twice and breaks in its own voice', async () => {
  for (const stage of [1, 2, 3]) {
    const e = await engine({ stage }), plate = { hp: 100, span: 9, left: 1, cracks: 0 },
      game = field({ stage, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 1, age: 9, guard: true, plate } }),
      { count } = listen(e);
    await e.run(game, 0.5);
    send(e, game, { type: 'bossGuard', x: 270, y: 150, value: 1 });
    assert.equal(count(stage === 2 ? 'aurelia.doors' : 'boss.guard'), 1);
    const pitch = left => {
      plate.left = left;
      send(e, game, { type: 'bossArmorHit', x: 270, y: 150, value: 'boss' });
      const { value } = e.audio.voices.live.filter(v => v.name === 'plate.hit').at(-1).source.playbackRate;
      e.step(game, 0.4);
      return value;
    };
    assert.ok(pitch(0.1) > pitch(1) * 1.15, 'the steel rings higher as it goes');
    assert.equal(count('hit.armour'), 0);
    for (const value of [1, 2]) {
      send(e, game, { type: 'plateCrack', x: 270, y: 150, value });
      e.step(game, 0.6);
    }
    assert.equal(count('plate.crack'), 2);
    assert.equal(count('aurelia.craze'), stage === 2 ? 2 : 0);
    game.boss.plate = null;
    send(
      e,
      game,
      { type: 'plateBreak', x: 270, y: 150, value: 1 },
      { type: 'bossGuardEnd', x: 270, y: 150, value: 1 },
      { type: 'bossPhase', x: 270, y: 150, value: 2 },
    );
    assert.deepEqual([count('plate.break'), count('boss.phase')], [1, 1]);
    send(e, game, { type: 'bossArmorHit', x: 270, y: 150, value: 'boss' });
    assert.equal(count('hit.armour'), 1);
  }
});

test('late phases wind up aloud now and then, but no aimed volley comes unannounced', async () => {
  for (const stage of [2, 3]) {
    const e = await engine({ stage }),
      game = field({ stage, stageTime: 60, boss: { x: 270, y: 150, hp: 100, phase: 1, age: 9 } }),
      tell = SECTORS[stage].boss + '.tell';
    await e.run(game, 0.5);
    const { count } = listen(e), said = {}, aims = [], play = e.audio.voices.play;
    e.audio.voices.play = function (name, now, options) {
      if (name === 'alert.aim') aims.push(options.offset ? 'brief' : 'full');
      return play.call(this, name, now, options);
    };
    for (const phase of [1, 3]) {
      const before = [count(tell), count('alert.aim')];
      aims.length = 0;
      game.boss.phase = phase;
      for (let i = 0; i < 12; i++) {
        game.boss.tell = stage === 2 ? 'lt' : 'es';
        e.step(game, 0.35);
        game.boss.tell = null;
        e.step(game, 0.35);
        game.boss.age += 0.7;
      }
      said[phase] = [count(tell) - before[0], count('alert.aim') - before[1], aims.filter(a => a === 'full').length];
    }
    assert.deepEqual(said, { 1: [12, 12, 2], 3: [3, 12, 2] });
  }
});

test('only the heavy volleys have a signature, and not every one in a row', async () => {
  const e = await engine(),
    game = field(),
    { count } = listen(e),
    fan = n => {
      game.bullets = Array.from({ length: n }, (_, i) => ({ x: 200 + i * 8, y: 100, age: 0, kind: 'amber' }));
      e.step(game);
      game.bullets = [];
    };
  fan(7);
  assert.deepEqual([count('shot.fan'), count('shot.volley')], [1, 0]);
  fan(20);
  fan(20);
  assert.equal(count('shot.volley'), 1);
  e.step(game, 1.2);
  game.boss = { x: 270, y: 150, hp: 100, phase: 1, age: 9 };
  fan(20);
  assert.equal(count('shot.volley'), 2);
  e.step(game, 1.2);
  send(e, game, { type: 'lane', x: 270, y: 0, value: 0 });
  fan(20);
  assert.equal(count('shot.volley'), 2, 'the lane warning has the floor');
});

test('each sector is named once in its own material, and the deck answers what is seen on it', async () => {
  for (const stage of STAGES) {
    const e = await engine({ stage }), game = field({ stage, time: 0, stageTime: 0 }), { count } = listen(e),
      hold = () => {
        game.stageTime = -1 / 60;
        e.step(game);
      };
    hold();
    await e.audio.settle();
    for (let i = 0; i < 90; i++) hold();
    assert.equal(count('place.' + stage), 0, 'silent while the card holds the clock');
    await e.run(game, 2);
    assert.equal(count('place.' + stage), 1);
    e.audio.setScreen('title');
    e.step(game);
    await e.audio.settle();
    e.audio.setScreen('play');
    Object.assign(game, { time: 0, stageTime: 0, practiceStage: stage });
    e.step(game, 0.1);
    assert.equal(count('place.' + stage), 1, 'not in a drill');
    Object.assign(game, { time: 0, stageTime: 0, practiceStage: 0 });
    e.step(game, 0.1);
    assert.equal(count('place.' + stage), 2, 'and again on a new flight');
  }
  const e = await engine(), game = field(), { count } = listen(e);
  for (let i = 0; i < 40; i++) {
    send(e, game, { type: 'explode', x: 200, y: 300, value: 'scout' });
    e.step(game, 0.2);
  }
  assert.ok(count('water.small') > 10 && count('water.small') < 35 && !count('hull.quench'), 'most small craft leave a half that falls in the sea');
  send(e, game, { type: 'explode', x: 200, y: 300, value: 'periscope' });
  assert.equal(count('hull.quench'), 1);
});

test('LEVIATHAN slides past between phases, is holed as she weakens, and beats only once the core is out', async () => {
  const e = await engine({ stage: 4 }), boss = { x: 270, y: 150, hp: 100, maxHp: 100, age: 9, phase: 2, core: 0 },
    game = field({ stage: 4, stageTime: 60, boss });
  await e.run(game, 0.5);
  const { count } = listen(e);
  send(e, game, { type: 'bossPhase', x: 270, y: 150, value: 3 });
  assert.equal(count('leviathan.pass'), 1);
  boss.phase = 3;
  e.step(game, 0.5);
  assert.equal(count('leviathan.beat'), 0);
  boss.core = 1;
  e.step(game, 0.5);
  assert.equal(count('leviathan.beat'), 1);
  for (const hp of [25, 19, 13, 8, 4]) {
    boss.hp = hp;
    e.step(game, 0.4);
  }
  assert.equal(count('boss.burst'), 5);
});

test('the mirror wipes to the sector it remembers', async () => {
  const e = await engine({ stage: 6 }), game = field({ stage: 6, stageTime: 60, boss: { x: 270, y: 150, hp: 100, age: 9, phase: 1 } });
  await e.run(game, 0.5);
  const { count } = listen(e);
  send(e, game, { type: 'mirrorMemory', x: 270, y: 150, value: 2 });
  assert.equal(count('mirror.wipe') + count('place.2'), 2);
  send(e, game, { type: 'mirrorEscortDown', x: 100, y: 150, value: 0 });
  assert.equal(count('mirror.break'), 1);
});

test('stamps land in the voice of what they stamp, and medals finish a route with their own call', async () => {
  const e = await engine(), game = field(), rates = {};
  for (const name of ['cleared', 'new-record', 'lost', 'grade-s', 'grade-a', 'grade-b', 'grade-c', 'grade-d']) {
    e.audio.stamped(name);
    const stamp = e.audio.voices.live.findLast(voice => voice.name === 'stamp');
    rates[name] = stamp.source.playbackRate.value;
    e.step(game, 0.6);
  }
  assert.ok(rates['grade-s'] < rates['grade-b'] && rates['grade-b'] < rates['grade-d'] && rates.lost < rates.cleared);
  send(e, game, { type: 'routeBonus', x: 200, y: 300, value: 9 });
  assert.ok(e.names().includes('route'));
  new AudioEngine().stamped('cleared');
});

test('what stands in the picture is heard as it comes past, and gulls cry over the ending with the sea', async () => {
  const { layouts } = JSON.parse(readFileSync(join(root, 'assets/atlas/atlas.json')));
  for (let stage = 1; stage <= STAGES.length; stage++) {
    arrange('world/sector' + stage, layouts['world/sector' + stage]);
  }
  for (let stage = 1; stage <= STAGES.length; stage++) {
    const things = new Map();
    for (let t = 0; t < 60; t += 0.15) for (const it of nearAt(stage, t * SCROLL_RATE(stage))) things.set(it.id, it);
    assert.ok(things.size > 2, 'sector ' + stage + ' has something near');
    for (const { cue, x } of things.values()) assert.ok(CUES[cue] && Number.isFinite(x) && (cue === 'gull' || MANIFEST.cues[cue].file === 'sfx-field-' + stage || ['sfx-weather', 'sfx-gull'].includes(MANIFEST.cues[cue].file)), cue);
  }
  const e = await engine(), game = field({ time: 0, stageTime: 0, scroll: 0 }), { count } = listen(e), told = [], play = e.audio.voices.play;
  e.audio.voices.play = function (name, now, options) {
    if (/^(near|gull)/.test(name)) told.push([name, now, options.sweep]);
    return play.call(this, name, now, options);
  };
  for (let i = 0; i < 1500; i++) {
    game.scroll += 137 / 60;
    e.step(game);
  }
  assert.ok(count('gull') >= 2 && count('near.skiff') >= 2 && count('near.shoal') >= 1);
  assert.ok(told.every(([, at], i) => !i || at - told[i - 1][1] >= 0.85), 'never two at once');
  assert.ok(told.every(([, , [a, b]]) => Math.abs(a) <= Math.abs(b) && a !== b), 'they slide past');
  const sea = () => e.audio.scape.loops.get('reef').db;
  game.mode = 'gameover';
  game.summary = { outcome: 'gameover' };
  e.audio.setScreen('end');
  await e.run(game, 6);
  const far = sea(), before = count('gull');
  game.mode = 'victory';
  game.summary.outcome = 'victory';
  await e.run(game, 14);
  assert.ok(sea() > far + 6);
  assert.equal(count('gull') - before, 2);
});

test('gulls that are shot at take off once, and the rest of that flock is quiet', async () => {
  arrange('world/sector1', JSON.parse(readFileSync(join(root, 'assets/atlas/atlas.json'))).layouts['world/sector1']);
  const e = await engine(), game = field({ time: 0, stageTime: 0, scroll: 0 }), { count } = listen(e);
  for (let i = 0; i < 180; i++) {
    game.scroll += 137 / 60;
    const [flock] = nearAt(1, game.scroll).filter(it => it.cue === 'gull');
    send(e, game, ...(flock && i % 6 === 0 ? [{ type: 'explode', value: 'scout', x: flock.x, y: flock.y }] : []));
  }
  assert.ok(count('near.startle') >= 1 && count('near.startle') <= 2);
});

test('each kind of pickup has a sound of its own, and a wingman slides in from the side', async () => {
  const kinds = ['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb', 'score', 'life'], found = new Set();
  for (const value of kinds) {
    const e = await engine(), game = field(), { heard } = listen(e);
    send(e, game, { type: 'pickup', value, x: 270, y: 700 });
    found.add(heard.find(n => /^(pick|reflector)/.test(n)));
    if (value !== 'escort') continue;
    const { pan } = e.audio.voices.live.find(v => v.name === 'pick.escort');
    assert.ok(Math.abs(pan.pan.set) > 0.6 && Math.abs(pan.pan.value) < 0.05);
  }
  assert.equal(found.size, kinds.length);
});

test('interceptors shot down in a row crack in turn, dull and brittle, and only the first in full', async () => {
  const e = await engine({ stage: 5 }), game = field({ stage: 5 }), cracks = [], play = e.audio.voices.play;
  await e.audio.settle();
  e.audio.voices.play = function (name, now, options) {
    if (name === 'boom.small') cracks.push(options.dark ? 'dull' : options.cut ? 'brittle' : 'full');
    return play.call(this, name, now, options);
  };
  for (const wait of [0.3, 0.3, 0.3, 1, 0.3]) {
    send(e, game, { type: 'explode', x: 200, y: 300, value: 'interceptor', fate: 'burst' });
    e.step(game, wait);
  }
  assert.deepEqual(cracks, ['full', 'dull', 'brittle', 'dull', 'full']);
});

test('of a row of bombers only the first and the last go down in full', async () => {
  const e = await engine({ stage: 5 }), row = [0, 1, 2, 3].map(id => ({ type: 'boxBomber', id, x: 100 + 90 * id, y: 200 })), game = field({ stage: 5, enemies: [...row] }), { count } = listen(e), full = [];
  await e.audio.settle();
  for (const [i, { x }] of row.entries()) {
    const before = count('escort.chute');
    game.enemies.shift();
    send(e, game, { type: 'explode', x, y: 200, value: 'boxBomber', fate: 'founder', wreck: 40 + i });
    full.push(count('escort.chute') - before);
    e.step(game, 0.5);
  }
  assert.deepEqual(full, [1, 0, 0, 1]);
});

test('a find is heard over the bells that ring with it', async () => {
  const e = await engine(), game = field(), { heard } = listen(e), dips = [], { duck } = e.audio.mixer;
  await e.audio.settle();
  e.audio.mixer.duck = function (spec, now) {
    dips.push(...Object.keys(spec));
    return duck.call(this, spec, now);
  };
  send(e, game, { type: 'medal', x: 270, y: 400, value: 1 });
  assert.ok(heard.includes('medal') && !dips.includes('bells'));
  e.audio.voices.play('pick.shield', e.audio.ctx.currentTime, { x: 270 });
  assert.ok(dips.includes('bells'));
});

test('many medals pour instead of rattling, and a finished route pours too', async () => {
  const e = await engine(), game = field(), { count } = listen(e);
  for (let i = 0; i < 40; i++) {
    send(e, game, { type: 'medal', x: 270, y: 700, value: 1 });
    e.step(game, 1 / 60);
  }
  assert.ok(count('medal') >= 8 && count('medal') <= 20, count('medal') + ' coins');
  assert.equal(count('medal.pour'), 2);
  e.step(game, 1);
  send(e, game, { type: 'medal', x: 270, y: 700, value: 1 });
  assert.equal(count('medal.pour'), 2, 'one coin alone is only a coin');
  e.step(game, 1);
  send(e, game, { type: 'routeBonus', x: 200, y: 300, value: 9 });
  assert.deepEqual([count('route'), count('medal.pour')], [1, 3]);
});

test('what is drawn in shimmers once, what gets away is missed, and what is taken in its last second says so', async () => {
  const e = await engine(), game = field(), { count } = listen(e), item = extra => ({ id: 1, type: 'shield', x: 100, y: 500, vx: 0, vy: 0, life: 9, age: 2, dead: false, ...extra });
  const [near] = (game.pickups = [item()]);
  e.step(game, 0.2);
  assert.equal(count('pick.draw'), 0);
  for (let i = 0; i < 30; i++) {
    near.x += 5;
    e.step(game);
  }
  assert.equal(count('pick.draw'), 1);
  near.dead = true;
  game.pickups = [];
  e.step(game);
  assert.equal(count('pick.missed'), 0, 'taken is not missed');
  game.pickups = [item({ id: 2, y: 910 })];
  e.step(game, 0.1);
  game.pickups = [];
  e.step(game);
  assert.equal(count('pick.missed'), 1);
  for (const [id, life] of [[3, 5], [4, 0.6]]) {
    const [saved] = (game.pickups = [item({ id, life, salvage: true })]);
    e.step(game, 1);
    saved.dead = true;
    game.pickups = [];
    send(e, game, { type: 'salvageRecover', value: 'shield', x: 100, y: 500 });
  }
  assert.deepEqual([count('salvage.get'), count('salvage.last')], [1, 1]);
});

test('a craft that sweeps close by is heard going past, once, from its side to the other', async () => {
  const e = await engine(), craft = { type: 'interceptor', x: 330, y: 560, dead: false }, far = { type: 'scout', x: 480, y: 560, dead: false }, game = field({ enemies: [craft, far] }), { count } = listen(e);
  for (let i = 0; i < 60; i++) {
    craft.y += 6;
    far.y += 6;
    craft.x -= 1;
    e.step(game);
  }
  assert.equal(count('pass.near'), 1);
});

test('the gun ends as it was used: short, whole, or long and hot', () => {
  const ends = [0.2, 2, 6].map(held => {
    const heard = [];
    ringOut({ play: (name, how) => heard.push([name, how.rate]) }, 'manta', held, 270);
    return heard;
  });
  assert.deepEqual(ends.map(e => e.map(h => h[0])), [['gun.manta.tail'], ['gun.manta.tail'], ['gun.manta.tail', 'gun.cool']]);
  assert.ok(ends[0][0][1] > ends[1][0][1] && ends[1][0][1] > ends[2][0][1]);
});

test('full power gathers, strikes, crawls and breathes with the picture, and fades; won back it only growls', async () => {
  for (const stage of [3, 6]) {
    const e = await engine({ stage }), game = field({ stage, stageTime: 10 }), { heard, count } = listen(e), breaths = [];
    await e.run(game, 0.5);
    game.dread = { age: 0, first: true, struck: false };
    send(e, game, { type: 'powerUp', x: 270, y: 700, value: 6 }, { type: 'fullPower', x: 270, y: 700, value: 2 });
    e.step(game, 0.6);
    game.dread.struck = true;
    send(e, game, { type: 'fullStrike', x: 270, y: 700 });
    assert.deepEqual(heard.filter(n => n.startsWith('power')), ['power.dread', 'power.strike']);
    for (let t = 0.6 + 2 / 60; t < 25; t += 1 / 60) {
      const before = count('power.breath');
      e.step(game);
      if (count('power.breath') > before) breaths.push(t);
    }
    assert.ok(breaths.length === 2 && breaths.every((at, i) => Math.abs(at - BREATH * (i + 1)) < 0.1), 'breaths at ' + breaths);
    assert.ok(count('power.crawl') >= 4 && count('power.crawl') <= 11);
    game.dread = null;
    send(e, game, { type: 'powerFade', x: 270, y: 700 });
    const before = heard.filter(n => /crawl|breath/.test(n)).length;
    e.step(game, 14);
    assert.deepEqual([count('power.fade'), heard.filter(n => /crawl|breath/.test(n)).length - before], [1, 0]);
    send(e, game, { type: 'fullPower', x: 270, y: 700, value: 1 });
    assert.deepEqual([count('power.again'), count('power.dread')], [1, 1]);
  }
});

test('the guns run deeper while full power lasts, and its sounds wait until it is near', async () => {
  const e = await engine(), game = field(), deep = () => e.audio.voices.live.filter(v => v.name === 'power.gun' && !v.stopped).length;
  const fire = seconds => {
    for (let i = 0; i < seconds * 10; i++) {
      send(e, game, { type: 'shoot', x: 270, y: 700 });
      e.step(game, 5 / 60);
    }
  };
  assert.ok(!e.audio.bank.ready.has('sfx-dread'));
  game.player.level = 14;
  await e.run(game, 0.5);
  assert.ok(e.audio.bank.ready.has('sfx-dread') && e.audio.bank.ready.has('sfx-dread-wide'));
  fire(1);
  assert.equal(deep(), 0);
  game.dread = { age: 3, first: true, struck: true };
  fire(1);
  assert.equal(deep(), 1);
  e.step(game, 0.4);
  assert.equal(deep(), 0, 'it goes with the trigger');
  fire(1);
  game.dread = null;
  fire(0.2);
  assert.equal(deep(), 0, 'and with the power');
});

test('wrecks fall as what they were: into water below the storm, away into nothing above it', async () => {
  const after = async (stage, value) => {
    const e = await engine({ stage }), game = field({ stage }), { heard } = listen(e);
    for (let i = 0; i < 16; i++) {
      send(e, game, { type: 'explode', value, x: 270, y: 300 });
      e.step(game, 1);
    }
    return new Set(heard.filter(n => /^(fall|water)/.test(n)));
  };
  assert.deepEqual([...(await after(1, 'scout'))].sort(), ['fall.wood', 'water.small']);
  assert.deepEqual([...(await after(4, 'scout'))].sort(), ['fall.metal', 'water.small']);
  assert.deepEqual([...(await after(3, 'ace'))], ['fall.heavy']);
  assert.deepEqual([...(await after(5, 'bomber'))], ['fall.away']);
  assert.equal((await after(6, 'bomber')).size, 0);
});

test('the near sounds of a sector make room for its boss, and the next name is ready before it is read', async () => {
  const e = await engine({ stage: 2 }), game = field({ stage: 2, stageTime: 10 }), held = f => e.audio.bank.ready.has(f);
  await e.run(game, 0.5);
  assert.ok(held('sfx-field-2') && held('sfx-finds') && !held('sfx-field-1') && !held('sfx-place') && !held('sfx-card-3'));
  game.stageTime = 50;
  await e.run(game, 0.5);
  assert.ok(!held('sfx-field-2') && held('sfx-card-2'));
});

test('one far ping answers the light at the end of the campaign, sooner when the words are skipped', async () => {
  for (const [stage, practiceStage, skipped, at] of [[6, 0, 0, 19.6], [6, 0, 3, 15.25], [6, 6, 0, null], [2, 0, 0, null]]) {
    const e = await engine({ stage }), game = field({ stage, practiceStage, mode: 'victory', summary: { outcome: 'victory' } }), { count } = listen(e);
    let heard = null;
    e.audio.setScreen('end');
    await e.run(game, 0.05);
    for (let t = 0.25; t < 30; t += 0.05) {
      if (Math.abs(t - (skipped || 7.35)) < 0.02) e.audio.stamped(skipped ? 'new-record' : 'cleared');
      e.step(game, 0.05);
      if (count('signal') && heard === null) heard = t;
    }
    assert.equal(count('signal'), at ? 1 : 0, stage + ' ' + practiceStage);
    if (at) assert.ok(Math.abs(heard - at) < 0.15, heard + ' instead of ' + at);
  }
});

test('the two phase breaks are different sounds', async () => {
  const e = await engine(), game = field({ boss: { x: 270, y: 150, hp: 100, phase: 2, age: 9 } });
  await e.run(game, 1);
  send(e, game, { type: 'bossPhase', x: 270, y: 150, value: 2 });
  assert.ok(e.names().includes('boss.phase') && !e.names().includes('boss.last'));
  e.step(game, 3);
  send(e, game, { type: 'bossPhase', x: 270, y: 150, value: 3 });
  assert.ok(e.names().includes('boss.last'));
  assert.ok(CUES['boss.last'].level > CUES['boss.phase'].level);
});

test('a hit-stop is not mistaken for the route chart', async () => {
  const e = await engine({ stage: 3 }), game = field({ stage: 3, stageTime: 20 });
  await e.run(game, 1);
  game.tempo = 0;
  e.audio.update(game, 1 / 60);
  assert.equal(e.audio.state.still, false);
  game.tempo = 1;
  e.audio.update(game, 1 / 60);
  assert.equal(e.audio.state.still, true);
});

test('music that was starved of data picks up again when it arrives', async () => {
  const e = await engine(), game = field({ time: 0, stageTime: -9999 }), { bank } = e.audio, has = bank.has;
  await e.run(game, 2);
  bank.has = () => false;
  e.step(game, 14);
  bank.has = has;
  await e.run(game, 1);
  assert.equal(e.audio.state.piece, 'sector1');
  assert.ok(e.audio.score.deck.parts.at(-1).end > e.ctx.currentTime);
});

test('a stage beyond the score gets the interlude instead of bare wind', async () => {
  const e = await engine({ stage: 7 }), game = field({ stage: 7 }), warn = console.warn, seen = [];
  console.warn = (...a) => seen.push(a);
  try {
    e.step(game, 2);
    send(e, game, { type: 'shoot', x: 270, y: 700 });
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(seen, []);
  assert.equal(e.audio.state.piece, 'interlude');
  assert.ok(e.names().includes('gun.kestrel'));
  for (const stage of Object.keys(SECTORS)) for (const file of filesFor(stage)) assert.ok(MANIFEST.files[file]);
});

test('music, effects and ambience have separate levels; mute silences everything', async () => {
  const { audio } = await engine(), m = audio.mixer;
  audio.setLevels(0, 1, 0);
  assert.deepEqual([m.music.gain.value, m.ambience.gain.value], [0, 0]);
  assert.ok(m.effects.gain.value > 0 && m.ui.gain.value > 0);
  audio.setLevels(1, 0, 1);
  assert.equal(m.effects.gain.value, 0);
  assert.ok(m.music.gain.value > 0 && m.ambience.gain.value > 0);
  audio.setLevels('x', NaN, 7);
  assert.ok(Number.isFinite(m.music.gain.value));
  assert.equal(audio.toggleMute(), true);
  assert.equal(m.master.gain.value, 0);
  assert.equal(audio.toggleMute(), false);
  assert.equal(m.master.gain.value, 1);
});

test('pausing stops effects, dims the music and lets the interface through', async () => {
  const e = await engine(), game = field();
  send(e, game, { type: 'explode', x: 1, y: 1, value: 'mini' });
  const loud = e.audio.mixer.music.gain.value;
  game.mode = 'paused';
  e.audio.setScreen('pause');
  e.step(game);
  assert.equal(e.audio.mixer.gate.gain.value, 0);
  assert.ok(e.audio.mixer.music.gain.value > 0 && e.audio.mixer.music.gain.value < loud);
  e.audio.ui('confirm');
  assert.ok(e.audio.voices.live.some(v => v.name === 'ui.confirm' && !v.stopped));
});

test('unlock makes one context, retries after a refusal and reports nothing playable without Web Audio', async () => {
  const quiet = console.warn;
  console.warn = () => {};
  Context.made = [];
  globalThis.AudioContext = class extends Context {
    constructor() {
      super();
      this.refuse = true;
    }
  };
  try {
    const audio = new AudioEngine();
    await Promise.all([audio.unlock(), audio.unlock()]);
    assert.equal(Context.made.length, 1);
    assert.equal(audio.ctx.state, 'suspended');
    audio.ctx.refuse = false;
    await audio.unlock();
    assert.equal(audio.ctx.state, 'running');
    assert.equal(Context.made.length, 1);
  } finally {
    delete globalThis.AudioContext;
    console.warn = quiet;
  }
  const bare = new AudioEngine();
  await bare.unlock();
  bare.update(field(), 0.016);
  bare.ui('confirm');
  bare.setLevels(1, 1, 1);
  bare.setScreen('play');
  assert.equal(bare.ready, false);
});

test('a file that cannot be loaded costs only its own sound', async () => {
  const warn = console.warn;
  let warned = 0;
  console.warn = () => {
    warned++;
  };
  try {
    const e = await engine();
    e.step(field());
    for (const f of ['sfx-wide', keysOf('sector1', 'intro')[1]]) {
      e.audio.bank.ready.delete(f);
      e.audio.bank.failed.add(f);
    }
    e.audio.score.restart(e.ctx.currentTime);
    const game = field({ time: 6 });
    send(e, game, { type: 'explode', x: 1, y: 1, value: 'mini' }, { type: 'shoot', x: 270, y: 700 });
    assert.ok(e.names().includes('gun.kestrel'));
    e.step(game, 1);
    assert.equal(e.audio.state.piece, 'sector1');
  } finally {
    console.warn = warn;
  }
  assert.equal(warned, 0);
});

test('the sync pulse finds the start of a file whatever padding the decoder adds', () => {
  const { sync } = MANIFEST;
  for (const rate of [44100, 48000])
    for (const pad of [0, 1105, 2257.4, 4514]) {
      const x = new Float32Array(16000);
      for (let i = 0; i < x.length; i++) {
        const t = (i - pad) / rate - sync.at;
        if (t >= 0 && t <= sync.length) x[i] = 0.7 * Math.sin((Math.PI * t) / sync.length) ** 2 * Math.sin(2 * Math.PI * (1400 * t + 110000 * t * t));
      }
      assert.ok(Math.abs(findStart(x, rate) * rate - pad) < 0.1, rate + ' ' + pad);
    }
});

test('the shipped files match the manifest and the size budget', () => {
  const files = readdirSync(join(root, 'assets/audio'))
    .map(f => f.replace('.mp3', ''))
    .sort();
  assert.deepEqual(files, Object.keys(MANIFEST.files).sort());
  const size = f => statSync(join(root, 'assets/audio', f + '.mp3')).size;
  for (const f of files) assert.equal(size(f), MANIFEST.files[f].bytes, f);
  assert.ok(files.reduce((a, f) => a + size(f), 0) < 30e6);
  assert.ok(
    size('sfx-ui') + size('sfx-ui-wide') + Object.values(MANIFEST.music.title.sections.dawn.chunks[0].bytes).reduce((a, [, n]) => a + n, 0) < 0.8e6,
    'first sound arrives quickly',
  );
  assert.ok(!existsSync(join(root, 'src/sfx.js')));
});
