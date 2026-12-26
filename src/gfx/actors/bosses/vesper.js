import { art } from '../../core/atlas.js';
import { actor } from '../../registry.js';
import { fly } from '../common.js';

const HULL = art('bosses/vesper', 98, 56);

actor('boss:VESPER', (b, view) => fly(HULL, 0, b, view, { lift: 26 }));
