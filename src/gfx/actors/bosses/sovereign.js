import { art } from '../../core/atlas.js';
import { GRID, LIT, SILHOUETTE, WHITE, color, rgba } from '../../core/batch.js';
import { SPARK, STEEL, VIOLET } from '../../fx/effects.js';
import { actor, effect } from '../../registry.js';
import { hot } from '../common.js';

const HULL = art('bosses/sovereign', 132, 192);
const CORE = art('bosses/sovereign_core', 40, 40);
const PANE = art('bosses/sovereign_pane', 24, 30);
const SHARD = art('bosses/sovereign_shard', 11, 11);
const SOCKET = art('bosses/sovereign_socket', 16, 20);
const TELL = art('bosses/sovereign_tell', 44, 44);
const SEAM = art('bosses/sovereign_seam', 272, 11);
const WRECK = art('bosses/sovereign_wreck', 132, 192);
const ECHO = Object.fromEntries(['kestrel', 'manta', 'wraith'].map(ship => [ship, art('enemies/echo_' + ship, 40, 44)]));
const EYE = 15, SILL = 55, PORTS = [[-54, 2], [54, 2]];
const KINDS = ['power', 'escort', 'sidewinder', 'signature'];
const DAY = '#bfe4ff', DUSK = '#8a5ad8', DAWN = '#ffe6bc', ALARM = '#ff5a8c';
const GHOST = color('#8a5ad8'), MORNING = [255, 244, 222];
const DANCERS = 12, RINGS = [[58, 20, .5], [98, 36, -.34]];
const TURN = [1.05, .36];
const LIMB = 128, SOFT = 110, BAND = 6;
const seen = new WeakMap();

const clamp = v => Math.max(0, Math.min(1, v));
const stage = (lead, span) => lead < span * .3 ? 2 : lead < span * .65 ? 1 : 0;

function facing(b) {
  if (b.age < TURN[0]) return HULL.tag('turn')[0];
  const step = Math.floor((b.age - TURN[0]) / TURN[1]);
  return step < 4 ? HULL.tag('turn')[0] + 1 + step : -1;
}

function sheen(time) {
  const [first, last] = HULL.tag('intact'), beat = time % 6.5;
  return beat < .72 ? first + Math.min(last - first, 1 + Math.floor(beat / .12)) % (last - first + 1) : first;
}

function reflection(b, view) {
  const { air, game } = view, p = game.player, [gx, gy] = game._sovereignGlass(b), x = view.px(gx), y = view.px(gy);
  const sprite = ECHO[b.ship] || ECHO.kestrel, lean = Math.max(-1, Math.min(1, (p.vx || 0) / 320)) * Math.PI / 8;
  const frame = sprite.tags.dir ? sprite.dir(Math.PI - lean) : 0, found = clamp((b.age - 3.4) / .5);
  if (p.roll > 0) {
    air.sprite(sprite, frame, x - 4, y, LIT, WHITE, 0, 120);
    air.sprite(sprite, frame, x + 4, y, LIT, WHITE, 0, 120);
  } else air.sprite(sprite, frame, x, y, LIT, WHITE, found < 1 ? rgba(255, 255, 255, 255 * (1 - found)) : 0);
  return { x, y };
}

function dancer(n, time, grown) {
  const [rx, ry, pace] = RINGS[n % 2], a = time * pace + n * Math.PI * 2 / DANCERS + (n % 2) * .4, k = .12 + .88 * grown * grown * (3 - 2 * grown);
  return { x: Math.round(Math.cos(a) * rx * k), y: Math.round(Math.sin(a) * ry * k), front: Math.sin(a) > 0, frame: PANE.tag('abc'[n % 3])[0] + Math.floor(time * 4.5 + n * 1.7) % 8 };
}

function dance(view, x, y, grown, front, still = 0) {
  for (let n = 0; n < DANCERS; n++) {
    const d = dancer(n, view.time - still, grown);
    if (d.front !== front) continue;
    view.air.sprite(PANE, d.frame, x + d.x, y + d.y);
    if (d.frame % 8 === 0) view.light.add(x + d.x, y + d.y, 16, DAY, .5);
  }
}

