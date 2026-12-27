import { CROWN_BENT, CROWN_TRUE } from './motif.mjs';
import { arpNotes } from './sector1.mjs';
import { SECTOR, beats, crash, drumTimp, each, from, held, line, riser, sector, shift, under } from './common.mjs';

const HALF = { P: 'X...............', k: 'x.........o.....', S: '........X.......', 3: '......o.........', 4: '..............x.' }, HALF2 = { P: 'X.........x.....', k: 'x...............', S: '........X.......', 2: '...........o....', 3: '............x...', 4: '.............x.x' };
const WAR = { P: 'X.....X...x.....', k: 'X.....x...x.....', S: '........X.......', 4: '..x..x......x...', 3: '...x......x...x.' }, WAR2 = { P: 'X.....X.........', k: 'X.......x.x.....', S: '........X.....x.', 4: '..x..x..........', 3: '...x.......x....', 2: '............x.x.' };
const BEND = ['C#m', 'A', 'D', 'C#m', 'C#m', 'A', 'C#m/E', 'G#7sus4'], RING = ['C#m', 'E', 'B', 'A', 'C#m', 'E', 'D', 'C#m', 'A', 'F#m', 'D', 'G#7sus4'];
const TOLL = () => [[0, 2.4, 0, 0.95], [2.5, 0.45, 0, 0.6], [3, 0.9, 7, 0.7]];
const glass = (b, bar, list, pattern, v = 0.7) => b.play('bell', 'glass', bar, arpNotes(list, pattern, 73, v).map(n => ({ ...n, d: 2 })), { scatter: 0.7, tau: 1.5, soft: 0.6, loose: 14 });
function tone(b) { b.track('glass', { stem: 'core', gain: -10, eq: [['hp', 500, 0.7], ['lp', 6000, 0.6]], send: { hall: -5, echo: -12 } }); b.tracks.get('choir').gain = -3.5; b.tracks.get('perc').gain = -4.5; b.tracks.get('celli').gain = -3.5; }

