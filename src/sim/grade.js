import { CAMPAIGN_STAGES } from './constants.js';

const FULL_SCORE = [250e3, 950e3, 1.8e6, 3.6e6, 5.4e6, 6.7e6];
const FULL_GRAZES = 40, MANY_HITS = 6;
export const FULL_AIM = { kestrel: 0.4, manta: 0.6, wraith: 0.65 };
const GRADES = [[90, 'S'], [78, 'A'], [60, 'B'], [34, 'C']];

const share = (have, full) => Math.min(1, have / full);

export function meritOf(s) {
  const won = s.outcome === 'victory', sectors = s.practiceStage ? 1 : s.stage;
  const cleared = won ? 1 : s.practiceStage ? 0 : s.bossesDefeated / CAMPAIGN_STAGES;
  const score = s.practiceStage ? cleared : share(s.score, FULL_SCORE[s.stage - 1]);
  return (
    40 * cleared +
    20 * score +
    8 * share(s.grazes, FULL_GRAZES * sectors) +
    6 * share(s.accuracy, FULL_AIM[s.shipId]) +
    8 * share(s.livesRemaining, 4) +
    18 * Math.max(0, 1 - s.hitsTaken / (MANY_HITS * sectors)) -
    3 * s.livesLost
  );
}

export function gradeOf(summary) {
  const merit = meritOf(summary);
  return GRADES.find(([least]) => merit >= least)?.[1] ?? 'D';
}