function sockets(b, view, x, y) {
  let known = seen.get(b);
  if (!known) seen.set(b, known = []);
  b.weapons.forEach((w, i) => {
    known[i] ??= b.age;
    const [first] = SOCKET.tag(KINDS.includes(w.type) ? w.type : 'signature'), lead = w.fireAt - b.age, sx = x + Math.round(w.ox / 2), sy = y + Math.round(w.oy / 2);
    const frame = first + (b.age - known[i] < .45 ? 0 : lead < .55 && b.phase > 1 ? 2 : 1);
    view.air.sprite(SOCKET, frame, sx, sy, LIT);
    view.air.frame(SOCKET, SOCKET.glow[frame], sx, sy);
    if (frame === first + 2) view.light.add(sx, sy + 8, 16, DAY, .6);
  });
}

function eye(b, view, x, y, charge, tint = ALARM) {
  const { air, light, time } = view, frame = charge >= 0 ? CORE.tag('charge')[0] + charge : CORE.at(time, 'idle');
  air.sprite(CORE, frame, x, y + EYE, LIT, WHITE, b.phase === 3 ? hot(b) : 0);
  air.frame(CORE, CORE.glow[frame], x, y + EYE);
  if (charge >= 0) light.add(x, y + EYE, 26 + charge * 10, tint, .5 + charge * .3);
}

function flare(view, x, y, lead, span = .6) {
  const frame = TELL.tag('flare')[0] + stage(lead, span);
  view.air.frame(TELL, TELL.glow[frame], x, y);
  view.light.add(x, y, 18, DAY, .7);
}

function morning(view, k) {
  const reach = k * (340 + SOFT), tint = rgba(...MORNING, 255);
  for (let y = 0; y < 450; y += BAND) {
    const alpha = Math.min(255, Math.floor(clamp((reach - Math.abs(y + BAND / 2 - LIMB)) / SOFT) * 16) * 16);
    if (alpha > 0) view.over.rect(0, y, 270, BAND, tint, alpha, GRID);
  }
}

actor('boss:THE SOVEREIGN', (b, view) => {
  const { air, light, time } = view, x = view.px(b.x), y = view.px(b.y), turning = facing(b);
  view.mounts.set(b.id, { x, y });
  const desperate = b.phase === 3 && b.guard, mirror = b.mirrorAt - b.age, aim = b.aimAt - b.age;
  if (turning >= 0) {
    air.sprite(HULL, turning, x, y, LIT);
    air.frame(HULL, HULL.glow[turning], x, y);
    light.add(x, y, 60 + turning * 16, DAY, .4);
    return;
  }
  if (b.phase === 3) {
    dance(view, x, y + EYE, b.ballet, false);
    const frame = HULL.tag('ballet')[0], ring = b.ringAt - b.age, shot = !desperate && mirror < .55;
    air.sprite(HULL, frame, x, y, LIT, WHITE, hot(b));
    air.frame(HULL, HULL.glow[frame], x, y);
    eye(b, view, x, y, ring < .6 ? stage(ring, .6) : -1);
    if (shot) flare(view, x, y + EYE, mirror, .55);
    sockets(b, view, x, y);
    dance(view, x, y + EYE, b.ballet, true);
    const row = desperate ? Math.min(.2, b.curtainAt - b.age) : b.rowAt - b.age;
    if (row < .7) {
      const frame = SEAM.tag('crack')[0] + (row < .12 ? 3 : row < .3 ? 2 : row < .5 ? 1 : 0);
      air.frame(SEAM, SEAM.glow[frame], 135, y + 30, 0, WHITE, 0, desperate && time * 14 % 2 < 1 ? 170 : 255);
    }
    light.add(x, y + EYE, 70, DUSK, .35);
    return;
  }
  const whole = b.phase === 1, frame = whole ? sheen(time) : HULL.tag('theft')[0];
  air.sprite(HULL, frame, x, y, LIT, WHITE, hot(b));
  air.frame(HULL, HULL.glow[frame], x, y);
  light.add(x, y - 12, 130, DAY, whole ? .5 : .3);
  if (b.age < 3.4) return;
  const echo = b.echoAt - b.age;
  if (echo < .7 && echo > 0) for (const side of [-1, 1]) air.sprite(ECHO[b.ship] || ECHO.kestrel, 0, x + side * Math.round(6 + echo * 14), y + EYE, SILHOUETTE, GHOST, 0, 200 * clamp(1.1 - echo / .7));
  if (whole) {
    const at = reflection(b, view);
    if (mirror < .6) flare(view, at.x, at.y + 15, mirror);
    if ((b.rank > 0 || !b.escortsAlive) && aim < .6) air.frame(TELL, TELL.glow[TELL.tag('ripple')[0] + stage(aim, .6)], x, y + EYE);
    return;
  }
  const next = ((b.volley2 || 0) + 1) % 3, lead = mirror;
  if (lead < .55) {
    if (next === 1) { eye(b, view, x, y, -1); flare(view, x, y + EYE, lead, .55); }
    else if (next === 2) for (const [px, py] of PORTS) {
      const port = TELL.tag('port')[0] + (lead < .25 ? 1 : 0);
      air.frame(TELL, TELL.glow[port], x + px, y + py);
      light.add(x + px, y + py, 18, DAY, .7);
    } else eye(b, view, x, y, stage(lead, .55));
  }
  sockets(b, view, x, y);
  light.add(x, y + EYE, 46, DUSK, .4 + Math.sin(time * 2.4) * .12);
});

