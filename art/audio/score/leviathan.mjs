import { LEVIATHAN_DEEP, LEVIATHAN_RISE } from './motif.mjs';
import { arpNotes } from './sector1.mjs';
import { BOSS, DRIVE, beats, boss, crash, drumTimp, each, from, line, powers, riser, shift, stab, under } from './common.mjs';

const TREAD = { k: 'X.......X.x.....', S: '....X.......X...', 4: 'x.....x...x.....' }, TREAD2 = { k: 'X.....x.X.......', S: '....X.......X...', 4: 'x.........x...xx', 3: '......x.........' };
const WALL = { k: 'X.x.X.x.X.x.X.x.', S: '....X.......X...', C: 'X...............', 4: '..x...x...x...x.' }, WALL2 = { k: 'X.x.X.x.X.xxX.x.', S: '....X.......X..x', C: 'X...............', 3: '..x...x...x...xx' };
const DOUBLE = { k: 'XxX.X.xxX.x.X.x.', s: '....X.......X...', b: 'x.x.x.x.x.x.x.x.' }, DOUBLE2 = { k: 'X.xxX.x.XxX.X.xx', s: '....X..x....X.xx', b: 'x.x.x.x.x.x.x.x.' };
const FILL = { k: 'X...X...X.X.X.X.', s: '....x.xXx.xXXXXX', 2: 'x.xx............', 4: '........x...x...' };
const deep = (b, bar = 0) => { const m = line(LEVIATHAN_DEEP); b.play('brass', 'tubas', bar, shift(m, 0, -12), { kind: 'trombones', attack: 0.08, release: 0.2 }); b.play('brass', 'bones', bar, m, { kind: 'trombones', attack: 0.07 }); b.play('strings', 'celli', bar, m, { kind: 'celli', attack: 0.1 }); b.play('choir', 'choir', bar, m, { vowel: 'oh', attack: 0.15 }); };
const HULL = ['Em', 'Em', 'Em', 'D', 'G', 'G', 'Em', 'C', 'Bm', 'D', 'B', 'B'];
const size = b => { b.track('tubas', { stem: 'full', gain: -2.5, warm: 1.6, group: 'lead', eq: [['pk', 180, 0.8, 2], ['lp', 2400, 0.6]], send: { hall: -13 } }); b.tracks.get('celli').gain = -3; b.tracks.get('perc').gain = -5; };
const pump = (b, bar, list) => b.play('strings', 'ost', bar, arpNotes(list, '0.1.0.1.0.1.2.1.', 52, 0.7), { kind: 'violas', attack: 0.012, release: 0.06, marcato: 0.65, vib: 0 });

