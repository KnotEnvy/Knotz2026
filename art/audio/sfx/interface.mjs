import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { N, thunk, toll } from './player.mjs';
import { smack } from './impacts.mjs';
import { brass } from '../instruments/winds.mjs';
import { note } from '../lib/band.mjs';

const click = (p, g = 0.5, at = 0, f = 1700) => p.ring([[f, 0.6, 0.004], [f * 1.63, 0.35, 0.003], [f * 0.31, 0.6, 0.009]], { gain: g, at, len: 0.08 }).hiss(pop(0.0016), [['bp', 2600, 0.7]], { gain: g * 0.7, at, len: 0.015 });
const soft = (p, name, g, at = 0, tau = 0.09) => p.fm(N(name), 1, t => 0.9 * exp(t, tau * 0.5), pop(tau, 0.002), { gain: g, at }).tone(N(name) / 2, pop(tau * 0.8, 0.002), { gain: g * 0.5, at });
const ui = (seconds, build, wet = 0.08) => ({ n: 1, bank: 'ui', make: r => { const p = new Patch(seconds, r); build(p, r); return p.room('plate', wet).eq(['hp', 110, 0.7], ['pk', 3600, 1, -2], ['lp', 9500, 0.6]).out(0.05); } });
function stamp(r) {
  const p = new Patch(0.36, r), k = 1 + r.bi() * 0.05;
  p.hiss(t => (1 - exp(t, 0.00015)) * (0.7 * exp(t, 0.0022) + 0.3 * exp(t, 0.012)), [['hp', 500, 0.5], ['lp', 6500, 0.6]], { gain: 1.5, len: 0.12 });
  p.ring([[236, 0.6, 0.034], [431, 0.6, 0.028], [742, 0.55, 0.02], [1180, 0.44, 0.013], [1910, 0.3, 0.008]].map(([f, g, tau]) => [f * k, g, tau, r() * 6.28]), { gain: 1.9 });
  p.tone(fall(170 * k, 92, 0.012), pop(0.05), { gain: 1.3, wave: 1.4 });
  p.hiss(pop(0.018, 0.001), [['hp', 160, 0.6], ['lp', 900, 0.6]], { gain: 1, len: 0.15, colour: 'pink' });
  return p.drive(1.3).eq(['hp', 70, 0.7], ['lp', 8000, 0.6]).out(0.1);
}
function launch(r) {
  const p = new Patch(2.3, r, 2); click(p, 0.6); thunk(p, 0.9, 0.05); p.tone(t => 46 + 70 * Math.min(1, t / 1) ** 2, hump(0.9, 0.35), { gain: 0.6, wave: 2.4 }); p.hiss(hump(0.85, 0.32), [['hp', 90, 0.7]], { gain: 2.2, colour: 'pink', wide: true, sweep: ['bp', t => 190 + 1700 * Math.min(1, t / 0.9) ** 2.2, 0.35] });
  for (const m of ['D3', 'A3', 'D4', 'E4', 'A4']) p.add(brass({ kind: 'horns', p: note(m), dur: 0.75, v: 0.9, r, swell: 0.95, attack: 0.05 }), 0.4, 0.12); p.tone(fall(120, 42, 0.06), pop(0.3), { gain: 1, at: 0.86 });
  return p.drive(1.3).room('hall', 0.14).eq(['hp', 34, 0.7], ['pk', 3300, 1, -2]).out(0.6);
}
function curtain(r) { const p = new Patch(1.2, r, 2); toll(p, r, { tau: 0.34, bright: 3.2, notes: ['D2', 'A2', 'D3', 'E3'], crack: 1.3, metal: 0.9 }); p.hiss(hump(0.03, 0.16), [['hp', 200, 0.6], ['lp', 3200, 0.6]], { gain: 0.8, colour: 'pink', wide: true }); return p.drive(2).room('field', 0.24).eq(['hp', 46, 0.7], ['pk', 300, 0.7, 2], ['lp', 6000, 0.6]).out(0.35); }
function beam(r) { const p = new Patch(1.1, r, 2); p.hiss(pop(0.012), [['bp', 1700, 0.5]], { gain: 1.4, len: 0.1, wide: true }); p.tone(fall(420, 74, 0.05), pop(0.14), { gain: 1.2, wave: 1.6 }); const env = t => (1 - exp(t, 0.003)) * (t < 0.42 ? 1 : exp(t - 0.42, 0.11)); for (const [f, pan] of [[98, 0], [98.8, -0.8], [147.4, 0.8], [196.9, 0.2]]) p.fm(f, 2.01, t => 3.2 + 0.6 * Math.sin(180 * t), env, { gain: 0.42, pan }); p.hiss(env, [['bp', 1900, 0.5], ['pk', 3400, 1, -4]], { gain: 0.55, wide: true }); return p.drive(2.1).room('field', 0.15).eq(['hp', 44, 0.7], ['lp', 7600, 0.6]).out(0.2); }
function charge(r) {
  const p = new Patch(1, r, 2), len = 0.9, up = t => (0.1 + 0.9 * Math.min(1, t / len) ** 1.7) * Math.min(1, t / 0.01) * (1 - Math.min(1, Math.max(0, t - len + 0.03) / 0.03)); smack(p, r, 0.003, 500, 6000, 0.9); toll(p, r, { gain: 0.6, tau: 0.09, bright: 3, notes: ['D3', 'A3', 'D4'], metal: 0.3 });
  for (let t = 0.12, d = 0.13, i = 0; t < len - 0.04; t += d, d = Math.max(0.05, d * 0.88), i++) p.fm(N(i % 2 ? 'A5' : 'D5'), 2, q => 1.4 * exp(q, 0.02), pop(0.028, 0.0015), { gain: 0.4 + 0.3 * t / len, at: t, len: 0.16, pan: i % 2 ? 0.25 : -0.25 });
  for (const n of ['D2', 'D3', 'A3']) for (const k of [0.996, 1.004]) p.fm(t => N(n) * k * 2 ** Math.min(1, t / len) ** 1.5, 1, t => 0.3 + 1.8 * Math.min(1, t / len) ** 2, up, { gain: 0.22, pan: k > 1 ? 0.5 : -0.5 }); p.hiss(up, null, { gain: 0.5, colour: 'pink', wide: true, sweep: ['bp', t => 400 + 2600 * Math.min(1, t / len) ** 1.6, 0.5] });
  return p.drive(1.6).room('field', 0.12).eq(['hp', 60, 0.7], ['lp', 6200, 0.6]).out(0.05);
}
function flyby(r, heavy) {
  const len = heavy ? 1.7 : 1.05, mid = len * 0.46, p = new Patch(len, r), k = 1 + r.bi() * 0.09, base = (heavy ? 74 : 132) * k, dop = t => 1 + 0.13 * Math.tanh((mid - t) / (heavy ? 0.22 : 0.12)), env = t => 1 / (1 + ((t - mid) / (heavy ? 0.24 : 0.12)) ** 2) * Math.min(1, t / 0.08);
  for (const [m, g] of [[1, 0.6], [1.013, 0.45], [2.02, 0.3], [3.01, 0.18]]) p.tone(t => base * m * dop(t), env, { gain: g, wave: 3.5 });
  p.hiss(env, [['hp', 180, 0.7]], { gain: 1.6, colour: 'pink', sweep: ['bp', t => (heavy ? 520 : 900) * dop(t) ** 3, 0.4] });
  return p.drive(1.5).room('field', 0.12).eq(['hp', 60, 0.7], ['lp', 4800, 0.6]).out(0.15);
}
function arrival(r) { const p = new Patch(3.4, r, 2); p.tone(fall(96, 34, 0.25), pop(0.9), { gain: 1.3, wave: 1.5 }); for (const [f, pan] of [[73.4, 0], [74.1, -0.7], [77.8, 0.7], [110.3, 0.3]]) p.fm(t => f * (1 + 0.04 * Math.sin(1.7 * t)), 0.5, t => 2 + 3 * exp(t, 0.7), hump(0.12, 0.75), { gain: 0.4, pan }); p.metal(18, 110, 1300, 0.55, { gain: 1.1 }); p.hiss(hump(0.3, 0.7), [['lp', 700, 0.6]], { gain: 1.6, colour: 'brown', wide: true }); return p.drive(1.7).room('sky', 0.18).eq(['hp', 30, 0.7], ['pk', 3300, 1, -2], ['lp', 6500, 0.6]).out(0.9); }
function plates(r, open) {
  const p = new Patch(open ? 1.1 : 0.8, r); toll(p, r, { gain: 0.6, tau: 0.16, bright: 1.6, notes: ['D2', 'A2'], crack: 1.4, metal: 0 }); p.metal(46, open ? 420 : 260, open ? 4600 : 2600, open ? 0.13 : 0.09, { gain: 1.1 }); if (!open) p.metal(30, 200, 1900, 0.07, { gain: 0.7, at: 0.075, len: 0.5 });
  if (open) p.hiss(hump(0.05, 0.24), [['hp', 700, 0.6], ['lp', 6500, 0.6]], { gain: 0.5, at: 0.03 }); return p.drive(1.6).room('field', 0.2).eq(['hp', 60, 0.7], ['pk', 3300, 1, -2], ['lp', 7000, 0.6]).out(0.25);
}
const c = (n, make, bank = 'combat') => ({ n, make, bank });
export default {
  'ui.focus': ui(0.12, p => { click(p, 0.35, 0, 1500); soft(p, 'D5', 0.22, 0, 0.03); }), 'ui.tick': ui(0.1, p => click(p, 0.5, 0, 2100)), 'ui.select': ui(0.32, p => { click(p, 0.5); soft(p, 'A4', 0.45, 0.004, 0.06); soft(p, 'D5', 0.45, 0.05, 0.09); }), 'ui.confirm': ui(0.7, p => { click(p, 0.6); thunk(p, 0.6, 0.002); soft(p, 'A4', 0.4, 0.004, 0.09); soft(p, 'D5', 0.45, 0.065, 0.12); soft(p, 'A5', 0.35, 0.13, 0.2); }, 0.14),
  'ui.back': ui(0.4, p => { click(p, 0.5, 0, 1300); soft(p, 'D5', 0.4, 0.004, 0.07); soft(p, 'A4', 0.45, 0.06, 0.1); }), 'ui.pause': ui(0.6, p => { click(p, 0.6, 0, 1200); soft(p, 'A4', 0.5, 0.004, 0.12); soft(p, 'D4', 0.6, 0.08, 0.17); }), 'ui.resume': ui(0.55, p => { click(p, 0.6, 0, 1200); soft(p, 'D4', 0.5, 0.004, 0.09); soft(p, 'A4', 0.55, 0.07, 0.14); }), 'ui.open': ui(0.4, p => { click(p, 0.45); p.hiss(hump(0.09, 0.05), null, { gain: 0.6, sweep: ['bp', t => 600 + 9000 * Math.min(0.2, t), 0.4] }); soft(p, 'E5', 0.3, 0.07, 0.1); }), 'ui.close': ui(0.35, p => { p.hiss(hump(0.05, 0.05), null, { gain: 0.6, sweep: ['bp', t => 2300 - 8000 * Math.min(0.2, t), 0.4] }); click(p, 0.5, 0.09, 1200); soft(p, 'B4', 0.28, 0.09, 0.07); }), 'ui.skip': ui(0.35, p => { click(p, 0.45); soft(p, 'E5', 0.4, 0.003, 0.05); soft(p, 'B5', 0.35, 0.05, 0.08); }), stamp: { n: 2, bank: 'ui', make: stamp },
  'ui.launch': { n: 1, bank: 'ui', wide: true, make: launch },
  'alert.lane': c(1, curtain, 'wide'), 'alert.charge': c(1, charge, 'wide'),
  'beam.fire': c(1, beam, 'wide'), 'flyby.light': c(3, r => flyby(r, false)), 'flyby.heavy': c(2, r => flyby(r, true)), 'boss.enter': c(1, arrival, 'boss'), 'boss.guard': c(1, r => plates(r, false)), 'boss.open': c(1, r => plates(r, true)),
};
