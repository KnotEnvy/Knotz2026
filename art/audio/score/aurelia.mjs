import { line, rootNear, shift } from '../lib/band.mjs';
import { FURNACE, FURNACE_ANSWER } from './motif.mjs';
import { powers, riser } from './sector1.mjs';
import { rig } from './rig.mjs';

const PISTON = { k: 'X...X...X...X...', s: '....x.......x..-', m: '..x...x...x...x.' }, PISTON2 = { k: 'X...X..xX...X...', s: '....x.......x.x.', m: '..x...x...x...x.' };
const FORGE = { A: '..x.....x....x..', D: '....X.......X...', I: 'x.....x...x.....' }, FORGE2 = { A: 'x....x....x...x.', D: '....X.......X...', I: '...x..x.....x...', q: '........x.......' };
const FULL = { k: 'X.x...x.X.x...x.', s: '....X.......X...', b: 'x...x...x...x...' }, FULL2 = { k: 'X.x..xx.X.x.x.x.', s: '....X..-....X..x', b: 'x...x...x...x...' };
const VENT = { k: 'X.x.X.x.X.x.X.x.', s: 'X...X...x.xxXXXX', 2: '..xx............', 3: '......xx........', 4: '..........xx....' };
const low = c => rootNear(c, 31), each = (list, steps) => list.flatMap((c, i) => steps(i).map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: low(c) + k, v })));
const CHUG = () => [[0, 0.45, 0, 1], [0.75, 0.24, 0, 0.7], [1, 0.45, 0, 0.85], [1.75, 0.24, 0, 0.7], [2, 0.45, 0, 1], [2.75, 0.24, 0, 0.7], [3, 0.45, 12, 0.8], [3.5, 0.45, 7, 0.8]];
const DRIVE = () => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k / 2, 0.44, [0, 0, 12, 0, 7, 0, 12, 7][k], k % 3 ? 0.8 : 1]);
const under = (b, list) => b.sub('sub', 0, list.map((c, i) => ({ b: i * 4, d: 3.8, p: low(c), v: 0.85 }))), strike = (b, side, bar, notes, o = {}) => b.play('brass', side, bar, notes, { kind: 'trombones', ...o });
const crash = (b, i) => b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' });

