import { art } from '../core/atlas.js';
import { LIT, WHITE, color, rgba } from '../core/batch.js';
import { actor } from '../registry.js';

const CRAFT = { kestrel: art('aircraft/kestrel', 'dev/kestrel'), manta: art('aircraft/manta', 52, 44), wraith: art('aircraft/wraith', 40, 48) };
const FLAME = art('fx/kestrel_flame', 5, 12), MUZZLE = art('fx/kestrel_muzzle', 9, 9);
const WINGMAN = art('aircraft/escort', 14, 16);
const ORBITAL = art('aircraft/orbital', 7, 7);
const WARM = color('#ffc45a');
const NOZZLES = [['nozzle_l', [-3, 20]], ['nozzle_r', [2, 20]]], GUNS = [['gun_l', [-8, -12]], ['gun_r', [8, -12]]];
const SHIELD = color('#8ceaff'), REFLECT = color('#c08aff'), CORE = color('#ff3b4e');

function ring(layer, x, y, r, tint, gap, turn) {
  const n = Math.round(r * 5);
  for (let i = 0; i < n; i++) {
    if ((i + turn) % gap === 0) continue;
    const a = i / n * Math.PI * 2;
    layer.rect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1, tint);
  }
}

actor('player', (p, view) => {
  const { air, sea, light, over, time, sector } = view, x = view.px(p.x), y = view.px(p.y), sprite = CRAFT[p.shipId];
  const blink = p.invuln > 0 && p.roll <= 0 && Math.floor(time * 15) % 2 === 0;
  const lean = p.roll > 0 ? Math.sin(p.roll / (p.rollCharged ? .34 : .25) * Math.PI * 2) : p.bank || 0, frame = sprite.missing ? 0 : sprite.bank(lean);
  if (sector.sea) sea.shadow(sprite, frame, x, y, 20);
  const pulse = Math.floor(time * 20) % 3, throttle = p.vy < -40 ? 1 : p.vy > 40 ? -3 : 0;
  for (const [name, spare] of NOZZLES) {
    const [dx, dy] = sprite.point(name, frame) || spare;
    air.whole(FLAME, FLAME.at(time + dx), x + dx, y + dy + throttle);
  }
  light.add(x, y + 26, 34, '#ff9a4a', .5);
  for (const slot of p.escortSlots) {
    const ex = x + Math.round((slot.x - p.x) / 2), ey = y + Math.round((slot.y - p.y) / 2);
    if (sector.sea) sea.shadow(WINGMAN, 0, ex, ey, 18);
    air.sprite(WINGMAN, 0, ex, ey, LIT, p.empTime > 0 ? 0xff808080 : WHITE);
    if (!(p.empTime > 0)) air.rect(ex, ey + 8, 1, 3 + pulse, WARM);
  }
  air.sprite(sprite, frame, x, y, LIT, WHITE, blink ? rgba(255, 255, 255, 150) : 0);
  if (sprite.glow) air.frame(sprite, sprite.glow[frame], x, y);
  if (p.firePulse > .4) for (const [name, spare] of GUNS) {
    const [dx, dy] = sprite.point(name, frame) || spare;
    air.whole(MUZZLE, p.firePulse > .7 ? 0 : Math.min(1, MUZZLE.length - 1), x + dx, y + dy);
  }
  for (const o of p.orbitals) air.sprite(ORBITAL, 0, view.px(o.x), view.px(o.y), 0, o.cool > 0 ? 0xff707070 : WHITE);
  if (p.shield > 0) ring(over, x, y, 27, SHIELD, 4, Math.floor(time * 12));
  if (p.reflector > 0 && (p.reflector > 1.5 || time % .2 < .1)) ring(over, x, y, 23, REFLECT, 7, Math.floor(time * 18));
  if (p.focus || view.showHitbox) {
    over.rect(x - 2, y - 2, 4, 4, WHITE);
    over.rect(x - 1, y - 1, 2, 2, CORE);
  }
});
