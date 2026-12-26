import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { actor } from '../registry.js';
import { fly, heading, hot } from './common.js';

const SCOUT = art('enemies/scout');
const WING = art('enemies/wing');
const ACE = art('enemies/ace');
const BOMBER = art('enemies/bomber');
const CARRIER = art('enemies/carrier');
const TURRET = art('enemies/turret', 40, 40);
const GUNSHIP = art('enemies/mini');
const GUNSHIP_TURRET = art('enemies/mini_turret');

const turning = (sprite, lift) => (e, view) => fly(sprite, sprite.dir(heading(e, view.game)), e, view, { lift });
const worn = (sprite, e) => e.hp < e.maxHp * .5 ? sprite.at(e.age, 'damaged') : 0;

actor('scout', turning(SCOUT, 12));
actor('wing', turning(WING, 14));
actor('ace', turning(ACE, 15));
actor('bomber', (e, view) => fly(BOMBER, worn(BOMBER, e), e, view, { lift: 18 }));
actor('carrier', (e, view) => fly(CARRIER, worn(CARRIER, e), e, view, { lift: 18 }));
actor('turret', (e, view) => fly(TURRET, 0, e, view, { lift: 16 }));
actor('mini', (e, view) => {
  const frame = worn(GUNSHIP, e), at = fly(GUNSHIP, frame, e, view, { lift: 20 }), [mx, my] = GUNSHIP.point('turret', frame);
  const p = view.game.player, aim = Math.atan2(p.x - e.x, e.y - p.y), turn = GUNSHIP_TURRET.dir(aim);
  view.air.sprite(GUNSHIP_TURRET, turn, at.x + mx, at.y + my, LIT, WHITE, hot(e));
});