function enter(b) {
  b.drums('kit', 0, { k: 'X...............', C: 'X...............', 4: 'X...........x.x.' }); b.drums('kit', 1, { k: 'X...X...X.X.X.X.', s: '........x.xxXXXX', 3: 'x.x.x.x.........' }); b.drums('metal', 0, { D: 'X.......X.......', A: '....x.......x.x.' }); b.drums('metal', 1, { D: 'X...X...X...X...', A: '..x...x...x.xxxx' });
  b.play('timp', 'timp', 0, line('G2:4^ G2:2 G2:2 | D2:1 D2:1 D2:1 D2:1 G2:1 G2:1 D2:1 D2:1')); b.bass('bass', 0, line('G1:8^ | G1:4^ D2:4^')); b.sub('sub', 0, line('G1:8 | G1:4 D2:4')); b.power('rhy', 0, [{ b: 0, d: 3.8, p: 43, v: 1 }, { b: 4, d: 1.9, p: 43, v: 1 }, { b: 6, d: 1.9, p: 38, v: 1 }]);
  strike(b, 'left', 0, line('D3:3 G3:3 A3:2 | D4:4 D4:4')); strike(b, 'right', 0, line('r:4 D3:2 G3:2 | Bb3:4 F#3:4')); b.play('brass', 'trpts', 1, line('Bb4:4^ F#5:4^'), { kind: 'trumpets', stab: 0.2, attack: 0.02 }); riser(b, 'fx', 8, 1.5, 0.45);
}
const CANON = ['Gm', 'Gm', 'Gm/D', 'D7', 'D7', 'D7/F#', 'Cm', 'D7'];
function canon(b) {
  for (let i = 0; i < 8; i++) { b.drums('kit', i, i === 7 ? VENT : i % 2 ? PISTON2 : PISTON); b.drums('metal', i, i % 2 ? FORGE2 : FORGE); b.drums('perc', i, { P: 'X.......X.......' }); if (i % 4 === 0) crash(b, i); }
  b.bass('bass', 0, each(CANON, CHUG), { bright: 0.7 }); under(b, CANON); b.power('rhy', 0, powers(CANON, 'm1 m1 m1 m1 m1 m1 a2', 41));
  const v = line(FURNACE); strike(b, 'left', 0, v); strike(b, 'right', 1, line(FURNACE_ANSWER)); b.play('brass', 'horns', 4, shift(v.filter(n => n.b >= 16), -16, 0, 0.8), { kind: 'horns' });
}
function anvils(b) {
  const c = ['Gm', 'Gm', 'Ab', 'Ab', 'Gm', 'Bb', 'Eb', 'D7'];
  for (let i = 0; i < 8; i++) { b.drums('kit', i, i === 7 ? VENT : i % 2 ? FULL2 : FULL); b.drums('metal', i, { D: '....X.......X...', A: i % 2 ? 'x..x..x.x..x..x.' : '' }); if (i % 4 === 0) crash(b, i); }
  b.bass('bass', 0, each(c, DRIVE), { bright: 0.7 }); under(b, c); b.power('rhy', 0, powers(c, 'a1 m1 m1 a1 m1 m1 a2', 41));
  strike(b, 'left', 0, line("D4:1'^ r:1 D4:1'^ G3:1' r:4 | r:8 | Eb4:1'^ r:1 Eb4:1'^ Ab3:1' r:4 | r:8 | D4:1'^ r:1 D4:1'^ G3:1' r:4 | r:8 | Eb4:3^ Eb4:3 G4:2 | F#4:3^ F#4:3 D4:2"), { stab: 0.35, attack: 0.018 });
  strike(b, 'right', 0, line("r:8 | Bb3:1'^ r:1 Bb3:1'^ D4:1' G4:2^ r:2 | r:8 | C4:1'^ r:1 C4:1'^ Eb4:1' Ab4:2^ r:2 | r:8 | F4:1'^ r:1 F4:1'^ Bb3:1' D4:2^ r:2 | G3:3^ G3:3 Bb3:2 | A3:3^ A3:3 F#3:2"), { stab: 0.35, attack: 0.018 });
  b.play('brass', 'horns', 0, line('D4:8 | Bb4:4 A4:4 | Ab4:8 | C5:4 Eb5:4 | D5:8 | F5:4 D5:4 | Eb5:3 D5:3 Bb4:2 | A4:8'), { kind: 'horns' });
}
function pressure(b) {
  const c = ['Gm', 'Gm', 'Ab', 'Ab', 'Bb', 'Bb', 'Cm', 'Cm', 'Eb', 'Eb', 'D7', 'D7'], grid = ['x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'xoxoxoxoxoxoxoxo'];
  for (let i = 0; i < 12; i++) { const s = Math.floor(i / 4); b.drums('kit', i, i === 11 ? VENT : { k: ['X.......X.......', 'X...X...X...X...', 'X.x.X.x.X.x.X.x.'][s], S: '........X.......', m: grid[s] }); b.drums('metal', i, { D: '........X.......', A: ['x...............', 'x.......x.......', 'x...x...x...x...'][s], q: i % 2 ? '....x...........' : '' }); b.drums('perc', i, { P: 'X.....X.........' }); if (i % 4 === 0) crash(b, i * 2); }
  b.bass('bass', 0, each(c, i => (i < 4 ? [0, 1, 2, 3].map(q => [q, 0.6, 0, q ? 0.8 : 1]) : i < 8 ? DRIVE() : Array.from({ length: 16 }, (_, k) => [k / 4, 0.22, k % 8 === 6 ? 12 : 0, k % 4 ? 0.62 : 1])))); under(b, c); b.power('rhy', 0, c.map((x, i) => ({ b: i * 4, d: 3.8, p: rootNear(x, 41), v: 0.8 })).slice(0, 8)); b.power('rhy', 8, powers(c.slice(8), 'a3 a3 a2', 41));
  const climb = [['D4', 'G4', 'A4', 'Bb4'], ['Eb4', 'Ab4', 'Bb4', 'C5'], ['F4', 'Bb4', 'C5', 'D5'], ['G4', 'C5', 'D5', 'Eb5'], ['Bb4', 'Eb5', 'F5', 'G5']].map(([p, q, r, s]) => `${p}:3 ${q}:3 ${r}:2 | ${s}:8`).join(' | ') + ' | A4:3 D5:3 F#5:2 | F#5:4 A5:4';
  b.play('brass', 'horns', 0, line(climb), { kind: 'horns' }); strike(b, 'left', 1, line('G3:8 | r:8 | Ab3:8 | r:8 | Bb3:8 | r:8 | C4:8 | r:8 | Eb4:8 | r:8 | D4:8'), { attack: 0.05 }); strike(b, 'right', 0, line('G3:8 | r:8 | Ab3:8 | r:8 | F3:8 | r:8 | G3:8 | r:8 | Bb3:8 | r:8 | A3:8'), { attack: 0.05 });
  b.play('choir', 'choir', 0, line('D4:16 | Eb4:16 | F4:16 | G4:16 | Bb4:16 | A4:8 F#4:8'), { vowel: 'oh', vel: 0.9 }); b.play('brass', 'trpts', 8, line('Bb4:3 Eb5:3 F5:2 | G5:8 | A4:3 D5:3 F#5:2 | F#5:4 A5:4'), { kind: 'trumpets', vel: 0.85 }); riser(b, 'fx', 48, 3.2, 0.5);
}
function rupture(b) {
  const c = [...CANON, 'Bb', 'Bb', 'Cm', 'D7'];
  for (let i = 0; i < 12; i++) { b.drums('kit', i, i === 11 || i === 7 ? VENT : i % 2 ? FULL2 : FULL); b.drums('metal', i, { D: '....X.......X...', I: i % 2 ? '..x..x....x..x..' : '' }); b.drums('perc', i, { P: 'X.......X.......' }); if (i % 4 === 0) crash(b, i * 2); }
  b.bass('bass', 0, each(c, DRIVE), { bright: 0.75 }); under(b, c); b.power('rhy', 0, powers(c, 'a3 a3 a2', 41));
  const v = line(FURNACE), answer = line(FURNACE_ANSWER); strike(b, 'left', 0, v); b.lead('ldsyn', 1, shift(answer, 0, 12), { open: 2700, sub: 0.6 }); b.guitarLead('ldgtr', 4, shift(answer.filter(n => n.b >= 12), -12, 12), { pan: 0.3 });
  const free = line('F4:3 Bb4:3 C5:2 | F5:5 Eb5:1 D5:2 | C5:3 Eb5:3 G5:2 | F#5:4 A5:4'); b.lead('ldsyn', 8, shift(free, 0, 0, 1.1), { open: 3000 }); b.play('brass', 'horns', 8, shift(free, 0, -12), { kind: 'horns' }); b.play('brass', 'trpts', 8, free, { kind: 'trumpets', vel: 0.9 }); strike(b, 'left', 8, line('Bb3:8 | D4:8 | Eb4:8 | D4:8')); b.play('choir', 'choir', 8, line('D5:8 | F5:8 | Eb5:8 | F#5:8'), { vel: 0.8 });
  b.play('timp', 'timp', 0, c.flatMap((x, i) => [0, 1.5, 3].map(q => ({ b: i * 4 + q, d: 1, p: rootNear(x, 38), v: q ? 0.6 : 0.9 })))); riser(b, 'fx', 32, 1.5, 0.45); riser(b, 'fx', 48, 1.5, 0.4);
}
const make = play => b => { rig(b, { base: 'full', drive: 'full', lead: 'full' }); play(b); };
export default {
  bpm: 150, key: 'Gm', stems: ['full'], loudness: -14.5, master: [['pk', 1700, 0.6, 1], ['hs', 4200, 0.6, 5.5]], tail: 1.5,
  chain: { full: { eq: [['hp', 32, 0.7], ['pk', 210, 0.7, 1.5], ['pk', 3400, 0.7, -2.5], ['hs', 6000, 0.7, -2]], comp: { threshold: -10, ratio: 1.7, attack: 0.03, release: 0.12 }, drive: 0.4 } },
  sections: { enter: { bars: 2, play: make(enter) }, canon: { bars: 8, play: make(canon) }, anvils: { bars: 8, play: make(anvils) }, pressure: { bars: 12, play: make(pressure) }, rupture: { bars: 12, play: make(rupture) } },
  form: { order: ['enter', 'canon', 'anvils'], loop: 1 }, phases: { 1: ['canon', 'anvils'], 2: ['pressure', 'canon'], 3: ['rupture', 'pressure'] },
};
