import { rng } from './kit.mjs';
import weapons from './weapons.mjs';
import impacts from './impacts.mjs';
import player from './player.mjs';
import face from './interface.mjs';

export const cues = { ...face, ...weapons, ...impacts, ...player };
export const cueNames = Object.keys(cues);
export const renderCue = name => Array.from({ length: cues[name].n }, (_, i) => cues[name].make(rng(name + '#' + i), i));
