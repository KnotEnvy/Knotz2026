import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { hz } from '../lib/dsp.mjs';
import { note } from '../lib/band.mjs';
import { bell, epiano, marimba, pluckSynth } from '../instruments/keys.mjs';
import { brass } from '../instruments/winds.mjs';
import { blast } from './impacts.mjs';

const N = s => hz(note(s));
function phrase(p, notes, { step = 0.055, gain = 0.6, kind = 'bell', body = 0.5, spread = 0.3 } = {}) {
  notes.split(' ').forEach((name, i) => { const m = note(name), at = i * step + 0.0001, pan = (i % 2 ? 1 : -1) * spread; p.add(kind === 'bell' ? bell({ p: m, v: 1, r: p.r, tau: 0.28, soft: 0.5 }) : epiano({ p: m, dur: 0.3, v: 0.9, r: p.r }), gain, at, pan); if (body) { p.add(marimba({ p: m - 12, v: 1, r: p.r }), body, at, pan); p.add(pluckSynth({ p: m - 12, dur: 0.07, v: 0.8, r: p.r, open: 2600 }), body * 0.8, at, pan); } });
  return p;
}
const thunk = (p, g = 0.5, at = 0) => p.tone(fall(260, 130, 0.012), pop(0.03), { gain: g, at }).hiss(pop(0.003), [['bp', 2100, 0.8]], { gain: g * 0.6, at, len: 0.02 });
const tidy = (p, wet = 0.12, room = 'plate') => p.room(room, wet).eq(['hp', 130, 0.7], ['pk', 3600, 0.9, -2], ['hs', 9000, 0.7, -2]).out(0.12);
const cue = (seconds, notes, o = {}, extra) => r => { const p = new Patch(seconds, r); thunk(p, o.thunk ?? 0.45); phrase(p, notes, o); extra?.(p, r); return tidy(p, o.wet); };
const sheen = (from, to, len, g = 0.3) => (p, r) => p.hiss(hump(len * 0.6, len * 0.25), null, { gain: g, sweep: ['bp', t => from * Math.pow(to / from, Math.min(1, t / len)), 0.6] });

