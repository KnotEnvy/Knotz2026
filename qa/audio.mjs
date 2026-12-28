import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { engine, origin, session } from './session.mjs';

const { browser, report, file, open } = await session('audio', {
  flags: ['--autoplay-policy=no-user-gesture-required', '--disable-audio-output'],
  firefoxUserPrefs: engine === 'firefox' ? { 'media.autoplay.default': 0 } : undefined,
  details: { warnings: [] },
});
const listen = async hooks => {
  const page = await open({}, hooks);
  page.on('console', m => {
    if (m.text().includes('[audio]')) report.warnings.push(m.text());
  });
  return page;
};
const blank = async () => {
  const page = await listen();
  await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' }));
  await page.goto(origin + 'blank');
  return page;
};

async function record(
  name,
  {
    seconds,
    ship = 'kestrel',
    drill = 0,
    from = 0,
    levels = [0.8, 0.8, 0.6],
    only = null,
    except = null,
    god = true,
    level = 0,
    ending = 0,
    seed = 0,
    stage = 0,
    turn = 0,
    burst = null,
    at = 0,
    wear = [],
    full = 0,
    lapse = 0,
    crew = 0,
    fells = null,
    deck = false,
    kept = true,
  },
) {
  const page = await blank();
  const result = await page.evaluate(
    async o => {
      const { Game } = await import('/src/game.js'), { AudioEngine } = await import('/src/audio/engine.js'),
        { MANIFEST } = await import('/src/audio/manifest.js'), { arrange } = await import('/src/gfx/core/atlas.js'),
        { layouts } = await (await fetch('/assets/atlas/atlas.json')).json();
      for (const [name, plan] of Object.entries(layouts)) arrange(name, plan);
      if (o.turn)
        for (const p of ['sector1', 'sector2', 'sector3', 'sector4', 'sector5'].filter(k => MANIFEST.music[k])) {
          const m = MANIFEST.music[p];
          m.order = [...m.order.slice(o.turn), ...m.order.slice(m.loop, o.turn)];
          m.loop = 0;
        }
      const rate = 48000, ctx = new OfflineAudioContext(2, Math.ceil((o.seconds + o.ending) * rate), rate),
        audio = new AudioEngine(), game = new Game(), log = [], plays = [], states = [];
      audio.setLevels(...o.levels);
      audio.screen = 'hangar';
      await audio.attach(ctx, { manualClock: true });
      audio.setScreen('play');
      if (o.only) audio.scape.update = () => {};
      const play = audio.voices.play.bind(audio.voices);
      audio.voices.play = (cue, now, options = {}) => {
        const mute = (o.only && !o.only.some(k => cue.startsWith(k))) || (o.except && o.except.some(k => cue.startsWith(k))),
          v = play(cue, now, mute ? { ...options, gain: -200 } : options);
        if (v && mute) v.base = -200;
        if (v) plays.push([+v.start.toFixed(3), cue]);
        return v;
      };
      game.shipId = o.ship;
      if (o.drill) game.startDrill(o.drill);
      else {
        game.update(0, {});
        game.update(0, { start: true });
      }
      if (o.seed) game._seed = o.seed >>> 0;
      if (o.stage) {
        game.stage = o.stage;
        game.stageTime = o.at;
      }
      if (o.level) {
        game.player.level = o.level;
        game._syncArsenal();
      }
      if (o.crew) game._addEscorts(o.crew);
      if (o.deck) {
        game.stageTime = 0;
        game.takeOff();
      }
      let tx = 270, ty = 720, peak = 0;
      const bot = () => {
        const p = game.player;
        let gx = 270, gy = 720, near = 300;
        for (const i of game.pickups) {
          const d = Math.hypot(i.x - p.x, i.y - p.y);
          if (!i.dead && i.y > 260 && i.y < 830 && d < near) {
            near = d;
            gx = i.x;
            gy = Math.min(810, i.y);
          }
        }
        if (near === 300) {
          const e = game.boss || game.enemies.filter(q => q.y > 0 && q.y < 560).sort((a, b) => b.y - a.y)[0];
          if (e) gx = e.x;
        }
        let push = 0;
        for (const b of game.bullets) {
          const dx = p.x - b.x, dy = p.y - b.y;
          if (Math.abs(dx) < 34 && dy > -10 && dy < 130) push += (dx >= 0 ? 1 : -1) * (150 - dy) * 0.35;
        }
        tx += (Math.max(50, Math.min(490, gx + push)) - tx) * 0.2;
        ty += (gy - ty) * 0.12;
        return {
          fire: !o.burst || game.time % (o.burst[0] + o.burst[1]) < o.burst[0],
          pointerActive: true,
          pointerX: tx,
          pointerY: ty,
          roll: Math.floor(game.time * 60) % 660 === 600,
          bomb: game.boss && Math.floor(game.boss.age * 60) === 840,
        };
      };
      const total = o.seconds + o.ending, chunk = 0.5;
      let left = Math.round(o.from * 60), done = 0, stage = 0, card = 0;
      while (left-- > 0) {
        if (o.god) game.player.invuln = 1;
        game.update(1 / 60, bot());
      }
      const advance = until => {
        for (; done < Math.round(until * 60); done++) {
          if (o.god && game.player.hp < 3) game.player.hp = 3;
          for (const [age, left] of o.wear) if (game.boss?.age > age) game.boss.hp = Math.min(game.boss.hp, Math.max(1, game.boss.maxHp * left));
          if (o.full) game.player.level = done < o.full * 60 ? 24 : done >= o.lapse * 60 && done < (o.lapse + 2) * 60 ? 20 : 25;
          if (stage && game.stage !== stage) card = 144;
          stage = game.stage;
          if (card > 0) card--;
          else game.update(1 / 60, game.mode === 'playing' ? bot() : {});
          if (o.fells && done >= o.fells[0] * 60 && Math.round(done - o.fells[0] * 60) % Math.round(o.fells[1] * 60) === 0) {
            const next = game.enemies.filter(e => e.type === o.fells[2] && !e.dead).at(-1);
            if (next) game._killEnemy(next);
          }
          if (o.crew && done % 480 === 240) for (const mate of game.player.escortSlots) if (mate.hp < 3) mate.mend = 60;
          if (o.crew && done % 240 === 120) {
            const [mate] = game.player.escortSlots;
            if (!mate) game._addEscorts(o.crew);
            else {
              mate.hp = mate.hp > 1 ? 2 : 1;
              game._hurtEscort(mate);
              if (!mate.hp) game._loseEscorts();
            }
          }
          if (!card) for (const e of game.events) log.push([+(done / 60).toFixed(2), e.type, typeof e.value === 'object' ? 0 : e.value]);
          audio.update(game, 1 / 60);
          peak = Math.max(peak, audio.voices.live.length);
          if (done % 30 === 0) states.push([done / 60, audio.state.piece, audio.state.section, audio.state.music]);
        }
      };
      let memory = 0;
      advance(1 / 60);
      await audio.settle();
      advance(chunk * 2);
      await audio.settle();
      for (let at = chunk; at < total - chunk; at += chunk)
        ctx.suspend(at).then(async () => {
          advance(Math.min(total, at + chunk * 2));
          await audio.settle();
          memory = Math.max(memory, audio.bank.bytes);
          return ctx.resume();
        });
      const buffer = await ctx.startRendering(), l = buffer.getChannelData(0), r = buffer.getChannelData(1),
        pcm = new Float32Array(l.length * 2);
      for (let i = 0; i < l.length; i++) {
        pcm[2 * i] = l[i];
        pcm[2 * i + 1] = r[i];
      }
      const bytes = new Uint8Array(pcm.buffer), text = [];
      for (let i = 0; i < bytes.length; i += 32768) text.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
      return { pcm: btoa(text.join('')), log, plays, states, voices: peak, memory: +(memory / 1e6).toFixed(1), mode: game.mode, time: game.time };
    },
    { seconds, ship, drill, from, levels, only, except, god, level, ending, seed, stage, turn, burst, at, wear, full, lapse, crew, fells, deck },
  );
  await page.close();
  const pcm = Buffer.from(result.pcm, 'base64'), samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  delete result.pcm;
  if (!kept) return { ...result, samples };
  const f32 = file(name + '.f32'), wav = file(name + '.wav');
  await writeFile(f32, pcm);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', f32, '-c:a', 'pcm_s24le', wav]);
  const m = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr,
    tail = m.slice(m.lastIndexOf('Summary'));
  result.lufs = Number(/I:\s+(-?[\d.]+)/.exec(tail)?.[1]);
  result.range = Number(/LRA:\s+(-?[\d.]+)/.exec(tail)?.[1]);
  result.peak = Number(/Peak:\s+(-?[\d.]+)/.exec(tail)?.[1]);
  await writeFile(file(name + '.json'), JSON.stringify(result));
  return { ...result, samples };
}

