import { art } from '../core/atlas.js';
import { FLIP, LIT, rgba } from '../core/batch.js';
import { clamp } from '../core/math.js';
import { actor, death, effect } from '../registry.js';
import { fly, heading, hot, put, sail } from './common.js';
import { blast, crash, debris, flotsam, scrap, smoulder, splash, wet } from '../fx/combat.js';
import { overboard } from '../fx/survivors.js';
import { FOAM, GOLD, SMOKE, STEEL } from '../fx/effects.js';
import * as one from '../../sim/cast-one.js';
import * as two from '../../sim/cast-two.js';

const POSTMAN = art('enemies/postman'), SACK = art('enemies/postman_sack');
const RACKS = [[-13, 10], [13, 10], [0, 13]];
const CAB = art('enemies/crane_cab'), JIB = art('enemies/crane_jib'), CRATE = art('enemies/crane_crate'), CHAIN = art('enemies/crane_chain');
const MEN = { doze: 'doze', heave: 'heave', drop: 'up', empty: 'up' }, HUNG = 24;
const SLEEPER = art('enemies/sleeper'), SNORE = art('enemies/sleeper_snore'), LINE = art('enemies/line_crown');
const FLAPS = ['dir', 'dir1'], TOWERS = [67, 204], GRIP = 13, POST = 10, SLACK = 24, NOSE = [4, 10], SNORES = 2.6, BLOW = 0.75, POP = 0.13;
const TUG = art('enemies/tug'), CAPTAIN = art('enemies/tug_captain'), DUCKLING = art('enemies/duckling'), HAWSER = art('enemies/line_monsoon');
const BALLOONIST = art('enemies/balloonist'), BROLLY = art('enemies/balloonist_brolly');
const COPYCAT = art('enemies/copycat'), TRIM = art('enemies/copycat_trim'), STARS = art('enemies/copycat_stars'), PILOT = art('enemies/copycat_pilot');
const WEARS = { kestrel: rgba(246, 96, 48), manta: rgba(255, 184, 66), wraith: rgba(124, 216, 150) };
const CLOTH = 'steel';

function strand(layer, sprite, x, y, tx, ty, sag = 0, step = 3) {
  const n = Math.max(1, Math.round(Math.hypot(tx - x, ty - y) / step)), [frame] = sprite.tag('knot');
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    layer.sprite(sprite, frame, Math.round(x + (tx - x) * k), Math.round(y + (ty - y) * k + sag * 4 * k * (1 - k)), LIT);
  }
}

actor('postman', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), flags = e.side < 0 ? FLIP : 0, frame = POSTMAN.at(e.age - e.since, e.state);
  if (view.sector.sea) view.sea.shadow(POSTMAN, frame, x, y, 14, flags);
  view.air.sprite(POSTMAN, frame, x, y, LIT | flags, undefined, hot(e));
  for (const [dx, dy] of RACKS.slice(0, e.sacks)) view.air.sprite(SACK, SACK.at(e.age + dx * 0.02, 'hung'), x + dx * e.side, y + dy, LIT | flags);
  view.mounts.set(e.id, { x, y });
});
effect('postman', (e, view, x, y) => {
  view.fx.play(SACK, x, y + 10, { tag: 'torn', vy: 26, life: 1.1, layer: 'low', then: (v, px, py) => splash(v, px, py, 0) });
  view.fx.burst(x, y + 8, 8, 60, 0.4, GOLD, { drag: 2 });
});