function shieldTone(p, root, env, g = 0.5, move = 0) { [1, 1.5, 2.003, 3.01].forEach((k, i) => p.fm(t => root * k * (1 + move * t), 1.003, 0.7, t => env(t) * (1 + 0.25 * Math.sin(38 * t + i)), { gain: g / (1 + i * 0.7) })); }
function shieldHit(r) { const p = new Patch(0.55, r), k = 1 + r.bi() * 0.05; p.tone(fall(420, 130, 0.016), pop(0.05), { gain: 1.1, wave: 1.3 }); shieldTone(p, N('D4') * k, pop(0.11), 0.42, -0.4); p.metal(8, 900, 3800, 0.07, { gain: 0.4 }); p.hiss(pop(0.03), [['bp', 1400, 0.7]], { gain: 0.8 }); return p.drive(1.5).room('field', 0.1).eq(['hp', 90, 0.7], ['pk', 3300, 1, -2]).out(0.12); }
function shieldBreak(r) { const p = new Patch(1.1, r); p.tone(fall(380, 70, 0.03), pop(0.13), { gain: 1.2, wave: 1.4 }); for (let i = 0; i < 26; i++) { const f = 900 * Math.pow(4.5, r()); p.ring([[f, 0.5, 0.05 + 0.06 * r()], [f * 1.52, 0.3, 0.03]], { gain: 0.22, at: 0.004 + r() ** 2 * 0.4 }); } shieldTone(p, N('A4'), pop(0.2), 0.4, -1.1); p.hiss(pop(0.09), null, { gain: 1.4, colour: 'pink', sweep: ['lp', t => 500 + 5200 * exp(t, 0.08), 0.1] }); return p.drive(1.6).room('field', 0.16).eq(['hp', 60, 0.7], ['pk', 3400, 1, -2.5]).out(0.3); }
function roll(r, wake) {
  const len = wake ? 0.95 : 0.5, p = new Patch(len, r, wake ? 2 : 1), k = 1 + r.bi() * 0.06, peakAt = wake ? 0.13 : 0.085;
  p.hiss(hump(peakAt, wake ? 0.17 : 0.09), [['hp', 160, 0.7]], { gain: 2, colour: 'pink', wide: true, sweep: ['bp', t => k * (t < peakAt ? 420 + 1500 * (t / peakAt) ** 1.5 : 700 + 1220 * exp(t - peakAt, 0.09)), 0.35] }); p.hiss(hump(peakAt * 0.8, 0.08), [['bp', 210, 0.9]], { gain: 1.6, colour: 'pink' });
  p.tone(t => 118 * (1 + 0.5 * Math.sin(Math.min(1, t / 0.25) * Math.PI)), hump(peakAt, 0.07), { gain: 0.6, wave: 2 });
  if (wake) { shieldTone(p, N('D4'), hump(0.1, 0.2), 0.32, 0.9); p.tone(fall(150, 48, 0.07), pop(0.2), { gain: 1 }); p.hiss(hump(0.16, 0.12), [['hp', 2500, 0.7], ['lp', 8500, 0.7]], { gain: 0.25, wide: true }); }
  return p.drive(1.4).room('field', 0.1).eq(['pk', 3300, 1, -2], ['hs', 7000, 0.7, -2]).out(0.12);
}
function hurt(r) { const p = new Patch(1.5, r, 2); p.add(blast(r, { len: 1.3, low: 60, tau: 0.2, bright: 3000, debris: 1.8, stereo: true, lumps: 4, wet: 0.12 }), 1, 0.0001); p.metal(12, 280, 2400, 0.16, { gain: 0.8 }); p.fm(t => 620 * (1 - 0.45 * Math.min(1, t / 0.5)), 0.503, 2.4, t => hump(0.02, 0.16)(t) * (Math.sin(95 * t) > -0.2 ? 1 : 0.25), { gain: 0.3 }); return p.drive(1.6).eq(['hp', 34, 0.7], ['pk', 3300, 1, -2]).out(0.4); }
function groan(p, r, { at, len, from, to, gain, pan = 0 }) {
  const shake = [r() * 6, r() * 6];
  for (const [m, q] of [[1, 0.93], [1.62, 0.9], [2.35, 0.86]]) p.hiss(t => Math.min(1, t / 0.08) * exp(Math.max(0, t - len * 0.35), len * 0.28) * (0.5 + 0.5 * Math.sin(23 * t + shake[0] + 9 * Math.sin(3.1 * t))), null, { gain: gain / m, at, len, pan, colour: 'pink', sweep: ['bp', t => m * (from + (to - from) * (t / len)) * (1 + 0.05 * Math.sin(17 * t + shake[1])), q] });
}
function lost(r) {
  const p = new Patch(3.4, r, 2); p.add(blast(r, { len: 2.6, low: 44, tau: 0.45, bright: 3600, debris: 2.4, stereo: true, lumps: 7, wet: 0.16, earthy: true }), 1.1, 0.0001);
  p.hiss(t => Math.min(1, t / 0.06) * exp(t, 0.75) * (0.55 + 0.45 * Math.sin(Math.PI * 2 * (15 * t - 3.6 * t * t))), [['hp', 80, 0.6]], { gain: 1.1, at: 0.1, len: 2, colour: 'pink', wide: true, sweep: ['lp', t => 240 + 1500 * exp(t, 0.5), 0.25] });
  groan(p, r, { at: 0.35, len: 1.5, from: 310, to: 150, gain: 0.8, pan: -0.4 }); groan(p, r, { at: 0.8, len: 1.6, from: 210, to: 95, gain: 0.8, pan: 0.4 });
  p.hiss(hump(0.16, 0.5), [['hp', 60, 0.6], ['lp', 900, 0.6]], { gain: 1, at: 1.15, colour: 'brown', wide: true }); p.tone(fall(70, 38, 0.2), pop(0.4, 0.01), { gain: 0.7, at: 1.18 });
  return p.drive(1.5).room('sky', 0.1).eq(['hp', 30, 0.7], ['pk', 1600, 0.6, 4], ['lp', 7000, 0.6]).out(1);
}
function nova(r) { const p = new Patch(3, r, 2); p.hiss(t => (t / 0.16) ** 2 * (t < 0.16 ? 1 : 0), null, { gain: 0.9, len: 0.17, wide: true, sweep: ['bp', t => 500 + 3600 * (t / 0.16) ** 2, 0.4] }); p.add(blast(r, { len: 2.7, low: 44, tau: 0.5, bright: 4200, debris: 1.2, stereo: true, lumps: 7, wet: 0.2 }), 1.2, 0.15); for (const [n, pan] of [['D3', 0], ['A3', -0.4], ['D4', 0.4], ['F#4', -0.2], ['A4', 0.2]]) p.fm(N(n), 1.002, t => 2.6 * exp(t, 0.35), pop(0.65, 0.01), { gain: 0.24, at: 0.15, pan }); p.hiss(pop(0.5, 0.02), null, { gain: 0.7, at: 0.17, colour: 'pink', wide: true, sweep: ['bp', t => 380 + 4800 * exp(t, 0.35), 0.3] }); return p.drive(1.7).room('hall', 0.16).eq(['hp', 28, 0.7], ['pk', 3300, 0.9, -2.5]).out(0.9); }
function barrier(r) { const p = new Patch(2.6, r, 2); p.tone(fall(220, 40, 0.09), pop(0.38), { gain: 1.4, wave: 1.4 }); for (const [n, pan, at] of [['D4', 0, 0], ['A4', -0.5, 0.03], ['D5', 0.5, 0.06], ['E5', -0.2, 0.09], ['A5', 0.3, 0.12]]) p.fm(t => N(n) * (1 + 0.02 * exp(t, 0.05)), 1.003, t => 1.6 * exp(t, 0.3), t => pop(0.6, 0.015)(t) * (1 + 0.3 * Math.sin(30 * t)), { gain: 0.3, at: at + 0.0001, pan }); p.hiss(hump(0.09, 0.35), [['hp', 200, 0.7]], { gain: 1.3, colour: 'pink', wide: true, sweep: ['bp', t => 320 + 2100 * exp(t, 0.3), 0.4] }); p.metal(10, 600, 2600, 0.35, { gain: 0.35 }); return p.drive(1.4).room('hall', 0.2).eq(['hp', 30, 0.7], ['pk', 3300, 1, -2]).out(0.8); }
function storm(r) { const p = new Patch(3, r, 2); for (let i = 0; i < 16; i++) { const at = 0.0001 + (i / 16) ** 1.5 * 0.95, pan = r.bi() * 0.9, f = 260 + r() * 460; p.hiss(t => pop(0.03)(t) * (r() < 0.25 ? 1 : 0.25), [['bp', 1100 + r() * 1500, 0.8], ['lp', 6500, 0.7]], { gain: 1.5, at, len: 0.14, pan }); p.tone(fall(f * 2, f * 0.4, 0.012), pop(0.035), { gain: 0.7, at, len: 0.2, pan, wave: 1.8 }); } p.add(blast(r, { len: 2.4, low: 48, tau: 0.42, bright: 3400, stereo: true, lumps: 6, wet: 0.2 }), 1, 0.05); for (const [n, pan] of [['D4', -0.6], ['F4', 0.5], ['A4', -0.2], ['E5', 0.3]]) p.fm(t => N(n) * (1 + 0.25 * Math.min(1, t / 1.2)), 2.003, t => 1.2 + Math.sin(60 * t), hump(0.5, 0.45), { gain: 0.17, at: 0.05, pan }); return p.drive(1.7).room('hall', 0.16).eq(['hp', 30, 0.7], ['pk', 3300, 0.9, -3]).out(0.9); }
function scatter(r) { const p = new Patch(1.1, r, 2); for (let i = 0; i < 14; i++) p.ring([[hz([74, 78, 81, 83, 86, 90][i % 6] - Math.floor(i / 3)), 0.6, 0.09], [1300 + r() * 1800, 0.3, 0.03]], { gain: 0.36, at: 0.01 + (i / 14) ** 0.7 * 0.6, pan: r.bi() * 0.9 }); p.tone(fall(300, 90, 0.05), pop(0.12), { gain: 0.9 }); p.metal(8, 500, 2600, 0.09, { gain: 0.5 }); return p.room('field', 0.15).eq(['hp', 90, 0.7], ['pk', 3500, 1, -2]).out(0.3); }
function convert(r) { const p = new Patch(0.4, r); const k = hz([81, 83, 86, 88][Math.floor(r() * 4)]); p.fm(t => k * (0.5 + 0.5 * Math.min(1, t / 0.05)), 2, t => 1.4 * exp(t, 0.05), pop(0.07, 0.004), { gain: 0.6 }); p.hiss(hump(0.04, 0.05), [['bp', 1700, 0.8]], { gain: 0.7 }); p.tone(fall(300, 180, 0.03), pop(0.03), { gain: 0.4 }); return tidy(p, 0.14); }
function graze(r) { const p = new Patch(0.2, r), k = 1 + r.bi() * 0.1; p.hiss(hump(0.028, 0.026), [['hp', 900, 0.7]], { gain: 1.3, sweep: ['bp', t => k * (1500 + 1900 * Math.min(1, t / 0.05)), 0.6] }); p.ring([[1568 * k, 0.12, 0.03]], { at: 0.02 }); return p.eq(['lp', 7500, 0.6]).out(0.05); }
function critical(r) {
  const p = new Patch(0.85, r);
  for (const [at, g, f] of [[0, 1, 74], [0.19, 0.72, 66]]) { p.tone(t => f * (1 + 1.1 * exp(t, 0.016)), pop(0.07, 0.002), { gain: 1.1 * g, at: at + 0.0001, len: 0.5, wave: 2.6 }); p.hiss(pop(0.028, 0.002), [['hp', 140, 0.6], ['lp', 720, 0.6]], { gain: 0.9 * g, at: at + 0.0001, len: 0.2, colour: 'pink' }); p.metal(20, 240, 1300, 0.09, { gain: 0.35 * g, at: at + 0.0001, len: 0.4 }); }
  return p.drive(2.6).room('close', 0.2).eq(['hp', 95, 0.8], ['pk', 420, 0.6, 7], ['lp', 3000, 0.6]).out(0.15);
}
function extend(r) { const p = new Patch(1.9, r, 2); phrase(p, 'A4 D5 E5 A5 D6 F#6', { step: 0.085, gain: 0.55, body: 0.6, spread: 0.45 }); for (const [m, at] of [[69, 0], [74, 0.085], [76, 0.17], [81, 0.255]]) { const b = brass({ kind: 'trumpets', p: m, dur: at > 0.2 ? 0.6 : 0.07, v: 0.9, r, attack: 0.015 }); p.add(b, 0.75, at + 0.0001); } thunk(p, 0.6); return tidy(p, 0.18); }
function squadron(r) { const p = new Patch(1.1, r, 2); phrase(p, 'D5 A5 D6', { step: 0.07, gain: 0.5, body: 0.65, spread: 0.4 }); for (const m of [62, 69, 74]) p.add(brass({ kind: 'trumpets', p: m, dur: 0.16, v: 1, r, attack: 0.012, stab: 0.3 }), 0.6, 0.0001); for (const m of [66, 69, 74]) p.add(brass({ kind: 'trumpets', p: m, dur: 0.3, v: 1, r, attack: 0.012, stab: 0.4 }), 0.6, 0.14); thunk(p, 0.6); return tidy(p, 0.16); }

