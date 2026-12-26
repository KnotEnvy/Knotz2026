import { breathe, line, rootNear, shift } from '../lib/band.mjs';
import { arpNotes } from './sector1.mjs';
import { MOTIF } from './motif.mjs';
import { rig } from './rig.mjs';

const CHORDS = ['Gmaj7', 'A', 'F#m7', 'Bm7', 'Gmaj7', 'A7sus4', 'Dadd9', 'Dadd9', 'Em7', 'Bm7', 'Gmaj7', 'A7sus4'];
function drift(b) {
  rig(b, { base: 'full', drive: 'full', lead: 'full' });
  b.track('ep', { stem: 'full', gain: -11, eq: [['lp', 4200, 0.6]], send: { plate: -11, echo: -13 } }); b.track('keys', { stem: 'full', gain: -5, eq: [['pk', 2600, 0.8, -2], ['lp', 5000, 0.6]], send: { hall: -9 } });
  for (let i = 0; i < 12; i++) b.drums('perc', i, { p: i % 2 ? 'x.........o.....' : 'x.....o.........', u: i % 2 ? '....o.....-..o..' : '..o...-.....o...', w: i % 4 === 3 ? '..........o...o.' : '......o.........' });
  b.chords('pad', 'pad', 0, CHORDS.map(c => [c, 4]), { low: 52, attack: 0.7, release: 1, cutoff: 1000, motion: 350, v: 0.8 });
  b.bass('bass', 0, CHORDS.flatMap((c, i) => { const p = rootNear(c, 33); return [[0, 1.9, 0, 0.7], [2.5, 0.45, 7, 0.5], [3, 0.95, 12, 0.55]].map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: p + k, v })); }));
  b.play('epiano', 'ep', 0, arpNotes(CHORDS, '0...2.1...3...1.', 57, 0.5).map(n => ({ ...n, d: 1 })), { scatter: 0.3, loose: 9 });
  b.play('strings', 'celli', 0, line('B2:8 | C#3:8 | A2:8 | B2:4 D3:4 | D3:8 | E3:8 | F#3:8 | F#3:4 D3:4 | G3:8 | F#3:8 | D3:8 | E3:8'), { kind: 'celli', attack: 0.4, release: 0.6, vel: 0.65 });
  const tune = breathe(line(`r:16 | r:16 | r:8 | r:8 | ${MOTIF} | F#5:3 D5:3 B4:2 | D5:8 | E5:8`), b.r, { v: 0.7 }), answer = line('r:8 | E4:3 C#4:3 A3:2 | r:8 | F#4:3 D4:3 B3:2 | B3:8 | D4:4 E4:4');
  b.play('flute', 'mar', 0, tune, { attack: 0.09, release: 0.16 }); b.play('piano', 'keys', 0, tune.map(n => ({ ...n, d: n.d + 1, v: n.v * 0.7 }))); b.play('brass', 'horns', 0, answer, { kind: 'horns', attack: 0.1, release: 0.25, vel: 0.55 });
  b.play('strings', 'vlns', 6, shift(line('F#5:8 | A5:8 | G5:8 | F#5:8 | B5:8 | A5:8'), 0, -12), { attack: 0.5, release: 0.6, vel: 0.5 });
}
export default {
  bpm: 100, key: 'D', stems: ['full'], loudness: -18, tail: 2.6, chain: { full: { eq: [['hp', 34, 0.7], ['pk', 3400, 0.7, -2]], comp: { threshold: -16, ratio: 1.6, attack: 0.03, release: 0.25 } } },
  sections: { drift: { bars: 12, play: drift } }, form: { order: ['drift'], loop: 0 },
};