function scatter(view, x, y, count, speed, { cone = [0, Math.PI * 2], life = [1.2, 2.6], panes = 0 } = {}) {
  const { fx } = view;
  for (let i = 0; i < count; i++) {
    const a = fx.random(cone[0], cone[1]), v = speed * fx.random(.3, 1), pane = i < panes;
    fx.play(pane ? PANE : SHARD, x + fx.random(-4, 4), y + fx.random(-4, 4), { tag: 'abc'[i % 3], layer: 'air', vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0, life: fx.random(life[0], life[1]) * (pane ? 1.3 : 1), speed: fx.random(.5, 1.3) });
  }
}

effect('mirrorCopy', (e, view, x, y) => {
  view.light.flash(x, y, 150, DAY, .5, 1.2);
  view.fx.wreck({ x, y, draw(w, v) {
    const at = v.game.boss ? { x: v.px(v.game.boss.x), y: v.px(v.game.boss.y) } : w, k = w.age / .42;
    if (k >= 1) return false;
    v.air.rect(at.x - 40, at.y - 72 + Math.round(k * 126), 80, 2, WHITE);
    v.air.rect(at.x - 40, at.y - 70 + Math.round(k * 126), 80, 1, color(DAY), 200);
    return true;
  } });
});

effect('bossPhase', (e, view, x, y) => {
  const b = view.game.boss;
  if (!b?.sovereign || e.value < 2) return;
  const { fx, light } = view;
  light.flash(x, y, 190, DAY, .6, 1.5);
  if (e.value === 2) {
    scatter(view, x, y + 14, 46, 150, { cone: [Math.PI * .08, Math.PI * .92], panes: 9 });
    scatter(view, x, y + 14, 16, 90);
    for (const [dx, dy] of [[-12, -8], [14, 4], [-6, 30], [10, 44]]) fx.after(fx.random(.05, .4), v => { scatter(v, x + dx, y + dy, 6, 70); v.light.flash(x + dx, y + dy, 50, DAY, .25, 1); });
    fx.after(.5, v => v.light.flash(x, y + EYE, 90, DUSK, 1.2, 1));
    return;
  }
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, dy = -70 + i * 6;
    fx.after(i * .03, v => scatter(v, x + side * 40, y + dy, 3, 110, { cone: side > 0 ? [-.9, .9] : [Math.PI - .9, Math.PI + .9] }));
  }
  scatter(view, x, y - 40, 24, 130, { panes: 5 });
  scatter(view, x, y + 60, 14, 100, { cone: [Math.PI * .1, Math.PI * .9] });
  fx.burst(x, y + 60, 26, 120, .7, STEEL, { drag: 0 });
});

effect('tetherLost', (e, view, x, y) => {
  view.light.flash(x, y, 70, DUSK, .5, 1.3);
  view.fx.burst(x, y, 10, 70, .4, VIOLET, { drag: 0 });
});

effect('sovereignGrow', (e, view, x, y) => {
  const b = view.game.boss, w = b?.weapons[e.count - 1];
  if (!w) return;
  const sx = view.px(b.x + w.ox), sy = view.px(b.y + w.oy);
  view.light.flash(sx, sy, 46, DAY, .5, 1.4);
  view.fx.burst(sx, sy, 8, 60, .35, SPARK, { drag: 0 });
});

