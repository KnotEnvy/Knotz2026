import { layout } from '../core/atlas.js';
import { states } from '../sea/states.js';
import { sector } from '../registry.js';
import { drawStage } from './stage.js';

const STAGE = layout('world/sector1');

sector(1, { sea: states.lagoon, pace: 60, ambient: [1, 1, 1], draw: view => drawStage(STAGE, view) });
