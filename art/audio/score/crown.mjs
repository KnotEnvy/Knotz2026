import { CROWN_FALL, CROWN_FALL_LOW, CROWN_OVER } from './motif.mjs';
import { BOSS, DRIVE, beats, boss, crash, drumTimp, each, from, held, line, powers, riser, shift, stab, under } from './common.mjs';

const TRESILLO = { k: 'X.....X.....X...', s: '....X.......X...', b: 'x...x...x...x...', 4: 'x..x..x.x..x..x.' }, TRESILLO2 = { k: 'X.....X...x.X.x.', s: '....X.......X..x', b: 'x...x...x...x...', 3: 'x..x..x.x..x..x.' };
const DRUMS = { k: 'X.....X.....X...', S: '........X.......', 4: 'X..x..x.X..x..x.', 3: '..x..x....x..x.x' }, DRUMS2 = { k: 'X.....X...x.X...', S: '........X.......', 4: 'X..x..x.x..x....', 2: '............x.xx' };
const FILL = { k: 'X...X...X...X...', s: 'X.xxX.xxX.xxXXXX', 2: '..x...x.........', 4: '..........x...x.' };
const crownPerc = (b, i) => b.drums('perc', i, { P: 'X.....X.....X...', p: i % 2 ? 'x..x..x.x..x..x.' : 'x..x..x.x.x...x.' });
const THREES = [0, 1.5, 3];