effect('mirrorShatter', (e, view, x, y) => {
  const { fx, light } = view, still = view.time, weapons = e.weapons || [];
  const hull = HULL.tag('ballet')[0], [bridge] = WRECK.tag('bridge'), posts = [WRECK.tag('west')[0], WRECK.tag('east')[0]];
  const BREAK = 1.5;
  light.flash(x, y + EYE, 120, DAY, .4, 1.4);
  for (let i = 0; i < 5; i++) fx.after(.2 + i * .26, v => { v.fx.burst(x + v.fx.random(-8, 8), y + EYE + v.fx.random(-8, 8), 7, 110, .5, SPARK, { drag: 0 }); v.light.flash(x, y + EYE, 60, DAWN, .2, 1); });
  fx.after(BREAK, v => {
    v.light.flash(x, y + EYE, 230, DAWN, 1.1, 2);
    scatter(v, x, y + EYE, 60, 190, { life: [2.2, 4.4] });
    scatter(v, x, y + EYE, 12, 60, { life: [3, 5], panes: 12 });
    for (let n = 0; n < DANCERS; n++) {
      const d = dancer(n, still + BREAK / 2, 1);
      v.fx.after(Math.hypot(d.x, d.y) / 260, u => scatter(u, x + d.x, y + EYE + d.y, 5, 80, { life: [2, 4] }));
    }
  });
  fx.wreck({ x, y, draw(w, v) {
    const t = w.age, after = t - BREAK, game = v.game, left = game.mode === 'playing' ? Number(game._transition) || 0 : 0;
    if (game.mode !== 'playing' && game.mode !== 'victory') return false;
    if (game.stage !== 6) return false;
    const rise = clamp(t / 6), sun = 150 + Math.round(40 * rise);
    v.light.add(150, 128, sun, DAWN, .25 + 1.1 * rise);
    if (after < 0) {
      dance(v, w.x, w.y + EYE, 1, false, v.time - still - t * (1 - t / (BREAK * 2)));
      v.air.sprite(HULL, hull, w.x, w.y, LIT);
      v.air.frame(HULL, HULL.glow[hull], w.x, w.y);
      const crack = CORE.tag('crack')[0] + Math.min(2, Math.floor(t / (BREAK / 3))), shake = t > BREAK * .66 ? Math.round(Math.sin(t * 90)) : 0;
      v.air.sprite(CORE, crack, w.x + shake, w.y + EYE, LIT);
      v.air.frame(CORE, CORE.glow[crack], w.x + shake, w.y + EYE);
      v.light.add(w.x, w.y + EYE, 40 + t * 30, DAWN, .4 + t * .5);
      weapons.forEach(g => v.air.sprite(SOCKET, SOCKET.tag(KINDS.includes(g.type) ? g.type : 'signature')[0] + 1, w.x + Math.round(g.ox / 2), w.y + Math.round(g.oy / 2), LIT));
      dance(v, w.x, w.y + EYE, 1, true, v.time - still - t * (1 - t / (BREAK * 2)));
    } else {
      const turn = Math.min(3, Math.floor(after / 1.2));
      [[-1, -7, -5], [1, 8, -3]].forEach(([side, vx, vy], i) => v.air.sprite(WRECK, bridge + i, Math.round(w.x + vx * after), Math.round(w.y + vy * after), LIT));
      [[-1, -11, 4], [1, 12, 6]].forEach(([side, vx, vy], i) => v.air.sprite(WRECK, posts[i] + turn, Math.round(w.x + vx * after), Math.round(w.y + vy * after), LIT));
      if (after < 3 && v.fx.random() < v.dt * 10) scatter(v, w.x + v.fx.random(-50, 50), w.y + v.fx.random(-80, 60), 1, 30, { life: [1.5, 3] });
    }
    const dawn = game.mode === 'victory' ? 1 : left > 0 && left < 3 ? .42 * (1 - left / 3) : 0;
    w.white = Math.max(w.white || 0, dawn >= 1 ? Math.min(1, (w.white || 0) + v.dt * .55) : dawn);
    morning(v, w.white);
    return true;
  } });
});
