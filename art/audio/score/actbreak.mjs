import { breathe, line, shift } from '../lib/band.mjs';
import { rig } from './rig.mjs';

function question(b) {
  rig(b, { base: 'full', drive: 'full', lead: 'full' });
  b.track('keys', { stem: 'full', gain: -1.5, eq: [['pk', 260, 0.8, 1], ['pk', 2600, 0.8, -2], ['lp', 5600, 0.6]], send: { hall: -7, plate: -15 } });
  const ask = line('C#5:1.5 F#5:1.5 G#5:1 C#6:4 | E5:1.5 A5:1.5 B5:1 E6:2 D#6:2 | r:4 D#5:1 F#5:1 B5:2 | r:2 D#5:1 F#5:1 B5:4');
  b.play('piano', 'keys', 0, breathe(ask, b.r, { v: 0.72 }).map(n => ({ ...n, d: n.d + 1.6 })), { loose: 7 });
  b.play('piano', 'keys', 0, line('F#2:4 D3:4 | A2:4 B2:4 | B2:8 | B2:8').flatMap(n => [n, { ...n, b: n.b + 0.04, p: n.p + 7 }, { ...n, b: n.b + 0.5, p: n.p + 12 }]).map(n => ({ ...n, v: 0.42, d: n.d * 0.95 })), { loose: 12 });
  b.play('strings', 'cello', 0, line('F#3:3 A3:1 F#3:4 | C#3:3 E3:3 D#3:2 | F#3:5 E3:1 D#3:2 | B2:8'), { kind: 'celli', attack: 0.13, release: 0.4, vel: 0.95 });
  b.chords('pad', 'pad', 0, [['F#m', 2], ['Dmaj7', 2], ['Aadd9', 2], ['Bsus4', 1], ['B', 1], ['B', 4], ['B', 4]], { low: 50, attack: 0.5, release: 1, cutoff: 800, motion: 250, v: 0.7 });
  b.roll('perc', 'P', 14, 16, 0.2, 0.6, 4); b.play('timp', 'timp', 3, shift(line('B2:0.5 B2:0.5 B2:0.5 B2:0.5 B2:0.5 B2:0.5 B2:0.5 B2:0.5'), 2).map((n, i) => ({ ...n, v: 0.25 + i * 0.07 })), { loose: 3 });
}
const play = b => { b.track('cello', { stem: 'full', gain: -2.5, eq: [['pk', 700, 0.8, 1.5]], send: { hall: -8 } }); question(b); };
export default {
  bpm: 75, key: 'F#m', stems: ['full'], loudness: -18, tail: 2.6, chain: { full: { eq: [['hp', 34, 0.7], ['pk', 3400, 0.7, -2]], comp: { threshold: -16, ratio: 1.6, attack: 0.03, release: 0.25 } } },
  sections: { question: { bars: 4, play } }, form: { order: ['question'], loop: 0 },
};
