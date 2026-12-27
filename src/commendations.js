import { ACT_TWO_STAGE, CAMPAIGN_STAGES, comma, plural } from './campaign.js';
import { FULL_AIM } from './sim/grade.js';

const ACE_KILLS = { kestrel: 1470, manta: 1550, wraith: 1490 };

export function commendations(s) {
  const won = s.outcome === 'victory', drill = !!s.practiceStage, list = [],
    award = (tone, name, note) => list.push({ tone, name, note });
  if (won && s.hitsTaken === 0) award('gold', 'Untouched', 'No hits taken');
  else if (won && s.livesLost === 0) award('teal', 'Iron wing', 'All lives kept');
  if (won && !drill) award('gold', 'Fleet breaker', 'Six flagships down');
  if (s.grazes >= (drill ? 25 : 200)) award('teal', 'Graze master', plural(s.grazes, 'graze'));
  if (s.accuracy >= (drill ? 0.75 : FULL_AIM[s.shipId]) && s.shotsFired >= 80) award('paper', 'Sharpshooter', Math.round(s.accuracy * 100) + '% accuracy');
  if (s.conversions >= (drill ? 10 : 60)) award('teal', 'Wake rider', comma(s.conversions) + ' shots turned');
  if (s.reactorsBroken >= 2) award('hot', 'Reactor sapper', 'Aurelia disarmed');
  if (!drill && s.kills >= ACE_KILLS[s.shipId]) award('paper', 'Meridian ace', comma(s.kills) + ' kills');
  if (!won && !drill && s.stage >= ACT_TWO_STAGE) award('hot', 'Into the typhoon', 'Reached Act II');
  else if (!won && !drill && s.stage >= 3) award('hot', 'Deep strike', 'Reached the Crown');
  return list.slice(0, won && s.stage >= CAMPAIGN_STAGES ? 4 : 3);
}
