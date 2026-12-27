export const CAMPAIGN_STAGES = 6;
export const ACT_TWO_STAGE = 4;
export const FIELD_TOP = 44;
export const GROUND = 120;
export function actOf(stage) {
  return stage >= ACT_TWO_STAGE ? 2 : 1;
}
export const INTERLUDE = 3.5;
export const BOSS_WARNING_LEAD = 3.2;
export const CEASEFIRE = 1;
export const ACT_TWO_INTERLUDE = 8.5;
const BOSS_INTERLUDE = [0, 5.6, 6, 7, 11, 6, 9.5];
export function interludeAfter(stage) {
  return BOSS_INTERLUDE[stage] || INTERLUDE;
}
export const BULLET_CAP = 700;
export const ACT_TWO_BULLET_CAP = 900;
export const SCROLL_RATE = stage => 112 + stage * 25;