async function inTurn(jobs, wide = Math.min(8, availableParallelism())) {
  const done = [], queue = jobs.entries();
  await Promise.all(
    Array.from({ length: wide }, async () => {
      for (const [i, job] of queue) done[i] = await job();
    }),
  );
  return done;
}

const CAST = {
  postman: [{ from: 50, seconds: 12, level: 4, seed: 3 }, ['postman.']],
  crane: [{ stage: 2, from: 26, seconds: 12, level: 4, seed: 3 }, ['crane.']],
  sleepers: [{ stage: 3, from: 9, seconds: 14, level: 4, seed: 3 }, ['sleeper.']],
  tug: [{ stage: 4, from: 45, seconds: 13, level: 6, seed: 3 }, ['tug.', 'duckling.']],
  balloonist: [{ stage: 5, from: 27, seconds: 14, level: 6, seed: 3 }, ['balloonist.']],
  copycat: [{ stage: 6, from: 82, seconds: 18, level: 6, seed: 3 }, ['copycat.']],
};
const LEGS = {
  'sector3-wraith': { stage: 3, ship: 'wraith', level: 5, seconds: 82, seed: 611 },
  'crown-kestrel': { drill: 3, level: 3, burst: [4, 2], seconds: 60, seed: 90 },
  'actbreak-kestrel': {
    stage: 3,
    at: 76,
    from: 34,
    level: 6,
    seconds: 40,
    seed: 305,
    wear: [[7, 0.65], [14, 0.32], [22, 0]],
  },
  'sector4-manta': { stage: 4, ship: 'manta', level: 6, seconds: 80, seed: 212 },
  'leviathan-wraith': {
    drill: 4,
    ship: 'wraith',
    level: 4,
    burst: [3, 2],
    seconds: 66,
    seed: 38,
    wear: [[21, 0.65], [39, 0.32]],
  },
  'sector5-kestrel': { stage: 5, level: 7, seconds: 76, seed: 1207 },
  'halcyon-manta': {
    drill: 5,
    ship: 'manta',
    level: 3,
    burst: [3.5, 2.5],
    seconds: 62,
    seed: 64,
    wear: [[19, 0.65], [36, 0.32]],
  },
  'sector6-wraith': { stage: 6, ship: 'wraith', level: 8, seconds: 96, seed: 733 },
  'sovereign-kestrel': {
    drill: 6,
    level: 4,
    burst: [4, 3],
    seconds: 94,
    seed: 19,
    wear: [[27, 0.65], [41, 0.32]],
  },
  'ending-manta': {
    stage: 6,
    at: 99,
    from: 72,
    ship: 'manta',
    level: 9,
    seconds: 36,
    ending: 78,
    seed: 27,
    wear: [[7, 0.65], [14, 0.32], [24, 0]],
  },
  sector1: { seconds: 62, ending: 34, seed: 11 },
  'sector1-late-wraith': { from: 34, ship: 'wraith', seconds: 28, level: 9, seed: 402, turn: 4 },
  'vesper-manta': { drill: 1, ship: 'manta', level: 2, burst: [3, 3], seconds: 60, seed: 77 },
  'sector2-manta': { stage: 2, ship: 'manta', level: 4, seconds: 73, ending: 30, seed: 31 },
  'sector2-late-kestrel': { stage: 2, from: 40, level: 8, seconds: 33, seed: 958, turn: 4 },
  'aurelia-wraith': { drill: 2, ship: 'wraith', level: 1, burst: [2.2, 3], seconds: 66, seed: 5 },
};
const NEAR = ['sector1', 'sector2-manta', 'sector3-wraith', 'sector4-manta', 'sector5-kestrel', 'sector6-wraith'];
const BANDS = [[250, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000]], DEEP = [[40, 80], [80, 160], [160, 320]];
function bandpass(x, lo, hi) {
  const f = Math.sqrt(lo * hi), w = (2 * Math.PI * f) / 48000, al = Math.sin(w) / ((2 * f) / (hi - lo)), c = -2 * Math.cos(w),
    n = x.length / 2, out = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const v = (x[2 * i] + x[2 * i + 1]) / 2, y = (al * (v - x2) - c * y1 - (1 - al) * y2) / (1 + al);
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    out[i] = y * y;
  }
  return out;
}
function prominence(solo, rest, times, frames = 6, range = BANDS) {
  const bands = range.map(([a, b]) => [bandpass(solo, a, b), bandpass(rest, a, b)]), values = [];
  for (const t of times) {
    let best = -99;
    for (const [s, r] of bands)
      for (let at = Math.round(t * 48000), k = 0; k < frames; k++, at += 960) {
        let p = 1e-12, q = 1e-9;
        for (let i = at; i < at + 1920 && i < s.length; i++) {
          p += s[i];
          q += r[i];
        }
        best = Math.max(best, 10 * Math.log10(p / q));
      }
    values.push(best);
  }
  values.sort((a, b) => a - b);
  return { n: values.length, median: +values[values.length >> 1]?.toFixed(1), low: +values[Math.floor(values.length * 0.1)]?.toFixed(1) };
}

