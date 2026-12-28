import { Patch, SR, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, grain } from './bosses.mjs';
import { steady } from './guns.mjs';
import { blast, smack } from './impacts.mjs';
import { N } from './player.mjs';

function arcs(p, r, count, { at = 0, over = 0.5, gain = 0.5, spread = 0.8 }) {
  for (let i = 0; i < count; i++) {
    const from = at + 0.001 + over * r(), len = 0.03 + 0.07 * r(), spit = grain(r, 190, 0.1), f = 1500 + 1900 * r();
    p.hiss(t => spit(t) * (1 - ease((t - len + 0.02) / 0.02)), [['bp', f, 0.7]], { gain: gain * (0.4 + 0.6 * r()), at: from, len, pan: r.bi() * spread });
    p.tone(t => 100 * (1 + 0.4 * Math.sin(TAU * 60 * t)), pop(len * 0.5, 0.002), { gain: gain * 0.4, at: from, len, wave: 4 });
  }
}
function chord(p, notes, env, gain, bend = () => 1) {
  notes.forEach((n, i) => { for (const [m, g] of [[1, 0.5], [2.003, 0.36], [2.99, 0.24], [4.01, 0.12]]) p.tone(t => N(n) * m * bend(t) * (1 + 0.004 * Math.sin(TAU * (4.1 + i) * t)), env, { gain: gain * g, wave: 2.2, pan: (i - 1) * 0.5 }); });
}
function gather(r) {
  const p = new Patch(0.9, r, 2), at = 0.55, shut = t => (t < at ? (t / at) ** 2.4 : exp(t - at, 0.03));
  p.tone(fall(118, 41, 0.12), pop(0.24, 0.004), { gain: 0.75, wave: 1.8 });
  chord(p, ['D2', 'D#2', 'A2'], shut, 0.8, t => 0.94 + 0.06 * ease(t / at));
  p.hiss(shut, null, { gain: 1.5, colour: 'pink', wide: true, sweep: ['bp', t => 190 + 2300 * Math.min(1, t / at) ** 3, 0.45] });
  arcs(p, r, 9, { at: 0.14, over: 0.36, gain: 0.55 });
  return p.drive(1.5).room('hall', 0.1).eq(['hp', 34, 0.7], ['pk', 420, 0.7, 3], ['lp', 6200, 0.6]).out(0.12);
}
function strike(r) {
  const p = new Patch(4.2, r, 2); smack(p, r, 0.005, 700, 6800, 1.5); arcs(p, r, 7, { over: 0.12, gain: 1.1, spread: 0.5 });
  p.add(blast(r, { len: 2.2, low: 42, tau: 0.5, bright: 4400, debris: 0.4, stereo: true, lumps: 5, wet: 0.2, front: 1 }), 1.1, 0.0001); p.tone(fall(96, 31, 0.14), pop(0.55, 0.003), { gain: 1.3, wave: 2 });
  for (const [at, gain, f, pan] of [[0.2, 0.9, 520, -0.5], [0.52, 1, 340, 0.45], [0.95, 0.8, 270, -0.3], [1.5, 0.8, 210, 0.4], [2.15, 0.6, 180, -0.35], [2.8, 0.4, 150, 0.2]]) { const roll = grain(r, 16, 0.3); p.hiss(t => ease(t / 0.05) * exp(t, 0.42) * roll(t), [['lp', f * 2, 0.6]], { gain, at, colour: 'brown', pan }); }
  chord(p, ['D2', 'G#2', 'D3'], t => ease(t / 0.02) * exp(t, 0.6), 0.3, t => 1 - 0.03 * ease(t / 1.5)); arcs(p, r, 8, { at: 0.35, over: 1.3, gain: 0.3 });
  return p.drive(1.7).room('sky', 0.14).eq(['hp', 28, 0.7], ['pk', 700, 0.6, 3], ['pk', 3300, 0.9, -2], ['lp', 7600, 0.6]).out(0.9);
}
function again(r) {
  const p = new Patch(1.7, r, 2), rise = t => ease(t / 0.22) * exp(Math.max(0, t - 0.75), 0.26), note = t => 62 - 20 * ease(t / 1.2), rough = grain(r, 23, 0.25), mouth = t => 210 + 330 * hump(0.5, 0.4)(t);
  for (const [m, g, pan] of [[1, 0.8, 0], [1.012, 0.5, -0.4], [1.5, 0.4, 0.4], [2.02, 0.3, 0]]) p.tone(t => m * note(t) * (1 + 0.03 * Math.sin(TAU * 21 * t)), t => rise(t) * (0.35 + 0.65 * rough(t)), { gain: g, wave: 5, pan });
  for (const [m, g] of [[1, 1.1], [2.4, 0.5]]) p.hiss(t => rise(t) * (0.3 + 0.7 * rough(t)), null, { gain: g, colour: 'pink', wide: true, sweep: ['bp', t => m * mouth(t), 0.8] });
  arcs(p, r, 6, { at: 0.45, over: 0.5, gain: 0.3 }); return p.drive(1.8).room('hall', 0.12).eq(['hp', 34, 0.7], ['pk', 340, 0.8, 4], ['lp', 3600, 0.6]).out(0.4);
}
function fade(r) {
  const p = new Patch(1.25, r, 2), sink = t => 1 - 0.42 * ease(t / 0.9); chord(p, ['D3', 'A3', 'D#3'], t => ease(t / 0.02) * exp(t, 0.32), 0.45, sink); arcs(p, r, 5, { over: 0.35, gain: 0.45 });
  p.hiss(t => exp(t, 0.3), null, { gain: 0.8, colour: 'pink', wide: true, sweep: ['lp', t => 180 + 2200 * exp(t, 0.22), 0.3] }); clank(p, r, 0.03, 0.35, 300, 0.06); return p.drive(1.3).room('hall', 0.2).eq(['hp', 60, 0.7], ['lp', 5000, 0.6]).out(0.45);
}
function crawl(r) {
  const p = new Patch(0.42, r); arcs(p, r, 4, { over: 0.24, gain: 0.8 }); p.tone(t => 58.3 * (1 + 0.02 * Math.sin(TAU * 9 * t)), hump(0.12, 0.09), { gain: 0.3, wave: 4 });
  return p.room('field', 0.16).eq(['hp', 180, 0.7], ['lp', 5200, 0.6]).out(0.12);
}
function breath(r, take) {
  const p = new Patch(3.7, r), air = t => (t < 2.6 ? Math.sin((t / 2.6) * Math.PI) ** 2 : 0), root = take ? 43.6 : 49;
  for (const [m, g] of [[1, 0.7], [1.03, 0.45], [2.01, 0.4], [3.02, 0.14]]) p.tone(t => root * m * (1 - 0.06 * ease((t - 1.3) / 1.3)), air, { gain: g, wave: 1.6 });
  p.hiss(air, null, { gain: 0.9, colour: 'pink', sweep: ['bp', t => 120 + 190 * air(t), 0.5] });
  for (const [at, gain] of [[1.35, 0.8], [1.8, 0.5]]) { const roll = grain(r, 13, 0.25); p.hiss(t => ease(t / 0.12) * exp(t, 0.36) * roll(t), [['lp', 300, 0.6]], { gain, at, colour: 'brown' }); }
  return p.drive(1.2).room('sky', 0.12).eq(['hp', 32, 0.7], ['lp', 900, 0.6]).out(0.7);
}
function deepen(r) {
  const len = 1.6, n = Math.round(len * SR), beats = Array.from({ length: 16 }, () => 0.7 + 0.3 * r()), x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, k = (t * 10) % 1, body = (1 - exp(k, 0.05)) * (0.35 + 0.65 * exp(k, 0.4)) * (beats[Math.floor(t * 10) % 16] * (1 - ease((k - 0.9) / 0.1)) + beats[(Math.floor(t * 10) + 1) % 16] * ease((k - 0.9) / 0.1));
    x[i] = body * (0.6 * Math.tanh(3 * Math.sin(TAU * 55 * t)) + 0.35 * Math.tanh(2 * Math.sin(TAU * 82.5 * t)) + 0.2 * Math.sin(TAU * 220 * t + Math.sin(TAU * 27.5 * t)));
  }
  return steady([x], three => { const p = new Patch(len * 3, r); p.add(three[0].subarray(0, p.n), 1, 0.0001); return p.drive(1.6).eq(['hp', 38, 0.7], ['pk', 190, 0.8, 3], ['lp', 900, 0.6]).c; });
}
function calling(r) {
  const p = new Patch(1.95, r, 2), rough = grain(r, 26, 0.3), throat = grain(r, 9, 0.7);
  for (const [name, at, len, gain, sag] of [['D3', 0.0001, 0.42, 0.75, 0.02], ['D#3', 0.5, 0.86, 1, 0.09]]) {
    const f = N(name), blow = t => ease(t / 0.05) * (1 - ease((t - len + 0.14) / 0.2)), bend = t => 0.93 + 0.07 * ease(t / 0.09) - sag * ease((t - len * 0.55) / 0.4), growl = t => blow(t) * (0.5 + 0.5 * rough(t + at));
    for (const [m, g, pan] of [[0.5, 0.75, 0], [1, 0.8, -0.35], [1.006, 0.6, 0.35], [2.01, 0.42, 0], [3.02, 0.26, 0.2], [4.03, 0.14, -0.2]]) p.tone(t => f * m * bend(t) * (1 + 0.012 * Math.sin(TAU * 27 * t)), growl, { gain: g * gain, at, len: len + 0.1, wave: 3.4, pan });
    for (const k of [2.6, 5.4]) p.hiss(t => blow(t) * throat(t), null, { gain: 0.7 * gain, at, len: len + 0.1, colour: 'pink', wide: true, sweep: ['bp', t => f * k * (0.7 + 0.5 * ease(t / len)), 0.7] });
    p.tone(fall(f * 1.5, f * 0.5, 0.03), pop(0.09, 0.002), { gain: 0.6 * gain, at, len: 0.4, wave: 1.6 });
  }
  arcs(p, r, 6, { at: 0.55, over: 0.7, gain: 0.35 }); return p.drive(1.8).room('hall', 0.22).eq(['hp', 48, 0.7], ['pk', 480, 0.7, 3], ['lp', 4600, 0.6]).out(0.45);
}
function kindle(r, take) {
  const p = new Patch(0.68, r), len = 0.56, up = t => (t < len ? 0.12 + 0.88 * (t / len) ** 1.6 : exp(t - len, 0.012)), spit = grain(r, 64, 0); p.hiss(t => up(t) * (spit(t) > 0.42 ? spit(t) : 0.06), null, { gain: 1.6, sweep: ['bp', t => (take ? 1700 : 2000) + 2300 * (t / len) ** 2, 0.45] });
  for (const m of [1, 1.0595]) p.tone(t => N('D4') * m * (0.94 + 0.12 * t / len), t => up(t) * (0.4 + 0.6 * spit(t + 1)), { gain: 0.4, wave: 4 }); arcs(p, r, 6, { over: 0.46, gain: 0.6 }); return p.drive(1.5).room('field', 0.12).eq(['hp', 260, 0.7], ['lp', 7200, 0.6]).out(0.06);
}
function hollow(r) {
  const p = new Patch(1.7, r), env = t => ease(t / 0.12) * (1 - ease((t - 1.05) / 0.3)), turn = t => 0.55 + 0.45 * Math.sin(TAU * (3.4 * t + 1.6 * t * t)), note = t => N('A3') * (1 - 0.62 * ease(t / 1.25));
  for (const [m, g] of [[1, 0.5], [2.76, 0.16], [0.5, 0.4]]) p.tone(t => m * note(t), t => env(t) * turn(t), { gain: g, wave: 1.4 }); p.hiss(t => env(t) * turn(t), null, { gain: 0.9, colour: 'pink', sweep: ['bp', t => 2.2 * note(t), 0.75] });
  for (const [at, f, g] of [[0.02, 410, 0.7], [0.3, 530, 0.3], [0.62, 370, 0.26]]) clank(p, r, at, g, f, 0.07); return p.drive(1.2).room('hall', 0.34).eq(['hp', 90, 0.7], ['lp', 3000, 0.6]).out(0.35);
}
const c = (n, make, bank = 'dread-wide') => ({ n, make, bank });
export default { 'power.dread': c(1, gather), 'power.strike': c(1, strike), 'power.again': c(1, again), 'power.fade': c(1, fade), 'power.crawl': c(3, crawl, 'dread'), 'power.breath': c(2, breath, 'dread'), 'hunter.call': c(1, calling), 'hunter.charge': c(2, kindle, 'dread'), 'hunter.fall': c(1, hollow, 'dread'), 'power.gun': { ...c(1, deepen, 'dread'), loop: true } };
