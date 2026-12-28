import { art, arts } from '../core/atlas.js';
import { actor } from '../registry.js';
import { CYAN } from '../fx/effects.js';

const KINDS = arts('fx/pickup_', ['power', 'escort', 'sidewinder', 'signature', 'shield', 'reflector', 'bomb', 'life']);
export const pickup = kind => KINDS[kind] || KINDS.power;
const AWARD = art('fx/route'), LETTER = art('enemies/postman_letter'), MEDAL = art('fx/medal'), METALS = ['steel', 'steel', 'ivory', 'azure', 'aqua'];

actor('pickups', (list, view) => {
  for (const item of list) {
    if (item.dead) continue;
    if (item.salvage && item.life < 2.5 && item.life % 0.3 < 0.12) continue;
    const sprite = pickup(item.type), x = view.px(item.x), y = view.px(item.y);
    view.pickups.whole(sprite, sprite.at(item.age + item.id * 0.29), x, y);
    if (view.sector.sea) view.sea.shadow(sprite, 0, x, y, 8);
  }
  for (const [i, medal] of view.game.medals.entries()) {
    if (medal.age < 0) continue;
    const x = view.px(medal.x), y = view.px(medal.y);
    if (medal.laid) {
      if (medal.flutter) view.pickups.whole(LETTER, LETTER.at(medal.age + medal.flutter, 'fall'), x, y);
      else view.pickups.whole(AWARD, AWARD.at(medal.age + medal.y * 0.0016), x, y);
      if (y > 0 && y < 450) view.light.add(x, y, 24, '#ffd070', 0.35);
      continue;
    }
    view.pickups.whole(MEDAL, MEDAL.at(medal.age + i * 0.05, METALS[medal.tier]), x, y);
    if (medal.age > 0.5 && view.fx.random() < view.dt * 12) view.fx.particle(x, y, 0, 0, 0.25, CYAN);
  }
});
