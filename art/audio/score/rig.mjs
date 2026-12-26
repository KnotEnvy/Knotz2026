import { chorus } from '../lib/space.mjs';

export function rig(b, stems) {
  const { base, drive, lead } = stems, T = (n, o) => b.track(n, o);
  T('kit', { stem: drive, gain: -2.5, eq: [['hp', 34, 0.7], ['pk', 78, 1, 1], ['hs', 7500, 0.7, 3]], comp: { threshold: -13, ratio: 2.4, attack: 0.018, release: 0.11, mix: 0.6 }, send: { kit: -9, studio: -24 } });
  T('perc', { stem: base, gain: -5, eq: [['hp', 45, 0.7]], send: { kit: -14, hall: -21 } });
  T('bass', { stem: base, gain: 0.5, duck: {}, eq: [['hp', 36, 0.7], ['pk', 90, 0.8, 3.5], ['pk', 270, 0.9, -1.5], ['pk', 800, 0.8, 1], ['pk', 1700, 0.7, -6], ['lp', 3600, 0.6]], comp: { threshold: -20, ratio: 4, attack: 0.012, release: 0.12, makeup: 3 } });
  T('sub', { stem: base, gain: -4.5, duck: {}, eq: [['lp', 900, 0.6]] });
  const gtr = [['hp', 95, 0.7], ['pk', 210, 0.8, -1.5], ['pk', 3100, 1, -2]];
  for (const n of ['rhyL', 'rhyR']) T(n, { stem: drive, gain: -3, eq: gtr, send: { studio: -20 } });
  T('ldgtr', { stem: lead, gain: -9.5, eq: [['pk', 420, 0.8, -2], ['pk', 2700, 0.9, -2.5], ['lp', 6800, 0.6]], send: { echo: -13, plate: -14 } });
  T('ldsyn', { stem: lead, gain: -9, eq: [['pk', 2800, 0.8, -2.5], ['hs', 7000, 0.7, -2]], send: { echo: -15, plate: -14 } });
  T('horns', { stem: lead, gain: -5.5, send: { hall: -11 } });
  T('trpts', { stem: lead, gain: -5.5, eq: [['pk', 3000, 1, -2]], send: { hall: -10 } });
  T('bones', { stem: lead, gain: -4.5, send: { hall: -12 } });
  T('vlns', { stem: lead, gain: -5, eq: [['pk', 3200, 0.9, -2]], send: { hall: -10 } });
  T('ost', { stem: base, gain: -2.5, eq: [['hp', 170, 0.7], ['pk', 3000, 0.9, -2]], send: { hall: -13 } });
  T('celli', { stem: base, gain: -5, send: { hall: -13 } });
  T('pad', { stem: base, gain: -5, fx: x => chorus(x, { mix: 0.6 }), eq: [['pk', 380, 0.8, -2.5]], send: { plate: -14 } });
  T('arp', { stem: base, gain: -5.5, fx: x => chorus(x, { mix: 0.4, depth: 0.0014 }), eq: [['pk', 3000, 1, -2]], send: { echo: -9, plate: -17 } });
  T('mar', { stem: lead, gain: -10, send: { studio: -14, hall: -15 } });
  T('bells', { stem: lead, gain: -15, send: { plate: -10, echo: -14 } });
  T('choir', { stem: lead, gain: -5, eq: [['pk', 2900, 1, -2]], send: { hall: -8 } });
  T('timp', { stem: drive, gain: -13, send: { hall: -11 } });
  T('fx', { stem: drive, gain: -7, send: { hall: -13 } });
}
export const STEM_CHAIN = {
  base: { comp: { threshold: -15, ratio: 1.8, attack: 0.02, release: 0.16 }, eq: [['hp', 30, 0.7]] },
  drive: { comp: { threshold: -13, ratio: 2, attack: 0.022, release: 0.12 }, eq: [['hp', 30, 0.7], ['pk', 3300, 0.8, -1.5]] },
  lead: { comp: { threshold: -16, ratio: 1.7, attack: 0.02, release: 0.18 }, eq: [['hp', 110, 0.7], ['pk', 3000, 0.7, -1]] },
};
