import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { smack, splash } from './impacts.mjs';
import { clank, ease, glide } from './bosses.mjs';

const j = (r, k) => 1 + r.bi() * k;
function near(r) {
  const len = 0.62, mid = 0.2, p = new Patch(len, r), base = 168 * j(r, 0.12), dop = t => 1 + 0.2 * Math.tanh((mid - t) / 0.055), env = t => Math.min(1, t / 0.05) / (1 + ((t - mid) / 0.06) ** 2);
  for (const [m, g] of [[1, 0.4], [2.01, 0.36], [3.02, 0.3], [5, 0.16]]) p.tone(t => base * m * dop(t), env, { gain: g, wave: 3 }); p.hiss(env, [['hp', 320, 0.7]], { gain: 1.3, sweep: ['bp', t => 1250 * dop(t) ** 3, 0.4] }); return p.drive(1.4).room('field', 0.14).eq(['hp', 130, 0.7], ['lp', 5600, 0.6]).out(0.12);
}
function cooling(r) { const p = new Patch(0.85, r), k = j(r, 0.12); p.hiss(hump(0.05, 0.16), [['hp', 1500, 0.6], ['lp', 5200, 0.6]], { gain: 0.35 }); for (let i = 0, at = 0.06; i < 5; i++, at += (0.075 + 0.035 * i) * j(r, 0.25)) clank(p, r, at, 0.5 * exp(i, 4), k * (1500 + 700 * r()), 0.013); return p.room('close', 0.3).eq(['hp', 520, 0.7], ['lp', 6500, 0.6]).out(0.12); }
function wood(r) { const p = new Patch(0.72, r), k = j(r, 0.14); for (const [at, g] of [[0.001, 1], [0.085 * j(r, 0.4), 0.5], [0.17 * j(r, 0.3), 0.3]]) { smack(p, r, 0.004, 300, 3400, 0.6 * g, at); p.ring([[340, 0.6, 0.026], [620, 0.5, 0.02], [1130, 0.3, 0.012]].map(([f, a, t]) => [f * k * j(r, 0.06), a, t, r() * TAU]), { at, len: 0.25, gain: g }); } splash(p, r, 0.5, 0.06, false); return p.drive(1.2).room('field', 0.16).eq(['hp', 150, 0.7], ['lp', 4600, 0.6]).out(0.15); }
function tin(r) { const p = new Patch(0.78, r), k = j(r, 0.16); clank(p, r, 0.001, 0.9, 540 * k, 0.045); clank(p, r, 0.08 * j(r, 0.4), 0.5, 890 * k, 0.03); splash(p, r, 0.55, 0.05, false); p.hiss(hump(0.05, 0.16), [['bp', 2700, 0.6]], { gain: 0.2, at: 0.2 }); return p.drive(1.2).room('field', 0.16).eq(['hp', 150, 0.7], ['lp', 5200, 0.6]).out(0.15); }
function heavy(r) { const p = new Patch(1.2, r), k = j(r, 0.12); clank(p, r, 0.001, 1, 205 * k, 0.1); clank(p, r, 0.13 * j(r, 0.3), 0.6, 330 * k, 0.07); p.tone(fall(170, 66, 0.03), pop(0.09), { gain: 0.9 }); splash(p, r, 1.1, 0.04, false); return p.drive(1.4).room('field', 0.16).eq(['hp', 75, 0.7], ['lp', 4600, 0.6]).out(0.3); }
function away(r) { const p = new Patch(1.05, r), k = j(r, 0.14), env = t => ease(t / 0.06) * exp(t, 0.34) * (0.7 + 0.3 * Math.sin(TAU * (13 - 4 * t) * t)); for (const [m, g] of [[1, 0.32], [2.02, 0.12]]) p.tone(t => m * k * glide(1180, 420, 0.95)(t), env, { gain: g }); p.hiss(env, null, { gain: 0.6, sweep: ['bp', t => k * glide(2100, 640, 0.95)(t), 0.6] }); return p.room('sky', 0.4).eq(['hp', 320, 0.7], ['lp', 3600, 0.6]).out(0.3); }

const c = (n, make) => ({ n, make, bank: 'combat' });
export default { 'pass.near': c(3, near), 'gun.cool': c(2, cooling), 'fall.wood': c(2, wood), 'fall.metal': c(2, tin), 'fall.heavy': c(1, heavy), 'fall.away': c(2, away) };
