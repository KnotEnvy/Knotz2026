import { BACKWARDS, LIMB, SUNRISE } from './motif.mjs';
import { arpNotes, FILL_L, FILL_S, G1, G2, RIDE1, RIDE2, slitA, slitB } from './sector1.mjs';
import { SECTOR, DRIVE, beats, crash, drumTimp, each, from, held, line, powers, riser, sector, shift, under } from './common.mjs';

const HEART = { k: 'X..x............' }, PULSE = { k: 'X..x....x.......', x: '........-.......' };
const DEBRIS = { k: 'X..x....X.......', S: '........x.......', 4: '......x......x..' }, DEBRIS2 = { k: 'X..x....X...x...', S: '........x.......', 3: '...........x..x.' };
function space(b) {
  b.track('sine', { stem: 'core', gain: -7, eq: [['lp', 2600, 0.6]], send: { hall: -7, echo: -9 } }); b.track('glass', { stem: 'core', gain: -13, eq: [['hp', 500, 0.7], ['lp', 6500, 0.6]], send: { hall: -6, echo: -11 } }); b.track('heart', { stem: 'core', gain: -6, eq: [['lp', 900, 0.6]], send: { hall: -20 } });
}
const lone = (b, bar, notes, v = 1) => { b.lead('sine', bar, shift(notes, 0, 0, v), { cutoff: 300, open: 700, sub: 0.15, pulse: 0.5, feel: { bend: 0.3 } }); b.play('flute', 'sine', bar, notes, { attack: 0.08, release: 0.3, vel: 0.7 * v }); };
const glass = (b, bar, list, pattern, v = 0.6) => b.play('bell', 'glass', bar, arpNotes(list, pattern, 74, v).map(n => ({ ...n, d: 2 })), { scatter: 0.8, tau: 1.3, soft: 0.6, loose: 10 });

