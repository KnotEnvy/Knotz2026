import { ACT_TWO_STAGE } from './game.js';
import { BOSS_WARNING_LEAD, INTERLUDE, interludeAfter } from './sim/constants.js';

export { BOSS_WARNING_LEAD };
export const INTERLUDE_LENGTH = INTERLUDE;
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

export function actBreak(game) {
  return !!game && !game.practiceStage && Number(game.stage) === ACT_TWO_STAGE - 1 && interludeLength(game) > interludeAfter(ACT_TWO_STAGE - 1) + .5 && interludeProgress(game) >= 0;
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
