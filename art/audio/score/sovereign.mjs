import { DOOM, MIRROR, MIRROR_LOW, THEME_A2, VILLAIN } from './motif.mjs';
import { arpNotes, FILL_L, RIDE1, RIDE2 } from './sector1.mjs';
import { BOSS, DRIVE, beats, boss, crash, drumTimp, each, from, line, powers, riser, shift, under, until } from './common.mjs';

const HUNT = { k: 'X.xX..x.X.xX..x.', s: '....X.......X...', h: 'x...x...x...x...' }, PRESS = { k: 'X...X...X...X...', s: '....x.......x..-', m: '..x...x...x...x.' }, FALLS = { k: 'X.....X.....X...', S: '........X.......', 4: 'X..x..x.X..x..x.' }, WINGS = { k: 'X.....x.X.x.....', s: '....X.......X...', m: 'x.x.x.x.x.x.x.x.' };
const DARK = { k: 'X.x.x.x.X.x.x.x.', S: '....X.......X...', b: 'x...x...x...x...' }, DARK2 = { k: 'X.xxX.x.X.xxX.x.', S: '....X.......X..x', b: 'x...x...x...x...' };
const DROP = { k: 'X.x.x.x.X.x.x.x.', s: 'X...X...x.x.xxXX', 2: '......xx........', 3: '..........xx....', 4: '........x.......' };
function glassy(b) { b.track('glass', { stem: 'full', gain: -13, eq: [['hp', 500, 0.7], ['lp', 6500, 0.6]], send: { hall: -8, echo: -14 } }); for (const n of ['wingL', 'wingC', 'wingR']) b.track(n, { stem: 'full', gain: -4, group: 'lead', eq: [['hp', 240, 0.7], ['lp', 5600, 0.6]], send: { plate: -13, echo: -16 } }); }

