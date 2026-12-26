import { rng } from './kit.mjs';
import guns from './guns.mjs';
import weapons from './weapons.mjs';
import impacts from './impacts.mjs';
import player from './player.mjs';
import aurelia from './aurelia.mjs';
import flagships from './flagships.mjs';
import alarms from './alarms.mjs';
import bosses from './bosses.mjs';
import armour from './armour.mjs';
import leviathan from './leviathan.mjs';
import arrivals from './arrivals.mjs';
import falls from './falls.mjs';
import places from './places.mjs';
import face from './interface.mjs';

export const cues = { ...face, ...guns, ...weapons, ...impacts, ...player, ...aurelia, ...flagships, ...alarms, ...bosses, ...armour, ...leviathan, ...arrivals, ...falls, ...places };
export const cueNames = Object.keys(cues);
export const renderCue = name => Array.from({ length: cues[name].n }, (_, i) => cues[name].make(rng(name + '#' + i), i));
