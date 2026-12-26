import { punchUp } from '../lib/dsp.mjs';
import { chorus } from '../lib/space.mjs';

const lean = ([l, r], side) => { for (let i = 0; i < l.length; i++) { const m = (l[i] + r[i]) * 0.5; l[i] = l[i] * 0.3 + m * (side > 0 ? 1.05 : 0.3); r[i] = r[i] * 0.3 + m * (side > 0 ? 0.3 : 1.05); } return [l, r]; };
export function rig(b, stems) {
  const { base, drive, lead, edge = lead } = stems, T = (n, o) => b.track(n, o);
  T('kit', { stem: drive, gain: -3.4, fx: x => punchUp(x, { amount: 0.75 }), eq: [['hp', 34, 0.7], ['pk', 66, 1, 1.5], ['pk', 190, 0.8, 1.5], ['pk', 2400, 0.7, 1.5]], comp: { threshold: -12, ratio: 3, attack: 0.022, release: 0.09, mix: 0.45 }, send: { kit: -8, studio: -20 } });
  T('perc', { stem: base, gain: -6.5, fx: x => punchUp(x, { amount: 0.55 }), eq: [['hp', 45, 0.7]], send: { kit: -14, hall: -21 } });
  T('bass', { stem: base, gain: 0.5, warm: 1.9, duck: {}, eq: [['hp', 36, 0.7], ['pk', 85, 0.8, 2], ['pk', 190, 0.8, 3], ['pk', 800, 0.8, 1], ['pk', 1700, 0.7, -6], ['lp', 3600, 0.6]], comp: { threshold: -20, ratio: 4, attack: 0.012, release: 0.12, makeup: 3 } });
  T('sub', { stem: base, gain: -4.5, duck: {}, eq: [['lp', 900, 0.6]] });
  const gtr = [['hp', 95, 0.7], ['pk', 210, 0.8, 1], ['pk', 3400, 0.7, -4], ['lp', 5200, 0.6]];
  for (const n of ['rhyL', 'rhyR']) T(n, { stem: drive, gain: -3, eq: gtr, send: { studio: -20 } });
  T('ldgtr', { stem: edge, gain: -9, eq: [['pk', 420, 0.8, 0.5], ['pk', 3600, 0.7, -5], ['lp', 5000, 0.6]], send: { echo: -13, plate: -14 } });
  T('ldsyn', { stem: lead, gain: -7.5, warm: 1.4, eq: [['pk', 700, 0.7, 1.5], ['pk', 3900, 0.7, -5], ['lp', 6200, 0.6]], send: { echo: -15, plate: -14 } });
  T('mutes', { stem: lead, gain: -3, eq: [['hp', 420, 0.7], ['pk', 1500, 1.3, 7], ['pk', 2700, 1.4, 2], ['lp', 4300, 0.7]], send: { hall: -10, echo: -17 } });
  T('metal', { stem: base, gain: -2.5, fx: x => punchUp(x, { amount: 0.4 }), eq: [['hp', 60, 0.7], ['lp', 7000, 0.6]], send: { kit: -13, hall: -12 } });
  T('left', { stem: lead, warm: 1.3, gain: -3.5, fx: x => lean(x, 1), send: { hall: -12 } });
  T('right', { stem: lead, warm: 1.3, gain: -3.5, fx: x => lean(x, -1), send: { hall: -12 } });
  T('horns', { stem: lead, gain: -5.5, send: { hall: -11 } });
  T('trpts', { stem: edge, gain: -6, eq: [['pk', 3400, 0.7, -4], ['lp', 6500, 0.6]], send: { hall: -10 } });
  T('bones', { stem: edge, warm: 1.4, gain: -4.5, send: { hall: -12 } });
  T('vlns', { stem: lead, gain: -5, eq: [['pk', 3600, 0.7, -3.5]], send: { hall: -10 } });
  T('ost', { stem: base, gain: -2.5, eq: [['hp', 170, 0.7], ['pk', 3000, 0.9, -2]], send: { hall: -13 } });
  T('celli', { stem: base, gain: -5, send: { hall: -13 } });
  T('pad', { stem: base, gain: -5, fx: x => chorus(x, { mix: 0.6 }), eq: [['pk', 300, 0.7, 0.5], ['lp', 4200, 0.6]], send: { plate: -14 } });
  T('arp', { stem: base, gain: -3.5, fx: x => chorus(x, { mix: 0.4, depth: 0.0014 }), eq: [['pk', 3400, 0.6, -4], ['lp', 4200, 0.6]], send: { echo: -10, plate: -17 } });
  T('mar', { stem: lead, gain: -10, send: { studio: -14, hall: -15 } });
  T('bells', { stem: lead, gain: -15, send: { plate: -10, echo: -14 } });
  T('choir', { stem: lead, gain: -5, eq: [['pk', 2900, 1, -2]], send: { hall: -8 } });
  T('timp', { stem: drive, gain: -13, send: { hall: -11 } });
  T('fx', { stem: drive, gain: -7, send: { hall: -13 } });
}
export const STEM_CHAIN = {
  core: { comp: { threshold: -14, ratio: 1.8, attack: 0.025, release: 0.17 }, eq: [['hp', 30, 0.7], ['pk', 190, 0.7, 1.5], ['pk', 4200, 0.7, -2]] },
  fire: { comp: { threshold: -12, ratio: 1.8, attack: 0.028, release: 0.13 }, eq: [['hp', 30, 0.7], ['pk', 180, 0.7, 1], ['pk', 4200, 0.6, -3.5]] },
};