async function decoding() {
  const page = await blank();
  const result = await page.evaluate(async () => {
    const { MANIFEST } = await import('/src/audio/manifest.js'), { Bank, findStart } = await import('/src/audio/bank.js'),
      { keysOf } = await import('/src/audio/score.js'), out = [], problems = [];
    const keys = Object.keys(MANIFEST.files).filter(f => !f.startsWith('music-'));
    for (const [p, m] of Object.entries(MANIFEST.music))
      for (const [s, { chunks }] of Object.entries(m.sections)) chunks.forEach((_, c) => keys.push(...keysOf(p, s, c)));
    for (const rate of [48000, 44100]) {
      const ctx = new OfflineAudioContext(1, 1, rate), bank = new Bank(ctx, (file, error) => problems.push(file + ' ' + error));
      for (const file of keys) {
        const e = await bank.load(file);
        if (e) out.push({ file, rate, start: e.start, seconds: e.buffer.duration });
        bank.hold(new Set());
      }
    }
    const seams = [];
    for (const rate of [48000, 44100])
      for (const [name, a] of Object.entries(MANIFEST.ambience)) {
        const ctx = new OfflineAudioContext(1, 1, rate),
          b = await ctx.decodeAudioData(await (await fetch('/assets/audio/' + a.file + '.mp3')).arrayBuffer()),
          d = b.getChannelData(0), start = Math.round((findStart(d, rate) + a.at) * rate), n = Math.round(a.seconds * rate);
        const jump = Math.abs(d[start] - d[start + n - 1]);
        let usual = 0, drift = 0, energy = 0;
        for (let i = 1; i < 2000; i++) {
          usual = Math.max(usual, Math.abs(d[start + i] - d[start + i - 1]));
          drift += (d[start + i] - d[start + n + i]) ** 2;
          energy += d[start + i] ** 2;
        }
        seams.push({ name, rate, jump, usual, error: 10 * Math.log10(drift / energy) });
      }
    return { out, seams, problems };
  });
  await page.close();
  return result;
}

