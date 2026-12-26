import { voice } from '../lib/band.mjs';
import { HAUL, SHANTY, SHANTY_REPLY } from './motif.mjs';
import { SECTOR, beats, crash, drumTimp, each, from, held, line, riser, rootNear, sector, shift, under } from './common.mjs';

const T = 1 / 3, sea = text => line(text, T);
const ROLL = { k: 'X.....x.....', S: '......X.....', 4: 'x..x.x......', m: 'x..x..x..x..' }, ROLL2 = { k: 'X.....x..x..', S: '......X....x', 3: '...x.x......', m: 'x..x..x..x..' };
const HEAVE = { k: 'X..X..x..x..', s: '...X.....X..', 4: 'x....x......', b: 'x..x..x..x..' }, HEAVE2 = { k: 'X..x..X..x.x', s: '...X.....X..', 3: '.....x...x..', b: 'x..x..x..x..' };
const SURGE = { k: 'X.....x.....', s: 'X.xX.xX.xXxX', 2: '..x..x......', 4: '......x..x..' };
const DECK = { P: 'X.....X.....', p: 'x..x.xx..x.x', a: 'x.ox.ox.ox.o' }, DECK2 = { P: 'X.....X..x..', p: 'x..x..x.xx..', a: 'x.ox.ox.ox.o' };
const LURCH = () => [[0, 0.62, 0, 1], [2 * T, T, 0, 0.7], [1, 0.62, 0, 0.85], [1 + 2 * T, T, 7, 0.7], [2, 0.62, 0, 1], [2 + 2 * T, T, 0, 0.7], [3, 0.62, 12, 0.8], [3 + 2 * T, T, 7, 0.75]];
const DRONE = i => (i % 2 ? [[0, 1.9, 0, 0.85], [2, 1.6, 7, 0.7]] : [[0, 2.6, 0, 0.95], [2 + 2 * T, T, 0, 0.7], [3, 0.9, 7, 0.75]]);
const chug = (list, v = 1) => list.flatMap((c, i) => [0, 1, 2, 3].flatMap(q => [{ b: i * 4 + q, d: 0.55, p: rootNear(c, 40, false), v, tones: [0, 7, 12] }, { b: i * 4 + q + 2 * T, d: 0.28, p: rootNear(c, 40, false), v: 0.72 * v, m: true, tones: [0, 7] }]));
const waves = (list, low, v = 0.6) => list.flatMap((c, i) => { const t = voice(c, low, 5); return [0, 1, 2, 3, 2, 1, 0, 1, 2, 4, 3, 1].map((k, s) => ({ b: i * 4 + s * T, d: 0.3, p: t[k], v: v * (s % 3 ? 0.7 : 1) })); });
function crew(b) { b.tracks.get('choir').gain = -2.5; b.tracks.get('perc').gain = -4.5; b.tracks.get('horns').gain = -4; b.track('shipbell', { stem: 'core', gain: -9, eq: [['hp', 300, 0.7], ['lp', 6000, 0.6]], send: { hall: -6 } }); }
const strike = (b, bar, twice = true) => b.play('bell', 'shipbell', bar, sea(twice ? 'E5:2 E5:10' : 'E5:12'), { tau: 1.6, soft: 0.2, loose: 2 });