actor('crane', (e, view) => {
  const bx = view.px(e.bx), by = view.px(e.by), man = MEN[e.state] || 'work', [from, to] = JIB.tag('turn'), turn = from + Math.round(clamp(e.turn, 0, 1) * (to - from));
  put(view.low, CAB, CAB.at(man === 'doze' ? e.age : e.age - e.since, man), bx, by);
  const gone = e.state === 'empty', x = view.px(e.x), y = view.px(e.y), falls = e.state === 'drop' ? (e.age - e.since) / one.CRANE.fall : 0;
  if (!gone) {
    view.sea.shadow(CRATE, 0, x, y, Math.round(HUNG * (1 - falls)));
    if (e.tip && !falls) strand(view.air, CHAIN, view.px(e.tip[0]), view.px(e.tip[1]), x, y - 13);
    put(falls ? view.low : view.air, CRATE, CRATE.tag(e.hp < e.maxHp / 2 ? 'hurt' : 'whole')[0], x, y, hot(e));
  }
  view.sea.shadow(JIB, turn, bx, by, HUNG);
  put(view.air, JIB, turn, bx, by);
  view.mounts.set(e.id, { x, y });
});
effect('crane', (e, view, x, y) => {
  const { fx } = view;
  if (e.value === 'twang') fx.burst(x, y, 3, 70, 0.25, STEEL, { drag: 2 });
  else if (e.value === 'splash') {
    splash(view, x, y, 2);
    for (const [dx, dy] of [[-16, 4], [15, -3], [0, 12]]) fx.after(0.06, (v, sx, sy) => splash(v, sx, sy, 1), x + dx, y + dy);
    for (const [delay, to] of [[0, 125], [0.12, 100]]) fx.after(delay, (v, sx, sy) => v.fx.ring(sx, sy, { from: 14, to, life: 0.8, foam: 0.9, up: 0.4, width: 9 }), x, y);
    fx.burst(x, y, 30, 150, 0.6, FOAM, { fall: 90, sea: true });
    flotsam(view, x, y, 5, 22);
    fx.wreck({ x, y: y + 4, sea: true, stays: true, age: -0.35, draw: (w, v) => w.age < 0 || (v.sea.surface.sprite(CRATE, CRATE.at(w.age, 'adrift'), Math.round(w.x), Math.round(w.y) + v.sea.bob(w.x, w.y, 0.6).y), true) });
  }
});

const hangs = (o, roost) => o.type === 'sleeper' && !o.dead && o.roost === roost && (o.state === 'asleep' || o.state === 'yawn');
actor('roost', (e, view) => {
  const x = view.px(e.x) - 136, y = view.px(e.y) - GRIP - 1;
  let fx = x + TOWERS[0] + POST, fy = y;
  for (const o of view.game.enemies) {
    if (!hangs(o, e.id)) continue;
    const tx = view.px(o.x), ty = view.px(o.y) - GRIP;
    strand(view.low, LINE, fx, fy, tx, ty, tx - fx > SLACK ? 1 : 0);
    fx = tx;
    fy = ty;
  }
  strand(view.low, LINE, fx, fy, x + TOWERS[1] - POST, y, 0);
});
actor('sleeper', (e, view) => {
  const t = e.age - e.since, x = view.px(e.x), y = view.px(e.y);
  if (e.state === 'hunt') return fly(SLEEPER, SLEEPER.dir(heading({ ...e, amp: 0, turnAt: 99 }, view.game), FLAPS[Math.floor(e.age * 9) & 1]), e, view);
  const frame = e.state === 'yawn' ? SLEEPER.tag('yawn')[0] + Math.min(2, Math.floor((t / one.SLEEPERS.yawn) * 3)) : SLEEPER.at(e.asleep ? e.age + e.slot * 0.3 : t, e.state);
  view.sea.shadow(SLEEPER, frame, x, y, e.asleep ? 20 : 16);
  put(view.air, SLEEPER, frame, x, y, hot(e));
  if (e.snores && (e.asleep || t < POP)) {
    const bubble = e.asleep ? SNORE.at((e.age % SNORES) * BLOW, 'puff', false) : SNORE.tag('puff')[1];
    if (bubble >= 0) view.air.whole(SNORE, bubble, x + NOSE[0], y + NOSE[1]);
  }
  view.mounts.set(e.id, { x, y });
});
effect('sleeper', (e, view, x, y) => {
  if (e.value === 'bump') view.fx.burst(x, y, 8, 70, 0.4, GOLD, { drag: 2 });
});
death('sleeper', (e, view, x, y) => {
  blast(view, x, y, 0, false, scrap(view));
  if (e.state === 'hunt') crash(view, SLEEPER, x, y, (e.vx || 0) * 0.1, (e.vy || 0) * 0.1);
});

