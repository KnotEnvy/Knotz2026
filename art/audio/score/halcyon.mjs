import { HALCYON_SONG, HALCYON_TRUE, slow } from './motif.mjs';
import { arpNotes } from './sector1.mjs';
import { BOSS, DRIVE, beats, boss, crash, drumTimp, each, from, line, powers, riser, shift, stab, under, until } from './common.mjs';

const GLIDE = { k: 'X.......X.......', m: '..x...x...x...x.', x: '....x.......x...', g: '......-....-..-.' }, GLIDE2 = { k: 'X.....x.X.......', m: '..x...x...x...x.', x: '....x.......x..-', g: '..-......-....-.' };
const FLIGHT = { k: 'X.....x.X.x.....', s: '....X.......X...', m: 'x.x.x.x.x.x.x.x.' }, FLIGHT2 = { k: 'X..x..x.X.....x.', s: '....X.......X..x', m: 'x.x.x.x.x.x.x.x.' };
const RAID = { k: 'X.x.X.x.X.x.X.x.', s: '....X.......X...', b: 'x...x...x...x...' }, RAID2 = { k: 'XxX.X.xxX.x.XxX.', s: '....X..x....X.xx', b: 'x...x...x...x...' };
const TURN = { k: 'X...X...X...X.X.', s: '....x.xXx.xXXxXX', 1: 'x...............', 2: '..xx............', 3: '........x..x....' };
const wings = b => { for (const [name, pan] of [['wingL', -0.85], ['wingC', 0], ['wingR', 0.85]]) b.track(name, { stem: 'full', gain: -3.5, group: 'lead', pan, eq: [['hp', 240, 0.7], ['pk', 1200, 0.8, 2], ['lp', 5600, 0.6]], send: { plate: -13, echo: -16 } }); b.tracks.get('vlns').gain = -4; };
function weave(b, bar, notes, chords, v = 1) {
  const places = [['wingL', -0.8], ['wingC', 0], ['wingR', 0.8]], play = (k, list, o) => b.play('pluck', places[k][0], bar, list, { pan: places[k][1], loose: 2, ...o });
  places.forEach((_, k) => {
    play(k, notes.filter((n, i) => i % 3 === k).flatMap(n => { const count = Math.max(1, Math.round(n.full / 0.75)); return Array.from({ length: count }, (_, i) => ({ b: n.b + i * 0.75, d: i ? 0.3 : Math.min(0.7, n.d), p: n.p, v: v * (i ? 0.62 * 0.86 ** i : 1) })); }), { cutoff: 620, open: 4000, tau: 0.13 });
    play(k, arpNotes(chords, ['0..2..1..3..2..1', '.2..1..3..2..0..', '..1..3..0..1..2.'][k], 59, 0.34 * v), { cutoff: 420, open: 2100, tau: 0.06 });
  });
}
function enter(b) {
  wings(b); weave(b, 0, line('F#4:3 B4:3 C#5:2 | F#5:8'), ['Bm', 'F#'], 0.95); b.drums('kit', 0, { k: 'X...............', C: 'X...............' }); b.drums('kit', 1, { k: 'X.......X.X.X.X.', s: '........x.xxXXXX' }); b.play('timp', 'timp', 0, line('B1:4^ B1:4 | F#2:2 F#2:2 F#2:1 F#2:1 F#2:1 F#2:1'));
  b.play('strings', 'vlns', 0, line('B5:8 | A#5:8'), { attack: 0.1, vel: 0.9 }); b.play('brass', 'horns', 0, line('B3:8 | C#4:8'), { kind: 'horns' }); b.bass('bass', 0, line('B1:8^ | F#2:8')); b.sub('sub', 0, line('B1:8 | F#2:8')); riser(b, 'fx', 8, 1.3, 0.4);
}
const AIR = ['Bm', 'D', 'A', 'F#', 'Bm', 'Bm/D', 'G', 'F#', 'G', 'A', 'Bm', 'Bm', 'Em', 'G', 'Em/G', 'F#7'];
function glide(b) {
  wings(b); beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? TURN : i < 8 ? (i % 2 ? GLIDE2 : GLIDE) : i % 2 ? FLIGHT2 : FLIGHT); b.drums('perc', i, { a: 'x.o.x.o.x.o.x.o.', p: i % 2 ? '......x.....x...' : 'X.....x.........' }); if (i % 8 === 0) crash(b, i, i ? 'C' : 'c'); }); const m = line(HALCYON_SONG);
  weave(b, 0, m, AIR); b.play('strings', 'vlns', 8, from(m, 32), { attack: 0.07, vel: 0.95 }); b.lead('ldsyn', 8, from(m, 32), { open: 2600, sub: 0.5 }); b.play('strings', 'vlns', 0, line('B5:8 | A5:8 | E5:8 | F#5:8 | B5:8 | D6:8 | B5:8 | C#6:8'), { attack: 0.25, release: 0.3, vel: 0.55 });
  b.play('strings', 'celli', 0, line('B2:4 F#3:4 | D3:4 A3:4 | A2:4 E3:4 | F#2:4 C#3:4 | B2:4 D3:4 | D3:4 F#3:4 | G2:4 D3:4 | F#2:4 A#2:4 | G2:4 B2:4 | A2:4 C#3:4 | B2:4 F#3:4 | D3:4 B2:4 | E3:4 B2:4 | G2:4 D3:4 | G3:4 E3:4 | F#3:4 A#3:4'), { kind: 'celli', attack: 0.09 });
  b.bass('bass', 0, each(AIR, i => (i < 8 ? [[0, 1.4, 0, 0.9], [1.5, 0.45, 0, 0.65], [2.5, 0.9, 7, 0.7], [3.5, 0.45, 12, 0.6]] : DRIVE()), 30)); under(b, AIR, 0.75, 30); b.power('rhy', 8, powers(AIR.slice(8), 'm1 m1 m1 m1 m1 m1 a2', 40)); b.chords('pad', 'pad', 0, AIR.map(x => [x, 4]), { low: 52, attack: 0.1, release: 0.4, cutoff: 1200, v: 0.7 }); riser(b, 'fx', 32, 1.3, 0.35); riser(b, 'fx', 64, 1.3, 0.4);
}
function bays(b) {
  wings(b); const c = ['Bm', 'C', 'Bm', 'C', 'Em', 'G', 'C#m7b5', 'F#']; beats(b, 8, i => { b.drums('kit', i, i === 7 ? TURN : i % 2 ? RAID2 : RAID); b.drums('perc', i, { P: 'X.....X.....X...' }); if (i % 2 === 0) crash(b, i, i % 4 ? 'c' : 'C'); });
  const m = line('B4:2 B4:1 F#5:5 | G5:2 G5:1 E5:5 | B4:2 B4:1 F#5:5 | G5:2 A5:1 B5:5 | G5:2 B5:1 E6:5 | D6:2 B5:1 G5:5 | E5:3 G5:3 B5:2 | A#5:8'); weave(b, 0, m, c); b.play('brass', 'trpts', 0, m, { kind: 'trumpets' }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' });
  stab(b, 0, "B2:3^ B2:3^ B2:2^ | C3:3^ C3:3^ C3:2^ | B2:3^ B2:3^ B2:2^ | C3:3^ C3:3^ C3:2^ | E3:3^ E3:3^ E3:2^ | G3:3^ G3:3^ G3:2^ | E3:3^ E3:3^ E3:2^ | F#3:3^ F#3:3^ F#3:2^"); b.bass('bass', 0, each(c, () => Array.from({ length: 16 }, (_, k) => [k / 4, 0.22, k % 8 === 6 ? 12 : 0, k % 4 ? 0.62 : 1]), 30), { bright: 0.8 }); under(b, c, 0.9, 30); b.power('rhy', 0, powers(c, 'a1 m1 m1 a1 m1 m1 a2', 40)); drumTimp(b, 0, c, [0, 1.5, 3], 38, 0.7);
  b.play('strings', 'vlns', 0, line('D5:8 | E5:8 | D5:8 | E5:8 | B5:8 | B5:8 | G5:8 | F#5:8'), { trem: 0.6, vel: 0.8 }); riser(b, 'fx', 32, 1.3, 0.45);
}
function eclipse(b) {
  wings(b); const dark = ['Bm', 'Bm', 'Bm', 'D', 'F#', 'F#7', 'G', 'F#'], light = ['Bm', 'Bm/D', 'A', 'F#', 'G', 'A', 'Em', 'F#'], c = [...dark, ...light];
  beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? TURN : i < 8 ? { k: 'X.....X...x.....', S: '........X.......', 4: i % 2 ? '..x..x......x.xx' : '..x..x......x...' } : i % 2 ? RAID2 : RAID); b.drums('perc', i, { P: 'X.....X.....X...', p: i > 7 ? 'x..x..x.x..x..x.' : '' }); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  const low = line(`${slow('F#3:3 B3:3 C#4:2 | F#4:5 E4:1 D4:2')} | C#4:16 | B3:3 D4:3 G4:2 | F#4:4 A#3:4`); [['left', -12], ['horns', 0], ['right', -12]].forEach(([track, down], k) => b.play('brass', track, 0, shift(low.filter((n, i) => i % 3 === k), 0, down), { kind: k === 1 ? 'horns' : 'trombones', attack: 0.04, block: true, vel: 1.1 })); b.play('brass', 'bones', 0, shift(low, 0, -12), { kind: 'trombones' }); b.play('strings', 'celli', 0, shift(low, 0, -12), { kind: 'celli', attack: 0.06 });
  b.play('choir', 'choir', 0, line('F#3:16 | F#3:8 | F#3:8 | A#3:8 | A#3:8 | B3:8 | A#3:8'), { vowel: 'oh', vel: 1 }); b.play('choir', 'choir', 0, line('B2:16 | B2:8 | D3:8 | F#2:8 | F#2:8 | G2:8 | F#2:8'), { vowel: 'oh', vel: 0.9 }); const m = shift(line(HALCYON_TRUE), 0, -12), high = line(HALCYON_TRUE);
  weave(b, 8, m, light); b.play('strings', 'vlns', 8, until(high, 32), { attack: 0.05 }); b.lead('ldsyn', 8, m, { open: 3000, sub: 0.6 }); b.play('brass', 'trpts', 8, m, { kind: 'trumpets' }); b.play('choir', 'choir', 8, line('D5:8 | F#5:8 | E5:8 | C#5:8 | D5:8 | E5:8 | G5:8 | F#5:8'), { vel: 0.7 });
  b.bass('bass', 0, each(c, i => (i < 8 ? [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.85], [3, 0.9, 7, 0.75]] : DRIVE()), 30), { bright: 0.75 }); under(b, c, 0.9, 30); b.power('rhy', 0, dark.map((x, i) => ({ b: i * 4, d: 3.8, p: { Bm: 47, D: 50, F: 42, G: 43 }[x[0] === 'B' ? 'Bm' : x[0]], v: 0.8 }))); b.power('rhy', 8, powers(light, 'a3 a3 a2', 40)); drumTimp(b, 0, c, [0, 1.5, 3], 38, 0.6); riser(b, 'fx', 32, 1.8, 0.5); riser(b, 'fx', 64, 1.3, 0.4);
}
export default {
  ...BOSS, bpm: 180, key: 'Bm',
  sections: { enter: { bars: 2, play: boss(enter) }, glide: { bars: 16, play: boss(glide) }, bays: { bars: 8, play: boss(bays) }, eclipse: { bars: 16, play: boss(eclipse) } },
  form: { order: ['enter', 'glide'], loop: 1 }, phases: { 1: ['glide'], 2: ['bays', 'glide'], 3: ['eclipse', 'bays'] },
};