function enter(b) {
  glassy(b); b.drums('kit', 0, { k: 'X.......X.......', C: 'X...............', 4: 'X.......X.......' }); b.drums('kit', 1, { k: 'X...X...X.X.X.X.', s: '........xxxxXXXX', C: '................' }); b.play('timp', 'timp', 0, line('D2:4^ D2:4^ | A1:1 A1:1 A1:1 A1:1 D2:1 D2:1 A1:1 A1:1')); b.bass('bass', 0, line('D2:8^ | D2:4 A1:4')); b.sub('sub', 0, line('D2:8 | D2:4 A1:4')); b.power('rhy', 0, [{ b: 0, d: 3.8, p: 38, v: 1 }, { b: 4, d: 1.9, p: 38, v: 1 }, { b: 6, d: 1.9, p: 45, v: 1 }]);
  b.play('brass', 'trpts', 0, line('A4:3 D5:3 E5:2 | A5:8'), { kind: 'trumpets' }); b.play('brass', 'bones', 0, line('D4:3 A3:3 G3:2 | D3:8'), { kind: 'trombones' }); b.play('brass', 'horns', 0, line('D4:3 A3:3 G3:2 | E4:8'), { kind: 'horns' }); b.play('bell', 'glass', 0, line('A5:3 D6:3 E6:2 | A6:8'), { tau: 1.4, soft: 0.3 }); riser(b, 'fx', 8, 1.4, 0.45);
}
function memories(b) {
  glassy(b); const c = ['Dm', 'F', 'C', 'Bb', 'Dm', 'Dm/A', 'C', 'A', 'Dm', 'Dm', 'Gm', 'Eb', 'Dm', 'F', 'C', 'A7'];
  beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? DROP : [HUNT, PRESS, FALLS, WINGS][i >> 2]); if (i % 4 === 0) crash(b, i, i ? 'c' : 'C'); b.drums('perc', i, { P: 'X.......X.......' }); if (i >> 2 === 1) b.drums('metal', i, { A: '..x.....x....x..', D: '....X.......X...' }); });
  b.bass('bass', 0, each(c, i => (i < 4 ? DRIVE() : i < 8 ? [0, 0.75, 1, 1.75, 2, 2.75, 3, 3.5].map((q, k) => [q, k % 2 ? 0.24 : 0.45, k === 6 ? 12 : 0, k % 2 ? 0.7 : 1]) : i < 12 ? [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.9], [3, 0.9, 12, 0.85]] : [[0, 1.9, 0, 1], [2, 1.9, 0, 0.9]]), 33), { bright: 0.75 }); under(b, c, 0.85, 33); b.power('rhy', 0, powers(c.slice(0, 12), 'm1 m1 m1 m1 m1 m1 a2', 38)); drumTimp(b, 8, c.slice(8, 12), [0, 1.5, 3], 38, 0.75);
  const v = until(line(VILLAIN), 12); b.play('brass', 'horns', 0, shift(v, 0, -12), { kind: 'horns' }); b.play('brass', 'bones', 0, shift(v, 0, -12), { kind: 'trombones' }); b.lead('ldsyn', 0, v, { cutoff: 1000, open: 2600, sub: 0.6 }); b.play('brass', 'trpts', 3, line('D5:3^ D5:3 F5:2'), { kind: 'trumpets' });
  const forge = line('A3:3 D4:3 E4:2 | A4:5 G4:1 F4:1 E4:1 | E4:6 D4:2 | C#4:6 A3:2'); b.play('brass', 'left', 4, forge, { kind: 'trombones' }); b.play('brass', 'right', 5, until(forge, 8).concat(shift(line('E4:3 A4:5'), 8)), { kind: 'trombones' });
  const falls = line('D5:3 A4:3 G4:2 | D4:5 Eb4:1 F4:2 | G4:8 | Bb4:3 G4:3 Eb4:2'); b.play('brass', 'bones', 8, shift(falls, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 8, falls, { kind: 'horns' }); b.play('strings', 'vlns', 8, line('A5:16 | Bb5:16'), { trem: 0.6, vel: 0.8 });
  const wing = line('A4:3 D5:3 E5:2 | A5:5 G5:1 F5:2 | E5:8 | C#5:3 E5:3 G5:2'); ['wingL', 'wingC', 'wingR'].forEach((n, k) => b.play('pluck', n, 12, wing.filter((_, i) => i % 3 === k).flatMap(q => Array.from({ length: Math.max(1, Math.round(q.full / 0.75)) }, (_, i) => ({ b: q.b + i * 0.75, d: 0.4, p: q.p, v: i ? 0.5 * 0.86 ** i : 1 }))), { pan: k * 0.8 - 0.8, cutoff: 620, open: 4000, tau: 0.13, loose: 2 }));
  b.play('strings', 'vlns', 12, wing, { attack: 0.05, vel: 0.85 }); const deep = line('A2:12 D3:12 E3:8'); b.play('brass', 'bones', 12, shift(deep, 0, 0), { kind: 'trombones', attack: 0.07 }); b.play('strings', 'celli', 12, deep, { kind: 'celli' }); b.play('choir', 'choir', 12, line('F4:8 | A4:8 | G4:8 | G4:8'), { vowel: 'oh' }); riser(b, 'fx', 32, 1.4, 0.35); riser(b, 'fx', 64, 1.5, 0.45);
}
function stolen(b) {
  glassy(b); const c = ['Dm', 'Dm', 'C', 'A7', 'Dm', 'Gm', 'Bb', 'A']; beats(b, 8, i => { b.drums('kit', i, i === 7 ? DROP : i % 2 ? DARK2 : DARK); b.drums('perc', i, { P: 'X.....X.....X...', p: 'x..x..x.x..x..x.' }); if (i % 4 === 0) crash(b, i); });
  b.bass('bass', 0, each(c, () => Array.from({ length: 16 }, (_, k) => [k / 4, 0.22, k % 8 === 6 ? 12 : 0, k % 4 ? 0.62 : 1]), 33), { bright: 0.8 }); under(b, c, 0.9, 33); b.power('rhy', 0, powers(c, 'a1 m1 m1 a1 m1 m1 a1 m1', 38)); drumTimp(b, 0, c, [0, 1.5, 3], 38, 0.7);
  const m = line(MIRROR), low = line(MIRROR_LOW); b.play('brass', 'trpts', 0, m, { kind: 'trumpets', vel: 1.1 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('brass', 'bones', 0, low, { kind: 'trombones' }); b.play('strings', 'celli', 0, low, { kind: 'celli', attack: 0.05 }); b.play('bell', 'glass', 0, shift(m, 0, 12, 0.6), { tau: 0.6, soft: 0.3 });
  b.play('strings', 'vlns', 0, line('A5:16 | G5:8 | A5:8 | A5:8 | Bb5:8 | Bb5:8 | A5:8'), { trem: 0.6, vel: 0.75 }); b.play('choir', 'choir', 0, line('D4:16 | E4:8 | E4:8 | F4:8 | G4:8 | F4:8 | E4:8'), { vowel: 'oh' }); riser(b, 'fx', 32, 1.4, 0.45);
}
function dawnward(b) {
  glassy(b); const night = ['Dm', 'C', 'F', 'Dm', 'A', 'A7/C#', 'Bb', 'A7'], day = ['D', 'G', 'A', 'Bm', 'D/F#', 'G', 'C', 'A'], c = [...night, ...day];
  beats(b, 16, i => { b.drums('kit', i, i === 15 ? FILL_L : i === 7 ? DROP : i < 8 ? (i % 2 ? DARK2 : DARK) : i % 2 ? RIDE2 : RIDE1); b.drums('perc', i, { P: 'X.......X.......', ...(i > 7 ? { t: '....x.......x...', a: 'x.o.x.o.x.o.x.o.' } : {}) }); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  b.bass('bass', 0, each(c, DRIVE, 33), { bright: 0.75 }); under(b, c, 0.9, 33); b.power('rhy', 0, powers(c, 'a3 a3 a2', 38)); drumTimp(b, 0, c, [0, 1.5, 3], 38, 0.6); const doom = shift(line(DOOM), 0, -12); b.play('brass', 'bones', 0, shift(doom, 0, -12), { kind: 'trombones' }); b.play('brass', 'horns', 0, doom, { kind: 'horns' }); b.play('strings', 'celli', 0, shift(doom, 0, -12), { kind: 'celli', attack: 0.06 });
  const hero = line('r:2 D5:2 F5:2 A5:2 | G5:5 E5:3 | A5:3 C6:3 A5:2 | F5:3 A5:3 D6:2 | C#6:5 A5:3 | E6:3 C#6:3 A5:2 | D6:3 Bb5:3 F5:2 | E5:4 A5:4'); b.lead('ldsyn', 0, hero, { open: 3000 }); b.play('strings', 'vlns', 0, hero, { attack: 0.05 });
  const free = until(line(THEME_A2), 28).concat(shift(line('E6:8'), 28)); b.lead('ldsyn', 8, free, { open: 3400 }); b.play('strings', 'vlns', 8, free, { attack: 0.05 }); b.play('brass', 'trpts', 8, free, { kind: 'trumpets' }); b.play('brass', 'horns', 8, shift(free, 0, -12), { kind: 'horns' }); b.guitarLead('ldgtr', 8, free, { pan: 0.12 }); b.play('brass', 'bones', 8, line('D3:8 | G3:8 | A3:8 | F#3:8 | F#3:8 | G3:8 | G3:8 | A3:8'), { kind: 'trombones', vel: 0.8 });
  b.play('choir', 'choir', 0, line('A4:8 | G4:8 | C5:8 | A4:8 | C#5:8 | E5:8 | F5:8 | C#5:8 | D5:8 | D5:8 | E5:8 | D5:8 | F#5:8 | D5:8 | E5:8 | C#5:8'), { vel: 0.8 }); b.play('pluck', 'wingC', 8, arpNotes(day, '0.2.1.3.2.4.1.3.', 62, 0.45), { cutoff: 420, open: 2600, scatter: 0.6 }); riser(b, 'fx', 32, 2, 0.5); riser(b, 'fx', 64, 1.5, 0.4);
}
export default {
  ...BOSS, bpm: 160, key: 'Dm',
  sections: { enter: { bars: 2, play: boss(enter) }, memories: { bars: 16, play: boss(memories) }, stolen: { bars: 8, play: boss(stolen) }, dawnward: { bars: 16, play: boss(dawnward) } },
  form: { order: ['enter', 'memories'], loop: 1 }, phases: { 1: ['memories'], 2: ['stolen', 'memories'], 3: ['dawnward'] },
};
