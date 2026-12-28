import { art } from '../core/atlas.js';

const KIT = art('enemies/fleet_kit');
const STROBE = 1.3, LIT = 0.14, CHASE = 0.5, STEP = 0.09, WELL = 5, PITCH = 5, ASIDE = 30, SIGHT = 24, RUN = 1.1, DUCK = 0.3, PACE = 0.1, SWEEP = 0.16, WAVE = 0.7, FLAG = 0.12;
const SEATS = ['seat_top', 'seat_bow'], WELLS = ['well_l', 'well_r'], PUMP = 0.13, STRAIN = 0.07, SHOVEL = 1.4, SHUT = 0.9, NEAR = 150, FLINCH = 0.3;
const HULLS = {
  cruiser: { radar: [37, 68], lamp: [23, 58], posts: [[13, 112, 13, 138], [61, 138, 61, 112], [26, 176, 46, 170]] },
  destroyer: { radar: [29, 52], lamp: [17, 57], posts: [[11, 96, 11, 118], [47, 118, 47, 96]] },
};
const BOX = { dive: { seat: [31, 46], lamps: [[10, 19], [53, 19]] }, climb: { seat: [31, 6], lamps: [[9, 33], [54, 33]] } };
const WORKS = { small: { stoker: [103, 26], pistons: [[42, 55], [97, 61]] }, large: { stoker: [77, 47], pistons: [[46, 62], [113, 62]] } };
const POST = { dish: [122, 12], window: [116, 21] };
const hands = new WeakMap();

