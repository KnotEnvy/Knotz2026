import { CAMPAIGN_STAGES, ACT_TWO_STAGE, actOf } from './game.js';

export const SECTORS = [
  null,
  {
    name: 'THE SHALLOWS',
    line: 'Reef lanes at first light.',
    flagship: 'VESPER',
    badge: 'vesper',
    hull: 'STRIKE CARRIER',
    phases: ['Fan weave', 'Crossed fans', 'Double fan'],
    advice: 'Her fire opens in arcs. Slip through under the hull and save a roll for the last phase.',
  },
  {
    name: 'STORM WALL',
    line: 'A harbour that never sleeps.',
    flagship: 'AURELIA',
    badge: 'aurelia',
    hull: 'REACTOR DREADNOUGHT',
    phases: ['Twin spirals', 'Left reactor', 'Right reactor'],
    advice: 'Break the left reactor for cover. Break the right one to silence a spiral.',
  },
  {
    name: 'THE CROWN',
    line: 'Black water, and a gate.',
    flagship: 'THE CROWN',
    badge: 'crown',
    hull: 'LANCE CITADEL',
    phases: ['Wide fan', 'Tracking lance', 'Lance and crossfire'],
    advice: 'Let the lance follow you, then leave the lane when it locks. A special vents the charge.',
  },
  {
    name: 'IRON MONSOON',
    line: 'The real fleet rides the typhoon.',
    flagship: 'LEVIATHAN',
    badge: 'leviathan',
    hull: 'SUPER-DREADNOUGHT',
    phases: ['Deck guns', 'Broadsides', 'Monsoon engine'],
    advice: 'Take the four deck guns first. The core shrugs off fire while one still turns.',
  },
  {
    name: 'SKYFORGE',
    line: 'Above the weather, the furnaces.',
    flagship: 'HALCYON',
    badge: 'halcyon',
    hull: 'FLYING-WING CARRIER',
    phases: ['Three bays', 'Laser lattice', 'Eclipse'],
    advice: 'Break the three launch bays. Leave a marked line before it fires, and roll through the pulse.',
  },
  {
    name: 'ZERO MERIDIAN',
    line: 'Where the sky runs out.',
    flagship: 'THE SOVEREIGN',
    badge: 'sovereign',
    hull: 'MIRROR CAPITAL SHIP',
    phases: ['Reflection', 'Theft', 'Ballet'],
    advice: 'She copies your guns. Break the escorts, cut the salvage tethers, then shatter the core.',
  },
];
export const STAGES = SECTORS.slice(1).map((_, i) => i + 1);
const ACTS = [
  null,
  { name: 'ACT I', title: 'OPERATION LONG MERIDIAN', line: 'Every storm has a shore.' },
  { name: 'ACT II', title: 'IRON MONSOON', line: 'The Crown was only the gate.' },
];
export const sectorAt = stage => SECTORS[Math.max(1, Math.min(CAMPAIGN_STAGES, Number(stage) || 1))];
export const actAt = stage => ACTS[actOf(stage)];
export const two = n => String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
export const comma = n => String(Math.max(0, Math.floor(Number(n) || 0))).replace(/\B(?=(\d{3})+$)/g, ',');
export const plural = (n, one, many = one + 's') => comma(n) + ' ' + (n === 1 ? one : many);
export { CAMPAIGN_STAGES, ACT_TWO_STAGE };
