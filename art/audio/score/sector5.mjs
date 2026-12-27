import { FORGE, HEROIC, MOTIF, slow } from './motif.mjs';
import { arpNotes } from './sector1.mjs';
import { SECTOR, DRIVE, beats, crash, drumTimp, each, from, line, powers, riser, sector, shift, under } from './common.mjs';

const SHOP = { A: 'x.....x.....x...', D: '........x.......', I: '...x.....x....x.' }, SHOP2 = { A: 'x.....x.....x...', D: '........x.....x.', I: '..x..x....x..x..' };
const RISE = { k: 'X.....x.X.....x.', s: '....X.......X...', m: 'x.x.x.x.x.x.x.x.', g: '..-....o..-....-' }, RISE2 = { k: 'X..x..x.X.x.....', s: '....X.......X..x', m: 'x.x.x.x.x.x.x.x.', g: '.-.....o.-....o.' };
const SOAR = { k: 'X.....X...x.X...', s: '....X.......X...', b: 'x...x...x...x...', g: '..-....o..-....-' }, SOAR2 = { k: 'X.x...X...x.X.x.', s: '....X.......X..x', b: 'x...x...x...x...', g: '.-.....o.-....o.' };
const LAST = { k: 'X...X...X.X.X.X.', s: '....X.x.xXx.XxXX', 2: '......x..x......', 3: '..........x..x..' };
const gears = (b, bar, list, v = 0.62) => b.play('pluck', 'gears', bar, arpNotes(list, '0..1..2.0..1..3.', 59, v).concat(arpNotes(list, '..4..3....4..2..', 59, v * 0.7)), { scatter: 0.45, cutoff: 520, open: 2700, loose: 2 });
const shop = (b, count) => beats(b, count, i => b.drums('metal', i, i % 2 ? SHOP2 : SHOP));
function plant(b) { b.track('gears', { stem: 'core', gain: -5, eq: [['hp', 260, 0.7], ['pk', 3400, 0.7, -3], ['lp', 5200, 0.6]], send: { echo: -13, studio: -15 } }); b.tracks.get('metal').gain = -7; b.tracks.get('vlns').gain = -3.5; }

