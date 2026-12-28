import { art } from '../core/atlas.js';

const KIT = art('enemies/fleet_kit');
const STROBE = 1.3, LIT = 0.14, CHASE = 0.5, STEP = 0.09, WELL = 5, PITCH = 5, ASIDE = 30, SIGHT = 24, RUN = 1.1, DUCK = 0.3, PACE = 0.1, SWEEP = 0.16, WAVE = 0.7, FLAG = 0.12;
const SEATS = ['seat_top', 'seat_bow'], WELLS = ['well_l', 'well_r'];
const hands = new WeakMap();

const cell = name => KIT.tag(name)[0];
const lit = (layer, name, x, y) => layer.frame(KIT, KIT.glow[cell(name)], x, y);

function strobe(view, sprite, frame, e, x, y) {
  for (let k = 0; k < 2; k++) {
    const [dx, dy] = sprite.point(k ? 'lamp_r' : 'lamp_l', frame);
    if ((view.time + e.id * 0.37 + (k * STROBE) / 2) % STROBE > LIT) view.air.whole(KIT, cell('off'), x + dx, y + dy);
  }
}

export function gunners(view, sprite, frame, e, x, y) {
  if (!sprite.points.seat_top) return;
  const p = view.game.player, dx = p.x - e.x, dy = p.y - e.y, [gx, gy] = sprite.point('gun_dorsal', frame), look = dx < -ASIDE ? -1 : dx > ASIDE ? 1 : 0;
  view.air.whole(KIT, cell('barrel') + ((Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8), x + gx, y + gy);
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
