import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { hz } from '../lib/dsp.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { smack } from './impacts.mjs';
import { N, phrase, shieldTone, thunk, tidy } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k;
const sheen = (p, from, to, len, gain, at = 0) => p.hiss(hump(len * 0.6, len * 0.25), null, { gain, at, sweep: ['bp', t => from * (to / from) ** Math.min(1, t / len), 0.6] });
const called = (seconds, notes, { knock = 0.45, wet, ...how } = {}, extra) => (r, take) => { const p = new Patch(seconds, r); thunk(p, knock); phrase(p, notes, how); extra?.(p, r, take); return tidy(p, wet); };

const power = called(0.6, 'A5 D6', { step: 0.05 }, (p, r, take) => { p.tone(glide(take ? 260 : 300, take ? 880 : 1040, 0.17, 1.3), hump(0.15, 0.035), { gain: 0.34, wave: 2.5 }); sheen(p, 900, 3400, 0.18, 0.25); });
function wingman(r, take) {
  const p = new Patch(1, r), k = j(r, 0.04), set = 0.5, near = t => (t < set ? (t / set) ** 1.6 : exp(t - set, 0.16)), note = t => k * (take ? 128 : 116) * (1.16 - 0.16 * ease(t / set));
  for (const [m, g] of [[1, 0.24], [2, 0.36], [3.01, 0.3], [4, 0.2], [6.02, 0.1]]) p.tone(t => m * note(t), t => near(t) * (0.72 + 0.28 * Math.sin(6.283 * 24 * t)), { gain: g, wave: 1.6 }); p.hiss(near, null, { gain: 0.4, colour: 'pink', sweep: ['bp', t => 700 + 1100 * near(t), 0.5] });
  clank(p, r, set, 0.45, 820 * k, 0.02); const q = new Patch(0.45, r); phrase(q, take ? 'E5 A5' : 'D5 A5', { step: 0.06, gain: 0.5, body: 0.4 }); return tidy(p.drive(1.3).add(q.c[0], 0.85, set + 0.01), 0.12);
}
function seeker(r, take) {
  const p = new Patch(0.62, r), k = j(r, 0.05); smack(p, r, 0.0016, 1300, 6500, 0.8); clank(p, r, 0.001, 0.5, 1450 * k, 0.012);
  p.tone(t => k * (take ? 720 : 640) * (1 + 0.5 * ease(t / 0.1)), t => ease(t / 0.01) * (1 - ease((t - 0.1) / 0.02)), { gain: 0.3, at: 0.035, len: 0.13, wave: 2.4 });
  smack(p, r, 0.003, 700, 5600, 1, 0.165); clank(p, r, 0.165, 0.9, 640 * k, 0.03); for (const at of [0.2, 0.275]) p.tone(hz(take ? 86 : 83), t => (1 - exp(t, 0.002)) * exp(t, 0.028), { gain: 0.42, at, len: 0.2 }); p.tone(hz(90), pop(0.07, 0.003), { gain: 0.4, at: 0.35 }); return tidy(p, 0.14);
}
const signature = called(0.78, 'D5 E5 B5', { step: 0.05, gain: 0.5, body: 0.5 }, (p, r, take) => { const arc = grain(r, 70, 0.1); p.hiss(t => hump(0.12, 0.09)(t) * arc(t), null, { gain: 0.7, sweep: ['bp', glide(1200, 3600, 0.22), 0.6] }); p.fm(glide(N(take ? 'A3' : 'D4'), N(take ? 'A4' : 'D5'), 0.13), 2.01, t => 2.4 * exp(t, 0.1), hump(0.11, 0.14), { gain: 0.32 }); });
const special = called(0.95, 'D4 A4 D5', { step: 0.06, knock: 0.8 }, (p, r) => { p.tone(fall(140, 58, 0.05), pop(0.16), { gain: 0.8, at: 0.12 }); clank(p, r, 0.13, 0.7, 380, 0.05); p.tone(glide(120, 300, 0.4), hump(0.38, 0.05), { gain: 0.25, at: 0.16, wave: 3 }); });
const guard = called(0.8, 'D5 A5', { step: 0.06 }, (p, r, take) => { shieldTone(p, N(take ? 'A3' : 'D4'), hump(0.08, 0.14), 0.26, 0.2); sheen(p, 600, 2600, 0.3, 0.22); });
const mirrored = called(0.8, 'E5 B5', { step: 0.05, gain: 0.4 }, (p, r, take) => { shieldTone(p, N('E4'), hump(0.1, 0.18), 0.38, 0.5); for (let i = 0; i < 5; i++) p.ring([[hz(88 + 5 * (i % 3)) * j(r, 0.004), 0.4, 0.04], [hz(100), 0.1, 0.02]], { at: 0.1 + 0.035 * (take ? 5 - i : i), len: 0.3, gain: 0.3 }); });
const coins = called(0.55, 'E6 A6', { step: 0.045, body: 0.3 }, (p, r) => { for (let i = 0; i < 5; i++) coin(p, r, hz([86, 90, 93, 95][i % 4]), 0.09 + 0.05 * i * j(r, 0.3), 0.3); });

