import { art } from '../core/atlas.js';
import { LIT, WHITE } from '../core/batch.js';
import { actor } from '../registry.js';
import { fly, heading, hot, mounted } from './common.js';

const BOMBER = art('enemies/box-bomber', 44, 40);
const GUNNER = art('enemies/tail-gunner', 'dev/turret');
const ACE = art('enemies/sky-ace', 32, 36);
const SMALL = art('enemies/foundry-small', 112, 62);
const LARGE = art('enemies/foundry-large', 150, 84);
const BAY = art('enemies/foundry-bay', 24, 20);
const DRONE = art('enemies/drone', 14, 14);

const turning = sprite => (e, view) => fly(sprite, sprite.length >= 16 ? sprite.dir(heading(e, view.game)) : 0, e, view);
actor('boxBomber', (e, view) => fly(BOMBER, 0, e, view, { lift: 22 }));
actor('tailGunner', (e, view) => { const at = mounted(e, view); view.air.sprite(GUNNER, GUNNER.dir(e.aim + Math.PI / 2), at.x, at.y, LIT, WHITE, hot(e)); });
actor('skyAce', turning(ACE));
actor('foundry', (e, view) => fly(e.large ? LARGE : SMALL, 0, e, view, { lift: 28 }));
actor('foundryBay', (e, view) => { const at = mounted(e, view); view.air.sprite(BAY, BAY.length > 1 ? Math.round(e.open * (BAY.length - 1)) : 0, at.x, at.y, LIT, WHITE, hot(e)); if (e.open > .1) view.light.add(at.x, at.y, 40, '#ffb060', e.open); });
actor('drone', turning(DRONE));