function enter(b) {
  size(b); b.drums('kit', 0, { k: 'X...............', C: 'X...............', 4: 'X.......X.....x.' }); b.drums('kit', 1, { k: 'X.......X...X.X.', s: '........x.xxXXXX', 4: 'X...X...X.......' }); b.drums('perc', 0, { P: 'X.......X.......' }); b.drums('perc', 1, { P: 'X...X...X...X...', D: 'X.......X.......' });
  b.play('brass', 'tubas', 0, line('E2:8 | E2:4 B1:4'), { kind: 'trombones', attack: 0.06 }); b.play('brass', 'bones', 0, line('B2:3 E3:3 F#3:2 | B3:8'), { kind: 'trombones' }); b.play('brass', 'horns', 0, line('B3:3 E4:3 F#4:2 | B4:8'), { kind: 'horns' }); b.power('rhy', 0, [{ b: 0, d: 3.8, p: 40, v: 1 }, { b: 4, d: 1.9, p: 40, v: 1 }, { b: 6, d: 1.9, p: 47, v: 1 }]);
  b.bass('bass', 0, line('E2:8^ | E2:4 B1:4')); b.sub('sub', 0, line('E2:8 | E2:4 B1:4')); b.play('timp', 'timp', 0, line('E2:4^ E2:3 E2:1 | B1:1 B1:1 E2:1 E2:1 B1:1 B1:1 B1:1 B1:1')); riser(b, 'fx', 8, 1.8, 0.45);
}
function hull(b) {
  size(b); beats(b, 12, i => { b.drums('kit', i, i === 11 ? FILL : i % 2 ? TREAD2 : TREAD); b.drums('perc', i, { P: 'X.......X.......', D: i % 2 ? '....x.......x...' : '....x...........' }); if (i % 4 === 0) crash(b, i, i ? 'c' : 'C'); });
  deep(b); b.bass('bass', 0, each(HULL, () => [[0, 0.95, 0, 1], [1, 0.45, 0, 0.7], [1.5, 0.45, 0, 0.75], [2, 0.95, 0, 0.95], [3, 0.45, 12, 0.8], [3.5, 0.45, 7, 0.75]], 28), { bright: 0.7 }); under(b, HULL, 0.9, 28); b.power('rhy', 0, powers(HULL, 'a2 m1 m1 a2 m1 m1', 40)); pump(b, 0, HULL); drumTimp(b, 0, HULL, [0, 2, 3.5], 38, 0.6);
  const watch = line('G5:6 F#5:2 | E5:8 | G5:6 A5:2 | F#5:4 D5:4 | B5:6 A5:2 | G5:4 D5:4 | G5:6 B5:2 | C6:4 G5:4 | F#5:8 | A5:6 F#5:2 | D#5:8 | F#5:4 B5:4'); b.play('strings', 'vlns', 0, watch, { attack: 0.07 }); b.play('brass', 'horns', 4, from(watch, 16, -12), { kind: 'horns', vel: 0.85 }); riser(b, 'fx', 48, 1.9, 0.4);
}
function broadside(b) {
  size(b); const c = ['Em', 'F', 'Em', 'F', 'Am', 'C', 'B', 'B']; beats(b, 8, i => { b.drums('kit', i, i === 7 ? { ...FILL, C: 'X...............' } : i % 2 ? WALL2 : WALL); b.drums('perc', i, { P: 'X...X...X...X...', D: 'X.......X.......' }); });
  b.bass('bass', 0, each(c, i => DRIVE(i), 28), { bright: 0.8 }); under(b, c, 0.9, 28); b.power('rhy', 0, c.flatMap((x, i) => shift(powers([x], i % 2 ? 'a1 m1 m1 m1 a1 m1 m1 m1' : 'a2 m1 m1 m1 m1 m1 m1', 40), i * 4))); drumTimp(b, 0, c, [0, 1, 2, 3], 38, 0.65); pump(b, 0, c);
  stab(b, 0, "E3:2^ r:6 | F3:2^ r:6 | E3:2^ r:6 | F3:2^ r:6 | A3:2^ r:6 | G3:2^ r:6 | F#3:2^ r:6 | D#3:3^ D#3:3^ F#3:2^", 'trombones', 1); stab(b, 0, "B4:2^ r:6 | C5:2^ r:6 | G5:2^ r:6 | F5:2^ r:6 | E5:2^ r:6 | G5:2^ r:6 | F#5:2^ r:6 | F#5:3^ F#5:3^ A5:2^", 'trumpets', 1);
  const m = line('r:2 E4:2 G4:2 B4:2 | C5:6 A4:2 | r:2 G4:2 B4:2 E5:2 | F5:6 C5:2 | r:2 E5:2 C5:2 A4:2 | G4:4 C5:4 | D#5:4 F#5:4 | B4:8'); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.lead('ldsyn', 0, shift(m, 0, 0, 1.05), { cutoff: 500, open: 2500, sub: 0.7 }); b.play('brass', 'tubas', 0, line('E2:8 | F2:8 | E2:8 | F2:8 | A2:8 | C2:8 | B1:8 | B1:8'), { kind: 'trombones' });
  b.play('choir', 'choir', 0, line('B4:8 | C5:8 | B4:8 | C5:8 | E5:8 | E5:8 | F#5:8 | D#5:8'), { vowel: 'oh' }); riser(b, 'fx', 32, 1.8, 0.45);
}
function core(b) {
  size(b); beats(b, 12, i => { b.drums('kit', i, i === 11 ? FILL : i % 2 ? DOUBLE2 : DOUBLE); b.drums('perc', i, { P: 'X...X...X...X...', p: i % 2 ? 'x..x..x.x..x..x.' : 'x.x.x..xx.x.x..x' }); if (i % 4 === 0) crash(b, i, i ? 'c' : 'C'); });
  deep(b); b.bass('bass', 0, each(HULL, DRIVE, 28), { bright: 0.8 }); under(b, HULL, 0.9, 28); b.power('rhy', 0, powers(HULL, 'a1 m1 m1 a1 m1 m1 a1 m1', 40)); drumTimp(b, 0, HULL, [0, 1.5, 2, 3, 3.5], 38, 0.65);
  const m = line(LEVIATHAN_RISE); b.lead('ldsyn', 0, m, { open: 3000, sub: 0.6 }); b.play('brass', 'trpts', 0, m, { kind: 'trumpets' }); b.play('strings', 'vlns', 0, m, { attack: 0.05 }); b.guitarLead('ldgtr', 6, from(m, 24), { pan: 0.12 }); b.play('brass', 'horns', 0, line('G4:8 | G4:8 | B4:8 | A4:8 | B4:8 | B4:8 | G4:8 | E4:8 | D4:8 | F#4:8 | F#4:8 | D#4:8'), { kind: 'horns', vel: 0.8 }); riser(b, 'fx', 48, 1.9, 0.45);
}
export default {
  ...BOSS, bpm: 125, key: 'Em',
  sections: { enter: { bars: 2, play: boss(enter) }, hull: { bars: 12, play: boss(hull) }, broadside: { bars: 8, play: boss(broadside) }, core: { bars: 12, play: boss(core) } },
  form: { order: ['enter', 'hull'], loop: 1 }, phases: { 1: ['hull'], 2: ['broadside', 'hull'], 3: ['core', 'broadside'] },
};
