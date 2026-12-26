import { states } from '../sea/states.js';
import { sector } from '../registry.js';

sector(6, { sea: states.lagoon, pace: 60, ambient: [1, 1, 1], draw() {} });
