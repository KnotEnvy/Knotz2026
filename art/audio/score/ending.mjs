import { breathe } from '../lib/band.mjs';
import { CHORUS, MOTIF, RESOLVED } from './motif.mjs';
import { arpNotes, slitA, slitB } from './sector1.mjs';
import { DRIVE, beats, crash, drumTimp, each, from, held, line, riser, rootNear, shift, under, until } from './common.mjs';
import { rig } from './rig.mjs';

const WALK = { k: 'X.....x...x.....', s: '....X.......X...', h: 'x.o.x.o.x.o.x.o.' }, WALK2 = { k: 'X.........x..x..', s: '....X.......X..-', h: 'x.o.x.o.x.o.x.o.' };
function stage(b) { rig(b, { base: 'full', drive: 'full', lead: 'full' }); b.track('keys', { stem: 'full', gain: -1, eq: [['hp', 60, 0.7], ['pk', 260, 0.8, 1], ['pk', 2600, 0.8, -2.5], ['lp', 5600, 0.6]], send: { hall: -8, plate: -15 } }); b.tracks.get('kit').gain = -6; }
const left = (b, bar, list, v = 0.42) => b.play('piano', 'keys', bar, list.flatMap((x, i) => { const p = rootNear(x, 38), fifth = x.includes('/') ? 8 : 7; return [[0, 0, v], [0.04, fifth, v * 0.7], [2, 12, v * 0.75]].map(([q, k, g]) => ({ b: i * 4 + q, d: 3.4 - q * 0.5, full: 1, p: p + k, v: g })); }), { loose: 14 });
const press = (b, bar, notes, v) => b.play('piano', 'keys', bar, breathe(notes, b.r, { v }).map(n => ({ ...n, d: n.d + 1.4 })), { loose: 6 });

