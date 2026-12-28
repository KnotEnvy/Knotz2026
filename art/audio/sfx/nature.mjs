import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack } from './impacts.mjs';
import { anvil, clank, ease, glide, grain, ratchet } from './bosses.mjs';
import { groan } from './player.mjs';
import { bubbles } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k;
const arch = len => t => Math.sin(Math.PI * Math.min(1, Math.max(0, t / len))) ** 1.4;
const far = (p, wet, lo, hi, tail = 0.3, room = 'sky') => p.room(room, wet).eq(['hp', lo, 0.7], ['lp', hi, 0.6]).out(tail);

function surf(r) {
  const p = new Patch(2.3, r), hit = 0.55 * j(r, 0.15), k = j(r, 0.12), fizz = grain(r, 60, 0.35);
  p.hiss(t => (t < hit ? 0.35 * (t / hit) ** 2 : (1 - exp(t - hit, 0.02)) * (0.6 * exp(t - hit, 0.24) + 0.4 * exp(t - hit, 0.7))), null, { gain: 1.5, colour: 'pink', sweep: ['lp', t => k * (t < hit ? 300 + 500 * (t / hit) ** 2 : 700 + 3600 * exp(t - hit, 0.4)), 0.1] });
  p.hiss(t => ease((t - hit) / 0.3) * exp(Math.max(0, t - hit), 0.6) * fizz(t), [['bp', 2900 * k, 0.6]], { gain: 0.55 }); bubbles(p, r, 9, { at: hit + 0.2, spread: 1, lo: 420, hi: 1500, gain: 0.05 });
  return far(p, 0.12, 170, 6200, 0.6, 'field');
}
function palm(r) {
  const p = new Patch(1.3, r), gust = t => arch(0.75)(t) + 0.7 * arch(0.6)(t - 0.55); p.clicks(230, gust, { gain: 0.3, lo: 1300, hi: 5600, tau: 0.0022 }); p.hiss(gust, [['hp', 900, 0.6], ['bp', 2700, 0.5]], { gain: 0.5 });
  for (let i = 0; i < 4; i++) { const at = 0.1 + 0.8 * r(), f = 520 + 420 * r(); p.ring([[f, 0.3, 0.018], [f * 2.3, 0.2, 0.01]], { at, len: 0.12, gain: 0.4 }); } return far(p, 0.1, 420, 6800, 0.3, 'field');
}
function piper(r) {
  const p = new Patch(0.95, r), k = j(r, 0.08), notes = 5 + Math.floor(3 * r()); for (let i = 0, at = 0.001; i < notes; i++, at += 0.105 - 0.008 * i) { const f = k * (2350 + 90 * i); for (const [m, g] of [[1, 0.6], [2, 0.12]]) p.tone(t => m * f * (1 + 0.22 * Math.sin(Math.PI * Math.min(1, t / 0.055))), arch(0.055), { gain: g * (0.7 + 0.3 * r()), at, len: 0.06 }); }
  return far(p, 0.45, 900, 6000);
}
function egret(r) {
  const p = new Patch(0.75, r), k = j(r, 0.1), rasp = grain(r, 95, 0.1); for (const [at, len] of [[0.001, 0.2], [0.27, 0.27]]) for (const [m, q] of [[1, 0.75], [2.4, 0.8], [4.1, 0.8]]) p.hiss(t => arch(len)(t) * rasp(at + t), null, { gain: 0.9 / m, at, len, sweep: ['bp', t => k * m * (430 - 90 * t / len), q] });
  return far(p, 0.35, 260, 3800);
}
function creak(p, r, { at, len, from, to, tones, gain }) {
  for (let t = 0; t < len; t += 1 / (from + (to - from) * (t / len) + 3 * r.bi())) p.ring(tones.map(([f, g, tau]) => [f * j(r, 0.012), g, tau, r() * TAU]), { at: at + t, len: 0.1, gain: gain * arch(len)(t) * (0.6 + 0.4 * r()) });
}
const WOOD = [[410, 0.5, 0.014], [730, 0.6, 0.012], [1240, 0.4, 0.008], [2050, 0.2, 0.005]];
function slap(p, r, at, gain) { p.hiss(t => (1 - exp(t, 0.006)) * exp(t, 0.06), null, { gain, at, len: 0.4, colour: 'pink', sweep: ['bp', t => 520 + 1300 * exp(t, 0.05), 0.35] }); bubbles(p, r, 4, { at: at + 0.04, spread: 0.2, lo: 380, hi: 1100, gain: 0.1 * gain }); }
function skiff(r) { const p = new Patch(1.15, r), k = j(r, 0.1); creak(p, r, { at: 0.02, len: 0.5, from: 26 * k, to: 46 * k, tones: WOOD.map(([f, g, t]) => [f * k, g, t]), gain: 0.5 }); slap(p, r, 0.42, 0.6); slap(p, r, 0.74, 0.35); return far(p, 0.16, 220, 5200, 0.25, 'field'); }
function shoal(r) { const p = new Patch(0.8, r); for (let i = 0; i < 13; i++) { const at = 0.002 + 0.5 * r() ** 1.3; p.hiss(pop(0.012, 0.001), [['bp', 1500 + 2200 * r(), 0.7]], { gain: 0.35 * (0.4 + r()), at, len: 0.09 }); } bubbles(p, r, 12, { at: 0.01, spread: 0.5, lo: 520, hi: 1900, gain: 0.14 }); return far(p, 0.14, 380, 6200, 0.2, 'field'); }
function startle(r) {
  const p = new Patch(1.5, r); for (let b = 0; b < 4; b++) { const at = 0.001 + 0.14 * b * r(), rate = 9 + 4 * r(), f = 900 + 900 * r(); p.hiss(t => exp(t, 0.42) * Math.max(0, Math.sin(TAU * rate * t)) ** 3, [['bp', f, 0.7]], { gain: 0.8, at, colour: 'pink', len: 1.2 }); }
  for (let i = 0, at = 0.05; i < 6; i++, at += 0.09 + 0.12 * r()) { const len = 0.1 + 0.06 * r(), k = j(r, 0.2); for (const [m, g] of [[1, 0.2], [2, 0.42], [3, 0.3], [4, 0.12]]) p.tone(t => m * k * (820 + 420 * Math.sin(Math.PI * Math.min(1, t / len))), arch(len), { gain: g * (0.5 + 0.5 * r()), at, len }); }
  return far(p, 0.32, 420, 5200, 0.35);
}
function bell(r) {
  const p = new Patch(2.5, r), k = j(r, 0.03); for (const [at, g] of [[0.001, 1], [0.62 + 0.2 * r(), 0.55]]) { p.ring([[586, 0.5, 0.62], [703, 0.3, 0.5], [1168, 0.4, 0.34], [1663, 0.28, 0.22], [2510, 0.16, 0.12]].map(([f, a, tau]) => [f * k, a * g, tau, r() * TAU]), { at }); smack(p, r, 0.002, 900, 5200, 0.25 * g, at); }
  return far(p, 0.35, 380, 5000, 0.7);
}
function horn(r) { const p = new Patch(2.7, r), len = 2.1, env = t => ease(t / 0.22) * (1 - ease((t - len + 0.3) / 0.3)) * (1 + 0.05 * Math.sin(TAU * 5.5 * t)); for (const root of [147, 185]) for (const [m, g] of [[1, 0.4], [2, 0.4], [3, 0.3], [4, 0.2], [5, 0.12], [7, 0.06]]) p.tone(t => root * m * (1 - 0.03 * exp(t, 0.09)), env, { gain: g, len: len + 0.05 }); return far(p, 0.55, 190, 2400, 0.55); }
function crane(r) {
  const p = new Patch(2.1, r), run = t => ease(t / 0.18) * (1 - ease((t - 1.45) / 0.2)); for (const [m, g] of [[1, 0.4], [2.02, 0.3], [5.1, 0.14]]) p.tone(t => m * (168 + 60 * ease(t / 0.5) - 50 * ease((t - 1.3) / 0.35)), run, { gain: g, wave: 2.4 });
  ratchet(p, r, { len: 1.45, first: 0.1, last: 0.09, base: 980, rise: 0.9, gain: 0.35 }); anvil(p, r, 1.62, 0.8, 262, 0.13); return far(p, 0.3, 200, 4200, 0.4, 'field');
}
function chain(r) { const p = new Patch(1.25, r), k = j(r, 0.1); for (let i = 0, at = 0.001; at < 0.95; i++, at += (0.028 + 0.005 * i) * j(r, 0.3)) clank(p, r, at, 0.5 * (1 - 0.5 * at) * (0.5 + 0.5 * r()), k * (1150 + 900 * r()), 0.014); clank(p, r, 1, 0.8, 520 * k, 0.05); return far(p, 0.25, 360, 5600, 0.2, 'field'); }
function tug(r) {
  const p = new Patch(2.6, r), body = arch(2.6), beat = 0.128; for (let i = 0, at = 0.001; at < 2.35; i++, at += beat * j(r, 0.04)) { const g = body(at) * (i % 3 ? 0.7 : 1); p.tone(fall(230, 118, 0.02), pop(0.035, 0.003), { gain: 0.6 * g, at, len: 0.16, wave: 2 }); p.hiss(pop(0.022, 0.002), [['bp', 620 + 140 * r.bi(), 0.8]], { gain: 0.5 * g, at, len: 0.12, colour: 'pink' }); }
  p.hiss(t => body(t) * 0.6, [['bp', 1500, 0.6]], { gain: 0.12 }); return far(p, 0.2, 130, 3000, 0.3, 'field');
}
function glass(r) {
  const p = new Patch(0.95, r); for (let i = 0; i < 15; i++) { const at = 0.001 + 0.78 * r(), f = 1500 + 2300 * r(), g = 0.25 + 0.75 * r() ** 2; p.ring([[f, 0.5, 0.004], [f * 1.7, 0.3, 0.003], [640 + 200 * r(), 0.3, 0.007]], { at, len: 0.06, gain: 0.8 * g }); p.hiss(pop(0.004), [['hp', 1800, 0.6]], { gain: 0.3 * g, at, len: 0.03 }); } return far(p, 0.2, 480, 7000, 0.1, 'close');
}
function weld(r) { const p = new Patch(0.95, r), arc = grain(r, 24, 0), spit = grain(r, 90, 0.2); p.hiss(t => arch(0.95)(t) * Math.max(0, arc(t) - 0.3) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 50 * t))) * spit(t), [['hp', 1100, 0.6], ['pk', 3100, 0.9, 5]], { gain: 1 }); p.clicks(30, arch(0.9), { gain: 0.25, lo: 2000, hi: 6200, tau: 0.0015 }); return far(p, 0.2, 800, 7000, 0.15, 'field'); }
function basalt(r) {
  const p = new Patch(2.5, r), k = j(r, 0.12); groan(p, r, { at: 0.001, len: 1.9, from: 205 * k, to: 118 * k, gain: 1.1 }); groan(p, r, { at: 0.25, len: 1.4, from: 420 * k, to: 300 * k, gain: 0.5 });
  for (let i = 0; i < 7; i++) { const at = 0.7 + 1.1 * r(), f = 700 + 1100 * r(); p.ring([[f, 0.5, 0.012], [f * 1.7, 0.3, 0.008]], { at, len: 0.1, gain: 0.35 * (0.3 + r()) }); } return far(p, 0.5, 95, 3600, 0.6, 'hall');
}
function cave(r) { const p = new Patch(2.1, r), gulp = 0.95; p.hiss(t => arch(gulp)(t) ** 2, null, { gain: 0.9, len: gulp, colour: 'pink', sweep: ['bp', glide(1500, 380, gulp), 0.6] }); p.hiss(t => pop(0.2, 0.03)(t), null, { gain: 1, at: gulp, colour: 'pink', sweep: ['lp', t => 380 + 1900 * exp(t, 0.16), 0.15] }); bubbles(p, r, 16, { at: 0.55, spread: 0.9, lo: 240, hi: 900, gain: 0.17 }); return far(p, 0.45, 150, 3800, 0.5, 'hall'); }
function timber(r) { const p = new Patch(1.6, r), k = j(r, 0.1); creak(p, r, { at: 0.02, len: 0.95, from: 17 * k, to: 34 * k, tones: [[235 * k, 0.6, 0.026], [410 * k, 0.6, 0.02], [820 * k, 0.4, 0.012], [1500 * k, 0.2, 0.006]], gain: 0.6 }); smack(p, r, 0.007, 260, 3800, 0.8, 1.04); p.ring([[330 * k, 0.6, 0.03], [610 * k, 0.4, 0.02]], { at: 1.04, len: 0.3 }); return far(p, 0.4, 150, 4200, 0.35, 'hall'); }
function petrel(r) { const p = new Patch(1, r), k = j(r, 0.1), purr = t => 0.5 + 0.5 * Math.sin(TAU * 27 * t); for (const [m, g] of [[1, 0.5], [2, 0.35], [3, 0.2]]) { p.tone(t => m * k * (960 + 180 * Math.sin(TAU * 27 * t)), t => arch(0.56)(t) * purr(t), { gain: g, len: 0.57 }); p.tone(t => m * k * glide(1050, 1720, 0.12)(t), arch(0.14), { gain: g * 0.9, at: 0.6, len: 0.15 }); } return far(p, 0.4, 480, 5000); }
function foghorn(r) { const p = new Patch(2.9, r), env = t => ease(t / 0.1) * (1 - ease((t - 1.75) / 0.14)), low = t => ease((t - 1.86) / 0.04) * (1 - ease((t - 2.2) / 0.14)); for (const [m, g] of [[1, 0.5], [2, 0.42], [3, 0.36], [4, 0.26], [5, 0.18], [6, 0.1]]) { p.tone(m * 196, env, { gain: g }); p.tone(m * 131, low, { gain: g }); } return far(p, 0.7, 160, 1900, 0.5); }
const SONGS = [[[0, 330], [0.5, 610], [1.1, 540], [1.7, 760], [2.3, 480]], [[0, 700], [0.6, 420], [1.2, 390], [1.6, 560], [2.3, 300]]];
function whale(r, take) {
  const p = new Patch(2.9, r), song = SONGS[take % 2], f = t => { const i = Math.max(0, song.findIndex(([at]) => at > t) - 1), at = t >= 2.3 ? song.length - 2 : i, [a, x] = song[at], [b, y] = song[at + 1]; return x * (y / x) ** ease((t - a) / (b - a)) * (1 + 0.012 * Math.sin(TAU * 5 * t)); };
  for (const [m, g] of [[1, 0.7], [2, 0.26], [3, 0.12]]) p.tone(t => m * f(t), t => arch(2.35)(t) ** 0.6 * (0.8 + 0.2 * Math.sin(TAU * 1.6 * t)), { gain: g, len: 2.36 }); return far(p, 0.75, 200, 2600, 0.6, 'hall');
}
function blow(r) { const p = new Patch(1.35, r); p.hiss(t => (1 - exp(t, 0.02)) * exp(t, 0.26), null, { gain: 1.2, sweep: ['bp', t => 750 + 1900 * exp(t, 0.18), 0.35] }); p.tone(t => 190 - 40 * t, hump(0.05, 0.14), { gain: 0.25, wave: 2 }); bubbles(p, r, 8, { at: 0.35, spread: 0.7, lo: 600, hi: 1700, gain: 0.06 }); return far(p, 0.25, 260, 5600, 0.3, 'field'); }
function spout(r) { const p = new Patch(3.1, r), pass = arch(3.1), turn = t => 0.62 + 0.38 * Math.sin(TAU * (2.6 * t + 0.25 * Math.sin(2 * t))); p.hiss(t => pass(t) * turn(t), null, { gain: 1.3, colour: 'pink', sweep: ['bp', t => 380 + 420 * pass(t) + 90 * Math.sin(TAU * 2.6 * t), 0.55] }); p.hiss(t => pass(t) ** 2 * turn(t + 0.1), [['bp', 2300, 0.5]], { gain: 0.45 }); return far(p, 0.15, 150, 5200, 0.4, 'field'); }
function blaze(r) { const p = new Patch(1.6, r), lick = grain(r, 11, 0.15), pass = arch(1.6); p.hiss(t => pass(t) * lick(t), [['hp', 180, 0.6], ['lp', 1500, 0.6]], { gain: 0.9, colour: 'pink' }); p.clicks(34, pass, { gain: 0.55, lo: 900, hi: 4800, tau: 0.003 }); return far(p, 0.12, 170, 6000, 0.3, 'field'); }
function hull(r) { const p = new Patch(2.1, r), k = j(r, 0.15); groan(p, r, { at: 0.001, len: 1.5, from: 330 * k, to: 215 * k, gain: 0.9 }); groan(p, r, { at: 0.2, len: 1.1, from: 700 * k, to: 540 * k, gain: 0.5 }); anvil(p, r, 1.25, 0.4, 210 * k, 0.16); return far(p, 0.35, 140, 4000, 0.5, 'field'); }
function flare(r) { const p = new Patch(1.9, r), lick = grain(r, 14, 0.4); p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - 0.45), 0.42) * lick(t), null, { gain: 1.3, colour: 'pink', sweep: ['lp', t => 380 + 2700 * ease(t / 0.1) * exp(t, 0.6), 0.14] }); p.tone(fall(150, 96, 0.2), hump(0.1, 0.3), { gain: 0.4, wave: 2 }); return far(p, 0.25, 130, 5200, 0.4, 'field'); }
function yard(r) { const p = new Patch(1.4, r), k = j(r, 0.18), beat = 0.24 * j(r, 0.1); for (const [i, g] of [0.6, 1, 0.45].entries()) { anvil(p, r, 0.001 + i * beat, g, 330 * k, 0.12); clank(p, r, 0.012 + i * beat, 0.4 * g, 870 * k, 0.03); } return far(p, 0.55, 260, 4600, 0.4); }
function skein(r) {
  const p = new Patch(1.7, r); for (const [at, len, f, g] of [[0.001, 0.34, 640, 1], [0.4, 0.3, 780, 0.7], [0.82, 0.4, 610, 0.85]]) { const k = f * j(r, 0.05), roll = t => 0.35 + 0.65 * Math.max(0, Math.sin(TAU * 23 * t)); for (const [m, a] of [[1, 0.4], [2, 0.5], [3, 0.35], [4, 0.2], [5, 0.1]]) p.tone(t => m * k * (1 + 0.1 * arch(len)(t)), t => arch(len)(t) * roll(t), { gain: a * g, at, len }); }
  return far(p, 0.6, 420, 4200, 0.4);
}
function airship(r) { const p = new Patch(3.2, r), pass = arch(3.2), bend = t => 1.05 - 0.09 * ease((t - 0.9) / 1.4); for (const f of [104, 107.5, 156]) for (const [m, g] of [[1, 0.24], [2, 0.32], [3, 0.26], [4, 0.2], [6, 0.12], [8, 0.06]]) p.tone(t => f * m * bend(t), t => pass(t) * (0.75 + 0.25 * Math.sin(TAU * 13 * t + m)), { gain: g / 2 }); p.hiss(pass, [['bp', 1300, 0.6]], { gain: 0.25 }); return far(p, 0.25, 130, 3000, 0.4); }
function ghost(r, take) {
  const p = new Patch(1.75, r), on = 0.09, len = 1.3; p.hiss(t => ease(t / 0.01) * (1 - ease((t - len - on) / 0.05)), [['bp', 1700, 0.5]], { gain: 0.12 }); p.hiss(pop(0.012), [['bp', 1500, 0.6]], { gain: 0.6, len: 0.08 });
  if (take < 2) { const gate = grain(r, 8.5, 0), vowel = grain(r, 6, 0.25), pitch = take ? 165 : 118; for (const [m, q, g] of [[1, 0.86, 1], [2.3, 0.86, 0.7]]) p.hiss(t => Math.max(0, gate(t) - 0.22) * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * pitch * t))) * (1 - ease((t - len) / 0.05)), null, { gain: g, at: on, len: len + 0.06, sweep: ['bp', t => m * (520 + 520 * vowel(t)), q] }); }
  else if (take === 2) for (const [i, n] of [0, 0, 1, 0, 1, 1].entries()) p.tone(980, t => arch(n ? 0.17 : 0.07)(t) ** 0.5, { gain: 0.4, at: on + 0.04 + i * 0.2, len: n ? 0.17 : 0.07 });
  else for (const m of [1, 1.004]) p.tone(t => m * (1900 * exp(t, 0.5) + 420 + 60 * Math.sin(TAU * 3 * t)), t => arch(len)(t), { gain: 0.3, at: on, len });
  p.hiss(pop(0.02), [['bp', 1900, 0.6]], { gain: 0.5, at: on + len, len: 0.12 }); return p.drive(1.6).room('plate', 0.25).eq(['hp', 420, 0.7], ['hp', 420, 0.7], ['lp', 2900, 0.7]).out(0.15);
}
function tick(r) { const p = new Patch(1.4, r), k = j(r, 0.2); clank(p, r, 0.001, 0.9, 360 * k, 0.1); clank(p, r, 0.19 + 0.2 * r(), 0.5, 510 * k, 0.07); groan(p, r, { at: 0.12, len: 0.9, from: 300 * k, to: 230 * k, gain: 0.45 }); return far(p, 0.6, 180, 2400, 0.4, 'hall'); }
function beacon(r) { const p = new Patch(1.9, r); for (const [at, g] of [[0.001, 1], [0.7, 0.35]]) for (const [m, a] of [[1, 0.6], [2.01, 0.12]]) p.tone(1320 * m, pop(0.16, 0.008), { gain: a * g, at, len: 1 }); return far(p, 0.8, 500, 3400, 0.6, 'hall'); }
const c = (n, make, field) => ({ n, make, bank: typeof field === 'number' ? 'field-' + field : field });
export default {
  'near.startle': c(2, startle, 'gull'), 'near.bell': c(1, bell, 'weather'), 'near.petrel': c(2, petrel, 'weather'),
  'near.surf': c(2, surf, 1), 'near.palm': c(2, palm, 1), 'near.piper': c(2, piper, 1), 'near.egret': c(1, egret, 1), 'near.skiff': c(2, skiff, 1), 'near.shoal': c(1, shoal, 1),
  'near.horn': c(1, horn, 2), 'near.crane': c(1, crane, 2), 'near.chain': c(2, chain, 2), 'near.tug': c(1, tug, 2), 'near.glass': c(3, glass, 'weather'), 'near.weld': c(1, weld, 2),
  'near.basalt': c(2, basalt, 3), 'near.cave': c(2, cave, 3), 'near.timber': c(1, timber, 3),
  'near.foghorn': c(1, foghorn, 4), 'near.whale': c(2, whale, 4), 'near.blow': c(1, blow, 4), 'near.spout': c(1, spout, 4), 'near.blaze': c(1, blaze, 4), 'near.hull': c(1, hull, 4),
  'near.flare': c(2, flare, 5), 'near.yard': c(1, yard, 5), 'near.skein': c(1, skein, 5), 'near.airship': c(1, airship, 5),
  'near.ghost': c(4, ghost, 6), 'near.tick': c(2, tick, 6), 'near.beacon': c(1, beacon, 6),
};
