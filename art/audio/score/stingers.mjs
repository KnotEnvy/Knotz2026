import { line } from '../lib/band.mjs';
import { riser } from './sector1.mjs';
import { rig } from './rig.mjs';

const one = play => b => { rig(b, { base: 'full', drive: 'full', lead: 'full' }); play(b); };
function warning(b) {
  b.roll('perc', 'P', 0, 8, 0.4, 1, 1); b.play('timp', 'timp', 0, [0, 0.5, 2, 2.5, 4, 4.5, 6, 6.5, 7, 7.5].map((q, i) => ({ b: q, d: 0.5, p: 38, v: (i % 2 ? 0.4 : 0.6) + q * 0.05 })), { loose: 4 });
  b.play('strings', 'celli', 0, line('D2:15'), { kind: 'celli', trem: 0.4, vel: 0.7, attack: 0.4 }); b.sub('sub', 0, line('D2:15'));
}
function clear(b) {
  b.drums('kit', 0, { k: 'X..X..X.....X...', C: 'X...........X...', c: '......X.....X...', s: '...X..X..XxXX...', 1: '.........x......', 3: '...........x....' });
  b.play('brass', 'trpts', 0, line("A4:0.75 D5:0.75 E5:0.75 A5:1.75 Bb5:1 C6:1 D6:7"), { kind: 'trumpets' }); b.play('brass', 'trpts', 0, line("r:4 F5:1 G5:1 A5:7"), { kind: 'trumpets', vel: 0.85 });
  b.play('brass', 'horns', 0, line("A3:0.75 D4:0.75 E4:0.75 A4:1.75 D4:1 E4:1 F#4:7"), { kind: 'horns' }); b.play('brass', 'bones', 0, line('D3:2.25 D3:1.75 Bb2:1 C3:1 D3:7'), { kind: 'trombones' });
  b.lead('ldsyn', 0, line("A4:0.75 D5:0.75 E5:0.75 A5:1.75 Bb5:1 C6:1 D6:7")); b.play('strings', 'vlns', 0, line('D5:4 F5:1 G5:1 A5:7'), { attack: 0.03 });
  b.play('timp', 'timp', 0, line('D2:2 D2:2 Bb1:1 C2:1 D2:4')); b.bass('bass', 0, line('D2:4^ A#1:1^ C2:1^ D2:7^')); b.sub('sub', 0, line('D2:4 A#1:1 C2:1 D2:6'));
  b.power('rhy', 0, [{ b: 0, d: 1.9, p: 38, v: 1 }, { b: 2, d: 0.45, p: 46, v: 1 }, { b: 2.5, d: 0.45, p: 48, v: 1 }, { b: 3, d: 3.6, p: 38, v: 1 }]);
  b.play('bell', 'bells', 0, line('r:6 D6:0.5 F#6:0.5 A6:0.5 D7:3'), { vel: 0.7 }); b.chords('pad', 'pad', 0, [['D', 2], ['Bb', 0.5], ['C', 0.5], ['Dadd9', 3.5]], { low: 57, attack: 0.03, release: 0.8, v: 0.8 });
}
const CALL = 'A4:0.75 D5:0.75 E5:0.75 A5:1.75 Bb5:1 C6:1 D6:7', LOW = 'A3:0.75 D4:0.75 E4:0.75 A4:1.75 Bb4:1 C5:1 D5:7';
const floor = b => { b.play('timp', 'timp', 0, line('D2:2 D2:2 Bb1:1 C2:1 D2:4')); b.sub('sub', 0, line('D2:4 A#1:1 C2:1 D2:6')); };
function forged(b) {
  floor(b); b.drums('kit', 0, { k: 'X..X..X.....X...', 4: 'X.....X.....X...' }); b.drums('metal', 0, { D: 'X.....X.....X...', A: '...x..x.x.x.X...' }); b.drums('metal', 1, { A: '........X.......' });
  b.play('brass', 'horns', 0, line(LOW), { kind: 'horns' }); b.play('brass', 'bones', 0, line(LOW).map(n => ({ ...n, p: n.p - 12 })), { kind: 'trombones' }); b.play('strings', 'celli', 0, line('D3:4 Bb2:1 C3:1 D3:7'), { kind: 'celli', trem: 0.4, attack: 0.03 });
  b.play('brass', 'trpts', 1, line('r:2 F#5:5'), { kind: 'trumpets', vel: 0.7 }); b.bass('bass', 0, line('D2:4^ A#1:1^ C2:1^ D2:7^')); b.power('rhy', 0, [{ b: 0, d: 1.9, p: 38, v: 1 }, { b: 2, d: 0.45, p: 46, v: 1 }, { b: 2.5, d: 0.45, p: 48, v: 1 }, { b: 3, d: 3.6, p: 38, v: 1 }]);
}
function crowned(b) {
  floor(b); b.drums('perc', 0, { P: 'X...........X...' }); b.play('bell', 'bells', 0, line(CALL), { vel: 1 }); b.play('strings', 'vlns', 0, line(CALL), { attack: 0.03 }); b.play('brass', 'horns', 0, line(LOW), { kind: 'horns' });
  b.play('choir', 'choir', 0, line('D4:4 F4:1 G4:1 A4:7'), { vowel: 'ah', vel: 1 }); b.play('choir', 'choir', 0, line('A4:4 Bb4:1 C5:1 F#5:7'), { vowel: 'ah', vel: 0.9 }); b.play('strings', 'celli', 0, line('D3:4 Bb2:1 C3:1 D3:7'), { kind: 'celli', attack: 0.03 });
}
function mustered(b) {
  b.sub('sub', 0, line('A#1:4 G1:1 A1:1 D2:6')); b.play('timp', 'timp', 0, line('Bb1:2 Bb1:2 G1:1 A1:1 D2:4')); b.drums('perc', 0, { P: 'X.....X.X...X...' }); b.roll('kit', 'g', 4, 6, 0.3, 0.8, 8);
  const low = line('A2:0.75 D3:0.75 E3:0.75 A3:1.75 Bb3:1 C4:1 D4:7'); b.play('brass', 'bones', 0, low, { kind: 'trombones', attack: 0.03 }); b.play('brass', 'horns', 0, line(LOW), { kind: 'horns' }); b.play('strings', 'celli', 0, line('Bb2:4 G2:1 A2:1 D3:7'), { kind: 'celli', trem: 0.4, attack: 0.03 });
  b.play('choir', 'choir', 0, line('D3:4 D3:1 E3:1 A3:7'), { vowel: 'oh', vel: 1 }); b.play('choir', 'choir', 0, line('F3:4 G3:1 A3:1 D4:7'), { vowel: 'oh', vel: 0.9 }); b.chords('pad', 'pad', 0, [['Bbmaj7', 2], ['Gm', 0.5], ['Am', 0.5], ['Dsus2', 3.5]], { low: 45, attack: 0.03, release: 0.8, v: 0.8 });
}
function aloft(b) {
  b.sub('sub', 0, line('G1:4 D#2:1 F2:1 G1:6')); b.drums('kit', 0, { C: 'X...........X...', r: 'x.x.x.x.x.x.x...' }); b.play('strings', 'vlns', 0, line(CALL), { attack: 0.03 }); b.play('bell', 'bells', 0, line('r:6 B5:0.5 D6:0.5 G6:0.5 B6:3'), { vel: 0.8 });
  b.play('pluck', 'arp', 0, line('G4:0.5 D5:0.5 A5:0.5 D5:0.5 Bb4:0.5 D5:0.5 A5:0.5 D5:0.5 Eb5:0.5 G5:0.5 F5:0.5 A5:0.5 G5:0.5 B5:0.5 D6:0.5 B5:0.5 G5:0.5 B5:0.5 D6:0.5 G6:0.5')); b.play('choir', 'choir', 0, line('D5:4 G5:1 A5:1 B5:7'), { vowel: 'ah', vel: 0.9 });
  b.play('brass', 'horns', 0, line('Bb3:4 Eb4:1 F4:1 G4:7'), { kind: 'horns', attack: 0.05 }); b.play('strings', 'celli', 0, line('G2:4 Eb3:1 F3:1 G2:7'), { kind: 'celli', attack: 0.03 }); b.chords('pad', 'pad', 0, [['Gm9', 2], ['Ebmaj7', 0.5], ['F', 0.5], ['Gadd9', 3.5]], { low: 55, attack: 0.03, release: 0.8, v: 1 });
}
function victory(b) {
  for (let i = 0; i < 4; i++) b.drums('kit', i, i < 3 ? { k: 'X.....x.X.x.....', s: '....X.......X..x', r: 'x...x...x...x...', ...(i ? {} : { C: 'X...............', c: 'X...............' }) } : { k: 'X.......X.......', s: 'X..xX.xXXxXxXXXX', 3: '....x.x.........' });
  b.drums('kit', 4, { k: 'X...............', C: 'X...............', c: 'X...............', P: 'X...............' });
  const m = line('B4:2 D5:2 B5:4 | C#6:3 A5:3 E5:2 | D6:3 C6:3 Bb5:2 | C6:3 D6:3 E6:2 | D6:8');
  b.lead('ldsyn', 0, m); b.play('strings', 'vlns', 0, m, { attack: 0.05 }); b.play('brass', 'trpts', 0, line('G4:4 D5:4 | E5:3 E5:3 C#5:2 | F5:3 F5:3 D5:2 | G5:3 G5:3 C6:2 | A5:8'), { kind: 'trumpets' }); b.play('brass', 'trpts', 4, line('F#5:8'), { kind: 'trumpets' });
  b.play('brass', 'horns', 0, line('D4:8 | E4:4 A4:4 | D4:4 F4:4 | A3:3 D4:3 E4:2 | A4:8'), { kind: 'horns' }); b.play('brass', 'bones', 0, line('G3:8 | A3:8 | Bb3:8 | C4:8 | D3:8'), { kind: 'trombones', vel: 0.85 });
  b.bass('bass', 0, line('G2:3^ G2:3 D3:2 | A2:3^ A2:3 E3:2 | A#2:3^ A#2:3 F3:2 | C3:3^ C3:3 E3:2 | D2:8^')); b.sub('sub', 0, line('G2:8 | A2:8 | A#1:8 | C2:8 | D2:8'));
  b.power('rhy', 0, [43, 45, 46, 48].flatMap((p, i) => [0, 1.5, 3].map(q => ({ b: i * 4 + q, d: q === 3 ? 0.95 : 1.4, p, v: 1 })))); b.power('rhy', 4, [{ b: 0, d: 3.8, p: 38, v: 1 }]);
  b.play('timp', 'timp', 3, line('C2:1 C2:1 C2:1 C2:1 G2:1 G2:1 C2:1 C2:1 | D2:4')); b.chords('pad', 'pad', 0, [['G', 4], ['A', 4], ['Bb', 4], ['C', 4], ['Dadd9', 4]], { low: 57, attack: 0.05, release: 1, v: 0.8 }); riser(b, 'fx', 16, 2.4, 0.4);
}
function dawn(b) {
  b.sub('sub', 0, line('A#1:8 | C2:8 | D2:8')); b.play('strings', 'celli', 0, line('Bb2:8 | C3:8 | D3:8'), { kind: 'celli', attack: 0.5, release: 0.6, trem: 0.15 });
  b.play('strings', 'vlns', 0, line('D5:8 | E5:8 | F#5:8'), { attack: 0.5, release: 0.6, vel: 0.65 }); b.play('strings', 'vlns', 0, line('F4:4 Bb4:4 | G4:4 C5:4 | A4:8'), { attack: 0.4, release: 0.6, vel: 0.6 });
  b.play('brass', 'horns', 0, line('r:2 F3:3 Bb3:3 | C4:3 D4:3 E4:2 | F#4:8'), { kind: 'horns', attack: 0.09, release: 0.3, vel: 0.75 }); b.play('brass', 'trpts', 1, line('r:4 D5:2 E5:2 | A5:7'), { kind: 'trumpets', attack: 0.06, vel: 0.65 });
  b.play('brass', 'bones', 1, line('r:4 C3:4 | D3:8'), { kind: 'trombones', attack: 0.1, vel: 0.6 }); b.play('timp', 'timp', 1, line('r:4 C2:1 C2:1 C2:1 C2:1 | D2:5').map((n, i) => ({ ...n, v: 0.3 + i * 0.1 }))); b.drums('perc', 2, { P: 'X...............' });
  b.play('bell', 'bells', 2, line('D6:0.5 F#6:0.5 A6:0.5 D7:5'), { vel: 0.6 }); b.chords('pad', 'pad', 0, [['Bbmaj9', 4], ['Cadd9', 4], ['Dadd9', 4]], { low: 57, attack: 0.5, release: 1, v: 0.9 });
}
function gameover(b) {
  b.play('timp', 'timp', 0, line('D2:8').map(n => ({ ...n, v: 0.7 }))); b.drums('perc', 0, { P: 'X...............' });
  b.play('brass', 'horns', 0, line('A3:3 D4:3 E4:2 | F4:6 E4:2 | D4:3 C4:3 A3:2 | A3:7'), { kind: 'horns', attack: 0.09, release: 0.2, vel: 0.8 });
  b.play('strings', 'celli', 0, line('D3:8 | Bb2:8 | G2:8 | D2:7'), { kind: 'celli', attack: 0.2, release: 0.5 }); b.play('strings', 'vlns', 0, line('A4:8 | D5:8 | Bb4:8 | A4:7'), { attack: 0.35, release: 0.5, vel: 0.6 }); b.play('strings', 'vlns', 0, line('F4:8 | F4:8 | D4:8 | E4:7'), { attack: 0.35, release: 0.5, vel: 0.55 });
  b.play('piano', 'mar', 2, line('r:4 D5:2 E5:2 | A5:6').map(n => ({ ...n, d: n.d + 2, v: 0.5 }))); b.chords('pad', 'pad', 0, [['Dm9', 4], ['Bbmaj7', 4], ['Gm9', 4], ['Dsus2', 3.6]], { low: 53, attack: 0.4, release: 1, cutoff: 900, v: 0.8 });
}
function phase(b) {
  b.drums('kit', 0, { k: 'X...............', C: 'X...............', 4: 'X.xX............' }); b.drums('perc', 0, { P: 'X...............' });
  b.play('brass', 'bones', 0, line('D2:3^'), { kind: 'trombones', attack: 0.015, stab: 0.5 }); b.play('brass', 'trpts', 0, line('Eb5:1.5^ A5:1.5^'), { kind: 'trumpets', attack: 0.015, stab: 0.4 }); b.play('timp', 'timp', 0, line('D2:2^'));
}
const chain = (...eq) => ({ full: { eq: [['hp', 34, 0.7], ...eq], comp: { threshold: -11, ratio: 1.8, attack: 0.02, release: 0.15 } } });
const BRIGHT = chain(['pk', 3200, 0.8, -1]), TIGHT = chain(['pk', 80, 0.6, -7], ['hs', 1100, 0.6, 4]), DUSK = chain(['pk', 300, 0.7, -2.5], ['hs', 2600, 0.6, 5]);
const single = (bpm, bars, play, loudness, tail = 2.4, chain = BRIGHT) => ({ bpm, stems: ['full'], chain, loudness, tail, sections: { all: { bars, play: one(play) } }, form: { order: ['all'] } });
export default {
  warning: single(150, 2, warning, -15.5, 0.6, TIGHT),
  clear: single(150, 2, clear, -14.5, 2.6),
  clear2: single(150, 2, forged, -14.5, 1.9),
  clear3: single(150, 2, crowned, -14.5, 1.9),
  clear4: single(150, 2, mustered, -14.5, 1.9),
  clear5: single(150, 2, aloft, -14.5, 1.9),
  victory: single(150, 5, victory, -14.5, 3),
  dawn: single(100, 3, dawn, -16, 3, DUSK),
  gameover: single(80, 4, gameover, -18, 2.6, DUSK),
  phase: single(160, 1, phase, -19, 1.2, TIGHT),
};
