import { art } from '../core/atlas.js';
import { LIT, WHITE, rgba } from '../core/batch.js';
import { clamp } from '../core/math.js';
import { actor, death, effect } from '../registry.js';
import { hot, put } from './common.js';
import { bailOut } from './escorts.js';
import { charge, wash } from './life.js';
import { blast, debris, embers, muzzle, smoulder, splash } from '../fx/combat.js';
import { FOAM } from '../fx/effects.js';
import { GIANT } from '../../sim/giant.js';

export const HULL = art('enemies/giant'), WING = art('enemies/giant_wing'), PANEL = art('enemies/giant_panel');
export const CREW = art('enemies/giant_crew');
const POD = art('enemies/giant_engine'), SCREW = art('enemies/giant_propeller'), FLUNG = art('enemies/giant_propeller_loose');
const GUN = art('enemies/giant_gun'), FLAG = art('enemies/giant_pennant'), GULL = art('world/gull'), WASH = art('world/sea_wash');
export const HIGH = 26;
const SHADE = 160, FAR = 150, SEIZES = 0.8, BURNS = 5, COUGH = 0.9, MAST = [0, -31], SEATS = [[-3, -50], [3, -50]];
const GUNS = { back: 'magenta', nose: 'rose', waist: 'red', tail: 'amber' }, SLUMPS = new Set(['nose', 'waist']), THROWS = new Set([1, 4]);
const WALK = -14, DOOR = 12, PACE = 34, WAKES = 0.5, GIVES_UP = 0.9, OUTER = 100, FLEX = 0.45;
const GULLS = 6, FLEES = 3, DUSK = rgba(188, 196, 216), SPAN = 100, CHORD = [-38, -4], BEAM = 14, LONG = [-76, 76];

export const bank = lean => WING.bank(lean);
export const droop = (frame, ox) => Math.floor((ox / 2) * GIANT.droop * ((frame - 2) / 2) + 0.5);
export const seat = (frame, x, y, { ox, oy }, flex = 0) => [x + Math.round(ox / 2), y + Math.round(oy / 2) + droop(frame, ox) + (Math.abs(ox) > OUTER ? flex : 0)];
const looks = new WeakMap();
export function look(e) {
  let known = looks.get(e.parts);
  if (!known) looks.set(e.parts, (known = { bare: new Set(), torn: new Set(), off: [false, false] }));
  return known;
}

function engine(view, air, e, part, slot, own, x, y, flying) {
  const { light, fx, dt, time } = view, lost = part.lost > 0, gone = lost ? e.age - part.lost : 0, beat = time + part.ox * 0.013, { torn, bare } = look(e);
  if (torn.has(slot)) {
    air.sprite(POD, POD.tag('torn')[0], x, y, LIT);
    if (fx.random() < dt * 5) smoulder(view, x, y + 4);
    return;
  }
  const hurt = own && own.hp < own.maxHp / 2, coughs = hurt && beat % COUGH < 0.22, burns = lost && (gone < BURNS || !flying);
  const pod = POD.at(beat, !lost ? (hurt ? 'hit' : 'whole') : burns ? 'burning' : 'black');
  air.sprite(POD, pod, x, y, LIT, WHITE, own ? hot(own) : 0);
  if (burns) air.frame(POD, POD.glow[pod], x, y);
  const [slow] = SCREW.tag('slow');
  if (lost && bare.has(slot)) air.sprite(SCREW, SCREW.tag('bare')[0], x, y, LIT);
  else if (lost) air.sprite(SCREW, slow + (Math.floor(Math.min(gone, SEIZES) * 9 + Math.abs(part.ox)) % 6), x, y, LIT);
  else air.sprite(SCREW, coughs || !flying ? SCREW.at(beat * (flying ? 2.4 : 1), 'slow') : SCREW.at(beat, 'spin'), x, y, LIT);
  if (burns) light.add(x, y + 2, 24, '#ff8a3c', 0.3);
  if (!lost && !hurt) return;
  if (fx.random() < dt * (lost ? (burns ? 4 : 1.5) : coughs ? 10 : 0)) smoulder(view, x + fx.random(-1, 2), y + 8 + fx.random(4), !lost || fx.random() < 0.7);
}

function gunner(view, air, part, own, x, y) {
  if (!own) {
    air.sprite(GUN, part.lost ? GUN.tag(SLUMPS.has(part.kind) ? 'slumped' : 'empty')[0] : GUN.tag('duck')[0] + 8, x, y, LIT);
    return;
  }
  const frame = GUN.dir(own.aim + Math.PI / 2, own.flash > 0.3 ? 'duck' : 'dir');
  air.sprite(GUN, frame, x, y, LIT, WHITE, hot(own));
  charge(view, GUN, frame, own, x, y, GUNS[part.kind]);
}