function home(b) {
  stage(b); const c = ['Dadd9', 'D/F#', 'A7sus4', 'A']; press(b, 0, line(`${MOTIF} | r:4 C#5:2 A4:2`), 0.62); left(b, 0, c); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 50, attack: 1, release: 1.2, cutoff: 750, motion: 250, v: 0.6 });
  b.play('strings', 'celli', 2, line('A2:8 | A2:4 C#3:4'), { kind: 'celli', attack: 0.5, release: 0.6, vel: 0.7 }); b.play('brass', 'horns', 3, line('E3:4 E4:4'), { kind: 'horns', attack: 0.15, release: 0.3, vel: 0.55 }); riser(b, 'fx', 16, 3.5, 0.25);
}
const SHORE = ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'D/F#', 'A7sus4'];
function shore(b) {
  stage(b); const m = until(line(CHORUS), 24).concat(shift(line('F#5:3 G5:1 F#5:2 D5:2 | E5:8'), 24)); press(b, 0, m, 0.7); left(b, 0, SHORE, 0.5); b.play('strings', 'vlns', 0, m, { attack: 0.1, release: 0.25 }); b.play('brass', 'horns', 4, from(m, 16, -12), { kind: 'horns', attack: 0.06, vel: 0.85 });
  b.play('strings', 'celli', 0, line('G2:4 D3:4 | A2:4 E3:4 | F#2:4 C#3:4 | B2:4 F#3:4 | G2:4 B2:4 | A2:4 C#3:4 | F#3:4 D3:4 | A2:4 D3:4'), { kind: 'celli', attack: 0.12, release: 0.3 }); b.chords('pad', 'pad', 0, SHORE.map(x => [x, 4]), { low: 55, attack: 0.3, release: 0.8, cutoff: 1500, v: 0.7 }); b.track('ep', { stem: 'full', gain: -13, eq: [['lp', 4200, 0.6]], send: { plate: -11, echo: -14 } }); b.play('epiano', 'ep', 0, arpNotes(SHORE, '0.2.1.3.2.4.1.3.', 57, 0.4).map(n => ({ ...n, d: 1 })), { scatter: 0.4, loose: 9 });
  beats(b, 8, i => { b.drums('perc', i, { ...(i % 2 ? slitB : slitA), a: 'x.o.x.o.x.o.x.o.' }); if (i > 3) b.drums('kit', i, i === 7 ? { k: 'X.......x.x.....', s: '....x.....o.xxXX', 3: '........x..x....' } : i % 2 ? WALK2 : WALK); }); b.bass('bass', 0, each(SHORE, i => (i < 4 ? [[0, 3.6, 0, 0.8]] : [[0, 1.4, 0, 0.9], [1.5, 0.45, 0, 0.7], [2, 0.9, 7, 0.75], [3, 0.9, 12, 0.7]]), 33)); under(b, SHORE, 0.7, 33); riser(b, 'fx', 32, 2.4, 0.4);
}
const LONG = ['G', 'D/F#', 'Em', 'F#m', 'G', 'A', 'Bb', 'A7sus4'];
function meridian(b) {
  stage(b); const m = line('D6:4 B5:4 | A5:3 F#5:5 | G5:3 A5:3 B5:2 | A5:8 | B5:3 C#6:3 D6:2 | E6:5 D6:1 C#6:2 | D6:3 C6:3 Bb5:2 | A5:8'); b.lead('ldsyn', 0, m, { open: 3000, sub: 0.5 }); b.play('strings', 'vlns', 0, m, { attack: 0.07 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('brass', 'trpts', 4, from(m, 16), { kind: 'trumpets' }); b.guitarLead('ldgtr', 4, from(m, 16, -12), { pan: 0.12 });
  beats(b, 8, i => { b.drums('kit', i, i === 7 ? { k: 'X...............', s: '........x.xxXxXX', 3: '....x.x.........' } : i % 2 ? WALK2 : WALK); b.drums('perc', i, { ...(i % 2 ? slitB : slitA), P: 'X.......X.......', t: '....x.......x...' }); if (i % 4 === 0) crash(b, i, i ? 'c' : 'C'); }); left(b, 0, LONG, 0.55); b.play('choir', 'choir', 0, line('B4:8 | A4:8 | G4:8 | F#4:8 | G4:8 | A4:8 | Bb4:8 | A4:8'), { vel: 0.85 });
  b.play('strings', 'ost', 0, arpNotes(LONG, '0.1.2.1.0.1.2.3.', 54, 0.6), { kind: 'violas', attack: 0.03, release: 0.1, marcato: 0.3, vib: 0 }); b.play('strings', 'celli', 0, line('G3:4 D3:4 | F#3:4 A3:4 | E3:4 G3:4 | F#3:4 C#3:4 | G2:4 D3:4 | A2:4 E3:4 | A#2:4 F3:4 | A2:4 E3:4'), { kind: 'celli', attack: 0.1 }); b.play('brass', 'bones', 0, line('G3:8 | F#3:8 | E3:8 | C#3:8 | D3:8 | E3:8 | F3:8 | D3:8'), { kind: 'trombones', vel: 0.8 });
  b.bass('bass', 0, each(LONG, DRIVE, 33)); under(b, LONG, 0.85, 33); b.power('rhy', 0, held(LONG, 38, 0.8)); b.chords('pad', 'pad', 0, LONG.map(x => [x, 4]), { low: 55, attack: 0.1, release: 0.6, cutoff: 1600, v: 0.7 }); drumTimp(b, 4, LONG.slice(4), [0, 2, 3], 38, 0.55); riser(b, 'fx', 32, 2.4, 0.5);
}
function landed(b) {
  stage(b); const m = line(RESOLVED), all = shift(m, 0, 0, 1.05); b.lead('ldsyn', 0, all, { open: 3000, sub: 0.6 }); b.play('strings', 'vlns', 0, all, { attack: 0.06, release: 0.4 }); b.play('brass', 'trpts', 0, all, { kind: 'trumpets' }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('choir', 'choir', 0, m, { vel: 1 }); press(b, 0, until(m, 8), 0.8);
  b.drums('kit', 0, { k: 'X.....x...x.....', s: '....X.......X...', C: 'X...............' }); b.drums('kit', 1, { k: 'X.....x...x.x.x.', s: '....X.....x.xXXX', 3: '........x..x....' }); b.drums('kit', 2, { k: 'X...............', C: 'X...............', c: 'X...............' }); b.drums('perc', 2, { P: 'X...............' }); b.play('timp', 'timp', 0, line('B2:8 | G2:4 A2:1 A2:1 A2:1 A2:1 | D2:8'));
  b.play('brass', 'bones', 0, line('B2:8 | G3:4 E3:4 | D3:4 A3:4'), { kind: 'trombones', vel: 0.9 }); b.play('strings', 'celli', 0, line('F#3:8 | G2:4 A2:4 | D3:12'), { kind: 'celli' }); b.play('brass', 'horns', 2, line('F#3:12'), { kind: 'horns', release: 0.4 }); b.bass('bass', 0, line('B1:3^ B1:3 F#2:2 | G1:4^ A1:4^ | D2:12^')); b.sub('sub', 0, line('B1:8 | G1:4 A1:4 | D2:10')); b.power('rhy', 0, [{ b: 0, d: 3.8, p: 47, v: 0.9 }, { b: 4, d: 1.9, p: 43, v: 0.9 }, { b: 6, d: 1.9, p: 45, v: 0.95 }, { b: 8, d: 5.5, p: 38, v: 1 }]);
  b.chords('pad', 'pad', 0, [['Bm', 4], ['G', 2], ['A', 2], ['Dadd9', 7]], { low: 55, attack: 0.05, release: 1.4, cutoff: 1500, v: 0.8 }); press(b, 3, line('A5:1 D6:1 E6:1 A6:1 D6:4'), 0.5); b.play('piano', 'keys', 3, line('D3:8').flatMap(n => [n, { ...n, p: n.p + 7, b: 0.05 }, { ...n, p: n.p + 16, b: 0.1 }]).map(n => ({ ...n, v: 0.4, d: 5 })), { loose: 6 });
}
export default {
  bpm: 100, key: 'D', stems: ['full'], loudness: -16, tail: 4.2, master: [['hs', 3000, 0.6, 4.5]], chain: { full: { eq: [['hp', 32, 0.7], ['pk', 300, 0.7, -2], ['pk', 3400, 0.7, -1.5]], comp: { threshold: -13, ratio: 1.7, attack: 0.03, release: 0.2 } } },
  sections: { home: { bars: 4, play: home }, shore: { bars: 8, play: shore }, meridian: { bars: 8, play: meridian }, landed: { bars: 4, play: landed } }, form: { order: ['home', 'shore', 'meridian', 'landed'] },
};
