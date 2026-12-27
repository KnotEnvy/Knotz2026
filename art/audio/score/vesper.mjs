import { line, rootNear, shift } from '../lib/band.mjs';
import { DOOM, VILLAIN } from './motif.mjs';
import { arpNotes, powers, riser, FILL_L } from './sector1.mjs';
import { rig } from './rig.mjs';

const R1 = 'D2:1^ D2:1 D3:1 D2:1^ Eb2:1 D2:1 D3:1 C2:1', R2 = 'D2:1^ D2:1 F2:1 D2:1^ Ab2:1 G2:1 F2:1 Eb2:1';
const HEAVY = { k: 'X.xX..x.X.xX..x.', s: '....X.......X...', h: 'x...x...x...x...' }, HEAVY2 = { k: 'X.xX..x...x.x.x.', s: '....X.......X..x', h: 'x...x...x...x...' };
const TRIBE = { p: 'X..x..x.X..x.x..', P: 'X.......X.......', w: '..x.x..x..x.x..x', u: 'x..x..x...x..x..' }, TRIBE2 = { p: 'X..x..x.X.x.x.x.', P: 'X.....X...X.....', w: '..x.x..x..x.x..x', i: '......x..x....xx' };
const BLITZ = { k: 'X.x.X.x.X.x.X.x.', s: '....X.......X...', b: 'x...x...x...x...', r: '..x...x...x...x.' }, BLITZ2 = { k: 'XxX.X.xxX.x.XxX.', s: '....X..x....X..x', b: 'x...x...x...x...', r: '..x...x...x...x.' };
const DROP = { k: 'X.x.x.x.X.x.x.x.', s: 'X...X...x.x.xxXX', 1: '..xx............', 2: '......xx........', 3: '..........xx....', 4: '........x.......' };
const toGuitar = (notes, up = 0) => notes.map(n => ({ b: n.b, d: n.d * 0.86, p: n.p + up, v: n.v, m: n.v < 1, tones: n.v < 1 ? [0, 7] : [0, 7, 12] }));
const riff = (b, bar, text, up = 0) => { const n = shift(line(text), 0, up); b.bass('bass', bar, n); b.power('rhy', bar, toGuitar(n)); };
const stab = (b, bar, text, kind = 'trombones', o = {}) => b.play('brass', kind === 'trumpets' ? 'trpts' : kind === 'horns' ? 'horns' : 'bones', bar, line(text), { kind, attack: 0.02, stab: 0.35, ...o });

