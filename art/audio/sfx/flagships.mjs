import { Patch, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack } from './impacts.mjs';
import { N, toll } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k, flicker = (r, rate, floor = 0.3) => { const g = Array.from({ length: 64 }, () => floor + (1 - floor) * r()); return t => g[Math.floor(t * rate) % 64]; };
const shards = (p, r, count, { lo = 1500, span = 5, spread = 0.4, tau = 0.05, gain = 0.2, at = 0 }) => { for (let i = 0; i < count; i++) { const f = lo * span ** r(); p.ring([[f, 0.5, tau * (0.6 + r())], [f * 1.41, 0.35, tau * 0.7], [f * 2.17, 0.2, tau * 0.4]], { gain, at: at + 0.003 + r() ** 1.7 * spread, len: 0.5, pan: r.bi() * 0.8 }); } };
function basalt(r) {
  const p = new Patch(0.6, r), k = j(r, 0.12), arc = flicker(r, 180, 0.1); smack(p, r, 0.003, 700, 7500, 1.1); smack(p, r, 0.02, 160, 1000 * k, 1); p.tone(fall(260 * k, 84, 0.018), pop(0.055), { gain: 0.7, wave: 1.6 });
  p.hiss(t => (1 - exp(t, 0.002)) * exp(t, 0.09) * arc(t), [['hp', 1300 * k, 0.6], ['lp', 7500, 0.6]], { gain: 1.1 }); for (let i = 0; i < 4; i++) p.hiss(pop(0.02), [['hp', 300 + 300 * r(), 0.6], ['lp', 1600, 0.6]], { gain: 0.4, at: 0.05 + 0.2 * r(), len: 0.12, colour: 'pink' });
  return p.drive(1.8).room('field', 0.22).eq(['hp', 75, 0.7], ['lp', 7600, 0.6]).out(0.18);
}
function gate(r) {
  const p = new Patch(1.7, r), grit = flicker(r, 46, 0.25); smack(p, r, 0.02, 90, 900, 1.3); p.tone(fall(150, 46, 0.03), pop(0.2), { gain: 1, wave: 1.5 });
  p.hiss(t => Math.min(1, t / 0.08) * exp(Math.max(0, t - 0.45), 0.22) * grit(t), [['hp', 70, 0.6], ['pk', 320, 0.8, 5], ['lp', 1500, 0.6]], { gain: 1.7, at: 0.04, colour: 'pink' }); smack(p, r, 0.025, 80, 700, 1, 0.72); return p.drive(1.9).room('hall', 0.16).eq(['hp', 42, 0.7], ['lp', 5200, 0.6]).out(0.5);
}
function gunnery(r) {
  const p = new Patch(0.85, r), k = j(r, 0.08); smack(p, r, 0.003, 500, 7000, 1.3); p.tone(fall(190 * k, 58, 0.03), pop(0.12), { gain: 1.1, wave: 1.5 });
  p.hiss(t => (1 - exp(t, 0.002)) * (0.7 * exp(t, 0.05) + 0.3 * exp(t, 0.2)), null, { gain: 2, colour: 'pink', sweep: ['lp', t => 380 + 4200 * k * exp(t, 0.06), 0.1] }); return p.drive(2.1).room('field', 0.34).eq(['hp', 46, 0.7], ['lp', 6200, 0.6]).out(0.3);
}
function broadside(r) {
  const p = new Patch(2.2, r); for (let i = 0; i < 5; i++) p.add(gunnery(r)[0], 0.75 + 0.35 * r(), 0.0001 + i * 0.062 + r() * 0.018); p.add(blast(r, { len: 1.8, low: 50, tau: 0.3, bright: 2600, lumps: 5, wet: 0.2, earthy: true, debris: 0.4 })[0], 0.9, 0.02);
  return p.drive(1.9).room('sky', 0.14).eq(['hp', 38, 0.7], ['lp', 6000, 0.6]).out(0.8);
}
function turret(r) {
  const p = new Patch(1.9, r), grind = flicker(r, 30, 0.3); p.add(blast(r, { len: 1.5, low: 58, tau: 0.25, bright: 3000, debris: 1.4, lumps: 5, wet: 0.16, front: 0.8 })[0], 1, 0.0001); p.metal(36, 140, 1900, 0.2, { gain: 0.9, at: 0.02 });
  p.hiss(t => Math.min(1, t / 0.1) * exp(Math.max(0, t - 0.4), 0.25) * grind(t), [['bp', 520, 0.7], ['pk', 900, 1.5, 5]], { gain: 0.9, at: 0.25, colour: 'pink' }); return p.drive(1.8).room('field', 0.18).eq(['hp', 42, 0.7], ['lp', 7000, 0.6]).out(0.5);
}
function airgun(r) {
  const p = new Patch(0.42, r), k = j(r, 0.1); smack(p, r, 0.0016, 1400, 9000, 0.9); smack(p, r, 0.012, 260, 1500, 0.9); p.tone(fall(420 * k, 150, 0.012), pop(0.035), { gain: 0.6, wave: 1.4 });
  p.hiss(t => (1 - exp(t, 0.003)) * exp(t, 0.06), [['hp', 900 * k, 0.6], ['pk', 2600 * k, 1, 4], ['lp', 8000, 0.6]], { gain: 1.1 }); return p.drive(1.5).room('field', 0.2).eq(['hp', 110, 0.7], ['lp', 8200, 0.6]).out(0.12);
}
function bay(r) {
  const p = new Patch(2, r); p.add(blast(r, { len: 1.6, low: 54, tau: 0.28, bright: 3600, debris: 1.6, lumps: 6, wet: 0.16, front: 0.9 })[0], 1, 0.0001); p.metal(40, 300, 4200, 0.16, { gain: 0.7 });
  p.hiss(t => Math.min(1, t / 0.04) * exp(t, 0.5), [['hp', 900, 0.6], ['lp', 6000, 0.6]], { gain: 0.55, at: 0.12 }); return p.drive(1.7).room('field', 0.2).eq(['hp', 42, 0.7], ['lp', 8000, 0.6]).out(0.6);
}
function surge(r) {
  const p = new Patch(1.9, r); toll(p, r, { gain: 0.9, tau: 0.5, bright: 3, notes: ['D2', 'A2', 'E3'], crack: 1.4, metal: 0.4 }); const arc = flicker(r, 120, 0);
  p.hiss(t => (1 - exp(t, 0.002)) * exp(t, 0.3) * arc(t), [['hp', 1200, 0.6], ['lp', 9000, 0.6]], { gain: 0.9 }); p.hiss(pop(0.25), [['hp', 60, 0.6], ['lp', 900, 0.6]], { gain: 1.3, colour: 'pink' }); return p.drive(1.8).room('hall', 0.16).eq(['hp', 40, 0.7], ['lp', 7600, 0.6]).out(0.5);
}
function mirrorShot(r) {
  const p = new Patch(0.55, r), k = j(r, 0.1); smack(p, r, 0.0018, 1200, 9500, 1); smack(p, r, 0.016, 120, 900, 1); p.tone(fall(280 * k, 90, 0.016), pop(0.05), { gain: 0.8, wave: 1.5 }); shards(p, r, 9, { lo: 2200 * k, span: 3, spread: 0.12, tau: 0.035, gain: 0.22 });
  return p.drive(1.6).room('field', 0.22).eq(['hp', 80, 0.7], ['lp', 9000, 0.6]).out(0.16);
}
function copy(r) {
  const p = new Patch(1.1, r), len = 0.62, rise = t => (t < len ? (t / len) ** 2.6 : 0); p.hiss(rise, [['hp', 700, 0.6], ['lp', 8000, 0.6]], { gain: 1 }); ['A3', 'D4', 'A4', 'E5'].forEach(n => p.fm(N(n), 1, 0.8, rise, { gain: 0.16 })); p.metal(20, 1200, 7000, 0.05, { gain: 0.6, at: len });
  smack(p, r, 0.003, 600, 8000, 1.1, len); smack(p, r, 0.03, 90, 700, 1, len); return p.drive(1.5).room('hall', 0.2).eq(['hp', 90, 0.7], ['lp', 8500, 0.6]).out(0.3);
}
function shatter(r) {
  const p = new Patch(3, r); toll(p, r, { gain: 0.8, tau: 0.7, bright: 3, notes: ['D2', 'A2', 'D3', 'A3'], crack: 1.6, metal: 0.4 }); p.hiss(pop(0.16), null, { gain: 1.4, sweep: ['lp', t => 900 + 9000 * exp(t, 0.2), 0.1] }); shards(p, r, 130, { lo: 1300, span: 6, spread: 1.9, tau: 0.06, gain: 0.17 });
  return p.drive(1.6).room('hall', 0.24).eq(['hp', 42, 0.7], ['pk', 3400, 1, -2]).out(0.9);
}
const c = (n, make, bank) => ({ n, make, bank });
export default {
  'crown.shot': c(4, basalt, 'crown'), 'crown.gate': c(2, gate, 'crown'), 'leviathan.shot': c(4, gunnery, 'leviathan'), 'leviathan.broadside': c(2, broadside, 'leviathan'), 'leviathan.turret': c(2, turret, 'leviathan'),
  'halcyon.shot': c(4, airgun, 'halcyon'), 'halcyon.bay': c(2, bay, 'halcyon'), 'halcyon.pulse': c(1, surge, 'halcyon'), 'sovereign.shot': c(4, mirrorShot, 'sovereign'), 'mirror.copy': c(2, copy, 'sovereign'), 'mirror.break': c(1, shatter, 'sovereign'),
};
