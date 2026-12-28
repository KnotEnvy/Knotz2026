import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { clamp } from '../core/math.js';
import { actor, death, effect } from '../registry.js';
import { hot, put } from './common.js';
import { charge } from './life.js';
import { blast, embers, flotsam, smoulder, splash } from '../fx/combat.js';
import { GIANT, WRECK } from '../../sim/giant.js';

const HULL = art('enemies/giant'), PART = art('enemies/giant_part'), WRECKAGE = art('enemies/giant_wreck');
const SHADE = 160, HIGH = 26, FAR = 150, STOPS = 0.8, BURNS = 5, GUNS = { back: 'magenta', nose: 'rose', waist: 'red', tail: 'amber' };

const mount = (view, e, { ox, oy }) => [view.px(e.x + ox), view.px(e.y + oy + ox * GIANT.droop * e.lean)];

function rig(view, e, live) {
  const { air, light, fx, dt } = view;
  for (const part of e.parts) {
    const [x, y] = mount(view, e, part), age = part.lost && e.age - part.lost, own = live?.find(o => o.id === part.id), engine = part.kind === 'engine';
    if (!engine) {
      air.sprite(PART, PART.tag(own ? 'gun' : 'gone')[0], x, y, LIT, WHITE, own ? hot(own) : 0);
      if (own) charge(view, PART, 0, own, x, y, GUNS[part.kind]);
      continue;
    }
    const state = own ? (own.hp < own.maxHp / 2 ? 'hit' : 'whole') : live && age < STOPS ? 'stopped' : age < BURNS || !live ? 'burning' : 'stopped';
    air.sprite(PART, PART.at(view.time + part.ox, state), x, y, LIT, WHITE, own ? hot(own) : 0);
    if (own ? state === 'whole' : age > BURNS && live) continue;
    if (fx.random() < dt * (own ? 3 : 7)) smoulder(view, x + fx.random(-2, 2), y + 6, fx.random() < 0.6);
    if (!own) light.add(x, y, 26, '#ff8a3c', 0.3);
  }
}

actor('giant', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), frame = 1 + Math.round(clamp(e.lean, -1, 1)), away = clamp((e.y - GIANT.top) / (GIANT.from - GIANT.top), 0, 1);
  const ahead = e.state === 'shadow' ? 0.35 + 0.65 * (1 - (e.age - e.since) / GIANT.lead) : 1;
  if (view.sector.sea) view.sea.shadow(HULL, frame, x, y + Math.round(HIGH - FAR * away * (2 - ahead)), HIGH, 0, SHADE);
  if (e.state === 'shadow') return;
  put(view.air, HULL, frame, x, y, hot(e));
  rig(view, e, view.game.enemies.filter(o => o.type === 'giantPart' && o.parentId === e.id && !o.dead));
  view.mounts.set(e.id, { x, y });
});
actor('giantPart', (e, view) => view.mounts.set(e.id, { x: view.px(e.x), y: view.px(e.y) }));

actor('giantWreck', (e, view) => {
  const { fx, dt, sea } = view, x = view.px(e.x), y = view.px(e.y), t = e.age - e.since, k = t / WRECK[e.step][1], frame = 1 + Math.round(clamp(e.lean, -1, 1));
  if (e.step < 2) {
    const lift = Math.round(e.step ? 8 * (1 - k) : HIGH - (HIGH - 8) * k);
    sea.shadow(HULL, frame, x, y, lift);
    put(e.step ? view.low : view.air, HULL, frame, x, y);
    if (!e.step) rig(view, e, null);
    if (e.step && fx.random() < dt * 40) splash(view, x + e.roll * fx.random(50, 96), y + fx.random(-24, 0), 1);
    if (fx.random() < dt * 14) smoulder(view, x + fx.random(-60, 60), y + fx.random(-20, 20));
    return;
  }
  const apart = Math.round(e.step === 2 ? k * 5 : 5 + 3 * (e.step === 3 ? k : 1)), [fore, aft, tail] = ['fore', 'aft', 'tail'].map(name => WRECKAGE.tag(name)[0]);
  if (e.step < 4 || k < 0.35) sea.vessel(WRECKAGE, fore, x, y - apart, { wash: 0.6, wake: 0 });
  sea.vessel(WRECKAGE, e.step < 4 || k < 0.6 ? aft : tail, x + (apart >> 1), y + apart, { wash: 0.6, wake: 0 });
  if (fx.random() < dt * 10) sea.splat(x + fx.random(-50, 50), y + fx.random(-30, 50), 5, 4, { foam: 0.6, air: 0.6, up: 0.08 });
});

death('giantPart', (e, view, x, y) => {
  blast(view, x, y, 0);
  embers(view, x, y, 3, 6);
});
death('giant', (e, view, x, y) => {
  for (const [delay, dx, dy, size] of [[0, 0, -10, 1], [0.3, -48, -24, 0], [0.6, 40, -26, 1], [1, 4, 30, 1]]) view.fx.after(delay, v => blast(v, x + dx, y + dy, size));
});
effect('giantFall', (e, view, x, y) => {
  if (e.value === 'break') {
    splash(view, x, y, 2);
    view.fx.ring(x, y, { from: 20, to: 130, life: 1.4, foam: 0.7, up: 0.3, width: 6 });
  } else if (e.value === 'sink') flotsam(view, x, y, 5, 40);
});