function deep(b, bar, text, v = 1) {
  b.track('ping', { stem: 'core', gain: -4, eq: [['hp', 180, 0.7], ['lp', 5000, 0.6]], send: { hall: -3, echo: -8 } });
  b.play('ping', 'ping', bar, line(text), { vel: v, scatter: 0.5, loose: 6 });
}
function gate(b) {
  tone(b);
  b.tracks.get('glass').gain = -5;
  b.drums('perc', 0, { P: 'X...............' });
  b.drums('perc', 3, { P: 'X...............' });
  b.play('choir', 'choir', 0, line('C#3:16 | C#3:16'), { vowel: 'oh', attack: 0.5, vel: 0.8 });
  b.play('strings', 'celli', 0, line('C#2:16 | C#2:16'), { kind: 'celli', attack: 0.6, trem: 0.2 });
  b.sub('sub', 0, line('C#2:16 | C#2:16'));
  deep(b, 0, 'G#4:6 D5:2 | r:8 | G#4:3 D5:5 | G#4:3 D5:3 C#5:2');
  b.play('bell', 'glass', 0, line('r:8 | r:8 | r:3 G#5:1 D6:1 E6:3 | r:2 C#6:1 D#6:1 G#6:1 D6:1 E6:1 G#6:1'), { tau: 1.4, soft: 0.2, scatter: 0.8 });
  b.play('strings', 'vlns', 2, line('A4:8 | G#4:8'), { trem: 0.5, vel: 0.6, attack: 0.3 });
  riser(b, 'fx', 16, 3, 0.4);
}
function oath(b) {
  tone(b);
  b.tracks.get('glass').gain = -6;
  beats(b, 8, i => b.drums('kit', i, i < 4 ? { P: 'X...............', 4: i % 2 ? '..............x.' : '' } : i % 2 ? HALF2 : HALF));
  crash(b, 4, 'c');
  deep(b, 0, 'G#4:3 D5:5 | r:8 | A4:3 D5:5 | r:8', 0.8);
  glass(b, 0, BEND.slice(0, 4), '0.2.1.3.2.4.1.3.', 0.62);
  const m = line(CROWN_BENT);
  b.play('choir', 'choir', 0, shift(m, 0, -12), { vowel: 'ah', vel: 1, attack: 0.07 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns', vel: 0.85 }); b.play('bell', 'glass', 0, m, { tau: 1.1, soft: 0.4, vel: 0.9 }); b.play('strings', 'vlns', 4, from(m, 16), { attack: 0.08, vel: 0.8 });
  b.play('strings', 'celli', 0, line('C#3:8 | C#3:4 E3:4 | D3:8 | C#3:8 | C#3:8 | C#3:4 E3:4 | E3:8 | D#3:4 F#3:4'), { kind: 'celli', attack: 0.12 }); b.play('choir', 'choir', 0, line('G#3:8 | A3:8 | A3:8 | G#3:8 | G#3:8 | A3:8 | G#3:8 | G#3:8'), { vowel: 'oh', vel: 0.55 });
  b.bass('bass', 0, each(BEND, TOLL, 33)); under(b, BEND, 0.8, 33); b.power('rhy', 0, held(BEND, 37, 0.7)); b.play('brass', 'bones', 2, line('D3:8 | C#3:6 r:2 | r:8 | C#3:8 | E3:8 | D#3:4 F#3:4'), { kind: 'trombones', vel: 0.75 }); drumTimp(b, 0, BEND, [0, 3, 3.5], 37, 0.45);
}
function blooms(b) {
  tone(b); const c = ['C#m9', 'C#m9', 'Dmaj7', 'Dmaj7', 'F#m9', 'A6', 'D', 'G#7sus4']; beats(b, 8, i => b.drums('perc', i, { P: i % 2 ? '..........x.....' : 'x...............', w: i % 2 ? '....-.........o.' : '......o.........', 4: i % 4 === 3 ? '........o..x..x.' : '' }));
  b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 49, attack: 0.7, release: 1, cutoff: 850, motion: 300, v: 0.85 }); glass(b, 0, c, '..3...1...4....2', 0.55); b.bass('bass', 0, each(c, i => (i % 2 ? [[2.5, 1.4, 7, 0.5]] : [[0, 3.5, 0, 0.7]]), 33)); under(b, c, 0.6, 33);
  b.play('choir', 'choir', 0, line('G#3:16 | A3:16 | A3:8 | C#4:8 | A3:8 | C#4:8'), { vowel: 'oo', attack: 0.5, vel: 0.8 }); b.play('strings', 'celli', 0, line('r:4 G#2:2 C#3:2 | E3:6 D#3:2 | F#3:8 | r:4 D3:2 F#3:2 | A3:6 G#3:2 | E3:8 | F#3:4 D3:4 | D#3:8'), { kind: 'celli', attack: 0.15, release: 0.35, vel: 1 });
  b.play('strings', 'vlns', 4, line('C#5:8 | E5:8 | D5:4 F#5:4 | G#5:8'), { attack: 0.5, release: 0.5, vel: 0.5 }); b.drums('kit', 6, { k: 'x.......x.......', 4: '......x.......x.' }); b.drums('kit', 7, { k: 'x...x...x.x.x.x.', 4: 'x..x..x.x.x.xxXX', S: '........o...x...' }); riser(b, 'fx', 32, 3, 0.4);
}
function whirl(b) {
  tone(b); const c = ['C#m', 'C#m', 'D', 'D', 'E', 'E', 'D', 'G#']; beats(b, 8, i => { b.drums('kit', i, i % 2 ? WAR2 : WAR); b.drums('perc', i, { p: i % 2 ? 'x..x..x.x..x..x.' : 'x..x..x.x...x.x.' }); }); crash(b, 0); crash(b, 4, 'c');
  b.play('strings', 'ost', 0, arpNotes(c, '0123432101234321', 49, 0.62), { kind: 'violas', attack: 0.012, release: 0.06, marcato: 0.5, vib: 0 }); b.bass('bass', 0, each(c, () => [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.85], [3, 0.9, 12, 0.7]], 33)); under(b, c, 0.85, 33); b.power('rhy', 0, held(c, 37, 0.8));
  const m = line('G#3:3 D4:3 D#4:2 | A4:5 G#4:1 E4:2 | A3:3 D#4:3 E4:2 | A4:5 F#4:1 D4:2 | B3:3 F4:3 F#4:2 | B4:5 A4:1 G#4:2 | A4:3 F#4:3 D4:2 | D#4:3 G#4:5'); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.play('brass', 'bones', 0, shift(m, 0, -12), { kind: 'trombones', vel: 0.85 }); b.play('choir', 'choir', 0, line('C#4:16 | D4:16 | E4:16 | D4:8 | D#4:8'), { vowel: 'oh', vel: 0.8 }); b.play('choir', 'choir', 0, line('G#3:16 | A3:16 | B3:16 | A3:8 | B#3:8'), { vowel: 'oh', vel: 0.7 });
  drumTimp(b, 0, c, [0, 1.5, 3], 37, 0.55); riser(b, 'fx', 32, 2.6, 0.45);
}
function ring(b) {
  tone(b); beats(b, 12, i => { b.drums('kit', i, i % 2 ? WAR2 : WAR); b.drums('kit', i, { b: 'x.......x.......', r: '....x.......x...' }); if (i % 4 === 0) crash(b, i, i ? 'c' : 'C'); }); const m = line(CROWN_TRUE);
  b.play('choir', 'choir', 0, m, { vowel: 'ah', vel: 0.85, attack: 0.06 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('strings', 'vlns', 0, m, { attack: 0.06 }); b.lead('ldsyn', 0, m, { cutoff: 420, open: 2300, sub: 0.6, feel: { bend: 0.4 } }); b.play('brass', 'trpts', 8, from(m, 32, 0, 0.9), { kind: 'trumpets' }); b.guitarLead('ldgtr', 4, from(m, 16, 0), { pan: 0.15, feel: { bend: 0.4 } });
  glass(b, 0, RING, '0...2...1...3...', 0.5); b.play('strings', 'celli', 0, line('C#3:4 G#3:4 | E3:4 G#3:4 | F#3:4 B3:4 | A3:4 E3:4 | C#3:4 G#3:4 | E3:4 B3:4 | D3:4 A3:4 | C#3:4 E3:4 | A3:4 E3:4 | F#3:4 A3:4 | D3:4 F#3:4 | G#3:8'), { kind: 'celli', attack: 0.1 });
  b.bass('bass', 0, each(RING, () => [[0, 1.4, 0, 1], [1.5, 0.9, 0, 0.85], [2.5, 0.45, 12, 0.7], [3, 0.9, 7, 0.8]], 33)); under(b, RING, 0.85, 33); b.power('rhy', 0, held(RING, 37, 0.85)); b.chords('pad', 'pad', 0, RING.map(x => [x, 4]), { low: 52, attack: 0.15, release: 0.5, cutoff: 1200, v: 0.7 });
  b.play('brass', 'bones', 0, line('C#3:8 | E3:8 | F#3:8 | E3:8 | C#3:8 | E3:8 | F#3:8 | G#3:8 | A3:8 | A3:8 | A3:8 | G#3:8'), { kind: 'trombones', vel: 0.75 }); drumTimp(b, 0, RING, [0, 1.5, 3], 37, 0.5); riser(b, 'fx', 48, 2.6, 0.45);
}
export default {
  ...SECTOR, bpm: 120, key: 'C#m', loudness: -14.3,
  sections: { gate: { bars: 4, skip: 2, play: sector(gate) }, oath: { bars: 8, play: sector(oath) }, blooms: { bars: 8, play: sector(blooms) }, whirl: { bars: 8, play: sector(whirl) }, ring: { bars: 12, play: sector(ring) } },
  form: { order: ['gate', 'oath', 'blooms', 'whirl', 'ring'], loop: 1 },
};