export function rig(view, layer, e, frame, x, y, live, flex = [0, 0]) {
  const { off } = look(e);
  e.parts.forEach((part, slot) => {
    if (Math.abs(part.ox) > OUTER && off[+(part.ox > 0)]) return;
    const [px, py] = seat(frame, x, y, part, flex[+(part.ox > 0)]), own = live?.find(o => o.id === part.id);
    if (part.kind === 'engine') engine(view, layer, e, part, slot, own, px, py, !!live);
    else gunner(view, layer, part, own, px, py);
    if (own) view.mounts.set(own.id, { x: px, y: py });
  });
}

const crews = new WeakMap();
function hands(view, e, frame, x, y) {
  const { air, time, fx, dt } = view;
  let men = crews.get(e);
  if (!men) crews.set(e, (men = []));
  e.parts.forEach((part, slot) => {
    if (part.kind === 'engine' && part.lost && !men[slot]) men[slot] = { from: Math.sign(part.ox) * DOOR, to: part.ox / 2 - Math.sign(part.ox) * 6 };
  });
  men.forEach((man, slot) => {
    const since = e.age - e.parts[slot].lost - WAKES, way = Math.sign(man.to), far = Math.abs(man.to - man.from), out = far / PACE;
    const home = since - Math.max(out, BURNS - WAKES) - GIVES_UP;
    if (since < 0 || home > out) return;
    const along = home > 0 ? far - home * PACE : Math.min(far, since * PACE), at = man.from + way * along, working = since > out && home < -GIVES_UP;
    const tag = home > 0 ? (way > 0 ? 'west' : 'east') : since < out ? (way > 0 ? 'east' : 'west') : working ? 'throw' : 'shrug';
    const mx = x + Math.round(at), my = y + WALK + droop(frame, at * 2);
    air.sprite(CREW, CREW.at(time + slot * 0.3, tag), mx, my, LIT);
    if (working && fx.random() < dt * 9) fx.particle(mx + way * 2, my - 1, way * fx.random(20, 44), fx.random(-30, -8), 0.3, FOAM, { fall: 90 });
  });
  const watching = time % 6 < 1.2 || e.parts.some(part => part.lost && e.age - part.lost < 1.6), behind = view.game.player.x < e.x ? 2 : 3;
  SEATS.forEach(([sx, sy], n) => air.sprite(CREW, CREW.tag('pilot')[0] + (n ? 1 : watching ? behind : 0), x + sx, y + sy, LIT));
}

export function airframe(view, layer, e, frame, x, y, flex = [0, 0], flash = 0) {
  const [left] = PANEL.tag('left'), [right] = PANEL.tag('right'), { off } = look(e);
  put(layer, HULL, e.braced ? 0 : HULL.at(view.time, 'open'), x, y, flash);
  put(layer, WING, frame, x, y, flash);
  if (!off[0]) put(layer, PANEL, left + frame, x, y + flex[0], flash);
  if (!off[1]) put(layer, PANEL, right + frame, x, y + flex[1], flash);
  layer.sprite(FLAG, FLAG.at(view.time, 'fly'), x + MAST[0], y + MAST[1], LIT);
}

export function shade(view, e, frame, x, y, lift, depth = SHADE) {
  const { sea } = view, { off } = look(e);
  sea.shadow(HULL, 0, x, y, lift, 0, depth);
  sea.shadow(WING, frame, x, y, lift, 0, depth);
  if (!off[0]) sea.shadow(PANEL, PANEL.tag('left')[0] + frame, x, y, lift, 0, depth);
  if (!off[1]) sea.shadow(PANEL, PANEL.tag('right')[0] + frame, x, y, lift, 0, depth);
}

const scared = new WeakSet();
function scatter(view, e, x) {
  if (scared.has(e)) return;
  scared.add(e);
  for (let i = 0; i < GULLS; i++) {
    const way = i % 3 ? -e.side : e.side, north = i % 2 === 0, tag = (north ? 'n' : 's') + (way > 0 ? 'e' : 'w');
    view.fx.wreck({
      x: x - e.side * (16 + i * 19),
      y: 250 + ((i * 53) % 150),
      age: -i * 0.13,
      draw(w, v) {
        if (w.age < 0) return true;
        w.x += way * 48 * v.dt;
        w.y += (north ? -40 : 24) * v.dt;
        const frame = GULL.at(w.age * 1.7 + i, tag), gx = Math.round(w.x), gy = Math.round(w.y);
        v.low.sprite(GULL, frame, gx, gy, LIT);
        v.sea.shadow(GULL, frame, gx, gy, 13);
        return w.age < FLEES && gx > -12 && gx < 282;
      },
    });
  }
}

