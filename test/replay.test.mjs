import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game, SHIP_IDS, CAMPAIGN_STAGES } from '../src/game.js';

const GOLDEN = new URL('./replay.golden.json', import.meta.url);
const CHECK_EVERY = 600;

const KITS = {
  bare: { level: 2, escorts: 0, sidewinder: 0, signature: 0, shield: 0 },
  mid: { level: 16, escorts: 4, sidewinder: 2, signature: 2, shield: 2 },
  full: { level: 43, escorts: 6, sidewinder: 12, signature: 12, shield: 3 },
};
const STAGES = Array.from({ length: CAMPAIGN_STAGES }, (_, i) => i + 1);

function recorder() {
  const hash = createHash('sha256');
  const numbers = new Float64Array(1 << 14);
  let used = 0, text = '';
  const flush = () => {
    hash.update(numbers.subarray(0, used));
    hash.update(text);
    used = 0;
    text = '';
  };
  const put = value => {
    if (typeof value === 'number') {
      if (used === numbers.length) flush();
      numbers[used++] = Number.isInteger(value) ? value : Number.isNaN(value) ? NaN : Math.fround(value);
      text += '#';
    } else if (typeof value === 'string') text += `"${value}"`;
    else if (value === null || typeof value !== 'object') text += `${value};`;
    else if (Array.isArray(value) || ArrayBuffer.isView(value)) {
      text += '[';
      for (const item of value) put(item);
      text += ']';
    } else if (value instanceof Map) put([...value]);
    else {
      text += '{';
      for (const key of Object.keys(value).sort()) {
        text += `${key}:`;
        put(value[key]);
      }
      text += '}';
    }
  };
  const mark = () => {
    flush();
    return hash.copy().digest('hex').slice(0, 10);
  };
  return { put, mark };
}

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function idle(game, frame) {
  if (game.mode === 'paused') return { pause: frame % 8 < 4 };
  if (game.mode !== 'playing') return { start: frame % 90 > 70 };
  return null;
}

function masher(seed) {
  const r = random(seed);
  let held = {}, left = 0;
  return (game, frame) => {
    if (frame % 500 === 250 || (game.mode === 'gameover' && r() < 0.05)) game.selectShip(SHIP_IDS[(r() * 3) | 0]);
    if (left-- <= 0) {
      left = 2 + ((r() * 40) | 0);
      held = { fire: r() < 0.85, focus: r() < 0.25, bomb: r() < 0.05, roll: r() < 0.14, pause: r() < 0.02 };
      const scheme = r();
      if (scheme < 0.35) Object.assign(held, { left: r() < 0.4, right: r() < 0.4, up: r() < 0.3, down: r() < 0.3 });
      else if (scheme < 0.55) Object.assign(held, { moveX: r() * 3 - 1.5, moveY: r() * 3 - 1.5 });
      else Object.assign(held, { pointerActive: true, pointerX: r() * 600 - 30, pointerY: r() * 1000 - 50 });
    }
    const dt = r() < 0.9 ? 1 / 60 : [1 / 144, 1 / 30, 0.08, 0.2, -1, NaN][(r() * 6) | 0];
    return { input: idle(game, frame) ?? held, dt };
  };
}

