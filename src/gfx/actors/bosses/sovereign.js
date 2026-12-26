import { art } from '../../core/atlas.js';
import { actor } from '../../registry.js';
import { fly } from '../common.js';

const HULL = art('bosses/sovereign', 'dev/mirror_flagship');

actor('boss:THE SOVEREIGN', (b, view) => fly(HULL, 0, b, view, { lift: 26 }));