const stern = (view, e, reach) => {
  const at = view.mounts.get(e.id), v = Math.hypot(e.vx || 0, e.vy || 0) || 1;
  return at && [Math.round(at.x - ((e.vx || 0) / v) * reach), Math.round(at.y - ((e.vy || 0) / v) * reach)];
};
actor('tug', (e, view) => {
  const angle = Math.atan2(e.vx || 0, -(e.vy || 0)), at = sail(TUG, TUG.dir(angle, e.adrift ? 'empty' : e.state === 'tow' ? 'dir' : 'alarm'), e, view, { reach: 0.5, wash: e.state === 'run' ? 0.9 : 0.5 });
  if (view.fx.random() < view.dt * (e.state === 'run' ? 16 : 5)) smoulder(view, at.x, at.y - 3, true, true);
  if (e.state === 'toot') view.air.whole(CAPTAIN, CAPTAIN.at(e.age - e.since, 'whistle'), at.x, at.y - 12);
  if (e.state === 'tow' || e.state === 'panic') {
    let last = stern(view, e, 14);
    for (const o of view.game.enemies.filter(o => o.type === 'duckling' && !o.dead && o.tug === e.id && o.state === 'follow')) {
      const x = view.px(o.x), y = view.px(o.y);
      if (last && Math.hypot(last[0] - x, last[1] - y) < 60) strand(view.sea.surface, HAWSER, ...last, x, y, 0, 4);
      last = [x, y];
    }
  }
});
actor('duckling', (e, view) => sail(DUCKLING, DUCKLING.at(e.age + e.rank * 0.17, e.lit || (e.fuse && e.fuse - (e.age - e.since) < two.TUG.blink) ? 'lit' : e.state), e, view, { reach: 0.3, wash: 0.4 }));
effect('tug', (e, view, x, y) => {
  if (e.value !== 'jump') return;
  const o = view.game.enemies.find(o => o.type === 'tug' && o.adrift), v = Math.hypot(o?.vx || 0, o?.vy || 0) || 1, ux = (o?.vx || 0) / v, uy = (o?.vy || 0) / v;
  const next = o && view.game.enemies.find(d => d.type === 'duckling' && d.tug === o.id && !d.dead), side = (next ? ux * (next.y - o.y) - uy * (next.x - o.x) : 135 - x) > 0 ? 1 : -1;
  view.fx.play(CAPTAIN, x, y - 4, { tag: 'jump', vx: ux * 24 + uy * side * 54, vy: uy * 24 - ux * side * 54 - 20, life: 0.8, layer: 'air', then: (w, px, py) => (splash(w, px, py, 0), overboard(w, px, py, 1, 1, 0)) });
});
death('duckling', (e, view, x, y) => {
  blast(view, x, y, 1, wet(view, x, y));
  view.fx.ring(x, y, { from: 6, to: 38, life: 0.6, foam: 0.8, up: 0.3, width: 5 });
});
death('tug', (e, view, x, y) => {
  blast(view, x, y, 2, true, scrap(view));
  flotsam(view, x, y, 5, 16);
});

actor('balloonist', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), n = e.thrown, mood = e.state === 'point' && n < 3 ? 'point' + n : e.state === 'toss' ? 'toss' + n : n >= 6 ? 'bare' : 'watch' + n, frame = BALLOONIST.at(mood === 'bare' || mood.startsWith('watch') ? e.age : e.age - e.since, mood);
  view.sky?.pass(BALLOONIST, frame, e, x, y, 14, LIT);
  put(view.air, BALLOONIST, frame, x, y, hot(e));
  view.mounts.set(e.id, { x, y });
});
death('balloonist', (e, view, x, y) => {
  blast(view, x, y - 14, 1, false, CLOTH);
  view.fx.play(BROLLY, x, y + 8, { tag: 'sink', vx: 5, vy: 15, life: 5, layer: 'air' });
});

actor('copycat', (e, view) => {
  const { game, fx } = view, t = e.age - e.since, x = view.px(e.x), y = view.px(e.y), dizzy = e.state === 'dizzy';
  const frame = e.state === 'try' ? COPYCAT.at(t, 'roll') : dizzy ? COPYCAT.at(t, 'dizzy') : COPYCAT.tag('bank')[0] + 2 - Math.round(clamp(game.player.bank || 0, -1, 1) * 2);
  put(view.air, COPYCAT, frame, x, y, hot(e));
  view.air.sprite(TRIM, frame, x, y, LIT, WEARS[game.player.shipId], hot(e));
  if (dizzy) view.pickups.whole(STARS, STARS.at(t, 'spin'), x, y - 13);
  else if (fx.random() < view.dt * 22) fx.particle(x, y - 13, fx.random(-4, 4), -40, 0.3, SMOKE);
  view.mounts.set(e.id, { x, y });
});
effect('copycat', (e, view, x, y) => {
  if (e.value === 'glance') view.fx.burst(x, y, 3, 110, 0.25, STEEL, { drag: 1 });
});
death('copycat', (e, view, x, y) => {
  blast(view, x, y, 1, false, 'mirror');
  debris(view, x, y, 6, 90, 'mirror');
  view.fx.play(PILOT, x, y, { tag: 'wave', vx: x < 135 ? 7 : -7, vy: -11, life: 5, layer: 'air' });
});
