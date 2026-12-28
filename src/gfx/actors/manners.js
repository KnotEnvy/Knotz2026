import { effect } from '../registry.js';
import { COURSES } from '../../sim/courses.js';

const ROCK = 0.36, BEAT = 0.12, FRIGHT = 0.44, RIPPLE = 0.07, GLANCE = 0.42, PAST = 24, SETTLE = 0.9, HURRY = 1.5, STEP = 0.06, NEAR = 420;
const ROLL = ['right', 0, 1, 2, 3, 4, 5, 6, 'left'];
const moods = new WeakMap();
const squads = new Map();
let mustered = -1;

function muster(view) {
  if (mustered === view.time) return;
  if (view.time < mustered) squads.clear();
  mustered = view.time;
  for (const s of squads.values()) s.lead = s.tail = null;
  for (const e of view.game.enemies) {
    if (!e.squad || e.dead) continue;
    let s = squads.get(e.squad);
    if (!s) squads.set(e.squad, (s = { lead: null, tail: null, first: e, fright: -9 }));
    if (!s.lead || e.id < s.lead.id) s.lead = e;
    if (!s.tail || e.id > s.tail.id) s.tail = e;
    if (e.id < s.first.id) s.first = e;
  }
  for (const [id, s] of squads) if (!s.lead) squads.delete(id);
}

function ahead(e) {
  if (!e.course) return e.turnVx ? e.turnAt - e.age : -1;
  const age = e.age - (e.since || 0);
  let at = 0;
  for (const leg of COURSES[e.course].legs) {
    if (leg.turn && at > age) return at - age;
    if ((at += leg.time) > age + ROCK) break;
  }
  return -1;
}

const mood = e => moods.get(e) || moods.set(e, { glanced: 0, rolled: -9, seen: -1 }).get(e);
const rock = k => (Math.floor(k / BEAT) & 1 ? -1 : 1);

export function manner(e, view, angle, state) {
  muster(view);
  const { time, game } = view, s = squads.get(e.squad), m = mood(e), p = game.player;
  if (m.seen < 0 && e.x > 0 && e.x < game.width && e.y > 0) m.seen = time;
  if (s) {
    const k = time - s.fright - Math.min(8, e.id - s.first.id) * RIPPLE;
    if (k >= 0 && k < FRIGHT) return rock(k);
  }
  const lead = ahead(e);
  if (lead > 0 && lead < ROCK) return rock(lead);
  if (s && s.tail === e && s.lead !== e && m.seen >= 0 && time - m.seen < SETTLE) return rock(time - m.seen);
  if (e.type === 'scout' && !m.glanced && e.vy > 0 && e.y > p.y + PAST) m.glanced = time;
  if (m.glanced > 0 && time - m.glanced < GLANCE) return Math.sin(angle) * (p.y - e.y) + Math.cos(angle) * (p.x - e.x) > 0 ? 1 : -1;
  return state.lean;
}

export function hurried(e, view) {
  const s = squads.get(e.squad), m = moods.get(e);
  return !!s && !!m && s.tail === e && s.lead !== e && m.seen >= 0 && view.time - m.seen < HURRY;
}

export function triumph(sprite, e, view, angle) {
  const m = moods.get(e), step = m ? Math.floor((view.time - m.rolled) / STEP) : -1;
  if (step < 0 || step >= ROLL.length) return -1;
  const turn = ROLL[step], roll = sprite.tags.roll;
  if (roll && typeof turn === 'number') return roll[0] + turn * 16 + sprite.dir(angle) - sprite.tag('dir')[0];
  if (!sprite.tags.left) return -1;
  return sprite.dir(angle, (roll ? turn === 'right' : (step >> 1) & 1) ? 'right' : 'left');
}

effect('explode', (e, view) => {
  for (const s of squads.values()) if (s.first.dead && s.fright < 0 && Math.abs(s.first.x - e.x) < 1 && Math.abs(s.first.y - e.y) < 1) s.fright = view.time;
});

effect('playerHit', (e, view) => {
  const p = view.game.player;
  let best = null, near = NEAR * NEAR;
  for (const o of view.game.enemies) {
    const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
    if (o.type === 'ace' && !o.dead && !o.hidden && d < near) [best, near] = [o, d];
  }
  if (best) mood(best).rolled = view.time;
});