const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  'pick.power': c(1, cue(0.6, 'A5 D6', { step: 0.05 })), 'pick.shield': c(1, cue(0.8, 'D5 A5', { step: 0.06 }, (p, r) => shieldTone(p, N('D4'), hump(0.08, 0.14), 0.22, 0.2))), 'pick.weapon': c(1, cue(0.8, 'D5 E5 A5', { step: 0.055 }, (p, r) => p.metal(6, 700, 2600, 0.03, { gain: 0.5, at: 0.11 }).tone(fall(200, 100, 0.02), pop(0.05), { gain: 0.6, at: 0.11 }))), 'pick.bomb': c(1, cue(0.9, 'D4 A4 D5', { step: 0.06, thunk: 0.8 }, p => p.tone(fall(140, 58, 0.05), pop(0.16), { gain: 0.8, at: 0.12 }))), 'pick.life': c(1, cue(1.2, 'A4 D5 F#5 A5 D6', { step: 0.065 })), 'pick.score': c(1, cue(0.5, 'E6 A6', { step: 0.045, body: 0.3 })),
  drop: c(2, r => { const p = new Patch(0.35, r); p.ring([[hz(86), 0.5, 0.07], [hz(93), 0.3, 0.05]], { at: 0.03 }); p.tone(fall(500, 280, 0.02), pop(0.02), { gain: 0.5 }); return tidy(p, 0.12); }),
  'power.up': c(1, cue(0.8, 'D5 F#5 A5', { step: 0.045, gain: 0.5, body: 0.7 }, sheen(700, 3600, 0.22, 0.5))), squadron: c(1, squadron, 'wide'), extend: c(1, extend, 'wide'), 'salvage.get': c(2, cue(0.45, 'D5 A5', { step: 0.035, thunk: 0.3 })), 'salvage.lost': c(1, cue(0.6, 'A4 E4', { step: 0.08, gain: 0.35, body: 0.45 })), scatter: c(1, scatter, 'wide'),
  'shield.up': c(1, cue(0.9, 'A4 D5 A5', { step: 0.05, gain: 0.4 }, p => shieldTone(p, N('D4'), hump(0.12, 0.18), 0.35, 0.3))), 'shield.hit': c(4, shieldHit), 'shield.break': c(2, shieldBreak), 'shield.restore': c(1, cue(1, 'D5 E5 A5 D6', { step: 0.05, gain: 0.4 }, p => shieldTone(p, N('D4'), hump(0.2, 0.18), 0.3, 0.4))), 'reflector.up': c(1, cue(0.8, 'E5 B5', { step: 0.05, gain: 0.4 }, p => shieldTone(p, N('E4'), hump(0.1, 0.18), 0.38, 0.5))), 'reflector.down': c(1, cue(0.6, 'B4 E4', { step: 0.07, gain: 0.35 }, p => shieldTone(p, N('E4'), pop(0.12), 0.25, -0.8))),
  'wake.ready': c(1, cue(0.7, 'A5 E6', { step: 0.05, gain: 0.45, body: 0.4 }, sheen(900, 3200, 0.16, 0.45))), convert: c(4, convert), graze: c(5, graze), roll: c(3, r => roll(r, false)), 'roll.wake': c(2, r => roll(r, true), 'wide'), 'roll.strike': c(3, r => blast(r, { len: 0.5, low: 95, tau: 0.08, bright: 3200, debris: 0.8, lumps: 2, wet: 0.1 })),
  'bomb.nova': c(1, nova, 'wide'), 'bomb.barrier': c(1, barrier, 'wide'), 'bomb.storm': c(1, storm, 'wide'), 'player.hit': c(2, hurt, 'wide'), 'player.lost': c(1, lost, 'wide'), critical: c(1, critical),
};
export { phrase, thunk, tidy, shieldTone, N };
