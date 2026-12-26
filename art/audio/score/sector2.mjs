import { line, rootNear, shift } from '../lib/band.mjs';
import { BREAKER, HAMMER, HAMMER_LIFT, LAMPS, MOTIF_G, slow } from './motif.mjs';
import { arpNotes, powers, riser } from './sector1.mjs';
import { rig, STEM_CHAIN } from './rig.mjs';

const YARD = { k: 'X.....x...X.....', s: '....x.......x..-', h: 'x...x.x.x...x.x.', g: '..-....-.-o....-' }, YARD2 = { k: 'X..x..x...X..x..', s: '....x.......x...', h: 'x...x.x.x...x.xx', g: '.-.....o..-..o.-' };
const DOCK = { D: '....X.......X...', I: '..x..x....x..x.x', q: '......x.........' }, DOCK2 = { D: '....X.......X...', I: 'x..x......x.x..x', q: '..............x.' };
const RUN = { k: 'X.....x.X.x.....', s: '....X.......X...', b: 'x...x...x...x...', g: '..-....o.-.....-' }, RUN2 = { k: 'X..x..x...x..xx.', s: '....X.......X..x', b: 'x...x...x...x...', g: '.-.....o..-..o..' };
const TURN = { k: 'X.....x.X...X...', s: '....X...x.xxX...', 2: '..........x.....', 3: '...........x.x..', 4: '..............xX' };
const HAMMERED = ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Bb', 'Cm', 'D7'], LIFTED = ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Bb', 'Cm', 'F'];
const LAMPLIT = ['Bb', 'F/A', 'Gm', 'Eb', 'Bb', 'F/A', 'Eb', 'F', 'Gm', 'Eb', 'Bb/D', 'F', 'Cm', 'Eb', 'F', 'D7'];
const FIRM = { bend: 0.25, glide: 0.45 };
const low = c => rootNear(c, 31), each = (list, steps) => list.flatMap((c, i) => steps(i).map(([q, d, k, v]) => ({ b: i * 4 + q, d, p: low(c) + k, v })));
const GRIND = i => (i % 2 ? [[0, 0.7, 0, 1], [1.5, 0.45, 0, 0.8], [2, 0.45, 12, 0.7], [2.5, 0.9, 0, 0.95], [3.5, 0.45, 10, 0.8]] : [[0, 0.7, 0, 1], [0.75, 0.24, 0, 0.6], [1.5, 0.9, 0, 0.95], [2.5, 0.45, 12, 0.75], [3, 0.45, 7, 0.8], [3.5, 0.45, 0, 0.85]]);
const DRIVE = i => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k / 2, 0.44, [0, 0, 12, 0, 7, 0, 12, i % 2 ? 10 : 7][k], k % 3 ? 0.76 : 1]);
const under = (b, list, v = 0.8) => b.sub('sub', 0, list.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 31), v })));
const stab = (b, bar, text, kind = 'trombones', vel = 0.9) => b.play('brass', kind === 'trombones' ? 'bones' : 'trpts', bar, line(text), { kind, attack: 0.018, stab: 0.4, vel });

