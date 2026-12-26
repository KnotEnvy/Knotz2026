import { line, rootNear, shift } from '../lib/band.mjs';
import { VILLAIN, THEME_A } from './motif.mjs';
import { arpNotes, powers, riser, FILL_L } from './sector1.mjs';
import { rig, STEM_CHAIN } from './rig.mjs';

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
  b.power('rhy', 0, [{ b: 0, d: 1.4, p: 38, v: 1 }, { b: 1.5, d: 1.4, p: 38, v: 1 }, { b: 3, d: 0.9, p: 39, v: 1 }, { b: 4, d: 3.9, p: 38, v: 1 }]);
  b.bass('bass', 0, line('D2:3^ D2:3^ Eb2:2^ | D2:8^')); b.sub('sub', 0, line('D2:6 Eb2:2 | D2:8'));
  const head = line('A3:3 D4:3 Eb4:2 | A4:7 r:1'); b.play('brass', 'bones', 0, shift(head, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, head, { kind: 'horns' }); b.play('brass', 'trpts', 0, shift(head, 0, 12, 0.85), { kind: 'trumpets' });
  b.play('strings', 'vlns', 0, line('D5:8 | Eb5:4 A5:4'), { trem: 0.5 }); riser(b, 'fx', 8, 1.4, 0.45);
}
function hunt(b) {
  const p2 = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Eb', 'A7'];
  for (let i = 0; i < 16; i++) {
    b.drums('kit', i, i === 15 || i === 7 ? DROP : i % 2 ? HEAVY2 : HEAVY); if (i % 4 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' });
    b.drums('perc', i, { p: 'X.....x...x.....', t: '....x.......x...' });
  }
  for (const bar of [0, 2, 12]) { riff(b, bar, R1); riff(b, bar + 1, R2); }
  p2.forEach((c, i) => { const root = rootNear(c, 36); const n = line(`D2:1^ D2:1 D3:1 D2:1^ D2:1 ${i % 2 ? 'A2:1 F2:1 E2:1' : 'D3:1 D2:1 C2:1'}`).map((q, k) => ({ ...q, p: k > 4 && i % 2 === 0 ? root + [12, 0, 7][k - 5] : k > 4 ? root + [7, 12, 7][k - 5] : q.p - 38 + root })); b.bass('bass', 4 + i, n); b.power('rhy', 4 + i, toGuitar(n.slice(0, 5)).concat([{ b: 2.5, d: 1.4, p: root, v: 1 }])); });
  b.power('rhy', 14, powers(['Bb', 'A'], 'a3 a3 a2')); b.bass('bass', 14, line('Bb1:3^ Bb1:3 D2:2 | A1:3^ A1:3 C#2:2'));
  stab(b, 0, "D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:2 | D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:1' Eb3:1'"); stab(b, 0, "A4:1'^ r:2 A4:1'^ Bb4:2^ r:2 | r:8 | A4:1'^ r:2 A4:1'^ Bb4:2^ r:2", 'trumpets');
  const v = line(VILLAIN); b.play('brass', 'horns', 4, shift(v, 0, -12), { kind: 'horns' }); b.play('brass', 'bones', 4, shift(v, 0, -12, 0.8), { kind: 'trombones' });
  b.lead('ldsyn', 4, shift(v, 0, 0, 0.9), { cutoff: 1100, open: 3200, pulse: 0.3 });
  b.play('strings', 'vlns', 8, line('F5:4 A5:4 | D6:3 C6:3 Bb5:2 | Bb5:3 G5:3 Eb5:2 | C#6:4 E6:4'), { attack: 0.05 });
  b.play('strings', 'ost', 4, arpNotes(p2, '0101210101012101', 57, 0.75), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 });
  stab(b, 12, "A4:1'^ r:2 A4:1'^ Bb4:2^ r:2 | r:4 D5:1'^ C5:1' Bb4:2 | D5:3^ D5:3 F5:2 | E5:3^ E5:3 C#5:2", 'trumpets'); stab(b, 12, "D3:1'^ r:2 D3:1'^ Eb3:2^ r:2 | r:4 Ab3:1'^ G3:1' F3:2 | Bb3:3^ Bb3:3 D4:2 | A3:3^ A3:3 C#4:2");
  b.chords('pad', 'pad', 0, ['Dm', 'Dm', 'Dm', 'Dm', ...p2, 'Dm', 'Dm', 'Bb', 'A'].map(c => [c, 4]), { low: 53, attack: 0.05, cutoff: 1100, v: 0.6 });
  riser(b, 'fx', 64, 1.4, 0.4);
}
function siege(b) {
  const a = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Eb', 'A7'], z = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Eb', 'A7'];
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
  b.play('strings', 'ost', 0, arpNotes([...a, ...z], '0121012101210123', 57, 0.8), { kind: 'violas', attack: 0.01, release: 0.05, marcato: 0.65, vib: 0 });
  b.play('pluck', 'arp', 0, arpNotes([...a, ...z], '0.3.1.4.2.3.1.4.', 62, 0.7), { scatter: 0.6, cutoff: 500 });
  b.play('choir', 'choir', 0, line('A4:8 | D5:8 | Bb4:8 | A4:4 C#5:4 | D5:8 | F5:8 | G5:4 Eb5:4 | E5:8'), {}); b.play('choir', 'choir', 0, line('D4:8 | Bb3:8 | D4:8 | E4:8 | F4:8 | D4:8 | Eb4:8 | C#4:8'), { vowel: 'oh' });
  const v = line('A3:6 D4:6 Eb4:4 | A4:10 G4:2 F4:4 | A3:6 D4:6 Eb4:4 | Bb4:6 G4:2 A4:8', 0.5); b.play('brass', 'bones', 0, shift(v, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, v, { kind: 'horns' });
  const hero = line('C5:3 F5:3 G5:2 | C6:5 Bb5:1 A5:2 | A5:3 G5:3 F5:2 | D5:6 F5:2 | C5:3 F5:3 G5:2 | C6:5 D6:1 C6:2 | Bb5:3 G5:3 Eb5:2 | E5:4 C#6:4');
  b.lead('ldsyn', 8, hero); b.guitarLead('ldgtr', 8, hero, { pan: 0.1 }); b.play('strings', 'vlns', 8, hero, { attack: 0.05 }); b.play('brass', 'trpts', 12, shift(hero.filter(n => n.b >= 16), -16, 0, 0.8), { kind: 'trumpets' });
  stab(b, 8, "F3:1'^ r:2 F3:1'^ r:4 | C3:1'^ r:2 C3:1'^ r:4 | D3:1'^ r:2 D3:1'^ r:4 | Bb2:1'^ r:2 Bb2:1'^ D3:1' F3:1' r:2 | F3:1'^ r:2 F3:1'^ r:4 | C3:1'^ r:2 C3:1'^ r:4 | Eb3:3^ Eb3:3 G3:2 | A3:3^ A3:3 C#4:2");
  riser(b, 'fx', 32, 2, 0.4); riser(b, 'fx', 64, 1.4, 0.4);
}
function fury(b) {
  const a = ['Em', 'Em', 'C', 'B7', 'Em', 'Am', 'F', 'B7'], z = ['C', 'D', 'Em', 'Em', 'C', 'D', 'F', 'B7'];
  for (let i = 0; i < 16; i++) {
    b.drums('kit', i, i === 15 || i === 7 ? DROP : i % 2 ? BLITZ2 : BLITZ); b.drums('perc', i, { p: 'X.....x.X...x...', t: '..x...x...x...x.', a: 'xoxoxoxoxoxoxoxo' });
    if (i % 2 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' });
  }
  const drive = (list, bar) => { const n = list.flatMap((c, i) => { const p = rootNear(c, 36); return [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ b: i * 4 + k / 2, d: 0.44, p: p + [0, 0, 12, 0, 1, 0, 12, 7][k] * (k === 4 && c !== 'Em' ? 0 : 1), v: k % 3 ? 0.84 : 1 })); }); b.bass('bass', bar, n); b.power('rhy', bar, powers(list, 'a1 m1 m1 a1 m1 m1 a2', 40)); };
  drive(a, 0); drive(z, 8); b.sub('sub', 0, [...a, ...z].map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 35), v: 0.8 })));
  const v = shift(line(VILLAIN), 0, 2); b.play('brass', 'horns', 0, shift(v, 0, -12), { kind: 'horns' }); b.play('brass', 'trpts', 0, v, { kind: 'trumpets' }); b.play('brass', 'bones', 0, shift(v, 0, -12, 0.9), { kind: 'trombones' }); b.play('choir', 'choir', 0, v, { attack: 0.06 });
  const run = line('E5:3 G5:3 A5:2 | F#5:3 A5:3 B5:2 | G5:3 B5:3 C#6:2 | E6:5 D6:1 B5:2 | E5:3 G5:3 A5:2 | F#5:3 A5:3 D6:2 | F6:3 E6:3 C6:2 | B5:4 D#6:4');
  b.lead('ldsyn', 8, run, { open: 4200 }); b.guitarLead('ldgtr', 8, run, { pan: 0.1 }); b.play('strings', 'vlns', 8, run, { attack: 0.04 }); b.play('strings', 'vlns', 0, line('B5:4 G5:4 | C6:4 B5:4 | E6:4 C6:4 | D#6:8 | E6:4 B5:4 | E6:3 D6:3 C6:2 | A5:3 C6:3 F6:2 | D#6:8'), { trem: 0.35 });
  b.play('brass', 'horns', 8, line('C4:3 E4:3 G4:2 | D4:3 F#4:3 A4:2 | E4:3 A4:3 B4:2 | E5:8 | C4:3 E4:3 G4:2 | D4:3 F#4:3 A4:2 | C5:3 A4:3 F4:2 | D#4:4 F#4:4'), { kind: 'horns' });
  stab(b, 8, "C3:1'^ r:2 C3:1'^ r:2 C3:1'^ r:1 | D3:1'^ r:2 D3:1'^ r:2 D3:1'^ r:1 | E3:1'^ r:2 E3:1'^ r:2 E3:1'^ r:1 | E3:1'^ r:2 G3:1'^ A3:1' B3:1' r:2 | C3:1'^ r:2 C3:1'^ r:2 C3:1'^ r:1 | D3:1'^ r:2 D3:1'^ r:2 D3:1'^ r:1 | F3:3^ F3:3 A3:2 | B3:3^ B3:3 D#4:2");
  b.play('strings', 'ost', 0, arpNotes([...a, ...z], '0121312101213121', 59, 0.8), { kind: 'violas', attack: 0.01, release: 0.05, marcato: 0.65, vib: 0 });
  b.chords('pad', 'pad', 0, [...a, ...z].map(c => [c, 4]), { low: 55, attack: 0.05, cutoff: 1700, v: 0.6 }); b.play('timp', 'timp', 0, [...a, ...z].flatMap((c, i) => [0, 1.5, 3].map(q => ({ b: i * 4 + q, d: 1, p: rootNear(c, 38), v: q ? 0.7 : 0.95 }))));
  riser(b, 'fx', 32, 1.4, 0.4); riser(b, 'fx', 64, 1.4, 0.4);
}
const make = play => b => { rig(b, { base: 'full', drive: 'full', lead: 'full' }); play(b); };
export default {
  bpm: 160, key: 'Dm', stems: ['full'], loudness: -15, tail: 1.5,
  chain: { full: { eq: [['hp', 34, 0.7], ['pk', 82, 0.7, -2.6], ['pk', 3200, 0.8, -0.8], ['hs', 6500, 0.7, 2.5]], comp: { threshold: -11, ratio: 2, attack: 0.02, release: 0.14 } } },
  sections: { enter: { bars: 2, play: make(enter) }, hunt: { bars: 16, play: make(hunt) }, siege: { bars: 16, play: make(siege) }, fury: { bars: 16, play: make(fury) } },
  form: { order: ['enter', 'hunt'], loop: 'hunt' }, phases: { 1: 'hunt', 2: 'siege', 3: 'fury' },
};
