import { line, rootNear, shift, voice } from '../lib/band.mjs';
import { swellCymbal } from '../instruments/drums.mjs';
import { THEME_A, THEME_A2, COUNTER_A, CHORUS, SOAR } from './motif.mjs';
import { rig, STEM_CHAIN } from './rig.mjs';

const VERSE = ['D', 'G', 'A', 'Bm', 'D/F#', 'G', 'C', 'Asus4'], VERSE2 = ['D', 'G', 'A', 'Bm', 'D/F#', 'G', 'C', 'D'];
const LIFT = ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D/F#', 'G', 'A', 'F#7/A#', 'Bm', 'G', 'Bb', 'C', 'D'];
const BASS_A = `D2:1^ D2:1 D3:1 D2:1^ A2:1 B2:1 D3:1 F#2:1 | G2:1^ G2:1 D3:1 G2:1^ G2:1 B2:1 A2:1 G2:1
  | A2:1^ A2:1 E3:1 A2:1^ G2:1 E2:1 G2:1 A2:1 | B2:1^ B2:1 F#2:1 B2:1^ A2:1 F#2:1 E2:1 D2:1
  | F#2:1^ F#2:1 A2:1 F#2:1^ D2:1 F#2:1 A2:1 F#2:1 | G2:1^ G2:1 D3:1 G2:1^ B2:1 A2:1 G2:1 B2:1
  | C3:1^ C3:1 G2:1 C3:1^ B2:1 G2:1 E2:1 G2:1 | A2:1^ A2:1 E2:1 A2:1^ G2:1 F#2:1 E2:1 C#2:1`;
const BASS_A2 = BASS_A.replace('A2:1^ A2:1 E2:1 A2:1^ G2:1 F#2:1 E2:1 C#2:1', 'D2:1^ D2:1 A2:1 D3:1^ C3:1 A2:1 F#2:1 F#2:1');
const BASS_B = `G2:3^ G2:3 B2:1 D3:1 | A2:3^ A2:3 E2:1 G2:1 | F#2:3^ F#2:3 A2:1 C#3:1 | B2:3^ B2:2 A2:1 F#2:1 A2:1
  | G2:3^ G2:3 D3:1 B2:1 | A2:3^ A2:3 E3:1 C#3:1 | D3:3^ C#3:3 B2:1 A2:1 | F#2:3^ F#2:2 A2:1 D2:1 F#2:1
  | G2:1^ G2:1 G3:1 G2:1^ G2:1 G3:1 D3:1 B2:1 | A2:1^ A2:1 A3:1 A2:1^ A2:1 G3:1 E3:1 C#3:1 | A#2:1^ A#2:1 F#3:1 A#2:1^ A#2:1 C#3:1 E3:1 C#3:1 | B2:1^ B2:1 B3:1 B2:1^ A2:1 F#3:1 D3:1 A2:1
  | G2:1^ G2:1 G3:1 G2:1^ G2:1 F#3:1 D3:1 G2:1 | A#2:1^ A#2:1 F3:1 A#2:1^ A#2:1 D3:1 F3:1 A#2:1 | C3:1^ C3:1 G3:1 C3:1^ C3:1 E3:1 G3:1 C3:1 | D3:1^ D3:1 A2:1 D3:1^ A2:1 F#2:1 E2:1 D2:1`;