const QUAY = 'G5:1.5 D5:1.5 Bb5:1 | G5:1.5 D5:1.5 C6:1 | G5:1.5 D5:1.5 Bb5:1 | A5:1.5 D5:1.5 F#5:1';
function quay(b, bar, bells, blasts, v = 1) {
  b.track('quay', { stem: 'core', gain: -7, eq: [['hp', 300, 0.7], ['lp', 6500, 0.6]], send: { hall: -9 } });
  b.track('foghorn', { stem: 'core', gain: -3, send: { hall: -6 } });
  b.play('quay', 'quay', bar, line(bells), { vel: v, scatter: 0.4, loose: 8 });
  b.play('foghorn', 'foghorn', bar, line(blasts), { vel: v, pan: -0.25 });
}
function intro(b) {
  b.drums('metal', 0, { D: 'X...............', I: '..........o..o..' });
  b.drums('metal', 2, { D: 'X...............', I: '..........o..o..' });
  b.drums('metal', 3, { D: '........X...X.X.', I: '..o..o..x.x.xxxx' });
  b.drums('kit', 3, { k: 'X.......X.X.X.X.', s: '........o.oxxxXX', 3: '..........x.x...' });
  b.bass('bass', 0, each(['Gm', 'Gm', 'Gm', 'D7'], i => (i < 3 ? [[0, 3.5, 0, 0.9]] : GRIND(i))));
  b.sub('sub', 0, line('G1:16 | G1:8 | D2:8'));
  b.play('strings', 'celli', 0, line('G2:16 | G2:8 | F#2:8'), { kind: 'celli', trem: 0.45, attack: 0.3 });
  quay(b, 0, QUAY, 'G2:5 r:3 | r:8 | G2:3 r:1 D3:3 r:1 | D3:3 r:5');
  riser(b, 'fx', 16, 1.8, 0.35);
}
function hammer(b) {
  for (let i = 0; i < 8; i++) { b.drums('metal', i, i % 2 ? DOCK2 : DOCK); b.drums('kit', i, i === 7 ? TURN : i % 2 ? YARD2 : YARD); b.drums('perc', i, { p: i % 2 ? '......x.....x.x.' : 'X.....x.........' }); }
  b.drums('kit', 0, { c: 'X...............' }); b.bass('bass', 0, each(HAMMERED, GRIND), { bright: 0.75 }); under(b, HAMMERED);
  quay(b, 0, [QUAY, QUAY].join(' | '), 'r:8 | r:8 | r:8 | r:4 D3:4 | r:8 | r:8 | r:8 | r:4 D3:4', 0.62);
  b.power('rhy', 0, powers(HAMMERED, 'm1 m1 m1 a2 m1 m1 m1', 43)); b.play('brass', 'mutes', 0, line(HAMMER), { kind: 'trumpets', vel: 0.95 }); b.play('brass', 'horns', 4, shift(line(HAMMER).filter(n => n.b >= 15.4), -16), { kind: 'horns', vel: 0.85 });
  stab(b, 0, "G3:1'^ r:2 G3:1'^ r:4 | r:8 | Eb3:1'^ r:2 Eb3:1'^ r:4 | F3:1'^ r:2 F3:1'^ A3:1' C4:1' r:2 | G3:1'^ r:2 G3:1'^ r:4 | Bb3:1'^ r:2 Bb3:1'^ r:4 | C4:3^ C4:3 Eb4:2 | D4:3^ D4:3 F#3:2");
}
function hammer2(b) {
  for (let i = 0; i < 8; i++) { b.drums('metal', i, i % 2 ? DOCK2 : DOCK); b.drums('kit', i, i === 7 ? TURN : i % 2 ? RUN2 : RUN); b.drums('perc', i, { p: 'X.....x...X.....', a: 'x.o.x.o.x.o.x.o.' }); }
  b.drums('kit', 0, { C: 'X...............' }); b.drums('kit', 4, { c: 'x...............' }); b.bass('bass', 0, each(LIFTED, DRIVE), { bright: 0.75 }); under(b, LIFTED); b.power('rhy', 0, powers(LIFTED, 'a3 m1 m1 a3', 43));
  const m = line(HAMMER_LIFT); b.lead('ldsyn', 0, shift(m, 0, 12), { feel: FIRM, cutoff: 420, open: 2700, sub: 0.6 }); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.guitarLead('ldgtr', 4, shift(m.filter(n => n.b >= 15.4), -16, 12), { feel: FIRM, pan: 0.15 });
  b.play('strings', 'celli', 0, line('G3:6 F3:2 | D3:8 | Eb3:4 G3:4 | F3:6 A3:2 | Bb3:4 G3:4 | F3:4 D3:4 | Eb3:4 G3:4 | A3:4 C4:4'), { kind: 'celli', attack: 0.07 }); stab(b, 6, 'Eb4:3^ Eb4:3 G4:2 | F4:3^ F4:3 A4:2', 'trumpets', 0.8); riser(b, 'fx', 32, 1.7, 0.4);
}
function lamps(b) {
  for (let i = 0; i < 16; i++) { b.drums('kit', i, i % 8 === 7 ? TURN : i % 2 ? RUN2 : RUN); b.drums('metal', i, { D: i > 7 ? '....X.......X...' : '', A: i % 4 === 3 ? '..........x...x.' : i % 4 === 0 ? 'x...............' : '' }); b.drums('perc', i, { p: 'X.....x...x.....', ...(i > 7 ? { a: 'x.o.x.o.x.o.x.o.' } : {}) }); if (i % 4 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' }); }
  b.bass('bass', 0, each(LAMPLIT, i => (i < 8 ? [[0, 1.4, 0, 1], [1.5, 1.4, 0, 0.9], [3, 0.45, 7, 0.75], [3.5, 0.45, 12, 0.8]] : DRIVE(i)))); under(b, LAMPLIT); b.power('rhy', 0, powers(LAMPLIT, 'a3 a3 a2', 43));
  b.chords('pad', 'pad', 0, LAMPLIT.map(c => [c, 4]), { low: 50, count: 3, attack: 0.1, release: 0.35, cutoff: 1100, v: 0.7 });
  const m = line(LAMPS), rest = shift(m.filter(n => n.b >= 32), -32); b.lead('ldsyn', 0, m, { feel: FIRM, open: 3000 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.guitarLead('ldgtr', 8, rest, { feel: FIRM, pan: 0.12 }); b.play('strings', 'vlns', 12, shift(rest.filter(n => n.b >= 16), -16, 0, 0.9), { attack: 0.06 });
  b.play('strings', 'celli', 0, line('F3:4 D3:4 | C3:4 F3:4 | D3:4 G3:4 | Bb3:4 G3:4 | F3:4 Bb3:4 | A3:4 C4:4 | G3:4 Bb3:4 | A3:8 | G3:4 Bb3:4 | G3:4 Eb3:4 | F3:4 Bb3:4 | C4:4 A3:4 | G3:4 C4:4 | G3:4 Bb3:4 | A3:4 C4:4 | D4:4 A3:4'), { kind: 'celli', attack: 0.08 });
  b.play('brass', 'trpts', 7, line('F4:2 A4:2 C5:2 F5:2^'), { kind: 'trumpets', vel: 0.8 }); b.play('brass', 'trpts', 12, line('C5:3 Eb5:3 G5:2 | G5:3 G5:3 Bb5:2 | A5:8 | F#5:2 D5:2 A4:4'), { kind: 'trumpets', vel: 0.72 }); b.play('brass', 'bones', 8, line('G3:8 | Eb3:8 | D3:8 | F3:8 | C3:8 | Eb3:8 | F3:8 | D3:8'), { kind: 'trombones', vel: 0.8 });
}
function lighthouse(b) {
  b.track('beam', { stem: 'core', gain: -7, fx: ([l, r]) => { const turn = 8 * b.beat; for (let i = 0; i < l.length; i++) { const u = (i / 48000 / turn) % 1, m = (l[i] + r[i]) * 0.6, near = 0.25 + 0.75 * Math.sin(Math.PI * u) ** 2; l[i] = m * Math.cos(u * Math.PI / 2) * near; r[i] = m * Math.sin(u * Math.PI / 2) * near; } return [l, r]; }, send: { hall: -7 } });
  const c = ['Gm9', 'Gm9', 'Ebmaj7', 'Ebmaj7', 'D7sus4', 'D7sus4', 'Cm7', 'D7'];
  b.play('strings', 'beam', 0, [0, 1, 2, 3].map(i => ({ b: i * 8, d: 7.8, p: i === 3 ? 72 : 74, v: 0.9 })), { attack: 0.9, release: 0.7, block: true }); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 50, attack: 0.6, release: 0.8, cutoff: 850, motion: 300, v: 0.85 }); under(b, c, 0.65);
  b.track('keys', { stem: 'core', gain: -8, eq: [['lp', 4200, 0.6]], send: { hall: -8, echo: -12 } }); b.play('epiano', 'keys', 0, arpNotes(c, '..2...4..1...3..', 62, 0.42).map(n => ({ ...n, d: 1.1 })), { scatter: 0.5, loose: 11 });
  b.play('brass', 'mutes', 0, line(slow(MOTIF_G)), { kind: 'trumpets', vel: 0.72, attack: 0.06, release: 0.2 }); b.play('strings', 'celli', 4, line('D3:8 | G3:8 | G3:8 | F#3:8'), { kind: 'celli', attack: 0.3, release: 0.4, vel: 0.7 });
  for (let i = 0; i < 8; i++) { b.drums('metal', i, { D: i % 2 ? '' : 'o...............', I: i % 2 ? '..........-..-..' : '' , q: i % 4 === 3 ? '........o.......' : '' }); b.drums('perc', i, { p: 'x.........o.....', ...(i > 3 ? { a: 'o.-.o.-.o.-.o.-.' } : {}) }); }
  b.drums('kit', 4, { k: 'x.........x.....' }); b.drums('kit', 5, { k: 'x.......x.x.....', x: '....o.......o...' }); b.drums('kit', 6, { k: 'X...x...X...x...', h: 'x.o.x.o.x.o.x.o.' }); b.drums('kit', 7, { k: 'X...X...X.X.X.X.', s: '....o.o.oxoxxxXX', 3: '............x.x.' }); b.bass('bass', 4, each(c.slice(4), i => (i < 2 ? [[0, 3, 0, 0.7]] : DRIVE(i)))); riser(b, 'fx', 32, 3, 0.45);
}
function breaker(b) {
  const a = ['Gm', 'F/A', 'Bb', 'Eb', 'F', 'D7/F#', 'Cm', 'D7'], z = ['Gm', 'Eb', 'F', 'Cm', 'Gm', 'F', 'Eb', 'D7'], swell = { k: 'X.....x...x.....', S: '........X.......', 4: '..............xx', b: 'x.......x.......' }, swell2 = { k: 'X.........x..x..', S: '........X.......', 3: '...........x....', b: 'x.......x.......' };
  for (let i = 0; i < 16; i++) { b.drums('kit', i, i % 8 === 7 ? TURN : i < 8 ? (i % 2 ? swell2 : swell) : i % 2 ? RUN2 : RUN); b.drums('metal', i, i < 8 ? { D: '........X.......', I: i % 2 ? '..o..o.....o..o.' : '' } : i % 2 ? DOCK2 : DOCK); b.drums('perc', i, { P: i < 8 ? 'X.....X.........' : 'X.......X.......' }); if (i % 4 === 0) b.drums('kit', i, { [i % 8 ? 'c' : 'C']: 'X...............' }); }
  b.bass('bass', 0, each(a, () => [[0, 1.4, 0, 1], [1.5, 0.9, 0, 0.85], [2.5, 0.45, 12, 0.7], [3, 0.9, 7, 0.8]])); b.bass('bass', 8, each(z, DRIVE), { bright: 0.75 }); under(b, [...a, ...z], 0.85);
  b.power('rhy', 0, a.map((c, i) => ({ b: i * 4, d: 3.8, p: rootNear(c, 41, false), v: 0.85 }))); b.power('rhy', 8, powers(z, 'a3 m1 m1 a3', 43));
  const m = line(BREAKER); b.play('brass', 'horns', 0, m, { kind: 'horns' }); b.play('brass', 'bones', 0, shift(m.filter(n => n.b < 32), 0, 0, 0.9), { kind: 'trombones', attack: 0.05 }); b.lead('ldsyn', 0, shift(m, 0, 12), { feel: FIRM, cutoff: 420, open: 2600, sub: 0.6 }); b.play('brass', 'trpts', 12, shift(m.filter(n => n.b >= 48), -48, 12, 0.85), { kind: 'trumpets' });
  b.play('strings', 'ost', 0, arpNotes(a, '0121012101210121', 50, 0.62), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 }); b.play('strings', 'celli', 8, line('D3:4 G3:4 | G3:4 Bb3:4 | A3:4 F3:4 | G3:4 Eb3:4 | Bb3:4 D4:4 | A3:4 C4:4 | Bb3:4 G3:4 | F#3:4 A3:4'), { kind: 'celli', attack: 0.08 });
  b.play('timp', 'timp', 0, a.flatMap((c, i) => [0, 2.5, 3].map(q => ({ b: i * 4 + q, d: 1, p: rootNear(c, 38), v: q ? 0.55 : 0.8 })))); riser(b, 'fx', 32, 1.8, 0.4); riser(b, 'fx', 64, 1.8, 0.4);
}
const make = play => b => { rig(b, { base: 'core', drive: 'fire', lead: 'core', edge: 'fire' }); play(b); };
export default {
  bpm: 144, key: 'Gm', stems: ['core', 'fire'], chain: STEM_CHAIN, loudness: -14, master: [['pk', 3800, 0.6, 1.5], ['hs', 6200, 0.7, 5]],
  sections: { intro: { bars: 4, skip: 2, play: make(intro) }, hammer: { bars: 8, play: make(hammer) }, lamps: { bars: 16, play: make(lamps) }, lighthouse: { bars: 8, play: make(lighthouse) }, breaker: { bars: 16, play: make(breaker) }, hammer2: { bars: 8, play: make(hammer2) } },
  form: { order: ['intro', 'hammer', 'lamps', 'lighthouse', 'breaker', 'hammer2', 'lamps'], loop: 1 },
};