const BLOWS = '1..1..4.1..1.4..';
function forge(b, bar, count, v = 1) {
  b.track('blows', { stem: 'core', gain: -2.5, eq: [['hp', 90, 0.7], ['lp', 7000, 0.6]], send: { hall: -10, kit: -14 } });
  b.track('bellows', { stem: 'core', gain: -4, send: { studio: -14 } });
  beats(b, count, i => {
    b.play('hammer', 'blows', bar + i, [...BLOWS].flatMap((k, q) => (k === '.' ? [] : [{ b: q / 4, d: 1, p: k === '4' ? 82 : 78, v: q % 8 ? 0.7 : 1 }])), { vel: v, scatter: 0.35, loose: 2 });
    b.play('bellows', 'bellows', bar + i, [{ b: 0.5, d: 1.4, p: 0, v: 0.8 }, { b: 2.5, d: 1.4, p: 0, v: 1 }], { vel: v });
  });
}
function lift(b) {
  plant(b); forge(b, 0, 4); const c = ['B', 'B', 'C#/B', 'F#']; shop(b, 4); gears(b, 0, c); b.drums('kit', 2, { k: 'X.......X.......', m: '..x...x...x...x.' }); b.drums('kit', 3, { k: 'X...X...X.X.X.X.' }); b.sub('sub', 0, line('B1:16 | B1:8 | F#2:8')); b.bass('bass', 0, line('B1:15 r:1 | B1:8 | F#2:4 A#2:4'));
  b.play('strings', 'vlns', 0, line('F#5:16 | E#5:8 | F#5:4 A#5:4'), { attack: 0.5, vel: 0.8 }); b.play('brass', 'horns', 0, line('r:8 | F#3:3 B3:3 C#4:2 | E#4:6 C#4:2 | F#4:8'), { kind: 'horns' }); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 54, attack: 0.5, release: 0.5, cutoff: 1400, v: 0.75 }); riser(b, 'fx', 16, 2, 0.4);
}
const WORK = ['B', 'B', 'C#/B', 'C#/B', 'B', 'D#m', 'C#', 'F#', 'G#m', 'E', 'B', 'F#', 'G#m', 'E', 'C#7', 'F#'];
function works(b) {
  plant(b); forge(b, 0, 8, 0.85); shop(b, 16); gears(b, 0, WORK); beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? LAST : i < 4 ? { k: 'X.......X.......', m: '..x...x...x...x.' } : i % 2 ? RISE2 : RISE); if (i % 8 === 0) crash(b, i); b.drums('perc', i, { a: 'x.o.x.o.x.o.x.o.', p: 'X.....x.....x...' }); });
  const m = line(FORGE); b.lead('ldsyn', 0, m, { open: 3400, pulse: 0.3 }); b.play('strings', 'vlns', 0, shift(m, 0, 12, 0.8), { attack: 0.05 }); b.play('brass', 'horns', 8, from(m, 32, -12), { kind: 'horns' }); b.guitarLead('ldgtr', 12, from(m, 48), { pan: 0.15 });
  b.play('strings', 'celli', 0, line('B2:4 F#3:4 | D#3:4 B3:4 | C#3:4 G#3:4 | E#3:4 G#3:4 | B2:4 F#3:4 | D#3:4 A#3:4 | C#3:4 E#3:4 | F#3:4 A#3:4 | G#3:4 D#3:4 | E3:4 B3:4 | F#3:4 D#3:4 | F#3:4 C#3:4 | G#3:4 B3:4 | E3:4 G#3:4 | E#3:4 G#3:4 | A#3:4 C#4:4'), { kind: 'celli', attack: 0.07 });
  b.bass('bass', 0, each(WORK, i => (i < 8 ? [[0, 0.7, 0, 1], [0.75, 0.7, 0, 0.8], [1.5, 0.45, 12, 0.75], [2, 0.7, 0, 0.95], [2.75, 0.7, 0, 0.8], [3.5, 0.45, 7, 0.8]] : DRIVE()), 33)); under(b, WORK, 0.8, 33); b.power('rhy', 0, powers(WORK.slice(0, 8), 'm1 m1 m1 a3 m1 m1', 40)); b.power('rhy', 8, powers(WORK.slice(8), 'a3 a3 a2', 40));
  b.chords('pad', 'pad', 0, WORK.map(x => [x, 4]), { low: 54, attack: 0.05, release: 0.3, cutoff: 1300, v: 0.65 }); riser(b, 'fx', 32, 1.6, 0.35); riser(b, 'fx', 64, 1.6, 0.4);
}
function above(b) {
  plant(b); const c = ['Bmaj7', 'Bmaj7', 'B', 'G#m7', 'F#', 'F#', 'C#7sus4', 'F#7']; b.track('keys', { stem: 'core', gain: -9, eq: [['lp', 4600, 0.6]], send: { hall: -8, echo: -12 } }); b.play('epiano', 'keys', 0, arpNotes(c, '0..2..4.1..3..2.', 59, 0.45).map(n => ({ ...n, d: 1.2 })), { scatter: 0.5, loose: 10 });
  b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 54, attack: 0.6, release: 0.9, cutoff: 1300, motion: 450, v: 0.85 }); under(b, c, 0.65, 33); beats(b, 8, i => { b.drums('perc', i, { a: 'o.-.o.-.o.-.o.-.', p: i % 2 ? '......o.....o...' : 'x...............' }); b.drums('metal', i, i % 4 === 3 ? { A: '........o.....o.' } : {}); });
  const call = shift(line(slow(MOTIF)), 0, -3); b.play('strings', 'vlns', 0, call, { attack: 0.16, release: 0.4, vel: 0.95 }); b.play('brass', 'horns', 2, line('r:4 F#3:4 | G#3:4 B3:4 | r:8 | A#3:4 C#4:4 | C#4:8 | A#3:4 C#4:4'), { kind: 'horns', attack: 0.08, release: 0.25, vel: 0.8 }); b.play('strings', 'vlns', 6, line('G#5:8 | A#5:8'), { attack: 0.3 });
  b.play('strings', 'celli', 0, line('B2:16 | B2:8 | G#2:8 | F#2:8 | A#2:8 | C#3:8 | F#3:8'), { kind: 'celli', attack: 0.4, release: 0.5, vel: 0.8 }); b.bass('bass', 0, each(c, i => (i % 2 ? [[2.5, 0.45, 7, 0.55], [3, 0.9, 12, 0.55]] : [[0, 3.6, 0, 0.75]]), 33)); b.drums('kit', 6, { k: 'x.......x.......', m: '..x...x...x...x.' }); b.drums('kit', 7, { k: 'X...X...X.X.X.X.', s: '......o.o.oxoxXX' }); gears(b, 6, c.slice(6), 0.5); riser(b, 'fx', 32, 2.6, 0.45);
}
const SKY = ['E', 'F#', 'D#m', 'G#m', 'E', 'F#', 'B', 'B/D#', 'E', 'F#', 'D#7', 'G#m', 'E', 'G', 'A', 'B'];
function heroic(b) {
  plant(b); shop(b, 16); gears(b, 0, SKY, 0.55); beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? LAST : i % 2 ? SOAR2 : SOAR); b.drums('perc', i, { a: 'x.o.x.o.x.o.x.o.', P: 'X.......X.......', t: '....x.......x...' }); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  const m = line(HEROIC); b.lead('ldsyn', 0, m, { open: 3400 }); b.play('strings', 'vlns', 0, m, { attack: 0.05 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.guitarLead('ldgtr', 8, from(m, 32), { pan: 0.12 }); b.play('brass', 'trpts', 8, from(m, 32, -12, 0.95), { kind: 'trumpets' });
  b.play('strings', 'ost', 0, arpNotes(SKY, '0121012101210121', 52, 0.6), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 }); b.play('strings', 'celli', 0, line('E3:4 B3:4 | F#3:4 C#4:4 | D#3:4 A#3:4 | G#3:4 D#3:4 | E3:4 G#3:4 | F#3:4 A#3:4 | B3:4 F#3:4 | D#3:4 F#3:4 | E3:4 B3:4 | F#3:4 A#3:4 | G3:4 A#3:4 | B3:4 G#3:4 | E3:4 G#3:4 | G3:4 D4:4 | A3:4 E3:4 | F#3:4 D#3:4'), { kind: 'celli', attack: 0.07 });
  b.play('choir', 'choir', 8, line('B4:8 | A#4:8 | A#4:8 | B4:8 | G#4:8 | B4:8 | C#5:8 | D#5:8'), { vel: 0.75 }); b.play('brass', 'bones', 0, line('E3:3 E3:3 B2:2 | F#3:8 | D#3:3 D#3:3 A#2:2 | G#2:8 | E3:3 E3:3 G#3:2 | F#3:8 | B2:8 | D#3:8 | E3:8 | F#3:8 | D#3:8 | G#3:8 | E3:8 | G3:8 | A3:8 | B2:8'), { kind: 'trombones', vel: 0.75 });
  b.bass('bass', 0, each(SKY, DRIVE, 33), { bright: 0.7 }); under(b, SKY, 0.85, 33); b.power('rhy', 0, powers(SKY, 'a3 a3 a2', 40)); b.chords('pad', 'pad', 0, SKY.map(x => [x, 4]), { low: 54, attack: 0.05, release: 0.3, cutoff: 1500, v: 0.65 }); drumTimp(b, 12, SKY.slice(12), [0, 1.5, 3], 38, 0.55); riser(b, 'fx', 32, 1.6, 0.35); riser(b, 'fx', 64, 1.6, 0.4);
}
export default {
  ...SECTOR, bpm: 160, key: 'B',
  sections: { lift: { bars: 4, skip: 3, play: sector(lift) }, works: { bars: 16, play: sector(works) }, above: { bars: 8, play: sector(above) }, heroic: { bars: 16, play: sector(heroic) } },
  form: { order: ['lift', 'works', 'above', 'heroic'], loop: 1 },
};