const slitA = { u: 'X..x..X...x.X...', i: '..x..x..x.X..x.x', w: 'X.......X.....x.' }, slitB = { u: 'x.x...X..x..X.x.', i: '...x.x..x..x...x', w: 'X.....x.......X.' };
const G1 = { k: 'X.....x.X.x.....', s: '....X.......X..-', h: 'x.o.x.o.x.o.x...', o: '..............o.', g: '...-...o.-o...-.' };
const G2 = { k: 'X..x....X.x...x.', s: '....X.......X...', h: 'x.o.x.o.x.o.x.o.', g: '.-....-..o-..-o.' };
const FILL_S = { k: 'X.....x.X.......', s: '....X.......X.xx', h: 'x.o.x.o.x.......', 1: '..........x.....', 2: '...........x....' };
const FILL_L = { k: 'X.....x.X...X...', s: 'X.xxX...........', 1: '......xX........', 2: '........XxX.....', 3: '...........xX.x.', 4: '.............x.X' };
const RIDE1 = { k: 'X.....x.X.x...x.', s: '....X.......X...', b: 'X...x...X...x...', r: '..x...x...x...x.', g: '..-....o.-o....-' };
const RIDE2 = { k: 'X..x..x...x.x...', g: '.-.....o.--...o.', s: '....X.......X..x', b: 'X...x...X...x...', r: '..x...x...x...x.' };

const arpNotes = (chords, pattern, low, v = 0.7) => chords.flatMap((c, i) => { const t = voice(c, low, 5); return [...pattern].map((k, s) => (k === '.' ? null : { b: i * 4 + s * 0.25, d: 0.22, p: t[Number(k)], v: v * (s % 4 === 0 ? 1 : 0.78) })).filter(Boolean); });
const powers = (chords, rhythm, low = 38) => chords.flatMap((c, i) => {
  let b = 0; const p = rootNear(c, low, false), tones = /m|7\/A#/.test(c) || !/sus/.test(c) ? [0, 7, 12] : [0, 5, 7, 12];
  return rhythm.split(' ').map(s => { const m = s.startsWith('m'), d = Number(s.replace(/[ma]/, '')) / 2, h = { b: i * 4 + b, d: m ? d * 0.8 : d * 0.94, p, v: m ? 0.72 : 1, m, tones: m ? [0, 7] : tones }; b += d; return h; });
});
const riser = (b, name, at, seconds, g = 0.5) => b.put(name, swellCymbal(seconds, b.r), b.t(at) - seconds, g, 0);

