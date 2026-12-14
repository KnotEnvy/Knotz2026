export const SECTOR_NAMES = Object.freeze(['', 'THE SHALLOWS', 'STORM WALL', 'THE CROWN', 'IRON MONSOON', 'SKYFORGE', 'ZERO MERIDIAN']);
export const FLAGSHIP_NAMES = Object.freeze(['', 'VESPER', 'AURELIA', 'THE CROWN', 'LEVIATHAN', 'HALCYON', 'THE SOVEREIGN']);
export const FLAGSHIP_CLASSES = Object.freeze(['', 'STRIKE CARRIER', 'REACTOR DREADNOUGHT', 'LANCE CITADEL', 'SUPER-DREADNOUGHT', 'FLYING-WING CARRIER', 'MIRROR CAPITAL SHIP']);
export const SECTOR_COORDS = Object.freeze(['', 'N 07°21′  E 134°28′', 'N 21°44′  E 148°02′', 'N 29°58′  E 162°40′', 'N 33°12′  E 171°05′', 'N 35°40′  E 176°20′', 'N 37°00′  180°00′']);
export const SECTOR_TAGLINES = Object.freeze(['', 'Reef lanes at first light.', 'Into the teeth of the storm.', 'Where the sea folds into fire.', 'The real fleet rides the typhoon.', 'Above the storm, the factories fly.', 'Where the long meridian ends.']);
import { ACT_TWO_STAGE, actOf } from './game.js';
export { ACT_TWO_STAGE, actOf } from './game.js';
export const ACT_NAMES = Object.freeze(['', 'ACT I', 'ACT II']);
export const ACT_SUBTITLES = Object.freeze(['', 'OPERATION LONG MERIDIAN', 'IRON MONSOON', 'SKYFORGE']);
export const ACT_TAGLINES = Object.freeze(['', 'EVERY STORM HAS A SHORE', 'The Crown was only the gate.']);
export function actName(stage) { return ACT_NAMES[actOf(stage)]; }
export function threatName(threat) {
  const rank = Math.max(0, Number(threat) || 0);
  return rank >= .7 ? 'EXTREME' : rank >= .3 ? 'HIGH' : 'RISING';
}

export const BOSS_WARNING_LEAD = 3.2;
export const INTERLUDE_LENGTH = 3.5;
export function interludeLength(game) {
  const length = Number(game?._transitionLength);
  return length > 0 ? length : INTERLUDE_LENGTH;
}

export function bossWarningProgress(game) {
  if (!game || game.mode !== 'playing' || game.boss || game.practiceStage) return -1;
  if (Number(game._transition) > 0) return -1;
  const goal = game.stageGoal?.[game.stage];
  if (!Number.isFinite(goal)) return -1;
  const left = goal - Number(game.stageTime || 0);
  if (left > BOSS_WARNING_LEAD || left < 0) return -1;
  return 1 - left / BOSS_WARNING_LEAD;
}

export function interludeProgress(game) {
  const left = Number(game?._transition) || 0;
  if (left <= 0 || game?.boss) return -1;
  return Math.min(1, Math.max(0, 1 - left / interludeLength(game)));
}

export function actTwoInterlude(game) {
  return !!game && !game.practiceStage && Number(game.stage) === ACT_TWO_STAGE - 1 &&
    interludeLength(game) > INTERLUDE_LENGTH + .5 && interludeProgress(game) >= 0;
}

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const STRIKE_LENGTH = 0.62;
export function lightningAt(time, stage) {
  if (stage !== 2 && stage !== 3 && stage !== 4 && stage !== 5) return null;
  const period = stage === 5 ? 7 : stage === 2 ? 6.5 : stage === 4 ? 4.5 : 14;
  const t = Number(time) || 0;
  const slot = Math.floor(t / period);
  for (const s of [slot, slot - 1]) {
    if (s < 0) continue;
    const start = s * period + 1 + hash(s * 3.17 + stage) * (period - 2);
    const age = t - start;
    if (age < 0 || age >= STRIKE_LENGTH) continue;
    const flicker = age < 0.07 ? age / 0.07 : age < 0.12 ? 0.35 : age < 0.2 ? 1 : Math.max(0, 1 - (age - 0.2) / (STRIKE_LENGTH - 0.2));
    const distance = hash(s * 5.31 + stage * 2);
    return { id: stage * 100000 + s, age, flash: flicker * (1 - distance * 0.55), x: hash(s * 7.73 + stage), distance };
  }
  return null;
}

export const ZERO_MERIDIAN_BPM = 140;
export function auroraBarPhase(game) {
  const phase = Number(game?.audioState?.barPhase);
  return Number.isFinite(phase) ? phase % 1 : ((Number(game?.time)||0) * ZERO_MERIDIAN_BPM / 240) % 1;
}