function watch(b) {
  crew(b); strike(b, 0); strike(b, 2, false); beats(b, 4, i => b.drums('perc', i, { P: 'X.....x.....', p: i > 1 ? '...x.x...xxx' : '.........x.x' })); b.drums('kit', 3, SURGE);
  b.play('choir', 'choir', 0, sea('E3:24 | E3:12 | D#3:12'), { vowel: 'oh', attack: 0.4 }); b.play('choir', 'choir', 0, sea('B3:24 | B3:12 | B3:12'), { vowel: 'oh', attack: 0.4 }); b.play('strings', 'celli', 0, line('E2:16 | E2:8 | B2:8'), { kind: 'celli', trem: 0.4, attack: 0.3 }); b.sub('sub', 0, line('E2:16 | E2:8 | B1:8'));
  b.play('brass', 'horns', 1, sea('B3:4 E4:5 F#4:3 | B4:9 r:3'), { kind: 'horns' }); riser(b, 'fx', 16, 2.2, 0.4);
}
const CALL = ['Em', 'G', 'Bm', 'Em', 'Em', 'G', 'D7', 'B', 'C', 'D', 'Em', 'Em', 'Am', 'C', 'B', 'B'];
function shanty(b) {
  crew(b); strike(b, 0); beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? SURGE : i < 8 ? (i % 2 ? ROLL2 : ROLL) : i % 2 ? HEAVE2 : HEAVE); b.drums('perc', i, i % 2 ? DECK2 : DECK); if (i % 8 === 0) crash(b, i); });
  const m = sea(SHANTY), reply = sea(SHANTY_REPLY); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns', feel: { bend: 0.5 } }); b.play('brass', 'trpts', 8, from(m, 32, 0, 0.85), { kind: 'trumpets' }); b.play('strings', 'vlns', 0, m, { attack: 0.05, vel: 0.85 }); b.lead('ldsyn', 8, from(m, 32), { cutoff: 420, open: 2100, sub: 0.7, feel: { bend: 0.3 } });
  b.play('choir', 'choir', 0, reply, { vowel: 'oh', vel: 1.05, attack: 0.04 }); b.play('choir', 'choir', 0, shift(reply, 0, -12), { vowel: 'oh', vel: 0.8, attack: 0.04 }); b.play('brass', 'bones', 0, shift(reply, 0, -12), { kind: 'trombones', vel: 0.8 });
  b.play('choir', 'choir', 8, sea('G3:12 | A3:12 | B3:12 | B3:12 | C4:12 | C4:12 | B3:12 | D#4:12'), { vowel: 'oh', vel: 0.8 }); b.play('strings', 'celli', 0, line('E3:4 B2:4 | G2:4 D3:4 | F#3:4 D3:4 | E3:8 | E3:4 B2:4 | G2:4 B2:4 | A2:4 D3:4 | B2:8 | C3:4 E3:4 | D3:4 F#3:4 | E3:4 G3:4 | E3:8 | A2:4 E3:4 | C3:4 G3:4 | B2:4 F#3:4 | D#3:4 F#3:4'), { kind: 'celli', attack: 0.08 });
  b.bass('bass', 0, each(CALL, i => (i < 8 ? DRONE(i) : LURCH())), { bright: 0.75 }); under(b, CALL); b.power('rhy', 0, held(CALL.slice(0, 8), 40, 0.7)); b.power('rhy', 8, chug(CALL.slice(8))); drumTimp(b, 0, CALL, [0, 2, 2 + 2 * T], 38, 0.55); riser(b, 'fx', 32, 1.6, 0.35); riser(b, 'fx', 64, 1.6, 0.4);
}
function lightship(b) {
  crew(b); const c = ['Em9', 'Em9', 'Cmaj7', 'Cmaj7', 'Am9', 'Am9', 'B7sus4', 'B7']; for (const i of [0, 2, 4, 6]) strike(b, i, i === 0);
  beats(b, 8, i => b.drums('perc', i, { P: i % 2 ? '' : 'x...........', p: i > 3 ? '......o..o.x' : '.........-.o', a: i > 3 ? 'o.-o.-o.-o.-' : '' })); b.chords('pad', 'pad', 0, c.map(x => [x, 4]), { low: 50, attack: 0.7, release: 0.9, cutoff: 850, motion: 350, v: 0.85 }); under(b, c, 0.6);
  b.play('strings', 'vlns', 0, line('B5:8 | F#5:8 | G5:8 | E5:8 | C6:8 | B5:8 | A5:8 | F#5:4 D#5:4'), { trem: 0.35, attack: 0.6, release: 0.5, vel: 0.5 }); b.play('pluck', 'arp', 0, waves(c, 59, 0.4).filter((n, i) => i % 3 !== 1), { scatter: 0.5, cutoff: 380, open: 1900 });
  b.play('brass', 'horns', 0, sea('r:6 B3:6 | E4:8 F#4:4 | B4:14 A4:4 G4:6 | F#4:9 G4:3 | E4:12 | F#4:8 E4:4 | D#4:12'), { kind: 'horns', attack: 0.07, release: 0.25, vel: 0.95 }); b.play('choir', 'choir', 4, sea('C3:24 | B2:12 | B2:12'), { vowel: 'oo', attack: 0.4, vel: 0.8 }); b.bass('bass', 0, each(c, i => (i % 2 ? [] : [[0, 5, 0, 0.7]])));
  b.drums('kit', 6, { k: 'x.....x.....', 4: '...x.x...x.x' }); b.drums('kit', 7, { k: 'x..x..x..x..', s: '...o.ox.xXxX', 4: 'x..x..x.....' }); riser(b, 'fx', 32, 2.6, 0.45);
}
const SONG = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B', 'Em', 'Em', 'G', 'G', 'D', 'Bm', 'C', 'B'];
function haul(b) {
  crew(b); strike(b, 0); beats(b, 16, i => { b.drums('kit', i, i % 8 === 7 ? SURGE : i % 2 ? HEAVE2 : HEAVE); b.drums('perc', i, i % 2 ? DECK2 : DECK); if (i % 4 === 0) crash(b, i, i % 8 ? 'c' : 'C'); });
  const m = sea(HAUL); b.play('choir', 'choir', 0, m, { vowel: 'ah', vel: 0.95, attack: 0.04 }); b.play('choir', 'choir', 0, shift(m, 0, -12), { vowel: 'oh', vel: 1, attack: 0.04 }); b.play('brass', 'horns', 0, shift(m, 0, -12), { kind: 'horns' }); b.play('strings', 'vlns', 0, m, { attack: 0.05 }); b.lead('ldsyn', 0, m, { cutoff: 420, open: 2300, sub: 0.7, feel: { bend: 0.3 } }); b.guitarLead('ldgtr', 0, shift(m, 0, -12), { pan: 0.1, feel: { bend: 0.2 } }); b.play('brass', 'trpts', 8, from(m, 32), { kind: 'trumpets' });
  b.play('strings', 'ost', 0, waves(SONG, 52, 0.62), { kind: 'violas', attack: 0.012, release: 0.05, marcato: 0.6, vib: 0 }); b.play('strings', 'celli', 0, line('E3:4 G3:4 | C3:4 G3:4 | G2:4 D3:4 | F#3:4 A3:4 | E3:4 B3:4 | C3:4 E3:4 | A2:4 C3:4 | B2:4 D#3:4 | E3:8 | G3:4 E3:4 | G3:8 | B3:4 G3:4 | A3:4 F#3:4 | D3:4 B2:4 | C3:4 E3:4 | D#3:4 F#3:4'), { kind: 'celli', attack: 0.08 });
  b.play('brass', 'bones', 0, sea('E3:6 E3:6 | C3:6 C3:6 | G3:6 G3:6 | D3:6 F#3:6 | E3:6 E3:6 | C3:6 E3:6 | A3:6 E3:6 | B2:6 D#3:6 | E3:12 | E3:12 | G3:12 | G3:12 | F#3:12 | D3:12 | C3:12 | B2:12'), { kind: 'trombones', vel: 0.8 }); b.bass('bass', 0, each(SONG, LURCH), { bright: 0.75 }); under(b, SONG); b.power('rhy', 0, chug(SONG)); drumTimp(b, 0, SONG, [0, 1, 2, 3], 38, 0.55); riser(b, 'fx', 32, 1.6, 0.35); riser(b, 'fx', 64, 1.8, 0.45);
}
export default {
  ...SECTOR, bpm: 144, key: 'Em', loudness: -14.1,
  sections: { watch: { bars: 4, skip: 3, play: sector(watch) }, shanty: { bars: 16, play: sector(shanty) }, lightship: { bars: 8, play: sector(lightship) }, haul: { bars: 16, play: sector(haul) } },
  form: { order: ['watch', 'shanty', 'lightship', 'haul'], loop: 1 },
};