function overhead(view, x, y) {
  const p = view.game.player, dx = view.px(p.x) - x, dy = view.px(p.y) - y;
  const wing = Math.abs(dx) < SPAN && dy > CHORD[0] && dy < CHORD[1], body = Math.abs(dx) < BEAM && dy > LONG[0] && dy < LONG[1];
  if (wing || body) view.dusk = DUSK;
}

actor('giant', (e, view) => {
  const x = view.px(e.x), y = view.px(e.y), frame = bank(e.lean), away = clamp((e.y - GIANT.top) / (GIANT.from - GIANT.top), 0, 1);
  const ahead = e.state === 'shadow' ? 0.35 + 0.65 * (1 - (e.age - e.since) / GIANT.lead) : 1, dark = y + Math.round(HIGH - FAR * away * (2 - ahead));
  if (view.sector.sea) {
    shade(view, e, frame, x, dark, HIGH);
    scatter(view, e, x);
    if (e.state !== 'shadow' && e.state !== 'leave') view.sea.press(WASH, x + 16, y + HIGH + 24);
  }
  overhead(view, x + Math.round(HIGH * 0.62), dark + HIGH);
  if (e.state === 'shadow') return;
  overhead(view, x, y);
  const flex = [0, 1].map(n => +(Math.sin(view.time * 2.3 + n * 2.6 + e.lean * 3) > 1 - FLEX));
  airframe(view, view.air, e, frame, x, y, flex, hot(e));
  rig(view, view.air, e, frame, x, y, view.game.enemies.filter(o => o.type === 'giantPart' && o.parentId === e.id && !o.dead), flex);
  hands(view, e, frame, x, y);
  for (const part of e.parts) if (part.kind === 'engine' && !part.lost) wash(view, x + part.ox / 2, y + part.oy / 2 + 10, HIGH, 5, 5);
  view.mounts.set(e.id, { x, y });
});
actor('giantPart', () => {});

function fling(view, x, y, way) {
  view.fx.wreck({
    x,
    y: y - 8,
    vx: way * view.fx.random(50, 80),
    vy: -view.fx.random(70, 110),
    draw(w, v) {
      w.x += w.vx * v.dt;
      w.y += (w.vy += 150 * v.dt) * v.dt;
      const px = Math.round(w.x), py = Math.round(w.y);
      if (w.age < 1.1) {
        v.sea.shadow(FLUNG, 0, px, py, Math.round(HIGH * (1 - w.age / 1.1)));
        v.air.sprite(FLUNG, FLUNG.at(w.age, 'turn'), px, py, LIT);
        return true;
      }
      splash(v, px, py, 0);
      return false;
    },
  });
}

const giantOf = view => view.game.enemies.find(e => e.type === 'giant' && !e.dead);
death('giantPart', (e, view, x, y) => {
  blast(view, x, y, 0);
  embers(view, x, y, 3, 6);
});
effect('giantHurt', (e, view, x, y) => {
  const giant = giantOf(view), part = giant?.parts[e.slot];
  if (e.value === 'hull') {
    blast(view, x, y + 12, 1);
    debris(view, x - 4, y + 14, 7, 120, 'oxblood');
    view.camera.kick(0, -1, 2);
  } else if (e.value === 'engine') {
    if (part && THROWS.has(e.slot)) {
      look(giant).bare.add(e.slot);
      fling(view, x, y, Math.sign(part.ox));
    }
    debris(view, x, y, 3, 80, 'steel');
  } else if (!SLUMPS.has(e.value)) bailOut(view, x, y, e.value === 'tail' ? 1 : -1);
});
effect('giantFire', (e, view, x, y) => {
  const gun = view.game.enemies.find(o => o.type === 'giantPart' && o.kind === e.value && !o.dead);
  if (e.value === 'bay') {
    view.light.flash(x, y, 40, '#ff8ad8', 0.2, 1);
    embers(view, x, y, 3, 8);
  }
  if (gun) muzzle(view, x + Math.round(Math.cos(gun.aim) * 10), y + Math.round(Math.sin(gun.aim) * 10), Math.cos(gun.aim), Math.sin(gun.aim), GUNS[e.value]);
});
