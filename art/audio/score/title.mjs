import { line, rootNear, shift } from '../lib/band.mjs';
import { arpNotes, slitA, slitB, riser } from './sector1.mjs';
import { rig, STEM_CHAIN } from './rig.mjs';

function setup(b) {
  rig(b, { base: 'air', drive: 'pulse', lead: 'air' });
  b.track('keys', { stem: 'air', gain: -4, eq: [['hp', 90, 0.7], ['pk', 320, 0.8, -2]], send: { hall: -9, plate: -15 } });
  b.track('ep', { stem: 'air', gain: -14, send: { plate: -11, echo: -14 } });
  b.track('hbass', { stem: 'pulse', gain: -2, eq: [['pk', 85, 0.9, 3], ['pk', 260, 0.9, -1.5], ['pk', 1700, 0.7, -6], ['lp', 3400, 0.6]], comp: { threshold: -20, ratio: 3, attack: 0.012, release: 0.12, makeup: 3 } });
  b.track('hperc', { stem: 'pulse', gain: -7, send: { kit: -12, hall: -20 } });
  b.track('harp', { stem: 'pulse', gain: -6, send: { echo: -10, plate: -15 } });
}
function pulse(b, chords, lift = 0) {
  for (let i = 0; i < chords.length; i++) b.drums('hperc', i, { ...(i % 2 ? slitB : slitA), a: 'x.o.x.o.x.o.x.o.', x: lift ? '....X.......X...' : '............x...', p: i % 2 ? 'x.........x..o..' : 'X.....o...x.....', ...(lift ? { h: 'x.-.x.-.x.-.x.-.' } : {}) });
  b.bass('hbass', 0, chords.flatMap((c, i) => { const p = rootNear(c, 33); return [[0, 1.4, 0], [1.5, 0.45, 0], [2, 0.9, 7], [3, 0.45, 12], [3.5, 0.45, 7]].map(([q, d, k], j) => ({ b: i * 4 + q, d, p: p + k, v: j ? 0.72 : 0.92 })); }));
  b.play('pluck', 'harp', 0, arpNotes(chords, '0.2.1.3.2.4.1.3.', 62, 0.6), { scatter: 0.6, cutoff: 420, open: 2600 });
}
function dawn(b) {
  const c = ['Dadd9', 'G/D', 'Dadd9', 'G/D', 'Bm7', 'Gmaj7', 'Em7', 'A7sus4'];
  b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 54, attack: 0.9, release: 1.1, cutoff: 1100, motion: 600, v: 0.85 });
  b.play('piano', 'keys', 0, line('A4:3 D5:3 E5:2 | A5:8 | r:4 F#5:2 E5:2 | D5:5 E5:1 B4:2 | F#4:3 B4:3 C#5:2 | F#5:5 E5:1 D5:2 | G5:3 F#5:3 D5:2 | E5:8').map(n => ({ ...n, d: n.d + 1.5, v: 0.62 })), { loose: 9 });
  b.play('piano', 'keys', 0, c.flatMap((x, i) => { const p = rootNear(x, 38); return [[0, 0], [0.5, 7], [1, 14], [2, 12], [3, 7]].map(([q, k]) => ({ b: i * 4 + q, d: 3.2 - q * 0.4, p: p + k, v: 0.4 })); }), { loose: 10 });
  b.play('strings', 'celli', 4, line('B2:8 | G2:8 | E3:8 | A2:8'), { kind: 'celli', attack: 0.5, release: 0.5, vel: 0.6 });
  b.play('strings', 'vlns', 4, line('F#5:8 | D5:8 | B5:8 | A5:4 C#6:4'), { attack: 0.6, release: 0.5, vel: 0.42 });
  b.play('bell', 'bells', 0, line('r:8 | r:4 A5:2 D6:2 | r:8 | r:4 B5:2 G5:2'), { vel: 0.6 });
  pulse(b, c);
}
function voyage(b) {
  const c = ['D', 'G', 'A', 'Bm', 'D/F#', 'G', 'C', 'A7sus4'], theme = line('A4:3 D5:3 E5:2 | A5:5 G5:1 F#5:2 | E5:6 F#5:1 E5:1 | D5:3 C#5:3 B4:2 | A4:3 D5:3 E5:2 | A5:5 B5:1 A5:2 | C6:3 B5:3 G5:2 | A5:8');
  b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 54, attack: 0.4, release: 0.8, cutoff: 1300, v: 0.75 });
  b.play('brass', 'horns', 0, shift(theme, 0, -12), { kind: 'horns', attack: 0.08, release: 0.16, vel: 0.8 });
  b.play('strings', 'vlns', 4, shift(theme.filter(n => n.b >= 16), -16), { attack: 0.12, release: 0.25, vel: 0.7 });
  b.play('strings', 'ost', 0, c.flatMap((x, i) => [55, 59].map((low, k) => ({ b: i * 4, d: 3.9, p: rootNear(x, low, false) + (k ? 7 : 0), v: 0.6 }))), { kind: 'violas', attack: 0.3, release: 0.4 });
  b.play('strings', 'celli', 0, line('D3:4 A2:4 | G2:4 B2:4 | A2:4 C#3:4 | B2:4 A2:4 | F#2:4 A2:4 | G2:4 D3:4 | C3:4 E3:4 | A2:8'), { kind: 'celli', attack: 0.16, release: 0.3, vel: 0.8 });
  b.play('epiano', 'ep', 0, arpNotes(c, '0...2...1...3...', 57, 0.6).map(n => ({ ...n, d: 1.2 })), { scatter: 0.3 });
  b.play('timp', 'timp', 7, line('A2:4 A2:1 A2:1 A2:1 A2:1').map((n, i) => ({ ...n, v: 0.4 + i * 0.09 }))); b.tracks.get('timp').stem = 'air';
  pulse(b, c, 1);
}
function horizon(b) {
  const c = ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'Bb', 'C'];
  const top = line('B4:2 D5:2 B5:4 | A5:3 E5:5 | C#5:2 E5:2 C#6:4 | B5:3 F#5:5 | D6:3 B5:3 G5:2 | C#6:3 A5:3 E5:2 | D6:3 C6:3 Bb5:2 | E5:3 G5:3 C6:2');
  b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 55, attack: 0.3, release: 0.8, cutoff: 1700, v: 0.75 });
  b.play('strings', 'vlns', 0, top, { attack: 0.1, release: 0.25, vel: 0.85 }); b.play('flute', 'mar', 0, top, { vel: 0.4, attack: 0.07 });
  b.play('brass', 'horns', 0, line('D4:8 | C#4:8 | A3:4 C#4:4 | D4:8 | G4:4 D4:4 | E4:4 A4:4 | F4:3 D4:3 Bb3:2 | G4:4 E4:4'), { kind: 'horns', attack: 0.09, release: 0.2, vel: 0.75 });
  b.play('strings', 'celli', 0, line('G2:4 D3:4 | A2:4 E3:4 | F#2:4 C#3:4 | B2:4 A2:4 | G2:4 B2:4 | A2:4 C#3:4 | A#2:8 | C3:8'), { kind: 'celli', attack: 0.14, release: 0.3 });
  b.play('piano', 'keys', 0, arpNotes(c, '0.1.2.3.4.3.2.1.', 50, 0.42).map(n => ({ ...n, d: 1.1 })), { loose: 8 });
  b.play('brass', 'trpts', 6, line('D5:3 F5:3 D5:2 | E5:3 G5:3 E5:2'), { kind: 'trumpets', attack: 0.09, vel: 0.6 });
  riser(b, 'fx', 32, 3.2, 0.3); b.tracks.get('fx').stem = 'air';
  pulse(b, c, 1);
}
const make = play => b => { setup(b); play(b); };
export default {
  bpm: 100, key: 'D', stems: ['air', 'pulse'], loudness: -18, tail: 2.6,
  chain: { air: { comp: { threshold: -16, ratio: 1.6, attack: 0.03, release: 0.25 }, eq: [['hp', 32, 0.7], ['pk', 300, 0.7, -3], ['hs', 4500, 0.7, 3.5]] }, pulse: STEM_CHAIN.base },
  sections: { dawn: { bars: 8, play: make(dawn) }, voyage: { bars: 8, play: make(voyage) }, horizon: { bars: 8, play: make(horizon) } },
  form: { order: ['dawn', 'voyage', 'horizon'], loop: 'dawn' },
};