function intro(b) {
  b.drums('perc', 0, { ...slitA, p: 'X.......X..x....' }); b.drums('perc', 1, { ...slitB, p: 'X.......X.......' });
  b.drums('perc', 2, { ...slitA, a: 'x.o.x.o.x.o.x.o.', p: 'X.....X...X.....' }); b.drums('perc', 3, { ...slitB, a: 'x.o.x.o.x.o.x.o.', p: 'X...X...X.X.X.X.' });
  b.drums('kit', 0, { k: 'X...............', C: 'X...............', h: '....o...o...o...' });
  b.drums('kit', 1, { k: 'X...x...x...x...', h: 'x...o...x...o...' });
  b.drums('kit', 2, { k: 'X...x...X...x...', h: 'x.o.x.o.x.o.x.o.', c: 'x...............' });
  b.drums('kit', 3, { k: 'X...X...X...X...', s: 'o.o.o.x.x.x.XxXX', 1: '........x.......', 3: '............x.x.' });
  riser(b, 'fx', 16, 2.2, 0.42);
  b.bass('bass', 0, line('D2:3^ D2:3 D2:2 | D2:3^ D2:3 A2:2 | G2:3^ G2:3 B2:2 | A2:1^ A2:1 A2:1 A2:1 A2:1 A2:1 C#3:1 E3:1'));
  b.sub('sub', 0, line('D2:8 | D2:8 | G2:8 | A2:8'));
  b.play('pluck', 'arp', 0, arpNotes(['D', 'D', 'G', 'A'], '0213021302130213', 62), { scatter: 0.4 });
  b.chords('pad', 'pad', 0, [['Dadd9', 4], ['Dadd9', 4], ['Gmaj7', 4], ['Asus4', 4]], { low: 57, attack: 0.12, cutoff: 2000, v: 0.75 });
  b.power('rhy', 0, [{ b: 0, d: 5.5, p: 38, v: 1 }, { b: 6, d: 1.9, p: 38, v: 0.8 }, { b: 8, d: 3.8, p: 43, v: 0.95 }, ...[12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5].map((q, i) => ({ b: q, d: 0.4, p: 45, v: 0.7 + i * 0.04, m: i < 6 }))]);
  b.play('brass', 'horns', 0, line('A3:3 D4:3 E4:2 | A4:8 | A3:3 D4:3 E4:2 | A4:3 B4:3 C#5:2'), { kind: 'horns' });
  b.play('brass', 'trpts', 2, line('A4:3 D5:3 E5:2 | E5:3 E5:3 E5:2'), { kind: 'trumpets', vel: 0.85 });
  b.play('strings', 'vlns', 2, line('D5:8 | E5:4 C#6:4'), { trem: 0.3 });
}
function verseBed(b, chords, bass, two) {
  for (let i = 0; i < 8; i++) {
    b.drums('kit', i, i === 7 ? FILL_L : i === 3 ? FILL_S : i % 2 ? G2 : G1);
    b.drums('perc', i, { ...(i % 2 ? slitB : slitA), a: 'x.o.x.o.x.o.x.o.', ...(two ? { t: '....x.......x...' } : {}), p: i % 4 === 3 ? 'X.....x...X.x...' : 'X.........x.....' });
  }
  b.drums('kit', 0, { c: 'X...............' }); b.drums('kit', 4, { C: 'x...............' });
  b.bass('bass', 0, line(bass));
  b.sub('sub', 0, chords.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 35), v: 0.75 })));
  b.power('rhy', 0, powers(chords, two ? 'a3 a3 m1 a1' : 'a1 m1 m1 a1 m1 m1 a1 m1'));
  b.play('pluck', 'arp', 0, arpNotes(chords, two ? '0.2.4.3.1.2.4.3.' : '0.2.1.3.0.2.1.3.', 62, 0.62), { scatter: 0.5 });
  b.chords('pad', 'pad', 0, chords.map(c => [c, 4]), { low: 57, attack: 0.08, release: 0.3, cutoff: two ? 2100 : 1600 });
}
function verse(b) {
  verseBed(b, VERSE, BASS_A, false);
  const m = line(THEME_A);
  b.lead('ldsyn', 0, m); b.guitarLead('ldgtr', 0, m, { pan: 0.12 });
  b.play('brass', 'horns', 0, shift(m, 0, -12, 0.8), { kind: 'horns' });
  b.play('strings', 'vlns', 6, line('G5:3 E5:3 D5:2 | D5:4 C#5:4'), { attack: 0.06 });
  b.play('brass', 'trpts', 7, line("r:2 A4:1' A4:1' A4:1' C#5:1' E5:2"), { kind: 'trumpets', vel: 0.9 });
}
function verse2(b) {
  verseBed(b, VERSE2, BASS_A2, true);
  const m = line(THEME_A2), harmony = line(`F#4:3 A4:3 C#5:2 | D5:5 D5:1 D5:2 | C#5:6 D5:1 C#5:1 | B4:3 A4:3 F#4:2
    | F#4:3 A4:3 C#5:2 | D5:5 G5:1 D5:2 | G5:3 G5:3 E5:2 | F#5:7 r:1`);
  b.lead('ldsyn', 0, m); b.guitarLead('ldgtr', 0, shift(m, 0, 0, 1.12), { pan: 0.25 }); b.play('brass', 'trpts', 0, harmony, { kind: 'trumpets', vel: 0.42 });
  b.play('strings', 'vlns', 0, m, { attack: 0.05 });
  const c = line(COUNTER_A); b.play('brass', 'horns', 0, c, { kind: 'horns', vel: 0.5 }); b.play('strings', 'celli', 0, c, { kind: 'celli', attack: 0.06, vel: 0.65 });
  b.play('strings', 'ost', 0, arpNotes(VERSE2, '0010001000100121', 57, 0.55), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 });
  riser(b, 'fx', 32, 1.5, 0.4);
}
function chorus(b) {
  for (let i = 0; i < 16; i++) {
    b.drums('kit', i, i === 15 || i === 7 ? FILL_L : i % 4 === 3 ? { ...RIDE2, r: '', s: '....X.......X.xx' } : { ...(i % 2 ? RIDE2 : RIDE1), ...(i < 8 ? { r: '' } : {}) });
    b.drums('perc', i, { ...(i > 7 ? { a: 'x.o.x.o.x.o.x.o.' } : {}), p: 'X.....x...x.....', ...(i > 11 ? (i % 2 ? slitB : slitA) : {}) });
    if (i % 4 === 0) b.drums('kit', i, i % 8 ? { c: 'x...............' } : { C: 'X...............', c: 'x...............' });
  }
  b.bass('bass', 0, line(BASS_B));
  b.sub('sub', 0, LIFT.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 35), v: 0.8 })));
  b.power('rhy', 0, powers(LIFT, 'a3 a3 a2'));
  b.chords('pad', 'pad', 0, LIFT.map(c => [c, 4]), { low: 52, count: 3, attack: 0.08, release: 0.3, cutoff: 1150, v: 0.7 });
  const m = line(CHORUS); const again = shift(m.filter(n => n.b >= 32), -32); b.lead('ldsyn', 0, m, { open: 3000 }); b.guitarLead('ldgtr', 8, again, { pan: 0.1 });
  b.play('strings', 'vlns', 12, shift(again.filter(n => n.b >= 16), -16, 0, 0.9), { attack: 0.06 });
  b.play('strings', 'celli', 0, line(`G3:4 B3:2 D4:2 | C#4:4 E4:4 | A3:4 C#4:4 | D4:3 C#4:3 B3:2 | B3:4 D4:4 | E4:3 C#4:3 A3:2 | D4:3 C#4:3 B3:2 | A3:8
    | G3:4 B3:2 D4:2 | C#4:4 E4:4 | F#4:3 E4:3 C#4:2 | D4:4 F#4:4 | G4:3 F#4:3 D4:2 | F4:3 D4:3 Bb3:2 | E4:3 G4:3 C4:2 | D4:4 A3:4`), { kind: 'celli', attack: 0.06 });
  b.play('brass', 'horns', 0, line(`D4:8 | E4:3 C#4:5 | A3:4 C#4:4 | D4:4 F#4:4 | G4:8 | E4:4 A4:4 | A4:4 F#4:4 | A3:2 D4:2 E4:2 A4:2
    | D4:4 G4:4 | E4:4 A4:4 | F#4:3 C#5:5 | D5:4 B4:4 | B4:8 | D5:3 Bb4:3 F4:2 | E5:3 C5:3 G4:2 | A3:3 D4:3 E4:2`), { kind: 'horns' });
  b.play('brass', 'trpts', 7, line("A4:2 D5:2 E5:2 A5:2^"), { kind: 'trumpets' });
  b.play('brass', 'trpts', 12, line('B4:2 D5:2 G5:4 | F5:3 F5:3 D5:2 | G5:3 G5:3 C6:2 | F#5:3 A5:3 F#5:2'), { kind: 'trumpets', vel: 0.72 });
  b.play('brass', 'bones', 12, line('G3:8 | Bb3:8 | C4:8 | D4:8'), { kind: 'trombones', vel: 0.8 });
}
function reef(b) {
  const chords = ['Bm', 'Bm', 'Gmaj7', 'G', 'Em7', 'F#m', 'G', 'Asus4'];
  for (let i = 0; i < 8; i++) b.drums('perc', i, { ...(i % 2 ? slitB : slitA), p: i < 4 ? 'X.....x.....x...' : 'X..x..X..x..X.x.', a: i < 4 ? '....o.......o...' : 'x.o.x.o.x.o.x.o.', ...(i > 5 ? { P: 'X.......X.......' } : {}) });
  for (let i = 0; i < 4; i++) b.drums('kit', i, { k: 'X.........x.....', S: '........x.......', h: 'o...o...o...o...', ...(i ? {} : { c: 'x...............' }) });
  for (let i = 4; i < 7; i++) b.drums('kit', i, { k: 'X...X...X...X...', h: 'x.x.x.x.x.x.x.x.', x: '....x.......x...' });
  b.roll('kit', 's', 24, 30, 0.2, 0.8); b.drums('kit', 7, { k: 'X...X...X.X.X.X.', s: '........XxXxXXXX', 3: '............x.x.' }); riser(b, 'fx', 32, 3, 0.45);
  b.bass('bass', 0, line(`B1:6 F#2:2 | A1:6 E2:2 | G1:6 D2:2 | G1:4 A1:2 B1:2 | E2:1^ E2:1 E2:1 E2:1 E2:1 G2:1 F#2:1 E2:1
    | F#2:1^ F#2:1 F#2:1 F#2:1 F#2:1 A2:1 G2:1 F#2:1 | G2:1^ G2:1 G2:1 G2:1 G2:1 B2:1 A2:1 G2:1 | A2:1^ A2:1 A2:1 A2:1 A2:1 A2:1 C#3:1 E3:1`));
  b.sub('sub', 0, chords.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 35), v: 0.7 })));
  b.chords('pad', 'pad', 0, chords.map(c => [c, 4]), { low: 57, attack: 0.3, release: 0.5, cutoff: 1300, motion: 700, v: 0.85 });
  b.play('pluck', 'arp', 0, arpNotes(chords, '0.2.3.1.2.4.3.1.', 62, 0.6), { scatter: 0.6 });
  const call = line('F#4:3 B4:3 C#5:2 | F#5:5 E5:1 D5:2 | D5:3 G5:3 A5:2 | B5:5 A5:1 F#5:2');
  b.play('marimba', 'mar', 0, call); b.play('marimba', 'mar', 0, shift(call, 0, 12, 0.35)); b.play('flute', 'mar', 0, shift(call, 0, 0, 0.55));
  const climb = 'B4:3 E5:3 F#5:2 | C#5:3 F#5:3 A5:2 | D5:3 G5:3 A5:2 | E5:3 A5:3 B5:2';
  b.play('brass', 'horns', 4, shift(line(climb), 0, -12), { kind: 'horns' }); b.play('strings', 'vlns', 4, line(climb), { attack: 0.05 });
  b.play('brass', 'trpts', 6, line('D5:3 G5:3 A5:2 | E5:3 A5:3 C#5:2'), { kind: 'trumpets', vel: 0.9 }); b.lead('ldsyn', 6, line('D5:3 G5:3 A5:2 | E5:3 A5:3 B5:2'));
  b.power('rhy', 4, powers(chords.slice(4), 'm1 m1 m1 m1 m1 m1 m1 m1', 40)); b.power('rhy', 7, [{ b: 0, d: 2.8, p: 45, v: 0.9, tones: [0, 5, 7, 12] }, { b: 3, d: 0.9, p: 45, v: 1 }]);
  b.play('strings', 'ost', 4, arpNotes(chords.slice(4), '0010001000100121', 57, 0.8), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 });
}
const SKY = ['D', 'D/F#', 'G', 'D/F#', 'Em7', 'A7sus4', 'Bm', 'A', 'D', 'D/F#', 'G', 'A', 'Bb', 'C', 'D', 'D7'];
const HALF = { k: 'X.........x.....', s: '........X.......', b: 'x...x...x...x...', g: '......-....-..o.', p: 'X.........x..x..' }, HALF2 = { k: 'X.....x...x.....', s: '........X.....-.', b: 'x...x...x...x...', g: '...-......o..-..', p: 'X.....x...x.....' };
function soar(b) {
  for (let i = 0; i < 16; i++) {
    const { p, ...kit } = i % 2 ? HALF2 : HALF, late = i > 7; b.drums('kit', i, i === 15 ? FILL_L : i === 7 ? FILL_S : { ...kit, ...(late ? { 3: i % 2 ? '......x.......x.' : '..............x.', 4: i % 2 ? '.......x.......X' : '...............x' } : {}) });
    b.drums('perc', i, { p, ...(i % 2 ? slitB : slitA) }); if (i % 8 === 0) b.drums('kit', i, { C: 'X...............' }); else if (i % 4 === 0) b.drums('kit', i, { c: 'x...............' });
  }
  const m = line(SOAR), root = c => rootNear(c, 35);
  b.lead('ldsyn', 0, m, { open: 2600, vibrato: 0.008 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns', attack: 0.07 }); b.play('strings', 'vlns', 8, shift(m.filter(n => n.b >= 32), -32, 0, 0.9), { attack: 0.12, release: 0.3 });
  b.guitarLead('ldgtr', 12, shift(m.filter(n => n.b >= 48), -48), { pan: 0.12 }); b.play('brass', 'trpts', 14, shift(m.filter(n => n.b >= 56), -56, 0, 0.85), { kind: 'trumpets', attack: 0.06 });
  b.play('strings', 'celli', 0, line(`F#3:4 A3:4 | D4:4 A3:4 | B3:4 D4:4 | A3:6 F#3:2 | G3:4 B3:4 | D4:4 E4:4 | D4:4 B3:4 | C#4:4 E4:4
    | F#3:4 A3:4 | D4:4 F#4:4 | G4:4 D4:4 | E4:4 C#4:4 | D4:4 F4:4 | E4:4 G4:4 | F#4:3 E4:3 D4:2 | A3:8`), { kind: 'celli', attack: 0.1, release: 0.25 });
  b.bass('bass', 0, SKY.flatMap((c, i) => [[0, 1.4, 0, 1], [1.5, 0.45, 0, 0.7], [2, 0.95, 7, 0.8], [3, 0.45, 12, 0.72], [3.5, 0.45, i % 2 ? 7 : 0, 0.76]].map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: root(c) + k, v }))));
  b.sub('sub', 0, SKY.map((c, i) => ({ b: i * 4, d: 3.8, p: root(c), v: 0.85 }))); b.chords('pad', 'pad', 0, SKY.map(c => [c, 4]), { low: 54, attack: 0.15, release: 0.4, cutoff: 1500, v: 0.9 });
  b.power('rhy', 0, SKY.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 38, false), v: i > 7 ? 0.95 : 0.75 }))); b.play('brass', 'bones', 8, line('D3:8 | F#3:8 | G3:8 | A3:8 | Bb3:8 | C4:8 | D4:8 | D3:8'), { kind: 'trombones', vel: 0.85, attack: 0.05 });
  b.play('pluck', 'arp', 0, arpNotes(SKY, '0...2...1...3...', 57, 0.6), { scatter: 0.6 }); riser(b, 'fx', 32, 2.4, 0.4); riser(b, 'fx', 64, 2, 0.4);
}
const make = play => b => { rig(b, { base: 'core', drive: 'fire', lead: 'core', edge: 'fire' }); play(b); };
export default {
  bpm: 150, key: 'D', stems: ['core', 'fire'], chain: STEM_CHAIN, loudness: -14, master: [['pk', 3800, 0.6, 2], ['hs', 6200, 0.7, 6.5]],
  sections: { intro: { bars: 4, play: make(intro) }, verse: { bars: 8, play: make(verse) }, verse2: { bars: 8, play: make(verse2) }, chorus: { bars: 16, play: make(chorus) }, reef: { bars: 8, play: make(reef) }, soar: { bars: 16, play: make(soar) } },
  form: { order: ['intro', 'verse', 'verse2', 'chorus', 'reef', 'verse2', 'soar', 'chorus'], loop: 1 },
};
export { arpNotes, powers, riser, slitA, slitB, FILL_L, FILL_S, G1, G2, RIDE1, RIDE2 };
