import { rng } from './kit.mjs';
import guns from './guns.mjs';
import weapons from './weapons.mjs';
import impacts from './impacts.mjs';
import player from './player.mjs';
import aurelia from './aurelia.mjs';
import face from './interface.mjs';

export const cues = { ...face, ...guns, ...weapons, ...impacts, ...player, ...aurelia };
export const cueNames = Object.keys(cues);
export const renderCue = name => Array.from({ length: cues[name].n }, (_, i) => cues[name].make(rng(name + '#' + i), i));