function enter(b) {
  b.drums('kit', 0, { k: 'X.....X.....X...', C: 'X...............', c: 'X.....x.....x...', 4: 'X.....X.....X...' });
  b.drums('kit', 1, { k: 'X...X...X.X.X.X.', s: '....x.x.x.xxXXXX', 1: '........x.......', 3: 'x.xx............', 4: 'X...........x.x.' });
  b.drums('perc', 0, { P: 'X.....X.....X...', p: 'X.....X.....X...' }); b.drums('perc', 1, { P: 'X...X...X...X...', p: 'x.xxx.xxx.xxxxxx' });
  b.play('timp', 'timp', 0, line('D2:3^ D2:3^ D2:2^ | D2:1 D2:1 D2:1 D2:1 A1:1 A1:1 D2:1 D2:1'));
  b.power('rhy', 0, [{ b: 0, d: 1.4, p: 38, v: 1 }, { b: 1.5, d: 1.4, p: 38, v: 1 }, { b: 3, d: 0.9, p: 36, v: 1 }, { b: 4, d: 3.9, p: 38, v: 1 }]);
  b.bass('bass', 0, line('D2:3^ D2:3^ C2:2^ | D2:8^')); b.sub('sub', 0, line('D2:6 C2:2 | D2:8'));
  const head = line('A3:3 D4:3 E4:2 | A4:7 r:1'); b.play('brass', 'bones', 0, shift(head, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, head, { kind: 'horns' }); b.play('brass', 'trpts', 0, shift(head, 0, 12, 0.85), { kind: 'trumpets' });
  b.play('strings', 'vlns', 0, line('D5:8 | F5:4 A5:4'), { trem: 0.5 }); riser(b, 'fx', 8, 1.4, 0.45);
}
function hunt(b) {
  const p2 = ['Dm', 'Dm/F', 'A', 'Bb', 'Dm', 'Gm', 'Eb', 'A7'];
  for (let i = 0; i < 16; i++) {
    b.drums('kit', i, i === 15 || i === 7 ? DROP : i % 2 ? HEAVY2 : HEAVY); if (i % 4 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' });
    b.drums('perc', i, { p: 'X.....x...x.....', t: '....x.......x...' });
  }
  for (const bar of [0, 2, 12]) { riff(b, bar, R1); riff(b, bar + 1, R2); }
  p2.forEach((c, i) => { const root = rootNear(c, 36); const n = line(`D2:1^ D2:1 D3:1 D2:1^ D2:1 ${i % 2 ? 'A2:1 F2:1 E2:1' : 'D3:1 D2:1 C2:1'}`).map((q, k) => ({ ...q, p: k > 4 && i % 2 === 0 ? root + [12, 0, 7][k - 5] : k > 4 ? root + [7, 12, 7][k - 5] : q.p - 38 + root })); b.bass('bass', 4 + i, n); b.power('rhy', 4 + i, toGuitar(n.slice(0, 5)).concat([{ b: 2.5, d: 1.4, p: root, v: 1 }])); });
  b.power('rhy', 14, powers(['Bb', 'A'], 'a3 a3 a2')); b.bass('bass', 14, line('Bb1:3^ Bb1:3 D2:2 | A1:3^ A1:3 C#2:2'));
  stab(b, 0, "D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:2 | D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:1' Eb3:1'"); stab(b, 0, "A4:1'^ r:2 A4:1'^ Bb4:2^ r:2 | r:8 | A4:1'^ r:2 A4:1'^ Bb4:2^ r:2", 'trumpets');
  const v = line(VILLAIN); b.play('brass', 'horns', 4, shift(v, 0, -12), { kind: 'horns' }); b.play('brass', 'bones', 4, shift(v, 0, -12, 0.8), { kind: 'trombones' });
  b.lead('ldsyn', 4, shift(v, 0, 0, 1.1), { cutoff: 1100, open: 2900, pulse: 0.3, sub: 0.6 });
  b.track('ldsyn').gain += 2.5; b.play('brass', 'trpts', 10, line('r:8 | A4:6^ E4:2'), { kind: 'trumpets', vel: 0.85 });
  b.play('strings', 'vlns', 8, line('F5:4 A5:4 | D6:3 C6:3 Bb5:2 | Bb5:3 G5:3 Eb5:2 | C#6:6 A5:2'), { attack: 0.05 });
  b.play('strings', 'ost', 4, arpNotes(p2, '0101210101012101', 57, 0.75), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 });
  stab(b, 12, "A4:1'^ r:2 A4:1'^ Bb4:2^ r:2 | r:4 D5:1'^ C5:1' Bb4:2 | D5:3^ D5:3 F5:2 | E5:3^ E5:3 C#5:2", 'trumpets'); stab(b, 12, "D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:2 | Bb3:3^ Bb3:3 D4:2 | A3:3^ A3:3 C#4:2");
  b.chords('pad', 'pad', 0, ['Dm', 'Dm', 'Dm', 'Dm', ...p2, 'Dm', 'Dm', 'Bb', 'A'].map(c => [c, 4]), { low: 53, attack: 0.05, cutoff: 1100, v: 0.6 });
  riser(b, 'fx', 64, 1.4, 0.4);
}
function siege(b) {
  const a = ['Dm', 'C', 'F', 'Dm', 'A', 'A7/C#', 'Bb', 'A7'], z = ['F', 'F/A', 'C', 'Dm', 'F', 'C', 'Eb', 'A7'];
  for (let i = 0; i < 16; i++) {
    b.drums('perc', i, i % 2 ? TRIBE2 : TRIBE);
    if (i < 8) b.drums('kit', i, i === 7 ? FILL_L : { k: 'X.....x...x.....', S: '........X.......', h: '..x...x...x...x.' }); else b.drums('kit', i, i === 15 ? DROP : i % 2 ? HEAVY2 : HEAVY);
    if (i % 4 === 0) b.drums('kit', i, { [i === 8 || !i ? 'C' : 'c']: 'X...............' });
  }
  const low = c => rootNear(c, 34);
  b.bass('bass', 0, a.flatMap((c, i) => [0, 0.75, 1.5, 2, 2.75, 3.5].map((q, k) => ({ b: i * 4 + q, d: 0.45, p: low(c) + (k === 5 ? 7 : k === 2 ? 12 : 0), v: k % 3 ? 0.8 : 1 }))));
  b.bass('bass', 8, z.flatMap((c, i) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ b: i * 4 + k / 2, d: 0.44, p: low(c) + [0, 0, 12, 0, 7, 0, 12, 7][k], v: k % 3 ? 0.8 : 1 }))));
  b.sub('sub', 0, [...a, ...z].map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 34), v: 0.8 })));
  b.power('rhy', 0, a.map((c, i) => ({ b: i * 4, d: 3.7, p: rootNear(c, 38, false), v: 0.9 }))); b.power('rhy', 8, powers(z, 'a1 m1 m1 a1 m1 m1 a1 m1'));
  b.play('strings', 'ost', 0, arpNotes(a, '0121012101210123', 50, 0.7), { kind: 'violas', attack: 0.01, release: 0.05, marcato: 0.65, vib: 0 });
  b.play('choir', 'choir', 0, line('A4:8 | G4:8 | C5:8 | A4:8 | C#5:8 | E5:8 | F5:8 | E5:4 C#5:4'), { vowel: 'oh' }); b.play('choir', 'choir', 0, line('F4:8 | E4:8 | F4:8 | F4:8 | E4:8 | G4:8 | D4:8 | E4:8'), { vowel: 'oh' });
  const v = shift(line(DOOM), 0, -12); b.play('brass', 'bones', 0, v, { kind: 'trombones', attack: 0.04 }); b.play('brass', 'horns', 0, v, { kind: 'horns' }); b.play('strings', 'celli', 0, v, { kind: 'celli', attack: 0.06 });
  const hero = line('C5:3 F5:3 G5:2 | C6:5 Bb5:1 A5:2 | G5:8 | A5:3 F5:3 D5:2 | C5:3 F5:3 G5:2 | C6:5 D6:1 C6:2 | Bb5:3 G5:3 Eb5:2 | E5:4 C#6:4');
  b.lead('ldsyn', 8, hero, { open: 2400, sub: 0.6 }); b.guitarLead('ldgtr', 12, shift(hero.filter(n => n.b >= 16), -16), { pan: 0.1 }); b.play('brass', 'horns', 8, shift(hero, 0, -12), { kind: 'horns' });
  stab(b, 8, "F3:1'^ r:2 F3:1'^ r:4 | C3:1'^ r:2 C3:1'^ r:4 | D3:1'^ r:2 D3:1'^ r:4 | Bb2:1'^ r:2 Bb2:1'^ D3:1' F3:1' r:2 | F3:1'^ r:2 F3:1'^ r:4 | C3:1'^ r:2 C3:1'^ r:4 | Eb3:3^ Eb3:3 G3:2 | A3:3^ A3:3 C#4:2");
  riser(b, 'fx', 32, 2, 0.4); riser(b, 'fx', 64, 1.4, 0.4);
}
function fury(b) {
  const a = ['Em', 'Em/G', 'B', 'C', 'Em', 'Am', 'F', 'B7'], z = ['Em', 'D', 'G', 'Em', 'B', 'B7/D#', 'C', 'B7'];
  for (let i = 0; i < 16; i++) {
    b.drums('kit', i, i === 15 || i === 7 ? DROP : i > 7 ? (i % 2 ? HEAVY2 : HEAVY) : { ...(i % 2 ? BLITZ2 : BLITZ), r: '', b: '', m: 'x...x...x...x...' }); b.drums('perc', i, i > 7 ? TRIBE : { p: 'X.....x.X...x...' });
    if (i % 4 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' });
  }
  const root = c => rootNear(c, 36), run = (list, bar, rhythm) => { b.bass('bass', bar, list.flatMap((c, i) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ b: i * 4 + k / 2, d: 0.44, p: root(c) + [0, 0, 12, 0, c === 'Em' ? 1 : 0, 0, 12, 7][k], v: k % 3 ? 0.84 : 1 })))); b.power('rhy', bar, powers(list, rhythm, 40)); };
  run(a, 0, 'm1 m1 m1 m1 m1 m1 a2'); run(z, 8, 'a3 a3 a2'); b.sub('sub', 0, [...a, ...z].map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 35), v: 0.8 })));
  const v = shift(line(VILLAIN), 0, 2); b.play('brass', 'bones', 0, shift(v, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 4, shift(v.filter(n => n.b >= 16), -16, -12), { kind: 'horns' });
  stab(b, 0, "r:8 | r:8 | r:8 | E5:1'^ r:2 E5:1'^ C5:2^ r:2 | r:8 | r:8 | A4:3^ A4:3 C5:2 | B4:3^ B4:3 D#5:2", 'trumpets', { vel: 0.85 });
  const song = shift(line(DOOM), 0, 2); b.lead('ldsyn', 8, song, { open: 2600, sub: 0.7 }); b.play('brass', 'horns', 8, shift(song, 0, -12), { kind: 'horns' }); b.guitarLead('ldgtr', 12, shift(song.filter(n => n.b >= 16), -16), { pan: 0.1 });
  b.play('choir', 'choir', 8, line('G4:8 | A4:8 | D5:8 | B4:8 | D#5:8 | B4:8 | E5:8 | D#5:8'), { vowel: 'oh' }); b.play('timp', 'timp', 8, z.flatMap((c, i) => [0, 1.5, 3].map(q => ({ b: i * 4 + q, d: 1, p: rootNear(c, 38), v: q ? 0.7 : 0.95 }))));
  riser(b, 'fx', 32, 1.4, 0.35); riser(b, 'fx', 64, 1.8, 0.45);
}
function stalk(b) {
  const c = ['Dm', 'Dm', 'Dm', 'Dm/F', 'Gm', 'Gm', 'Eb', 'A7'];
  for (let i = 0; i < 8; i++) b.drums('perc', i, i % 2 ? TRIBE2 : TRIBE); for (let i = 0; i < 6; i++) b.drums('kit', i, { k: 'X.......x.......', S: i % 2 ? '........X.......' : '................', g: '...-..-...o..-..' });
  b.drums('kit', 0, { C: 'X...............' }); b.drums('kit', 6, HEAVY); b.drums('kit', 7, DROP);
  for (const bar of [0, 2]) { b.bass('bass', bar, line(R1)); b.bass('bass', bar + 1, line(R2)); } b.bass('bass', 4, c.slice(4).flatMap((x, i) => [0, 0.75, 1.5, 2, 2.75, 3.5].map((q, k) => ({ b: i * 4 + q, d: 0.5, p: rootNear(x, 34) + (k === 5 ? 7 : 0), v: k % 3 ? 0.8 : 1 }))));
  b.sub('sub', 0, c.map((x, i) => ({ b: i * 4, d: 3.8, p: rootNear(x, 34), v: 0.9 }))); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 50, attack: 0.3, release: 0.4, cutoff: 900, motion: 400, v: 0.9 });
  b.play('choir', 'choir', 0, line('D4:8 | F4:8 | D4:8 | F4:8 | Bb4:8 | G4:8 | G4:8 | E4:4 G4:4'), { vowel: 'oh' }); b.play('strings', 'vlns', 0, line('A4:16 | A4:16 | D5:16 | Eb5:8 | E5:8'), { trem: 0.6, vel: 0.8 });
  b.play('brass', 'horns', 2, line('A3:3 D4:3 E4:2 | A4:5 G4:1 F4:2'), { kind: 'horns' }); b.play('brass', 'bones', 4, line('D3:3 G3:3 A3:2 | D4:5 C4:1 Bb3:2 | Bb3:3 G3:3 Eb3:2 | A3:3^ A3:3 C#4:2'), { kind: 'trombones' }); b.play('brass', 'trpts', 6, line('G4:3 Bb4:3 Eb5:2 | C#5:3^ C#5:3 E5:2'), { kind: 'trumpets', vel: 0.9 });
  b.power('rhy', 6, powers(['Eb', 'A7'], 'a3 a3 a2')); riser(b, 'fx', 32, 2, 0.4);
}
function last(b) {
  const c = ['F#m', 'D', 'A', 'C#7', 'F#m', 'A', 'G', 'C#7'], wide = { k: 'X.....X...x.....', S: '........X.......', b: 'x.......x.......', 4: '..............xX' }, wide2 = { k: 'X.....X..xx.....', S: '........X.....x.', b: 'x.......x.......', 3: '............x.x.' };
  for (let i = 0; i < 8; i++) { b.drums('kit', i, i === 7 ? DROP : i % 2 ? wide2 : wide); b.drums('perc', i, { P: 'X.....X.....X...', p: i % 2 ? '..x..x..X.x.x.x.' : '..x..x..X..x..x.' }); if (i % 2 === 0) b.drums('kit', i, { [i % 4 ? 'c' : 'C']: 'X...............' }); }
  b.bass('bass', 0, c.flatMap((x, i) => [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.9], [3, 0.45, 12, 0.8], [3.5, 0.45, 7, 0.8]].map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: rootNear(x, 34) + k, v })))); b.sub('sub', 0, c.map((x, i) => ({ b: i * 4, d: 3.8, p: rootNear(x, 34), v: 0.9 })));
  b.power('rhy', 0, c.map((x, i) => ({ b: i * 4, d: 3.8, p: rootNear(x, 38, false), v: 0.95 }))); b.play('timp', 'timp', 0, c.flatMap((x, i) => [0, 1.5, 3, 3.5].map(q => ({ b: i * 4 + q, d: 1, p: rootNear(x, 38), v: q ? 0.7 : 1 }))));
  const call = line('C#5:3 F#5:3 G#5:2 | A5:6 F#5:2 | E5:3 A5:3 B5:2 | C#6:4 G#5:4 | C#5:3 F#5:3 G#5:2 | A5:3 B5:3 C#6:2 | D6:5 B5:3 | C#6:8');
  b.play('brass', 'trpts', 0, call, { kind: 'trumpets' }); b.play('brass', 'horns', 0, shift(call, 0, -12), { kind: 'horns' }); b.lead('ldsyn', 4, shift(call.filter(n => n.b >= 16), -16), { open: 2600, sub: 0.7 });
  b.play('brass', 'bones', 0, line('F#3:8 | D3:8 | A3:8 | C#3:4 F3:4 | F#3:8 | A3:8 | G3:8 | C#4:8'), { kind: 'trombones' }); b.play('choir', 'choir', 0, line('F#4:8 | F#4:8 | A4:8 | G#4:8 | A4:8 | C#5:8 | B4:8 | G#4:8'), {}); b.play('choir', 'choir', 4, line('F#5:8 | E5:8 | D5:8 | F5:8'), { vowel: 'oh', vel: 0.8 });
  riser(b, 'fx', 32, 1.4, 0.4);
}
const make = play => b => { rig(b, { base: 'full', drive: 'full', lead: 'full' }); play(b); };
export default {
  bpm: 160, key: 'Dm', stems: ['full'], loudness: -14.5, master: [['pk', 1700, 0.6, 1.5], ['hs', 4200, 0.6, 7]], tail: 1.5,
  chain: { full: { eq: [['hp', 34, 0.7], ['pk', 75, 0.8, -1.5], ['pk', 210, 0.7, 2.5], ['pk', 480, 0.8, 1], ['pk', 3400, 0.7, -2.5], ['hs', 6000, 0.7, -2.5]], comp: { threshold: -10, ratio: 1.7, attack: 0.03, release: 0.12 }, drive: 0.4 } },
  sections: { enter: { bars: 2, play: make(enter) }, hunt: { bars: 16, play: make(hunt) }, stalk: { bars: 8, play: make(stalk) }, siege: { bars: 16, play: make(siege) }, fury: { bars: 16, play: make(fury) }, last: { bars: 8, play: make(last) } },
  form: { order: ['enter', 'hunt', 'stalk'], loop: 1 }, phases: { 1: ['hunt', 'stalk'], 2: ['siege'], 3: ['fury', 'last'] },
};