function silence(b) {
  space(b); const c = ['Dm9', 'F', 'Dm', 'Dm', 'Bbmaj7', 'F', 'Dm/A', 'A7sus4']; beats(b, 8, i => b.drums('heart', i, HEART)); lone(b, 0, line(BACKWARDS)); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 53, attack: 1.1, release: 1.3, cutoff: 950, motion: 500, v: 0.8 }); b.sub('sub', 0, line('D2:32 | A#1:16 | A1:16')); glass(b, 3, ['Dm9'], '....0.2.4...3...'); glass(b, 7, ['A7sus4'], '....1.3.4...2...');
  const wide = { attack: 0.35, release: 0.6 };
  for (const [name, up] of [['sine', 2.5], ['pad', 2.5], ['left', 3.5], ['right', 3.5], ['arp', 2], ['celli', 2]]) b.tracks.get(name).gain += up;
  b.play('strings', 'left', 4, line('A4:8 | C5:8 | D5:8 | E5:8'), wide);
  b.play('strings', 'right', 4, line('D5:8 | F5:8 | F5:4 A5:4 | G5:8'), wide);
  b.play('strings', 'celli', 4, line('Bb2:8 | F2:8 | A2:8 | A2:8'), { kind: 'celli', attack: 0.3, release: 0.5 });
  b.play('pluck', 'arp', 4, arpNotes(c.slice(4), '0.2.3.1.2.4.3.1.', 62, 0.6), { scatter: 0.95, cutoff: 460, open: 2300 });
}
function aurora(b) {
  space(b); const c = ['Dm', 'C', 'Bb', 'F/A', 'Gm', 'Dm/F', 'Eb', 'A']; beats(b, 8, i => { b.drums('heart', i, PULSE); b.drums('perc', i, { a: i > 3 ? 'o.-.o.-.o.-.o.-.' : '' }); }); const m = line('F5:2 G5:1 A5:5 | G5:2 E5:3 C5:3 | D5:2 E5:1 F5:5 | C5:2 A4:3 F4:3 | D5:2 E5:1 G5:5 | F5:2 D5:3 A4:3 | G5:2 F5:1 Eb5:5 | E5:8');
  lone(b, 0, m); b.play('strings', 'vlns', 0, m, { attack: 0.18, release: 0.35, vel: 0.7 }); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 53, attack: 0.5, release: 0.9, cutoff: 1100, motion: 600, v: 0.8 }); b.play('pluck', 'arp', 0, arpNotes(c, '0...2...3...1...', 62, 0.5).concat(arpNotes(c, '..4...1...2...3.', 62, 0.3)), { scatter: 0.7, cutoff: 420, open: 1900 });
  b.play('strings', 'celli', 0, line('D3:8 | E3:8 | F3:8 | C3:8 | G3:8 | F3:8 | Eb3:8 | C#3:8'), { kind: 'celli', attack: 0.3, release: 0.4, vel: 0.8 }); b.sub('sub', 0, line('D2:8 | C2:8 | A#1:8 | A1:8 | G1:8 | F1:8 | D#2:8 | A1:8')); glass(b, 0, c, '......4.......2.', 0.5); b.bass('bass', 4, each(c.slice(4), () => [[0, 1.4, 0, 0.7], [1.5, 0.45, 0, 0.5], [2.5, 1.4, 7, 0.55]]));
}
function wreckage(b) {
  space(b); const c = ['Dm', 'Dm', 'Bb', 'Bb', 'C', 'C', 'A', 'A']; beats(b, 8, i => { b.drums('kit', i, i % 2 ? DEBRIS2 : DEBRIS); b.drums('perc', i, { P: 'X.......x.......', a: 'x.o.x.o.x.o.x.o.' }); }); crash(b, 0, 'c');
  const m = line('A3:8 | D4:2 E4:1 F4:5 | Bb3:8 | D4:2 F4:1 Bb4:5 | G4:8 | E4:2 G4:1 C5:5 | A4:8 | C#5:2 E5:1 A5:5'); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.play('brass', 'bones', 0, shift(m, 0, -12), { kind: 'trombones', vel: 0.7 }); lone(b, 1, line('r:3 A5:5 | r:8 | r:3 D6:5 | r:8 | r:3 E6:5'), 0.7);
  b.play('strings', 'ost', 0, arpNotes(c, '0.1.2.1.0.1.3.1.', 50, 0.6), { kind: 'violas', attack: 0.012, release: 0.06, marcato: 0.5, vib: 0 }); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 50, attack: 0.3, release: 0.5, cutoff: 900, v: 0.8 }); b.bass('bass', 0, each(c, () => [[0, 1.4, 0, 0.9], [1.5, 0.45, 0, 0.7], [2, 1.4, 0, 0.8], [3.5, 0.45, 7, 0.7]])); under(b, c, 0.8); b.power('rhy', 0, held(c, 41, 0.6)); drumTimp(b, 0, c, [0, 2.5], 38, 0.5);
}
function ascent(b) {
  space(b); const c = ['Bb', 'C', 'Dm', 'F', 'G', 'G', 'A7sus4', 'A']; beats(b, 8, i => { b.drums('kit', i, i === 7 ? FILL_L : i % 2 ? { k: 'X..x....X..x..x.', s: '....x.......x...', h: 'x.o.x.o.x.o.x.o.' } : { k: 'X..x....X..x....', s: '....x.......x...', h: 'x.o.x.o.x.o.x.o.' }); b.drums('perc', i, { ...(i % 2 ? slitB : slitA), a: 'x.o.x.o.x.o.x.o.' }); });
  const m = line('F4:2 G4:1 Bb4:5 | G4:2 A4:1 C5:5 | A4:2 C5:1 D5:5 | C5:2 D5:1 F5:5 | D5:2 E5:1 G5:5 | G5:2 A5:1 B5:5 | D6:8 | C#6:4 A5:2 E5:2'); lone(b, 0, m); b.play('strings', 'vlns', 0, m, { attack: 0.06 }); b.play('brass', 'horns', 2, from(m, 8, -12), { kind: 'horns' }); b.play('brass', 'trpts', 5, from(m, 20, 0, 0.8), { kind: 'trumpets' });
  b.play('strings', 'ost', 0, arpNotes(c, '0121012101210121', 52, 0.6), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 }); b.play('strings', 'celli', 0, line('Bb2:8 | C3:8 | D3:8 | F3:8 | G3:8 | B3:8 | A3:8 | A3:4 C#4:4'), { kind: 'celli', attack: 0.1 }); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 53, attack: 0.1, release: 0.4, cutoff: 1300, v: 0.75 }); b.bass('bass', 0, each(c, DRIVE)); under(b, c); b.power('rhy', 4, powers(c.slice(4), 'a3 a3 a2', 40)); b.play('timp', 'timp', 7, line('A2:1 A2:1 A2:1 A2:1 A2:1 A2:1 A2:1 A2:1').map((n, i) => ({ ...n, v: 0.4 + i * 0.08 }))); riser(b, 'fx', 32, 3.1, 0.55);
}
const TURN = ['D', 'D/F#', 'A', 'A', 'D', 'F#m', 'G', 'A'];
function limb(b) {
  space(b); beats(b, 8, i => { b.drums('kit', i, i === 7 ? FILL_L : i % 2 ? G2 : G1); b.drums('perc', i, { ...(i % 2 ? slitB : slitA), a: 'x.o.x.o.x.o.x.o.' }); }); crash(b, 0); const m = line(LIMB);
  lone(b, 0, m); b.lead('ldsyn', 0, m, { open: 2600, sub: 0.4 }); b.play('strings', 'vlns', 0, m, { attack: 0.06 }); b.play('brass', 'horns', 4, from(m, 16, -12), { kind: 'horns' }); b.play('pluck', 'arp', 0, arpNotes(TURN, '0.2.1.3.2.4.1.3.', 62, 0.55), { scatter: 0.6, cutoff: 420, open: 2700 }); glass(b, 0, TURN, '......4.......3.', 0.45);
  b.play('strings', 'celli', 0, line('D3:4 A3:4 | F#3:4 A3:4 | A2:4 E3:4 | C#3:4 E3:4 | D3:4 F#3:4 | F#3:4 A3:4 | G3:4 B3:4 | A3:4 E3:4'), { kind: 'celli', attack: 0.08 }); b.chords('pad', 'pad', 0, TURN.map(x => [x, 4]), { low: 54, attack: 0.08, release: 0.4, cutoff: 1400, v: 0.7 });
  b.bass('bass', 0, each(TURN, () => [[0, 1.4, 0, 1], [1.5, 0.45, 0, 0.75], [2, 0.9, 12, 0.75], [3, 0.45, 7, 0.75], [3.5, 0.45, 0, 0.8]], 33)); under(b, TURN, 0.8, 33); b.power('rhy', 0, powers(TURN, 'm1 m1 m1 m1 m1 m1 a2', 38)); riser(b, 'fx', 32, 2, 0.45);
}
const DAY = ['D', 'D', 'G', 'D/F#', 'A', 'A7sus4', 'Bm', 'G', 'D', 'D', 'G', 'F#m', 'Bm', 'C', 'G', 'A7sus4'];
function sunrise(b) {
  space(b); beats(b, 16, i => { b.drums('kit', i, i === 15 ? FILL_L : i === 7 ? FILL_S : i % 2 ? RIDE2 : RIDE1); b.drums('perc', i, { ...(i % 2 ? slitB : slitA), P: 'X.......X.......', t: '....x.......x...' }); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); }); const m = line(SUNRISE);
  b.lead('ldsyn', 0, m, { open: 3200, sub: 0.5 }); b.play('strings', 'vlns', 0, m, { attack: 0.06 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('brass', 'trpts', 8, from(m, 32, 0, 0.9), { kind: 'trumpets' }); b.guitarLead('ldgtr', 6, from(m, 24), { pan: 0.12 }); b.play('choir', 'choir', 0, line('F#4:16 | G4:8 | A4:8 | E4:16 | F#4:8 | G4:8 | F#4:16 | G4:8 | A4:8 | B4:8 | G4:8 | B4:8 | A4:8'), { vel: 0.85 });
  b.play('strings', 'ost', 0, arpNotes(DAY, '0121012101210123', 54, 0.6), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.55, vib: 0 }); b.play('pluck', 'arp', 0, arpNotes(DAY, '0.2.1.3.2.4.1.3.', 62, 0.5), { scatter: 0.6, cutoff: 420, open: 2700 }); b.play('brass', 'bones', 0, line('D3:8 | D3:8 | G3:8 | F#3:8 | A3:8 | E3:8 | F#3:8 | G3:8 | D3:8 | D3:8 | G3:8 | F#3:8 | B2:8 | C3:8 | G3:8 | A3:8'), { kind: 'trombones', vel: 0.75 });
  b.bass('bass', 0, each(DAY, DRIVE, 33), { bright: 0.7 }); under(b, DAY, 0.85, 33); b.power('rhy', 0, powers(DAY, 'a3 a3 a2', 38)); b.chords('pad', 'pad', 0, DAY.map(x => [x, 4]), { low: 54, attack: 0.05, release: 0.4, cutoff: 1600, v: 0.65 }); drumTimp(b, 0, DAY, [0, 2.5, 3], 38, 0.5); riser(b, 'fx', 32, 1.8, 0.4); riser(b, 'fx', 64, 2, 0.45);
}
export default {
  ...SECTOR, bpm: 150, key: 'Dm', loudness: -14.4,
  sections: { silence: { bars: 8, skip: 5, play: sector(silence) }, aurora: { bars: 8, play: sector(aurora) }, wreckage: { bars: 8, play: sector(wreckage) }, ascent: { bars: 8, play: sector(ascent) }, limb: { bars: 8, play: sector(limb) }, sunrise: { bars: 16, play: sector(sunrise) } },
  form: { order: ['silence', 'aurora', 'wreckage', 'ascent', 'limb', 'sunrise'], loop: 3 },
};