function hunter(seed) {
  const r = random(seed);
  let jitter = 0, drift = 0;
  return (game, frame) => {
    const still = idle(game, frame);
    if (still) return { input: still, dt: 1 / 60 };
    if (frame % 40 === 0) {
      jitter = r() * 50 - 25;
      drift = r() * 120 - 60;
    }
    const p = game.player;
    let pick = null, best = 320;
    for (const item of game.pickups) {
      if (item.dead || item.y < 160 || item.y > 860) continue;
      const distance = Math.hypot(item.x - p.x, item.y - p.y);
      if (distance < best) {
        best = distance;
        pick = item;
      }
    }
    let tx = p.x, ty = 700 + drift;
    if (pick) {
      tx = pick.x;
      ty = pick.y + 10;
    } else {
      let low = null;
      for (const e of game.enemies) if (e.type !== 'boss' && !e.dead && !e.hidden && e.y > -10 && e.y < 600 && (!low || e.y > low.y)) low = e;
      const reactor = game.boss?.reactor;
      if (reactor && !reactor.broken && frame % 600 < 360) tx = reactor.x;
      else if (low) tx = low.x;
      else if (game.boss) tx = game.boss.x;
      tx += jitter;
    }
    const input = {
      fire: frame % 900 > 12,
      focus: frame % 700 > 560,
      roll: frame % 170 < 2,
      bomb: frame % 1300 > 1297,
      pointerActive: true,
      pointerX: tx,
      pointerY: ty,
    };
    return { input, dt: frame % 1000 < 900 ? 1 / 60 : 1 / 30 };
  };
}

function guarded(period, open) {
  return (game, frame) => {
    if (game.mode !== 'playing') return;
    const p = game.player;
    if (frame % period >= open) p.invuln = Math.max(p.invuln, 0.2);
    if (p.lives < 2) p.lives = 3;
  };
}

function raider(seed) {
  const r = random(seed);
  let side = 0;
  return (game, frame) => {
    const still = idle(game, frame);
    if (still) return { input: still, dt: 1 / 60 };
    if (frame % 240 === 0) side = r() * 220 - 110;
    const p = game.player;
    const prize = frame % 480 > 300 && game.pickups.find(item => !item.dead && item.y > 160 && item.y < 860);
    const reactor = game.boss?.reactor;
    const aim = reactor && !reactor.broken && frame % 480 < 200 ? reactor.x : (game.boss?.x ?? p.x) + side;
    const lance = game.boss?.lance;
    const tx = lance && !lance.cancelled && frame % 1000 < 700 ? lance.x : prize ? prize.x : aim;
    const ty = prize ? prize.y : 640 + 160 * Math.sin(frame / 90);
    const emp = frame % 90 === 0 && game.hazards.some(hazard => hazard.kind === 'emp');
    return {
      input: {
        fire: true,
        focus: frame % 400 > 320,
        roll: frame % 310 === 0,
        bomb: emp || frame % 520 === 0,
        pointerActive: true,
        pointerX: tx,
        pointerY: ty,
      },
      dt: 1 / 60,
    };
  };
}

function strike(game) {
  const p = game.player;
  p.shield = p.invuln = p.roll = 0;
  game._hurtPlayer(p.x, p.y);
}

function raid(finishAt, ready = () => true) {
  const exposed = guarded(480, 260);
  return (game, frame) => {
    exposed(game, frame);
    if (game.mode !== 'playing') return;
    if (frame % 600 === 0) game.player.bombs = 2;
    if (frame % 330 === 320 && !(game.boss?.sovereign && game.boss.phase === 1)) strike(game);
    if (frame % 700 === 350) {
      const carrier = game.enemies.find(e => !e.dead && e.type !== 'boss' && (e.turretsAlive || e.baysAlive || e.gunnersAlive));
      if (carrier) game._killEnemy(carrier);
    }
    if (frame >= finishAt && game.boss && (ready(game) || frame === finishAt + 600)) game._killEnemy(game.boss);
  };
}

function flood(game, frame) {
  const p = game.player;
  p.invuln = Math.max(p.invuln, 0.2);
  if (frame % 600 === 100) {
    p.bombs = 4;
    game._drop(p.x, p.y, 'bomb');
  }
  if (frame % 900 === 400)
    for (let i = 0; i < 1000; i++) game._bullet(20 + (i % 100) * 5, 40 + (i % 10) * 12, Math.PI / 2, 60 + (i % 40), i % 9 ? 'red' : 'void', 4);
  if (frame % 300 === 0) p.reflector = 6;
  if (frame % 450 === 225)
    for (let i = 0; i < 700; i++)
      game._shot({ x: 20 + (i % 50) * 10, y: 500 + (i % 7) * 40, vx: 0, vy: -900, r: 3, damage: 1, kind: i % 3 ? 'shot' : 'missile', age: 0 });
}