const cell = name => KIT.tag(name)[0];
const lit = (layer, name, x, y) => layer.frame(KIT, KIT.glow[cell(name)], x, y);
const way = (dx, dy) => (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8;
const flashes = (view, e, k) => (view.time + e.id * 0.37 + (k * STROBE) / 2) % STROBE <= LIT;
const worn = e => e.hp < e.maxHp * 0.5;

function strobe(view, sprite, frame, e, x, y) {
  for (let k = 0; k < 2; k++) {
    const [dx, dy] = sprite.point(k ? 'lamp_r' : 'lamp_l', frame);
    if (!flashes(view, e, k)) view.air.whole(KIT, cell('off'), x + dx, y + dy);
  }
}

export function gunners(view, sprite, frame, e, x, y) {
  if (!sprite.points.seat_top) return;
  const p = view.game.player, dx = p.x - e.x, dy = p.y - e.y, [gx, gy] = sprite.point('gun_dorsal', frame), look = dx < -ASIDE ? -1 : dx > ASIDE ? 1 : 0;
  view.air.whole(KIT, cell('barrel') + way(dx, dy), x + gx, y + gy);
  for (const name of SEATS) {
    const [sx, sy] = sprite.point(name, frame);
    view.air.whole(KIT, cell('head'), x + sx + look, y + sy);
  }
  strobe(view, sprite, frame, e, x, y);
}

export function tender(view, sprite, frame, e, x, y) {
  if (!sprite.points.well_l) return;
  const lead = e.fireAt - e.age, step = Math.floor((CHASE - lead) / STEP);
  if (lead > 0 && step >= 0 && step < WELL && view.game._mayFire(e, view.game.player))
    for (const name of WELLS) {
      const [wx, wy] = sprite.point(name, frame);
      for (let k = 0; k < WELL; k++)
        if (k === step) lit(view.air, 'lamp', x + wx, y + wy + k * PITCH);
        else view.air.whole(KIT, cell('off'), x + wx, y + wy + k * PITCH);
    }
  strobe(view, sprite, frame, e, x, y);
}

export function deckhand(view, boat, frame, e, x, y) {
  if (!boat.points.walk_aft) return;
  const [ax, ay] = boat.point('walk_aft', frame), [bx, by] = boat.point('walk_gun', frame), hurt = e.hp < e.maxHp * 0.5, lead = e.fireAt - e.age;
  let h = hands.get(e);
  if (!h) hands.set(e, (h = { at: 0, to: 0, shot: e.fireAt, duck: 0 }));
  if (hurt) h.to = 0;
  else if (view.px(e.y) > SIGHT) h.to = 1;
  const was = h.at;
  h.at = Math.max(0, Math.min(1, h.at + (Math.sign(h.to - h.at) * view.dt) / RUN));
  h.duck = e.fireAt > h.shot + 0.5 ? DUCK : Math.max(0, h.duck - view.dt);
  h.shot = e.fireAt;
  const waves = h.at === 1 && lead > 0 && lead < WAVE && view.game._mayFire(e, view.game.player);
  const name = h.at !== was ? 'run' : h.duck > 0 || hurt ? 'duck' : waves ? 'signal' : 'stand';
  const step = name === 'run' ? Math.floor(view.time / PACE) & 1 : waves ? Math.floor(lead / FLAG) & 1 : 0;
  view.sea.surface.whole(KIT, cell(name) + step, x + Math.round(ax + (bx - ax) * h.at), y + Math.round(ay + (by - ay) * h.at) - 2);
}

export function rigging(view, sprite, frame, x, y, hurt) {
  if (!sprite.points.radar) return;
  const [rx, ry] = sprite.point('radar', frame);
  view.air.whole(KIT, cell('radar') + (hurt < 2 ? Math.floor(view.time / SWEEP) & 3 : 1), x + rx, y + ry);
  for (let k = hurt; k < 2; k++) {
    const [bx, by] = sprite.point(k ? 'beacon_r' : 'beacon_l', frame);
    if ((view.time + (k * STROBE) / 2) % STROBE < LIT) lit(view.air, 'beacon', x + bx, y + by);
  }
}

function salvo(view, e) {
  for (const o of view.game.enemies) {
    const lead = o.fireAt - o.age;
    if (o.parentId === e.id && !o.dead && lead > 0 && lead < WAVE) return true;
  }
  return false;
}

export function company(view, sprite, kind, e, x, y) {
  const plan = HULLS[kind], hurt = worn(e), ox = x - sprite.px, oy = y - sprite.py, { surface, glow } = view.sea;
  let c = hands.get(e);
  if (!c) hands.set(e, (c = { at: 0, duck: 0 }));
  if (hurt) c.at = Math.min(1, c.at + view.dt / RUN);
  c.duck = e.flash > FLINCH ? DUCK : Math.max(0, c.duck - view.dt);
  surface.whole(KIT, cell('radar') + (hurt ? 1 : Math.floor(view.time / SWEEP) & 3), ox + plan.radar[0], oy + plan.radar[1]);
  const runs = c.at > 0 && c.at < 1, name = runs ? 'run' : c.duck > 0 || c.at === 1 ? 'duck' : 'stand', step = runs ? Math.floor(view.time / PACE) & 1 : 0;
  for (const [ax, ay, bx, by] of plan.posts) surface.whole(KIT, cell(name) + step, ox + Math.round(ax + (bx - ax) * c.at), oy + Math.round(ay + (by - ay) * c.at) - 2);
  if (!hurt && Math.floor(view.time / FLAG) & 1 && salvo(view, e)) lit(glow, 'lamp', ox + plan.lamp[0], oy + plan.lamp[1]);
}

export function aircrew(view, sprite, e, x, y) {
  const plan = e.climb ? BOX.climb : BOX.dive, p = view.game.player, ox = x - sprite.px, oy = y - sprite.py;
  view.air.whole(KIT, cell('helm') + way(p.x - e.x, p.y - e.y), ox + plan.seat[0], oy + plan.seat[1]);
  for (let k = 0; k < 2; k++) if (!flashes(view, e, k)) view.air.whole(KIT, cell('off'), ox + plan.lamps[k][0], oy + plan.lamps[k][1]);
}

export function gunner(view, e, x, y) {
  if (e.flash > FLINCH) return;
  const ax = Math.cos(e.aim), ay = Math.sin(e.aim);
  view.air.whole(KIT, cell('helm') + way(ax, ay), x - Math.round(ax * 3), y - Math.round(ay * 3));
}

export function works(view, sprite, kind, e, x, y) {
  const plan = WORKS[kind], hurt = worn(e), ox = x - sprite.px, oy = y - sprite.py;
  const beat = Math.floor((view.time + e.id * 0.3) / (hurt ? STRAIN : PUMP)) % 6, head = beat < 4 ? beat : 6 - beat;
  for (let k = 0; k < 2; k++) view.air.whole(KIT, cell('piston') + (k ? 3 - head : head), ox + plan.pistons[k][0], oy + plan.pistons[k][1]);
  if (hurt) return;
  const swing = (view.time + e.id * 0.2) % SHOVEL, pose = e.flash > FLINCH ? 3 : swing < 0.9 ? 0 : swing < 1.05 ? 1 : swing < 1.25 ? 2 : 0;
  view.air.whole(KIT, cell('stoke') + pose, ox + plan.stoker[0], oy + plan.stoker[1]);
}

export function watchman(view, sprite, e, x, y, hurt) {
  const p = view.game.player, ox = x - sprite.px, oy = y - sprite.py, dx = view.px(p.x) - (ox + POST.window[0]);
  let c = hands.get(e);
  if (!c) hands.set(e, (c = { shut: 0 }));
  c.shut = e.flash > FLINCH ? SHUT : Math.max(0, c.shut - view.dt);
  view.air.whole(KIT, cell('dish') + (hurt ? 4 : way(view.px(p.x) - (ox + POST.dish[0]), view.px(p.y) - (oy + POST.dish[1]))), ox + POST.dish[0], oy + POST.dish[1]);
  const pane = hurt || c.shut > 0 ? 4 : Math.abs(dx) > NEAR ? 0 : dx < -NEAR / 3 ? 1 : dx > NEAR / 3 ? 3 : 2;
  view.air.whole(KIT, cell('window') + pane, ox + POST.window[0], oy + POST.window[1]);
}

export function blink(view, e, x, y) {
  if (e.flash > 0.04) view.air.whole(KIT, cell('lid') + (e.flash > FLINCH ? 1 : 0), x, y);
}

export function greed(view, sprite, frame, e, x, y) {
  if (e.carrying || !e.targetPickupId) return false;
  for (const item of view.game.pickups) {
    if (item.id !== e.targetPickupId || item.dead) continue;
    const [ex, ey] = sprite.point('gun_eye', frame);
    lit(view.air, 'lamp', x + ex, y + ey);
    return Math.hypot(item.x - e.x, item.y - e.y) < NEAR * 2 && (Math.floor(view.time * 9) & 1) === 1;
  }
  return false;
}
