import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { hz } from '../lib/dsp.mjs';
import { N, phrase, thunk } from './player.mjs';
import { brass } from '../instruments/winds.mjs';
import { note } from '../lib/band.mjs';

const click = (p, g = 0.5, at = 0, f = 1700) => p.ring([[f, 0.6, 0.004], [f * 1.63, 0.35, 0.003], [f * 0.31, 0.6, 0.009]], { gain: g, at, len: 0.08 }).hiss(pop(0.0016), [['bp', 2600, 0.7]], { gain: g * 0.7, at, len: 0.015 });
const soft = (p, name, g, at = 0, tau = 0.09) => p.fm(N(name), 1, t => 0.9 * exp(t, tau * 0.5), pop(tau, 0.002), { gain: g, at }).tone(N(name) / 2, pop(tau * 0.8, 0.002), { gain: g * 0.5, at });
const ui = (seconds, build, wet = 0.08) => ({ n: 1, bank: 'ui', make: r => { const p = new Patch(seconds, r); build(p, r); return p.room('plate', wet).eq(['hp', 110, 0.7], ['pk', 3600, 1, -2], ['lp', 9500, 0.6]).out(0.05); } });
function launch(r) {
  const p = new Patch(2.3, r, 2); click(p, 0.6); thunk(p, 0.9, 0.05); p.tone(t => 46 + 70 * Math.min(1, t / 1) ** 2, hump(0.9, 0.35), { gain: 0.6, wave: 2.4 }); p.hiss(hump(0.85, 0.32), [['hp', 90, 0.7]], { gain: 2.2, colour: 'pink', wide: true, sweep: ['bp', t => 190 + 1700 * Math.min(1, t / 0.9) ** 2.2, 0.35] });
  for (const [m, pan] of [['D3', 0], ['A3', -0.4], ['D4', 0.4], ['E4', -0.2], ['A4', 0.25]]) p.add(brass({ kind: 'horns', p: note(m), dur: 0.75, v: 0.9, r, swell: 0.95, attack: 0.05 }), 0.4, 0.12); p.tone(fall(120, 42, 0.06), pop(0.3), { gain: 1, at: 0.86 });
  return p.drive(1.3).room('hall', 0.14).eq(['hp', 34, 0.7], ['pk', 3300, 1, -2]).out(0.6);
}
function siren(r) {
  const p = new Patch(3.15, r, 2);
  for (let i = 0; i < 4; i++) {
    const at = 0.0001 + i * 0.8, env = t => (1 - exp(t, 0.012)) * (t < 0.5 ? 1 : exp(t - 0.5, 0.045)), f = t => 392 * Math.pow(2, (t < 0.03 ? 0 : Math.min(1, (t - 0.03) / 0.3)) * 6 / 12);
    for (const [k, g, pan] of [[1, 0.55, 0], [1.006, 0.35, -0.7], [0.994, 0.35, 0.7], [0.5, 0.45, 0], [2, 0.16, 0]]) p.tone(t => f(t) * k, env, { gain: g, at, len: 0.78, pan, wave: 3.2 });
    p.tone(fall(130, 48, 0.04), pop(0.16), { gain: 1.1, at, len: 0.7 }); p.metal(6, 300, 1600, 0.12, { gain: 0.35, at, len: 0.6 });
  }
  return p.drive(1.5).room('hall', 0.14).eq(['hp', 42, 0.7], ['pk', 1300, 0.8, 3], ['pk', 3300, 0.9, -2.5], ['lp', 7000, 0.6]).out(0.12);
}
function diaphragm(p, f, env, { gain = 1, at = 0, len, pan = 0, rough = 58 } = {}) {
  const freq = typeof f === 'function' ? f : () => f;
  for (const [k, g] of [[1, 0.5], [1.007, 0.42], [1.334, 0.4], [1.341, 0.3], [2, 0.16]]) p.tone(t => freq(t) * k, t => env(t) * (0.68 + 0.32 * Math.sin(Math.PI * 2 * rough * t)), { gain: gain * g, at, len, pan, wave: 4.5 });
  p.hiss(env, [['bp', 1500, 0.6]], { gain: gain * 0.22, at, len, pan });
}
function shipsAlarm(r) {
  const p = new Patch(1.35, r, 2);
  for (const [at, len] of [[0, 0.17], [0.29, 0.36]]) {
    diaphragm(p, t => 262 * (0.9 + 0.1 * (1 - exp(t, 0.02))), t => (1 - exp(t, 0.008)) * (t < len ? 1 : exp(t - len, 0.035)), { gain: 0.9, at: at + 0.0001, len: len + 0.2 });
    for (const [m, pan] of [['D3', -0.3], ['A3', 0.3], ['Eb4', 0]]) p.add(brass({ kind: 'trombones', p: note(m), dur: len, v: 1, r, attack: 0.012, release: 0.06, stab: 0.2 }), 0.75, at + 0.0001, pan);
    p.hiss(pop(0.03, 0.001), [['hp', 80, 0.6], ['lp', 900, 0.6]], { gain: 0.9, at: at + 0.0001, len: 0.2, colour: 'pink' });
  }
  return p.drive(1.6).room('field', 0.16).eq(['hp', 190, 0.7], ['pk', 260, 0.8, -4], ['pk', 1350, 0.6, 8], ['lp', 5600, 0.6]).out(0.25);
}
function handSiren(r) {
  const p = new Patch(1.05, r, 2), wind = t => 215 + 250 * Math.min(1, t / 0.42) ** 0.8 - 90 * Math.max(0, t - 0.5), env = t => Math.min(1, t / 0.05) * (t < 0.55 ? 1 : exp(t - 0.55, 0.12));
  for (const [k, pan] of [[1, -0.5], [1.012, 0.5], [1.5, 0]]) p.tone(t => wind(t) * k, env, { gain: 0.5, pan, wave: 2.6 });
  p.hiss(env, null, { gain: 0.8, colour: 'pink', wide: true, sweep: ['bp', t => wind(t) * 3, 0.6] }); p.hiss(pop(0.04, 0.001), [['hp', 70, 0.6], ['lp', 700, 0.6]], { gain: 1.2, len: 0.25, colour: 'pink' });
  for (const m of ['D3', 'Ab3']) p.add(brass({ kind: 'trombones', p: note(m), dur: 0.2, v: 1, r, attack: 0.012, stab: 0.4 }), 0.6, 0.0001);
  return p.drive(1.5).room('field', 0.2).eq(['hp', 170, 0.7], ['pk', 1500, 0.6, 7], ['lp', 5600, 0.6]).out(0.25);
}
function lock(r) { const p = new Patch(0.86, r); for (let i = 0; i < 7; i++) { const at = 0.0001 + 0.36 * (1 - Math.pow(0.72, i)) / 0.28 * 0.28 * 1.55, f = 880 * Math.pow(2, i / 12); p.tone(f, t => (1 - exp(t, 0.002)) * (t < 0.035 ? 1 : exp(t - 0.035, 0.01)), { gain: 0.6, at, len: 0.09, wave: 2.6 }); } p.tone(N('A5'), t => (1 - exp(t, 0.003)) * (t < 0.2 ? 1 : exp(t - 0.2, 0.03)), { gain: 0.7, at: 0.53, wave: 2.6 }); p.tone(N('D6') * 1.003, t => (1 - exp(t, 0.003)) * (t < 0.2 ? 1 : exp(t - 0.2, 0.03)), { gain: 0.35, at: 0.53, wave: 2 }); return p.drive(1.3).room('field', 0.08).eq(['hp', 200, 0.7], ['pk', 3400, 1, -2], ['lp', 7500, 0.6]).out(0.05); }
function beam(r) { const p = new Patch(1.1, r, 2); p.hiss(pop(0.012), [['bp', 1700, 0.5]], { gain: 1.4, len: 0.1, wide: true }); p.tone(fall(420, 74, 0.05), pop(0.14), { gain: 1.2, wave: 1.6 }); const env = t => (1 - exp(t, 0.003)) * (t < 0.42 ? 1 : exp(t - 0.42, 0.11)); for (const [f, pan] of [[98, 0], [98.8, -0.8], [147.4, 0.8], [196.9, 0.2]]) p.fm(f, 2.01, t => 3.2 + 0.6 * Math.sin(180 * t), env, { gain: 0.42, pan }); p.hiss(env, [['bp', 1900, 0.5], ['pk', 3400, 1, -4]], { gain: 0.55, wide: true }); return p.drive(2.1).room('field', 0.15).eq(['hp', 44, 0.7], ['lp', 7600, 0.6]).out(0.2); }
function charge(r) { const p = new Patch(1, r); const env = t => Math.min(1, t / 0.8) ** 1.6 * (t < 0.86 ? 1 : exp(t - 0.86, 0.02)); p.fm(t => 180 * Math.pow(5, Math.min(1, t / 0.86)), 1.5, t => 1 + 2 * Math.min(1, t / 0.86), t => env(t) * (0.6 + 0.4 * Math.sign(Math.sin(2 * Math.PI * (7 * t + 9 * t * t)))), { gain: 0.6 }); p.hiss(env, null, { gain: 0.9, sweep: ['bp', t => 500 + 2200 * Math.min(1, t / 0.86) ** 2, 0.6] }); return p.drive(1.4).eq(['hp', 140, 0.7], ['pk', 3300, 1, -2], ['lp', 7000, 0.6]).out(0.05); }
function flyby(r, heavy) {
  const len = heavy ? 1.7 : 1.05, mid = len * 0.46, p = new Patch(len, r), k = 1 + r.bi() * 0.09, base = (heavy ? 74 : 132) * k, dop = t => 1 + 0.13 * Math.tanh((mid - t) / (heavy ? 0.22 : 0.12)), env = t => 1 / (1 + ((t - mid) / (heavy ? 0.24 : 0.12)) ** 2) * Math.min(1, t / 0.08);
  for (const [m, g] of [[1, 0.6], [1.013, 0.45], [2.02, 0.3], [3.01, 0.18]]) p.tone(t => base * m * dop(t), env, { gain: g, wave: 3.5 });
  p.hiss(env, [['hp', 180, 0.7]], { gain: 1.6, colour: 'pink', sweep: ['bp', t => (heavy ? 520 : 900) * dop(t) ** 3, 0.4] });
  return p.drive(1.5).room('field', 0.12).eq(['hp', 60, 0.7], ['lp', 4800, 0.6]).out(0.15);
}
function arrival(r) { const p = new Patch(3.4, r, 2); p.tone(fall(96, 34, 0.25), pop(0.9), { gain: 1.3, wave: 1.5 }); for (const [f, pan] of [[73.4, 0], [74.1, -0.7], [77.8, 0.7], [110.3, 0.3]]) p.fm(t => f * (1 + 0.04 * Math.sin(1.7 * t)), 0.5, t => 2 + 3 * exp(t, 0.7), hump(0.12, 0.75), { gain: 0.4, pan }); p.metal(18, 110, 1300, 0.55, { gain: 1.1 }); p.hiss(hump(0.3, 0.7), [['lp', 700, 0.6]], { gain: 1.6, colour: 'brown', wide: true }); return p.drive(1.7).room('sky', 0.18).eq(['hp', 30, 0.7], ['pk', 3300, 1, -2], ['lp', 6500, 0.6]).out(0.9); }
function phase(r) { const p = new Patch(2, r, 2); p.tone(fall(300, 46, 0.045), pop(0.3), { gain: 1.4, wave: 1.6 }); p.metal(16, 190, 2100, 0.3, { gain: 1 }); p.fm(t => 660 * Math.pow(0.42, Math.min(1, t / 0.6)), 1.007, t => 3 * exp(t, 0.3), pop(0.24, 0.004), { gain: 0.35 }); p.hiss(pop(0.16), null, { gain: 1.6, colour: 'pink', wide: true, sweep: ['lp', t => 380 + 5000 * exp(t, 0.1), 0.15] }); return p.drive(1.8).room('hall', 0.18).eq(['hp', 30, 0.7], ['pk', 3300, 1, -2.5]).out(0.5); }
function guard(r, off) { const p = new Patch(0.8, r), up = off ? -0.45 : 0.35; for (const f of [294, 441, 589, 884]) p.fm(t => f * (1 + up * Math.min(1, t / 0.18)), 1.41, t => 1.8 * exp(t, 0.12), pop(0.15, 0.004), { gain: 0.3 }); p.metal(8, 480, 2400, 0.1, { gain: 0.7 }); p.tone(fall(260, 100, 0.02), pop(0.07), { gain: 0.9 }); return p.drive(1.5).room('field', 0.14).eq(['hp', 90, 0.7], ['pk', 3300, 1, -2], ['lp', 7000, 0.6]).out(0.2); }
const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  'ui.focus': ui(0.12, p => { click(p, 0.35, 0, 1500); soft(p, 'D5', 0.22, 0, 0.03); }), 'ui.tick': ui(0.1, p => click(p, 0.5, 0, 2100)), 'ui.select': ui(0.32, p => { click(p, 0.5); soft(p, 'A4', 0.45, 0.004, 0.06); soft(p, 'D5', 0.45, 0.05, 0.09); }), 'ui.confirm': ui(0.7, p => { click(p, 0.6); thunk(p, 0.6, 0.002); soft(p, 'A4', 0.4, 0.004, 0.09); soft(p, 'D5', 0.45, 0.065, 0.12); soft(p, 'A5', 0.35, 0.13, 0.2); }, 0.14),
  'ui.back': ui(0.4, p => { click(p, 0.5, 0, 1300); soft(p, 'D5', 0.4, 0.004, 0.07); soft(p, 'A4', 0.45, 0.06, 0.1); }), 'ui.pause': ui(0.6, p => { click(p, 0.6, 0, 1200); soft(p, 'A4', 0.5, 0.004, 0.12); soft(p, 'D4', 0.6, 0.08, 0.17); }), 'ui.resume': ui(0.55, p => { click(p, 0.6, 0, 1200); soft(p, 'D4', 0.5, 0.004, 0.09); soft(p, 'A4', 0.55, 0.07, 0.14); }), 'ui.open': ui(0.4, p => { click(p, 0.45); p.hiss(hump(0.09, 0.05), null, { gain: 0.6, sweep: ['bp', t => 600 + 9000 * Math.min(0.2, t), 0.4] }); soft(p, 'E5', 0.3, 0.07, 0.1); }), 'ui.close': ui(0.35, p => { p.hiss(hump(0.05, 0.05), null, { gain: 0.6, sweep: ['bp', t => 2300 - 8000 * Math.min(0.2, t), 0.4] }); click(p, 0.5, 0.09, 1200); soft(p, 'B4', 0.28, 0.09, 0.07); }), 'ui.skip': ui(0.35, p => { click(p, 0.45); soft(p, 'E5', 0.4, 0.003, 0.05); soft(p, 'B5', 0.35, 0.05, 0.08); }), 'ui.launch': { n: 1, bank: 'ui', wide: true, make: launch },
  'alert.boss': c(1, siren, 'wide'), 'alert.lane': c(1, shipsAlarm, 'wide'), 'alert.flank': c(1, handSiren, 'wide'), 'alert.lock': c(1, lock), 'alert.charge': c(1, charge),
  'beam.fire': c(2, beam, 'wide'), 'flyby.light': c(4, r => flyby(r, false)), 'flyby.heavy': c(3, r => flyby(r, true)), 'boss.enter': c(1, arrival, 'wide'), 'boss.phase': c(1, phase, 'wide'), 'boss.guard': c(1, r => guard(r, false)), 'boss.open': c(1, r => guard(r, true)),
};