const K = [
  [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
  [1, -2, 1, -1.99004745483398, 0.99007225036621],
];
function seconds(x) {
  let y = Float64Array.from({ length: x.length / 2 }, (_, i) => (x[2 * i] + x[2 * i + 1]) / 2);
  for (const [b0, b1, b2, a1, a2] of K) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    y = y.map(v => {
      const o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = v;
      y2 = y1;
      y1 = o;
      return o;
    });
  }
  return Array.from({ length: Math.floor(y.length / 48000) }, (_, k) => {
    let p = 1e-9;
    for (let i = k * 48000; i < (k + 1) * 48000; i++) p += y[i] ** 2;
    return 10 * Math.log10(p / 24000) - 0.691;
  });
}
function hierarchy(music, effects, from, to) {
  const m = seconds(music).slice(from, to), e = seconds(effects).slice(from, to),
    gap = m.map((v, i) => v - e[i]).sort((a, b) => a - b), at = q => +gap[Math.floor(q * (gap.length - 1))].toFixed(1);
  return { median: at(0.5), low: at(0.1), high: at(0.9), leads: +(gap.filter(v => v > 0).length / gap.length).toFixed(2) };
}

async function live() {
  const page = await listen('window.__audio=audio;window.__game=game;');
  await page.goto(origin);
  await page.waitForFunction(() => window.__audio);
  await page.locator('#enterHangarButton').dispatchEvent('click');
  await page.waitForFunction(() => window.__audio.ready);
  await page.evaluate(() => __audio.loaded);
  const result = await page.evaluate(async () => {
    const a = __audio, ctx = a.ctx, nap = ms => new Promise(r => setTimeout(r, ms));
    const until = async (what, ready) => {
      for (const from = performance.now(); !ready(); await nap(20)) if (performance.now() - from > 45000) throw new Error('waited in vain for ' + what);
    };
    const pass = seconds => {
      const to = ctx.currentTime + seconds;
      return until('the audio clock to pass ' + to.toFixed(2) + ' s', () => ctx.currentTime >= to);
    };
    const level = async node => {
      const m = ctx.createAnalyser();
      m.fftSize = 32768;
      node.connect(m);
      await pass(m.fftSize / ctx.sampleRate + 0.05);
      const d = new Float32Array(m.fftSize);
      m.getFloatTimeDomainData(d);
      node.disconnect(m);
      return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
    };
    await until('the title music', () => a.state?.piece === 'title');
    await pass(0.5);
    const out = { state: ctx.state, hangar: await level(a.mixer.master) };
    document.getElementById('launchButton').click();
    await until('the first sector', () => a.state?.piece === 'sector1' && a.scape.loops.size > 1);
    await pass(1.5);
    __game.player.invuln = 999;
    out.play = await level(a.mixer.master);
    out.piece = a.state.piece;
    a.setLevels(0, 0, 0);
    await pass(0.4);
    out.zero = await level(a.mixer.master);
    a.setLevels(0, 0, 1);
    await pass(0.5);
    out.ambience = await level(a.mixer.master);
    out.musicOff = await level(a.mixer.music);
    a.setLevels(0.8, 0.8, 0.6);
    a.toggleMute();
    await pass(0.3);
    out.muted = await level(a.mixer.master);
    a.toggleMute();
    const tone = ctx.createOscillator();
    tone.connect(a.mixer.bus('player'));
    tone.start();
    await pass(0.3);
    out.openEffects = await level(a.mixer.gate);
    document.getElementById('pauseButton').click();
    await until('the pause', () => a.mixer.paused);
    await pass(0.5);
    out.screen = a.screen;
    out.pausedEffects = await level(a.mixer.gate);
    out.pausedMusic = await level(a.mixer.music);
    tone.stop();
    return out;
  });
  await page.close();
  return result;
}