function coin(p, r, f, at, gain) { p.ring([[f, 0.6, 0.075, r() * 6], [f * 2.76, 0.24, 0.035, r() * 6], [f * 5.1, 0.08, 0.014, r() * 6]], { gain, at, len: 0.4 }); p.hiss(pop(0.0025, 0.0004), [['bp', 2600, 0.7]], { gain: gain * 0.35, at, len: 0.02 }); }
function medal(r, take) {
  const p = new Patch(0.6, r), f = hz(74) * j(r, 0.003), [edge, ring] = [[0.12, 0.09], [0.2, 0.06], [0.08, 0.12]][take];
  p.tone(f, pop(0.09, 0.002), { gain: 0.6 }); p.tone(f * 2.003, pop(0.05, 0.002), { gain: 0.24 }); p.ring([[f * 2.76, edge, 0.05, r() * 6], [f * 3.93, ring, 0.035, r() * 6]]); p.hiss(pop(0.004, 0.001), [['bp', 1500, 0.7]], { gain: 0.25, len: 0.03 }); return p.room('hall', 0.26).eq(['hp', 240, 0.7], ['lp', 5200, 0.7]).out(0.25);
}
function pour(r) {
  const p = new Patch(1.05, r); for (let at = 0.001; at < 0.72; at += (0.026 + 0.05 * (at / 0.72) ** 1.5) * j(r, 0.45)) coin(p, r, hz([86, 88, 90, 93, 95, 98][Math.floor(6 * r())]) * j(r, 0.012), at, 0.4 * (0.35 + 0.65 * r()) * (1 - 0.6 * at));
  return p.room('hall', 0.22).eq(['hp', 700, 0.7], ['pk', 2600, 0.8, 2], ['lp', 7000, 0.7]).out(0.25);
}
function route(r, take) {
  const p = new Patch(1.35, r); thunk(p, 0.5); phrase(p, take ? 'D5 F#5 A5 D6 E6 A6' : 'A4 D5 F#5 A5 D6 A6', { step: 0.05, gain: 0.5, body: 0.45 }); phrase(p, 'D5 F#5 A5', { step: 0.0004, gain: 0.34, kind: 'keys', body: 0.5 });
  for (let i = 0; i < 14; i++) coin(p, r, 2349 * [1, 1.26, 1.5, 2][Math.floor(r() * 4)] * j(r, 0.004), 0.24 + 0.036 * i * j(r, 0.2), 0.26 * (1 - i / 22)); return tidy(p, 0.2, 'hall');
}
function draw(r) { const p = new Patch(0.5, r), k = j(r, 0.07), up = hump(0.24, 0.05); p.hiss(up, null, { gain: 0.7, sweep: ['bp', glide(900 * k, 3000 * k, 0.28), 0.72] }); for (const m of [1, 1.5, 2.01]) p.tone(t => m * k * glide(587, 880, 0.26)(t), t => up(t) * (0.7 + 0.3 * Math.sin(6.283 * 31 * t)), { gain: 0.2 / m }); return tidy(p, 0.2, 'hall'); }
function missed(r, take) { const p = new Patch(0.62, r); for (const [i, n] of (take ? ['F#5', 'C5'] : ['A5', 'D5']).entries()) p.fm(t => N(n) * (1 - 0.05 * ease(t / 0.2)), 1.003, 0.35, pop(0.1 + 0.05 * i, 0.012), { gain: 0.5 - 0.1 * i, at: 0.001 + 0.11 * i }); p.hiss(hump(0.05, 0.12), null, { gain: 0.25, colour: 'pink', sweep: ['bp', glide(1500, 480, 0.3), 0.5] }); return p.room('hall', 0.4).eq(['hp', 260, 0.7], ['lp', 2400, 0.7]).out(0.2); }
function snatch(r) { const p = new Patch(0.72, r), at = 0.12; p.hiss(t => (t / at) ** 2 * (t < at ? 1 : 0), null, { gain: 0.9, len: at + 0.01, sweep: ['bp', glide(600, 3200, at), 0.5] }); const q = new Patch(0.55, r); thunk(q, 0.7); phrase(q, 'A5 D6 F#6', { step: 0.032, gain: 0.55, body: 0.4 }); return tidy(p.add(q.c[0], 1, at), 0.16); }
function drop(r) { const p = new Patch(0.35, r); p.ring([[hz(86), 0.5, 0.07], [hz(93), 0.3, 0.05]], { at: 0.03 }); p.tone(fall(500, 280, 0.02), pop(0.02), { gain: 0.5 }); return tidy(p, 0.12); }
function convert(r) { const p = new Patch(0.4, r), k = hz([81, 83, 86, 88][Math.floor(r() * 4)]); p.fm(t => k * (0.5 + 0.5 * Math.min(1, t / 0.05)), 2, t => 1.4 * exp(t, 0.05), pop(0.07, 0.004), { gain: 0.6 }); p.hiss(hump(0.04, 0.05), [['bp', 1700, 0.8]], { gain: 0.7 }); p.tone(fall(300, 180, 0.03), pop(0.03), { gain: 0.4 }); return tidy(p, 0.14); }
function shut(r) { const p = new Patch(0.5, r); p.metal(18, 500, 3600, 0.05, { gain: 0.8 }); p.hiss(pop(0.05), [['hp', 200, 0.6], ['lp', 2200, 0.6]], { gain: 0.9, colour: 'pink' }); return tidy(p, 0.14); }
function gone(r) { const p = new Patch(0.3, r); p.hiss(pop(0.03), [['hp', 260, 0.6], ['lp', 1700, 0.6]], { gain: 1, colour: 'pink' }); p.metal(10, 500, 2400, 0.03, { gain: 0.4 }); return tidy(p, 0.1); }