function sortie(ship) {
  const game = new Game();
  game.selectShip(ship);
  game.update(0, { start: true });
  game.update(1 / 60, {});
  return game;
}

function outfit(game, kit) {
  const p = game.player;
  Object.assign(p, kit);
  p.power = p.level;
  p.maxShield = Math.max(p.maxShield, p.shield);
  game._syncEscortSlots();
  game._syncOrbitals();
  game._syncArsenal();
}

const sectorFrames = stage => Math.round((new Game().stageGoal[stage] + 25) * 60);

function scenarios(ship) {
  const base = SHIP_IDS.indexOf(ship) * 1000;
  const list = [];
  list.push({
    name: 'mash',
    frames: 7200,
    pilot: masher(base + 1),
    make: () => {
      const g = new Game();
      g.selectShip(ship);
      return g;
    },
  });
  list.push({
    name: 'campaign',
    frames: 100000,
    pilot: hunter(base + 2),
    guard: guarded(1500, 100),
    done: g => g.mode === 'victory',
    make: () => {
      const g = sortie(ship);
      outfit(g, KITS.mid);
      g.player.lives = 4;
      return g;
    },
  });
  for (const stage of STAGES) {
    const kit = ['bare', 'mid', 'full'][(stage + SHIP_IDS.indexOf(ship)) % 3];
    list.push({
      name: `sector${stage}-${kit}`,
      pilot: (stage % 2 ? masher : hunter)(base + 10 + stage),
      guard: raid(sectorFrames(stage) - 1200),
      frames: sectorFrames(stage),
      make: () => {
        const g = sortie(ship);
        g.stage = stage;
        g.stageTime = 0;
        g._beatIndex = 0;
        g._laneIndex = 0;
        g.threat = 0;
        g._seed = base + 77 + stage;
        outfit(g, KITS[kit]);
        return g;
      },
    });
    list.push({
      name: `drill${stage}`,
      frames: 20000,
      pilot: hunter(base + 20 + stage),
      guard: guarded(1100, stage === CAMPAIGN_STAGES ? 260 : 130),
      done: g => g.mode === 'victory',
      make: () => {
        const g = new Game();
        g.selectShip(ship);
        g.startDrill(stage);
        g._seed = base + 500 + stage;
        return g;
      },
    });
  }
  for (const stage of STAGES) {
    const frames = stage < 4 ? 2400 : 6000;
    list.push({
      name: `raid${stage}`,
      frames,
      pilot: raider(base + 30 + stage),
      guard: raid(frames - 1500, stage === CAMPAIGN_STAGES ? g => g.enemies.some(e => e.type === 'tether') : undefined),
      done: g => g.mode === 'victory',
      make: () => {
        const g = new Game();
        g.selectShip(ship);
        g.startDrill(stage);
        g._seed = base + 900 + stage;
        return g;
      },
    });
  }
  for (const stage of [4, 5, 6])
    list.push({
      name: `ghost${stage}`,
      frames: sectorFrames(stage),
      pilot: (game, frame) => ({ input: { pointerActive: true, pointerX: 270 + 200 * Math.sin(frame / 150), pointerY: 760 }, dt: 1 / 60 }),
      guard: game => {
        game.player.invuln = Math.max(game.player.invuln, 0.2);
      },
      make: () => {
        const g = sortie(ship);
        g.stage = stage;
        g.stageTime = 0;
        g._beatIndex = 0;
        g._laneIndex = 0;
        g._seed = base + 60 + stage;
        outfit(g, KITS.full);
        g.threat = g._threatTarget();
        return g;
      },
    });
  for (const stage of [4, 6])
    list.push({
      name: `flood${stage}`,
      frames: 1350,
      pilot: hunter(base + 40 + stage),
      guard: flood,
      make: () => {
        const g = sortie(ship);
        g.stage = stage;
        g.stageTime = 20;
        g._beatIndex = 0;
        g._laneIndex = 0;
        g._seed = base + 40 + stage;
        outfit(g, { level: 90, escorts: 6, sidewinder: 24, signature: 22, shield: 3 });
        g.threat = g._threatTarget();
        return g;
      },
    });
  return list;
}