const db = v => +(20 * Math.log10(Math.max(1e-9, v))).toFixed(1), only = process.argv[2];
try {
  if (!only || only === 'check') {
    const [codec, result] = engine === 'webkit' ? [await decoding(), await live()] : await Promise.all([decoding(), live()]);
    report.codec = codec;
    report.engine = result;
    assert.deepEqual(codec.problems, []);
    for (const f of codec.out) {
      const twin = codec.out.find(o => o.file === f.file && o.rate !== f.rate);
      assert.ok(Math.abs(f.start) < 0.12 && Math.abs(f.start - twin.start) < 0.0001, 'sync pulse in ' + f.file + ': ' + f.start);
    }
    for (const s of codec.seams) assert.ok(s.jump < s.usual * 1.5 && s.error < -12, 'loop seam ' + JSON.stringify(s));
    assert.equal(result.state, 'running');
    assert.ok(result.hangar > 0.005 && result.play > 0.02 && result.piece === 'sector1');
    assert.ok(result.zero < 1e-4 && result.muted < 1e-4, 'silence controls');
    assert.ok(result.ambience > 0.001 && result.musicOff < 1e-4, 'ambience is separate');
    assert.equal(result.screen, 'pause');
    assert.ok(result.openEffects > 0.1 && result.pausedEffects < 1e-4 && result.pausedMusic > 0.001, 'pause closes the effects gate and keeps music');
  }
  if (!only || only === 'record') {
    const takes = Object.entries(LEGS), first = LEGS.sector1;
    const queue = [
        ...takes,
        ['sector-music', { ...first, levels: [0.8, 0, 0] }],
        ['sector-effects', { ...first, levels: [0, 0.8, 0] }],
        ['sector-ambience', { ...first, levels: [0, 0, 0.6] }],
      ],
      all = await inTurn(queue.map(take => () => record(...take)), 5);
    report.mixes = Object.fromEntries(
      [...takes.map(t => t[0]), 'sector-music', 'sector-effects', 'sector-ambience'].map((n, i) => [
        n,
        { lufs: all[i].lufs, range: all[i].range, peak: all[i].peak, voices: all[i].voices, memory: all[i].memory, mode: all[i].mode },
      ]),
    );
    report.hierarchy = hierarchy(all[takes.length].samples, all[takes.length + 1].samples, 2, 58);
    assert.ok(report.hierarchy.leads >= 0.6, 'music leads ordinary play');
    assert.ok(report.hierarchy.low > -9, 'nothing buries the music for long');
    for (const m of all.slice(0, takes.length)) {
      assert.ok(m.peak < 0, 'mix stays under full scale');
      assert.ok(m.voices <= 48);
      assert.ok(m.memory <= 83, 'decoded audio stays small: ' + m.memory);
    }
  }
  if (only === 'take') {
    const jobs = process.argv.slice(3).map(a => {
      const [name, options] = a.split(/=(.*)/s);
      return [name, JSON.parse(options)];
    });
    report.takes = Object.fromEntries(
      await Promise.all(
        jobs.map(async ([name, o]) => {
          const { lufs, range, peak, voices, memory, plays, states } = await record(name, o), counts = {};
          for (const [, c] of plays) counts[c] = (counts[c] || 0) + 1;
          return [name, { lufs, range, peak, voices, memory, counts, sections: [...new Set(states.map(x => x[1] + '.' + x[2]))] }];
        }),
      ),
    );
  }
  if (!only || only === 'mask') {
    const first = { seconds: 62, ending: 20 },
      second = { drill: 2, seconds: 30, seed: 5, ship: 'manta' },
      groups = {
        gun: ['gun.'],
        hits: ['hit.'],
        'boom.small': ['boom.small'],
        'boom.medium': ['boom.medium'],
        'boom.large': ['boom.large', 'boom.huge'],
        pickups: ['power', 'escort', 'sidewinder', 'signature', 'shield', 'bomb', 'score', 'life'].map(name => 'pick.' + name).concat('power.up'),
        squadron: ['squadron'],
        medal: ['medal'],
        brush: ['brush'],
        phase: ['boss.phase'],
        lane: ['alert.lane'],
        siren: ['alert.boss'],
        'enemy fire': ['shot.'],
        charge: ['alert.lines', 'alert.charge'],
        furnace: ['aurelia.shot'],
        'reactor open': ['reactor.open'],
        'reactor break': ['reactor.break'],
        crown: ['crown.'],
        leviathan: ['leviathan.'],
        halcyon: ['halcyon.'],
        sovereign: ['sovereign.', 'mirror.'],
        aim: ['alert.aim'],
        tells: ['crown.tell', 'crown.seek', 'crown.lock'],
        dives: ['alert.dive', 'alert.flank'],
        behind: ['alert.behind'],
        herons: ['heron.enter', 'heron.wiped'],
        surf: ['alert.surf'],
        knock: ['escort.hit'],
        loss: ['escort.down'],
        mend: ['escort.mend'],
        whine: ['escort.fall', 'escort.tumble', 'escort.land', 'escort.chute'],
        smoke: ['escort.smoke'],
        waves: ['escort.wave'],
        'mid-boss': ['dropforge.'],
        'mid-boss tell': ['dropforge.tell'],
        lance: ['crown.seek', 'crown.lock'],
        volleys: ['shot.volley'],
        armour: ['plate.crack', 'plate.break'],
        drain: ['plate.hit'],
        finds: ['pick.draw', 'pick.missed'],
        passes: ['pass.'],
        falls: ['fall.'],
        'take-off': ['deck.'],
        hunters: ['hunter.'],
        ...Object.fromEntries(Object.entries(CAST).map(([who, [, cues]]) => [who, cues])),
        'giant comes': ['giant.loom', 'giant.engine'],
        'giant turns': ['giant.beat'],
        'giant is hurt': ['giant.seize', 'giant.glass', 'giant.screw'],
        'giant falls': ['giant.tear', 'giant.wall', 'giant.snap', 'giant.rear', 'giant.bubble'],
        fates: ['fate.', 'wreck.hit'],
        'fates in the cloud': ['fate.', 'wreck.hit'],
        'full power': ['power.dread', 'power.strike'],
        crawl: ['power.crawl'],
        breath: ['power.breath'],
        'deep guns': ['power.gun'],
        growl: ['power.again'],
        ...Object.fromEntries(NEAR.map((_, i) => ['near ' + (i + 1), ['near.', 'gull']])),
      };
    const plated = { drill: 1, level: 6, seconds: 36, seed: 77 }, foundry = { stage: 2, at: 18, seconds: 40, level: 1, seed: 5, burst: [1.5, 3] }, charged = { stage: 5, level: 24, full: 3, lapse: 99, seconds: 28, seed: 7 },
      guarded = { stage: 3, crew: 4, seconds: 48, level: 5, seed: 611 },
      meeting = { from: 8, seconds: 28, level: 4, seed: 11, fells: [11, 1.1, 'giantPart'] },
      staged = {
        charge: LEGS['sector6-wraith'],
        aim: LEGS['sovereign-kestrel'],
        tells: LEGS['crown-kestrel'],
        lance: LEGS['crown-kestrel'],
        dives: LEGS['sector5-kestrel'],
        behind: LEGS['sector5-kestrel'],
        herons: LEGS['sector4-manta'],
        'take-off': { seconds: 8, deck: true },
        ...Object.fromEntries(Object.entries(CAST).map(([who, [leg]]) => [who, leg])),
        'giant comes': meeting,
        'giant turns': meeting,
        'giant is hurt': meeting,
        'giant falls': meeting,
        fates: LEGS['sector3-wraith'],
        'fates in the cloud': LEGS['sector5-kestrel'],
        knock: guarded,
        loss: guarded,
        mend: guarded,
        whine: guarded,
        smoke: guarded,
        waves: guarded,
        armour: plated,
        drain: plated,
        'mid-boss': foundry,
        'mid-boss tell': foundry,
        furnace: second,
        'reactor open': second,
        'reactor break': second,
        hunters: { ...charged, seconds: 32, fells: [23, 3, 'hunter'] },
        'full power': charged,
        crawl: charged,
        breath: charged,
        'deep guns': charged,
        growl: { ...charged, lapse: 9 },
        ...Object.fromEntries(NEAR.map((leg, i) => ['near ' + (i + 1), LEGS[leg]])),
      };
    const chosen = process.argv[3]?.split(','),
      pairs = await inTurn(
        Object.entries(groups)
          .filter(([k]) => !chosen || chosen.includes(k))
          .map(([k, list]) => async () => {
            const boss = Object.keys(LEGS).find(n => n.startsWith(k + '-')),
              leg = staged[k] ?? LEGS[boss] ?? first,
              [solo, rest] = await Promise.all([
                record('solo-' + k, { ...leg, only: list, levels: [0, 0.8, 0.6], kept: false }),
                record('rest-' + k, { ...leg, except: list, kept: false }),
              ]);
            return [
              k,
              prominence(
                solo.samples,
                rest.samples,
                k === 'gun'
                  ? Array.from({ length: 200 }, (_, i) => 2 + i * 0.27)
                  : solo.plays.filter(([, c]) => list.some(x => c.startsWith(x))).map(x => x[0]),
                /^(near|breath|smoke|giant comes)/.test(k) ? 100 : /^(tells|dives|behind|surf|herons|loss|mend|whine|waves|lance|mid-boss.*|finds|passes|falls|fates.*|giant.*|take-off|hunters|postman|crane|sleepers|tug|balloonist|copycat|full power|crawl|growl)$/.test(k) ? 32 : 6,
                /^(breath|deep guns|giant comes)$/.test(k) ? DEEP : BANDS,
              ),
            ];
          }),
      );
    report.prominence = Object.fromEntries(pairs);
    const floor = {
      gun: -14,
      hits: -12,
      'boom.small': -7,
      'boom.medium': -5,
      'enemy fire': -9,
      furnace: -9,
      medal: -3,
      drain: -8,
      falls: -8,
      fates: -6,
      'fates in the cloud': -8,
      crawl: -6,
      smoke: -14,
      mend: -3,
      whine: -3,
      waves: -8,
      breath: -9,
      'deep guns': -12,
      passes: -5,
      finds: -3,
      ...Object.fromEntries(NEAR.map((_, i) => ['near ' + (i + 1), -6])),
      crown: -9,
      leviathan: -9,
      halcyon: -9,
      sovereign: -9,
    };
    for (const [k, v] of pairs) assert.ok(v.median > (floor[k] ?? 0), k + ' is masked: ' + JSON.stringify(v));
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
} finally {
  await browser.close();
  if (report.engine) for (const k of Object.keys(report.engine)) if (typeof report.engine[k] === 'number') report.engine[k] = db(report.engine[k]);
  await writeFile(
    file(
      'report-' + engine + '-' + (only || 'all') + (process.argv[3] && only === 'mask' ? '-' + process.argv[3].replace(/\W+/g, '_') : '') + '.json',
    ),
    JSON.stringify(report, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        ...report,
        codec: report.codec && {
          starts: [...new Set(report.codec.out.map(o => Math.round(o.start * 48000) + '@' + o.rate))].join(', '),
          count: report.codec.out.length,
          seams: report.codec.seams,
        },
      },
      null,
      1,
    ),
  );
}