function enter(b) {
  b.drums('kit', 0, { k: 'X.....X.....X...', C: 'X...............', 4: 'X..x..X..x..X.x.' }); b.drums('kit', 1, { k: 'X...X...X.X.X.X.', s: '....x.x.xxxxXXXX', 4: 'X..x..X.........' }); crownPerc(b, 0); crownPerc(b, 1);
  b.play('timp', 'timp', 0, line('C#2:3^ C#2:3^ C#2:2^ | G#2:3^ G#2:3^ D3:2^')); b.bass('bass', 0, line('C#2:3^ C#2:3 C#2:2 | C#2:3^ C#2:3 D2:2')); b.sub('sub', 0, line('C#2:8 | C#2:6 D2:2')); b.power('rhy', 0, [0, 1.5, 3, 4, 5.5, 7].map(q => ({ b: q, d: q % 4 === 3 ? 0.9 : 1.4, p: q === 7 ? 38 : 37, v: 1 })));
  const head = line('C#5:3 G#4:3 F#4:2 | C#4:7 r:1'); b.play('brass', 'bones', 0, shift(head, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, head, { kind: 'horns' }); b.play('strings', 'vlns', 0, line('G#5:8 | A5:8'), { trem: 0.6 }); riser(b, 'fx', 8, 1.3, 0.45);
}
const FALL = ['C#m', 'C#m', 'F#m', 'D', 'C#m', 'C#m', 'D', 'G#', 'A', 'B', 'C#m', 'C#m', 'A', 'D', 'G#', 'G#'];
function fall(b) {
  beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? FILL : i < 8 ? (i % 2 ? DRUMS2 : DRUMS) : i % 2 ? TRESILLO2 : TRESILLO); crownPerc(b, i); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  b.bass('bass', 0, each(FALL, i => (i < 8 ? THREES.map((q, k) => [q, k === 2 ? 0.9 : 1.4, k === 2 ? 12 : 0, k ? 0.85 : 1]) : DRIVE()), 33), { bright: 0.75 }); under(b, FALL, 0.85, 33); b.power('rhy', 0, powers(FALL.slice(0, 8), 'm1 m1 m1 m1 m1 m1 a2', 37)); b.power('rhy', 8, powers(FALL.slice(8), 'a3 a3 a2', 37)); drumTimp(b, 0, FALL, THREES, 37, 0.75);
  const m = line(CROWN_FALL); b.play('brass', 'bones', 0, shift(m, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.play('strings', 'celli', 0, shift(m, 0, -12), { kind: 'celli', attack: 0.05 });
  const hope = line('C#5:3 E5:3 A5:2 | B5:5 A5:1 F#5:2 | G#5:8 | E5:3 D#5:3 C#5:2 | C#5:3 E5:3 A5:2 | A5:3 F#5:3 D5:2 | D#5:3 G#5:3 B#5:2 | G#5:8'); b.lead('ldsyn', 8, hope, { open: 2900, sub: 0.6 }); b.play('strings', 'vlns', 8, hope, { attack: 0.05 }); b.play('brass', 'bones', 8, line('C#3:3 E3:3 A2:2 | F#3:6 D#3:2 | E3:3 C#3:3 G#2:2 | G#3:8 | C#3:3 A2:3 E3:2 | F#3:3 D3:3 A2:2 | G#3:3 D#3:3 G#2:2 | B#2:8'), { kind: 'trombones', vel: 0.85 });
  b.play('strings', 'ost', 0, FALL.slice(0, 8).flatMap((c, i) => Array.from({ length: 8 }, (_, k) => ({ b: i * 4 + k / 2, d: 0.3, p: (c === 'D' ? 62 : c === 'F#m' ? 61 : c === 'G#' ? 63 : 61) + (k % 3 === 0 ? 0 : -5), v: k % 3 ? 0.55 : 0.85 }))), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 }); riser(b, 'fx', 64, 1.3, 0.4);
}
function lance(b) {
  const c = ['C#m', 'C#m', 'D', 'D', 'E', 'E', 'D', 'G#']; beats(b, 8, i => { b.drums('kit', i, i === 7 ? FILL : i % 2 ? { k: 'XxX.X.xxX.x.XxX.', s: '....X.......X.xx', b: 'x...x...x...x...' } : { k: 'X.....X.....X...', S: '........X.......', C: 'X...............' }); crownPerc(b, i); });
  b.bass('bass', 0, each(c, i => (i % 2 ? Array.from({ length: 16 }, (_, k) => [k / 4, 0.22, k % 8 === 6 ? 12 : 0, k % 4 ? 0.62 : 1]) : [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.9], [3, 0.9, 0, 0.95]]), 33), { bright: 0.8 }); under(b, c, 0.85, 33); b.power('rhy', 0, c.flatMap((x, i) => shift(i % 2 ? powers([x], 'm1 m1 m1 m1 m1 m1 m1 m1', 37) : powers([x], 'a3 a3 a2', 37), i * 4))); drumTimp(b, 0, c, THREES, 37, 0.8);
  const m = line('C#4:3 G#3:3 F#3:2 | C#3:8 | D4:3 A3:3 G3:2 | D3:8 | E4:3 B3:3 A3:2 | E3:8 | F#4:3 D4:3 A3:2 | G#3:8'); b.play('brass', 'bones', 0, m, { kind: 'trombones' }); b.play('brass', 'horns', 0, m, { kind: 'horns' });
  stab(b, 0, "r:8 | r:2 G#4:1'^ G#4:1' D5:2^ C#5:2 | r:8 | r:2 A4:1'^ A4:1' D#5:2^ D5:2 | r:8 | r:2 B4:1'^ B4:1' F5:2^ E5:2 | r:2 D5:2 F#5:2 A5:2 | G#5:3^ G#5:3^ B#5:2^", 'trumpets', 0.95); b.play('strings', 'vlns', 0, line('G#5:16 | A5:16 | B5:16 | A5:8 | G#5:8'), { trem: 0.6, vel: 0.9 }); b.play('choir', 'choir', 0, line('E4:16 | F#4:16 | G#4:16 | F#4:8 | D#4:8'), { vowel: 'oh' }); riser(b, 'fx', 32, 1.3, 0.45);
}
function open(b) {
  const c = ['C#m', 'C#m', 'B', 'F#m7', 'C#m', 'E', 'A', 'G#', 'C#m', 'C#m', 'C#m', 'C#m', 'F#m', 'D', 'A', 'G#'];
  beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? FILL : i < 8 ? (i % 2 ? TRESILLO2 : TRESILLO) : i % 2 ? DRUMS2 : { ...DRUMS, b: 'x...x...x...x...' }); crownPerc(b, i); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  b.bass('bass', 0, each(c, DRIVE, 33), { bright: 0.75 }); under(b, c, 0.85, 33); b.power('rhy', 0, powers(c.slice(0, 8), 'a3 a3 a2', 37)); b.power('rhy', 8, held(c.slice(8), 37, 0.95)); drumTimp(b, 0, c, [...THREES, 3.5], 37, 0.75);
  const over = line(CROWN_OVER), low = line(CROWN_FALL_LOW); b.lead('ldsyn', 0, over, { open: 3000, sub: 0.7 }); b.play('brass', 'trpts', 0, over, { kind: 'trumpets' }); b.guitarLead('ldgtr', 4, from(over, 16), { pan: 0.12 }); b.play('brass', 'bones', 0, low, { kind: 'trombones' }); b.play('strings', 'celli', 0, low, { kind: 'celli', attack: 0.05 });
  const slow = line('C#4:6 G#3:6 F#3:4 | C#3:10 D3:2 E3:4 | F#3:15 r:1 | A3:8 | G#3:8'); b.play('brass', 'bones', 8, slow, { kind: 'trombones', vel: 1 }); b.play('brass', 'horns', 8, shift(slow, 0, 12), { kind: 'horns' }); b.play('strings', 'celli', 8, slow, { kind: 'celli' });
  const cry = line('r:8 | E5:3 G#5:3 C#6:2 | B5:5 G#5:1 E5:2 | C#5:8 | A5:3 C#6:3 B5:2 | A5:3 F#5:3 D5:2 | C#6:5 B5:1 A5:2 | B#5:5 G#5:3'); b.lead('ldsyn', 8, cry, { open: 2800, sub: 0.6 }); b.play('strings', 'vlns', 8, cry, { attack: 0.05 }); b.play('choir', 'choir', 8, line('E4:16 | G#4:16 | A4:8 | A4:8 | C#5:8 | B#4:8'), {}); riser(b, 'fx', 32, 1.3, 0.4); riser(b, 'fx', 64, 1.3, 0.4);
}
export default {
  ...BOSS, bpm: 180, key: 'C#m',
  sections: { enter: { bars: 2, play: boss(enter) }, fall: { bars: 16, play: boss(fall) }, lance: { bars: 8, play: boss(lance) }, open: { bars: 16, play: boss(open) } },
  form: { order: ['enter', 'fall'], loop: 1 }, phases: { 1: ['fall'], 2: ['lance', 'fall'], 3: ['open', 'lance'] },
};
