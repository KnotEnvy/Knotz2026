import { line, rootNear, shift } from '../lib/band.mjs';
import { powers, riser } from './sector1.mjs';
import { rig, STEM_CHAIN } from './rig.mjs';

export const each = (list, steps, floor = 31) => list.flatMap((c, i) => steps(i).map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: rootNear(c, floor) + k, v })));
export const DRIVE = () => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k / 2, 0.44, [0, 0, 12, 0, 7, 0, 12, 7][k], k % 3 ? 0.8 : 1]);
export const under = (b, list, v = 0.85, floor = 31) => b.sub('sub', 0, list.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, floor), v })));
export const stab = (b, bar, text, kind = 'trombones', vel = 0.9) => b.play('brass', kind === 'trombones' ? 'bones' : kind === 'horns' ? 'horns' : 'trpts', bar, line(text), { kind, attack: 0.018, stab: 0.4, vel });
export const crash = (b, bar, kind = 'C') => b.drums('kit', bar, { [kind]: 'X...............' });
export const beats = (b, count, play) => { for (let i = 0; i < count; i++) play(i); };
export const held = (list, floor, v = 0.9) => list.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, floor, false), v }));
export const from = (notes, beat, by = 0, v = 1) => shift(notes.filter(n => n.b >= beat - 0.01), -beat, by, v);
export const until = (notes, beat) => notes.filter(n => n.b < beat - 0.01);
export const drumTimp = (b, bar, list, steps, floor = 38, v = 0.7) => b.play('timp', 'timp', bar, list.flatMap((c, i) => steps.map((q, k) => ({ b: i * 4 + q, d: 1, p: rootNear(c, floor), v: k ? v : Math.min(1, v + 0.25) }))));
export const sector = play => b => { rig(b, { base: 'core', drive: 'fire', lead: 'core', edge: 'fire' }); play(b); };
export const boss = play => b => { rig(b, { base: 'full', drive: 'full', lead: 'full' }); play(b); };
export const SECTOR = { stems: ['core', 'fire'], chain: STEM_CHAIN, loudness: -14, master: [['pk', 3800, 0.6, 1.5], ['hs', 6200, 0.7, 5]] };
export const BOSS = {
  stems: ['full'], loudness: -14.5, master: [['pk', 1700, 0.6, 1], ['hs', 4200, 0.6, 5.5]], tail: 1.5,
  chain: { full: { eq: [['hp', 32, 0.7], ['pk', 210, 0.7, 1.5], ['pk', 3400, 0.7, -2.5], ['hs', 6000, 0.7, -2]], comp: { threshold: -10, ratio: 1.7, attack: 0.03, release: 0.12 }, drive: 0.4 } },
};
export { line, powers, riser, rootNear, shift };
