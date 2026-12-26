import { art } from '../../core/atlas.js';
import { actor } from '../../registry.js';
import { fly } from '../common.js';

const HULL = art('bosses/halcyon', 220, 70);

actor('boss:HALCYON', (b, view) => fly(HULL, 0, b, view, { lift: 26 }));