const c = (n, make) => ({ n, make, bank: 'finds' });
export default {
  'pick.power': c(2, power), 'pick.escort': c(2, wingman), 'pick.sidewinder': c(2, seeker), 'pick.signature': c(2, signature), 'pick.shield': c(2, guard), 'pick.bomb': c(1, special), 'pick.score': c(1, coins),
  'pick.life': c(1, called(1.2, 'A4 D5 F#5 A5 D6', { step: 0.065 })), 'reflector.up': c(2, mirrored), 'reflector.down': c(1, shut),
  'power.up': c(1, called(0.8, 'D5 F#5 A5', { step: 0.045, gain: 0.5, body: 0.7 }, p => sheen(p, 700, 3600, 0.22, 0.5))), 'wake.ready': c(1, called(0.7, 'A5 E6', { step: 0.05, gain: 0.45, body: 0.4 }, p => sheen(p, 900, 3200, 0.16, 0.45))),
  'shield.up': c(1, called(1, 'D4 A4 D5', { step: 0.004, gain: 0.4 }, p => shieldTone(p, N('D3'), hump(0.12, 0.2), 0.35))), 'shield.restore': c(1, called(1.1, 'D4 A4 E5 A5', { step: 0.004, gain: 0.35 }, p => shieldTone(p, N('D3'), hump(0.2, 0.22), 0.35))),
  medal: c(3, medal), 'medal.pour': c(2, pour), route: c(2, route), convert: c(4, convert), drop: c(2, drop), 'pick.draw': c(2, draw), 'pick.missed': c(2, missed),
  'salvage.get': c(2, called(0.45, 'D5 A5', { step: 0.035, knock: 0.3 })), 'salvage.last': c(1, snatch), 'salvage.lost': c(1, gone),
};