function play({ frames, pilot, guard, done, make }, seen) {
  const game = make();
  const record = recorder();
  const marks = [];
  let frame = 0;
  while (frame < frames && !done?.(game)) {
    guard?.(game, frame);
    const { input, dt } = pilot(game, frame);
    game.update(dt, input);
    frame++;
    const p = game.player;
    record.put(game.events);
    record.put([
      game.mode,
      game.score,
      game._seed,
      p.x,
      p.y,
      p.hp,
      game.enemies.length,
      game.bullets.length,
      game.shots.length,
      game.pickups.length,
      game.boss?.hp,
    ]);
    record.put([game.progress, game.act, game.bestScore, game.bestScore, game.bulletCap]);
    for (const event of game.events) seen.events.add(event.type);
    if (game.boss) seen.phases.add(`${game.stage}.${game.boss.phase}`);
    if (frame % CHECK_EVERY === 0) {
      record.put(game);
      marks.push(record.mark());
    }
  }
  record.put(game);
  marks.push(record.mark());
  return { end: `${frame} ${game.mode} stage ${game.stage} score ${game.score}`, marks: marks.join(' ') };
}

function replay(ship) {
  const seen = { events: new Set(), phases: new Set() };
  const runs = {};
  for (const scenario of scenarios(ship)) runs[scenario.name] = play(scenario, seen);
  return { runs, events: [...seen.events].sort().join(' '), phases: [...seen.phases].sort().join(' ') };
}

function inWorker(ship) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { ship } });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', code => reject(new Error(`replay worker for ${ship} exited with ${code}`)));
  });
}

function assertCoverage(ship, result) {
  const reached = result.phases.split(' ');
  for (const stage of STAGES)
    for (const phase of [1, 2, 3])
      assert.ok(reached.includes(`${stage}.${phase}`), `${ship}: the replays never reach sector ${stage} boss phase ${phase}`);
  for (const [name, run] of Object.entries(result.runs))
    if (name === 'campaign' || name.startsWith('drill')) assert.match(run.end, / victory /, `${ship} ${name} must finish: ${run.end}`);
}

function assertSame(ship, actual, expected) {
  for (const [name, run] of Object.entries(actual.runs)) {
    const want = expected.runs[name];
    assert.ok(want, `${ship} ${name} has no recorded hashes`);
    const got = run.marks.split(' '), was = want.marks.split(' ');
    const first = got.findIndex((mark, i) => mark !== was[i]);
    assert.ok(
      first < 0,
      `${ship} ${name} diverges between frames ${first * CHECK_EVERY} and ${(first + 1) * CHECK_EVERY} (now "${run.end}", recorded "${want.end}")`,
    );
  }
  assert.deepEqual(actual, expected);
}

if (!isMainThread) parentPort.postMessage(replay(workerData.ship));
else if (process.argv.includes('--update')) {
  const results = await Promise.all(SHIP_IDS.map(inWorker));
  SHIP_IDS.forEach((ship, i) => assertCoverage(ship, results[i]));
  writeFileSync(GOLDEN, JSON.stringify(Object.fromEntries(SHIP_IDS.map((ship, i) => [ship, results[i]])), null, 1) + '\n');
  console.log(`Recorded ${SHIP_IDS.length} ships in ${GOLDEN.pathname}`);
} else {
  test('golden replays: every ship plays out as recorded (npm run replay:update after a deliberate change)', async () => {
    const expected = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    const results = await Promise.all(SHIP_IDS.map(inWorker));
    SHIP_IDS.forEach((ship, i) => {
      assertSame(ship, results[i], expected[ship]);
      assertCoverage(ship, results[i]);
    });
  });
}
