import { art } from '../core/atlas.js';
import { actor } from '../registry.js';
import { fly, heading } from './common.js';

const SCOUT = art('enemies/scout', 'dev/scout');
const WING = art('enemies/wing', 34, 28);
const ACE = art('enemies/ace', 34, 36);
const BOMBER = art('enemies/bomber', 'dev/bomber');
const CARRIER = art('enemies/carrier', 44, 40);
const TURRET = art('enemies/turret', 40, 40);
const GUNSHIP = art('enemies/gunship', 54, 48);

const turning = (sprite, lift) => (e, view) => fly(sprite, sprite.length >= 16 ? sprite.dir(heading(e, view.game)) : 0, e, view, { lift });
actor('scout', turning(SCOUT, 12));
actor('wing', turning(WING, 14));
actor('ace', turning(ACE, 15));
actor('bomber', (e, view) => fly(BOMBER, BOMBER.length > 1 && e.hp < e.maxHp * .5 ? 1 : 0, e, view, { lift: 18 }));
actor('carrier', (e, view) => fly(CARRIER, 0, e, view, { lift: 18 }));
actor('turret', (e, view) => fly(TURRET, 0, e, view, { lift: 16 }));
actor('mini', (e, view) => fly(GUNSHIP, 0, e, view, { lift: 20 }));
