import { Patch, SR, TAU, exp, fall, hump, pop } from './kit.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { N, groan } from './player.mjs';
import { voiced } from './weapons.mjs';

const j = (r, k) => 1 + r.bi() * k;
const ease = u => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const swell = (len, power = 1.4, cut = 0.02) => t => Math.min(1, t / len) ** power * (1 - ease((t - len + cut) / cut));
const glide = (from, to, len, bend = 1) => t => from * (to / from) ** (Math.min(1, t / len) ** bend);
const grain = (r, rate, floor = 0.2) => { const g = Array.from({ length: 128 }, () => floor + (1 - floor) * r()); return t => { const q = t * rate, i = Math.floor(q), u = q - i; return g[i % 128] * (1 - u) + g[(i + 1) % 128] * u; }; };
const clank = (p, r, at, gain, base, tau = 0.05) => { smack(p, r, 0.0025, 500, 4800, gain * 0.7, at); p.ring([[base, 0.5, tau * 1.6], [base * 1.52, 0.45, tau * 1.2], [base * 2.31, 0.35, tau], [base * 3.87, 0.2, tau * 0.6]].map(([f, g, t]) => [f * j(r, 0.02), g, t, r() * TAU]), { gain, at, len: tau * 9 }); };
const anvil = (p, r, at, gain, base, tau) => { smack(p, r, 0.003, 400, 6500, gain, at); p.ring([[1, 0.5, 1], [1.47, 0.34, 0.8], [2.09, 0.4, 0.7], [2.56, 0.26, 0.5], [3.74, 0.22, 0.34], [5.2, 0.14, 0.2]].map(([m, g, t]) => [base * m * j(r, 0.012), g, tau * t, r() * TAU]), { gain, at }); };
const ratchet = (p, r, { at = 0.0001, len, first, last, base, rise = 1.2, gain }) => { for (let t = 0; t < len;) { const u = t / len; clank(p, r, at + t, gain * (0.6 + 0.4 * u) * j(r, 0.2), base * rise ** u * j(r, 0.04), 0.022); t += first + (last - first) * u; } };
const steam = (p, r, at, len, gain, from = 4200, to = 1300) => p.hiss(t => Math.min(1, t / 0.03) * exp(t, len * 0.36) * (0.8 + 0.2 * Math.sin(41 * t + 5 * Math.sin(8 * t))), null, { gain, at, len, wide: true, sweep: ['bp', t => to + (from - to) * exp(t, len * 0.3), 0.5] });
const glass = (p, r, count, { at = 0, lo = 1100, hi = 5200, spread, tau = 0.09, gain = 0.2, shape = 1.6, notes = null }) => { for (let i = 0; i < count; i++) { const f = notes ? N(notes[Math.floor(r() * notes.length)]) * j(r, 0.004) : lo * (hi / lo) ** r(); p.ring([[f, 0.5, tau * (0.6 + r())], [f * 2.76, 0.18, tau * 0.4], [f * 5.4, 0.07, tau * 0.2]], { gain: gain * (0.35 + 0.65 * r()), at: at + 0.002 + r() ** shape * spread, len: tau * 9, pan: r.bi() * 0.8 }); } };

function vesperMain(r) {
  const p = new Patch(0.62, r), len = 0.48, whine = swell(len, 1.7); clank(p, r, 0.0001, 0.9, 620); clank(p, r, 0.11, 0.7, 760);
  for (const [m, g] of [[1, 0.5], [1.503, 0.3], [2.01, 0.2]]) p.tone(glide(330 * m, 990 * m, len, 0.8), whine, { gain: g, wave: 1.8 });
  p.hiss(whine, null, { gain: 0.5, sweep: ['bp', glide(500, 2400, len), 0.7] }); return p.drive(1.5).room('field', 0.2).eq(['hp', 180, 0.7], ['lp', 5200, 0.6]).out(0.08);
}
function vesperSide(r) {
  const p = new Patch(0.56, r); ratchet(p, r, { len: 0.42, first: 0.11, last: 0.045, base: 1040, rise: 1.5, gain: 0.8 }); p.tone(glide(680, 1500, 0.44), swell(0.44, 1.8), { gain: 0.35, wave: 2 });
  return p.drive(1.4).room('field', 0.2).eq(['hp', 320, 0.7], ['lp', 5600, 0.6]).out(0.08);
}
function vesperFail(r) {
  const p = new Patch(3, r, 2), cough = grain(r, 17, 0.35);
  for (const [from, side, late] of [[560, -0.6, 0], [610, 0.6, 0.35]]) {
    const f = t => (from * exp(Math.max(0, t - late), 1.1) + 58) * (1 + 0.03 * Math.sin(TAU * (5 + 4 * t) * t)), env = t => Math.min(1, t / 0.05) * exp(Math.max(0, t - 1.2), 0.6) * cough(t);
    for (const [m, g] of [[1, 0.45], [2.02, 0.28], [3.98, 0.12]]) p.tone(t => f(t) * m, env, { gain: g, pan: side, wave: 1.6 });
    p.hiss(env, null, { gain: 0.8, pan: side, colour: 'pink', sweep: ['bp', t => 2.6 * f(t) + 160, 0.6] });
  }
  groan(p, r, { at: 0.5, len: 1.5, from: 330, to: 130, gain: 0.8 }); return p.drive(1.5).room('sky', 0.16).eq(['hp', 60, 0.7], ['lp', 5200, 0.6]).out(1);
}
function deckGun(r) {
  const p = new Patch(0.8, r), k = j(r, 0.05); voiced(p, r, { from: 400 * k, to: 86 * k, tau: 0.14, growl: 0.3 }); p.tone(fall(180 * k, 54, 0.03), pop(0.09), { gain: 0.8, wave: 1.4 }); smack(p, r, 0.004, 380, 3600, 0.7); p.metal(14, 420 * k, 2600, 0.05, { gain: 0.4, at: 0.05 });
  return p.drive(1.7).room('field', 0.24).eq(['hp', 48, 0.7], ['pk', 520, 1, 3], ['lp', 3600, 0.7]).out(0.2);
}

function stoke(r) {
  const p = new Patch(0.62, r, 2), len = 0.5, lick = grain(r, 60, 0.4), draw = swell(len, 1.5); p.hiss(t => draw(t) * lick(t), null, { gain: 1.6, colour: 'pink', wide: true, sweep: ['bp', glide(230, 1700, len, 1.2), 0.35] });
  p.tone(glide(70, 128, len), draw, { gain: 0.6, wave: 2.4 }); p.clicks(46, draw, { gain: 0.35, len, lo: 1500, hi: 5200, tau: 0.002 }); return p.drive(1.6).room('field', 0.16).eq(['hp', 60, 0.7], ['lp', 6000, 0.6]).out(0.07);
}
function crane(r) {
  const p = new Patch(1.35, r, 2); ratchet(p, r, { len: 0.86, first: 0.036, last: 0.075, base: 880, rise: 0.62, gain: 0.55 }); p.tone(t => 84 - 20 * ease(t / 0.9), t => ease(t / 0.08) * (1 - ease((t - 0.82) / 0.1)), { gain: 0.6, wave: 3 });
  anvil(p, r, 0.92, 0.9, 210, 0.16); p.tone(fall(150, 58, 0.03), pop(0.1), { gain: 0.8, at: 0.92, len: 0.4 }); return p.drive(1.6).room('field', 0.22).eq(['hp', 55, 0.7], ['lp', 5200, 0.6]).out(0.3);
}
function doors(r) {
  const p = new Patch(1.25, r, 2), shut = 0.33, grit = grain(r, 44, 0.2); p.hiss(t => ease(t / 0.05) * (1 - ease((t - shut + 0.02) / 0.03)) * grit(t), [['hp', 90, 0.6], ['pk', 520, 0.8, 5], ['lp', 2600, 0.6]], { gain: 1.2, colour: 'pink', wide: true });
  for (const [at, gain, base, pan] of [[shut, 1, 118, -0.3], [shut + 0.045, 0.8, 137, 0.3]]) { smack(p, r, 0.012, 120, 3200, gain, at); p.metal(26, base, 1700, 0.16, { gain: 1.1 * gain, at, pan }); } p.tone(fall(170, 46, 0.03), pop(0.16), { gain: 1.4, at: shut, wave: 2 });
  p.hiss(t => exp(t, 0.16), null, { gain: 1, at: shut, colour: 'pink', wide: true, sweep: ['lp', t => 160 + 1500 * exp(t, 0.09), 0.2] }); return p.drive(1.8).room('field', 0.2).eq(['hp', 42, 0.7], ['pk', 1200, 0.6, 5], ['hs', 2600, 0.7, 4], ['lp', 6500, 0.6]).out(0.35);
}
function craze(r) {
  const p = new Patch(1.1, r, 2); for (let t = 0.0001, d = 0.016; t < 0.62; t += d * (0.6 + 0.8 * r()), d *= 1.24) { const f = 420 + 1500 * r(), g = 0.5 + 0.7 * r(); smack(p, r, 0.0018, 700, 7500, g, t); p.ring([[f, 0.5, 0.03], [f * 1.58, 0.35, 0.022], [f * 2.71, 0.2, 0.014]], { gain: g, at: t, len: 0.25, pan: r.bi() * 0.6 }); }
  steam(p, r, 0.03, 0.9, 0.55, 5200, 1900); p.tone(fall(150, 64, 0.03), pop(0.09), { gain: 0.8, wave: 1.8 }); return p.drive(1.5).room('field', 0.2).eq(['hp', 80, 0.7], ['lp', 7000, 0.6]).out(0.3);
}
function cold(r) {
  const p = new Patch(2.5, r, 2), sag = t => 1 / (1 + 2.6 * (t / 1.5) ** 1.6), env = t => ease(t / 0.04) * (1 - ease((t - 0.9) / 0.95)); let turn = 0;
  for (const [m, g, pan] of [[1, 0.6, 0], [1.012, 0.45, -0.4], [2.03, 0.3, 0.4], [4.1, 0.14, 0]]) p.tone(t => 118 * m * sag(t), env, { gain: g, pan, wave: 3 }); p.hiss(t => { turn += 21 * sag(t) / SR; return env(t) * (0.5 + 0.5 * Math.sin(TAU * turn)); }, null, { gain: 1.1, colour: 'pink', sweep: ['bp', t => 1500 * sag(t) + 130, 0.45] });
  for (let t = 0.7, d = 0.07; t < 2.1; t += d * (0.7 + 0.6 * r()), d *= 1.22) p.ring([[1900 + 1500 * r(), 0.4, 0.012], [760 + 400 * r(), 0.5, 0.03]], { gain: 0.5, at: t, len: 0.2, pan: r.bi() * 0.6 });
  groan(p, r, { at: 0.75, len: 1.1, from: 260, to: 120, gain: 0.7 }); anvil(p, r, 1.62, 0.5, 92, 0.2); p.tone(fall(110, 48, 0.03), pop(0.12), { gain: 0.8, at: 1.62, len: 0.5 }); return p.drive(1.5).room('field', 0.2).eq(['hp', 44, 0.7], ['pk', 850, 0.6, 7], ['hs', 2400, 0.7, 5], ['lp', 5600, 0.6]).out(0.5);
}
function pool(r) {
  const p = new Patch(4.3, r, 2), boil = grain(r, 16, 0.15), simmer = t => Math.min(1, t / 0.25) * exp(Math.max(0, t - 1.4), 0.75); p.tone(fall(120, 41, 0.06), pop(0.4), { gain: 1.2, wave: 2.2 }); splash(p, r, 2.2, 0.0001, false); steam(p, r, 0.05, 3.2, 1.2, 4800, 800);
  p.hiss(t => simmer(t) * boil(t), [['hp', 60, 0.6], ['pk', 240, 0.8, 5], ['lp', 700, 0.6]], { gain: 1.9, colour: 'brown', wide: true }); for (let i = 0; i < 26; i++) { const f = 110 + 190 * r(); p.tone(t => f * (1 + 5 * t), pop(0.045, 0.006), { gain: 0.3, at: 0.2 + 2.2 * r(), len: 0.22, pan: r.bi() * 0.6 }); }
  for (const [i, at] of [0.55, 0.8, 0.95, 1.1, 1.3].entries()) { steam(p, r, at, 0.9, 0.5, 6000, 2200); smack(p, r, 0.012, 120, 1500, 0.5, at); p.metal(8, 240 + 80 * i, 2200, 0.07, { gain: 0.3, at, len: 0.5, pan: (i % 2 ? 1 : -1) * 0.5 }); }
  groan(p, r, { at: 1.5, len: 1.9, from: 230, to: 90, gain: 1, pan: -0.35 }); groan(p, r, { at: 2.1, len: 1.7, from: 170, to: 70, gain: 0.9, pan: 0.4 }); return p.drive(1.5).room('hall', 0.14).eq(['hp', 40, 0.7], ['lp', 6000, 0.6]).out(1.3);
}

function crownTell(r) {
  const p = new Patch(0.66, r, 2), len = 0.49, up = swell(len, 1.6), rub = grain(r, 90, 0.3);
  for (const [n, g, pan] of [['D4', 0.4, 0], ['Eb4', 0.28, -0.4], ['A4', 0.34, 0.4], ['D5', 0.2, 0]]) p.fm(glide(N(n) * 0.94, N(n), len), 2.01, t => 0.5 + 1.6 * t / len, up, { gain: g, pan });
  p.hiss(t => up(t) * rub(t), [['hp', 140, 0.6], ['lp', 1100, 0.6]], { gain: 0.8, colour: 'pink', wide: true }); return p.drive(1.3).room('hall', 0.3).eq(['hp', 120, 0.7], ['lp', 5200, 0.6]).out(0.1);
}
function crownWake(r) {
  const p = new Patch(2.4, r, 2), grit = grain(r, 40, 0.2); p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.5), 0.3) * grit(t), [['hp', 60, 0.6], ['lp', 900, 0.6]], { gain: 1.4, colour: 'brown', wide: true });
  for (const [n, at, pan] of [['D3', 0.1, 0], ['A3', 0.18, -0.4], ['Eb4', 0.26, 0.4], ['A4', 0.34, 0]]) p.fm(N(n), 1.004, t => 2.4 * exp(t, 0.5) + 0.3, hump(0.28, 0.6), { gain: 0.4, at, pan });
  smack(p, r, 0.03, 60, 600, 1, 0.36); return p.drive(1.5).room('hall', 0.34).eq(['hp', 45, 0.7], ['lp', 5000, 0.6]).out(0.9);
}
function crownSeek(r) {
  const p = new Patch(0.8, r, 2), len = 0.66, drag = grain(r, 34, 0.12), env = t => ease(t / 0.03) * (1 - ease((t - len) / 0.09));
  p.hiss(t => env(t) * drag(t), [['hp', 110, 0.6], ['pk', 430, 0.9, 6], ['lp', 2600, 0.6]], { gain: 1.4, colour: 'pink', wide: true });
  for (const [n, pan] of [['D2', 0], ['Eb2', -0.5], ['A2', 0.5]]) p.fm(N(n), 1.5, 2.6, t => env(t) * (0.6 + 0.4 * Math.sin(TAU * 9 * t)), { gain: 0.34, pan });
  for (const [at, gain, base] of [[0.0001, 0.9, 156], [0.33, 1, 146]]) { anvil(p, r, at, gain, base, 0.13); clank(p, r, at, 1.2 * gain, base * 4.1, 0.05); p.tone(fall(140, 46, 0.03), pop(0.1), { gain: 0.8 * gain, at, len: 0.4, wave: 1.8 }); }
  return p.drive(1.8).room('hall', 0.26).eq(['hp', 56, 0.7], ['pk', 1300, 0.7, 6], ['hs', 2600, 0.7, 5], ['lp', 6500, 0.6]).out(0.08);
}
function crownLock(r) {
  const p = new Patch(0.96, r, 2), len = 0.83, up = swell(len, 1.5), roar = grain(r, 55, 0.35);
  anvil(p, r, 0.0001, 1.2, 98, 0.34); smack(p, r, 0.022, 70, 1000, 1.3); p.tone(fall(180, 44, 0.03), pop(0.17), { gain: 1.3, wave: 2 });
  [0.27, 0.46, 0.6, 0.7, 0.77].forEach((at, i) => { anvil(p, r, at, 0.62 + 0.13 * i, 204 * 1.05 ** i, 0.09); clank(p, r, at, 0.9 + 0.16 * i, 745 * 1.05 ** i, 0.04); p.tone(fall(150, 58, 0.02), pop(0.05), { gain: 0.6 + 0.1 * i, at, len: 0.2, wave: 1.6 }); });
  for (const [n, pan] of [['D2', 0], ['A2', -0.4], ['D3', 0.4], ['Eb3', 0]]) p.fm(N(n), 1.003, t => 0.4 + 4.2 * (t / len) ** 2, up, { gain: 0.34, pan });
  p.hiss(t => up(t) * roar(t), null, { gain: 1.3, colour: 'pink', wide: true, sweep: ['lp', glide(240, 2400, len, 1.6), 0.2] });
  return p.drive(1.9).room('hall', 0.18).eq(['hp', 50, 0.7], ['pk', 1400, 0.7, 6], ['hs', 2800, 0.7, 6], ['lp', 7000, 0.6]).out(0.05);
}
function crownLance(r) {
  const p = new Patch(2, r, 2), hold = t => (1 - exp(t, 0.002)) * (t < 0.45 ? 1 : exp(t - 0.45, 0.16)), churn = grain(r, 62, 0.4), tear = grain(r, 190, 0.1);
  smack(p, r, 0.005, 260, 6500, 1.3); p.tone(fall(230, 37, 0.07), pop(0.45), { gain: 1.5, wave: 2.4 });
  for (const [f, pan] of [[36.7, 0], [55, -0.35], [55.4, 0.35], [73.4, 0], [110.4, -0.5], [116.5, 0.5]]) p.tone(t => f * (1 + 0.006 * Math.sin(TAU * 13 * t + f)), hold, { gain: 0.36, pan, wave: 6 });
  p.hiss(t => hold(t) * churn(t), [['hp', 85, 0.6], ['pk', 420, 0.6, 5], ['lp', 2400, 0.6]], { gain: 2.4, colour: 'pink', wide: true });
  p.hiss(t => hold(t) * tear(t), [['hp', 900, 0.6], ['lp', 5200, 0.6]], { gain: 1.3, wide: true });
  p.hiss(t => ease((t - 0.35) / 0.15) * exp(Math.max(0, t - 0.5), 0.45) * churn(t), [['hp', 50, 0.6], ['lp', 480, 0.6]], { gain: 1.5, colour: 'brown', wide: true });
  return p.drive(2.3).room('hall', 0.2).eq(['hp', 32, 0.7], ['pk', 900, 0.6, 6], ['hs', 2600, 0.7, 4], ['lp', 6500, 0.6]).out(0.8);
}
function crownSunder(r) {
  const p = new Patch(1.5, r, 2), len = 1.2, up = swell(len, 2, 0.03), shake = grain(r, 26, 0.45);
  for (const [n, pan] of [['D3', 0], ['A3', -0.5], ['Eb4', 0.5], ['Bb4', -0.3], ['E5', 0.3]]) p.fm(glide(N(n), N(n) * 1.5, len, 2), 1.007, t => 0.6 + 4 * (t / len) ** 2, t => up(t) * shake(t), { gain: 0.36, pan });
  p.hiss(t => up(t), null, { gain: 1, wide: true, sweep: ['bp', glide(260, 5200, len, 1.6), 0.5] }); glass(p, r, 26, { lo: 900, hi: 4200, spread: len, shape: 0.6, tau: 0.05, gain: 0.25 }); return p.drive(1.6).room('hall', 0.22).eq(['hp', 90, 0.7], ['lp', 7000, 0.6]).out(0.2);
}
function crownFall(r) {
  const p = new Patch(4.4, r, 2), rubble = grain(r, 19, 0.1); p.tone(fall(120, 40, 0.1), pop(0.5, 0.004), { gain: 1.1, wave: 2 }); smack(p, r, 0.03, 60, 900, 1.3); splash(p, r, 2.8, 0.05, false); anvil(p, r, 0.0001, 0.5, 98, 0.9); splash(p, r, 1.6, 0.62, false);
  p.hiss(t => Math.min(1, t / 0.1) * exp(t, 0.8) * rubble(t), [['hp', 90, 0.6], ['lp', 1300, 0.6]], { gain: 1.6, colour: 'pink', wide: true }); glass(p, r, 34, { at: 0.1, lo: 700, hi: 3400, spread: 2.2, tau: 0.09, gain: 0.15 }); groan(p, r, { at: 0.9, len: 2.2, from: 190, to: 70, gain: 0.9, pan: 0.3 });
  return p.drive(1.6).room('hall', 0.26).eq(['hp', 34, 0.7], ['lp', 5200, 0.6]).out(1.6);
}

function levReady(r) {
  const p = new Patch(0.86, r); ratchet(p, r, { len: 0.42, first: 0.075, last: 0.05, base: 340, rise: 1.25, gain: 0.8 }); p.hiss(swell(0.45, 0.8, 0.05), [['hp', 90, 0.6], ['lp', 1200, 0.6]], { gain: 0.7, colour: 'pink' });
  anvil(p, r, 0.5, 1, 165, 0.1); p.tone(fall(130, 52, 0.03), pop(0.09), { gain: 1, at: 0.5, len: 0.35 }); return p.drive(1.8).room('field', 0.28).eq(['hp', 50, 0.7], ['lp', 4600, 0.6]).out(0.2);
}
function levTell(r) {
  const p = new Patch(0.58, r), len = 0.44, up = swell(len, 1.1, 0.04); for (const [f, g] of [[98, 0.6], [147, 0.5], [196, 0.4], [311, 0.24]]) p.tone(glide(f * 0.86, f, len, 0.5), t => up(t) * (0.72 + 0.28 * Math.sin(TAU * 27 * t)), { gain: g, wave: 5 });
  return p.drive(1.8).room('field', 0.26).eq(['hp', 90, 0.7], ['pk', 720, 1.3, 5], ['pk', 1700, 1.2, 4], ['lp', 3600, 0.7]).out(0.07);
}
function levOpen(r) {
  const p = new Patch(2.8, r), grit = grain(r, 24, 0.15); anvil(p, r, 0.0001, 0.7, 120, 0.4); p.hiss(t => ease(t / 0.15) * (1 - ease((t - 0.95) / 0.2)) * grit(t), [['hp', 70, 0.6], ['pk', 420, 0.8, 5], ['lp', 1500, 0.6]], { gain: 1.6, colour: 'pink' });
  anvil(p, r, 1.05, 1, 92, 0.5); p.tone(fall(110, 40, 0.05), pop(0.3), { gain: 1, at: 1.05, wave: 2 }); p.hiss(hump(0.5, 0.45), null, { gain: 1.2, at: 0.95, sweep: ['bp', t => 380 + 1500 * Math.min(1, t / 0.5), 0.45] });
  for (const f of [110, 164.8, 233.1]) p.fm(f, 1.41, t => 3 * exp(t, 0.4), hump(0.3, 0.5), { gain: 0.35, at: 1.05 }); return p.drive(1.7).room('sky', 0.22).eq(['hp', 38, 0.7], ['lp', 5000, 0.6]).out(0.9);
}
function levBeat(r) {
  const p = new Patch(0.95, r), arc = grain(r, 140, 0); for (const [at, g] of [[0.0001, 1], [0.21, 0.72]]) { p.tone(fall(104, 41, 0.04), pop(0.11, 0.006), { gain: g, at, wave: 2 }); p.hiss(pop(0.05, 0.006), [['hp', 90, 0.6], ['lp', 520, 0.6]], { gain: 0.9 * g, at, colour: 'pink', len: 0.4 }); }
  p.hiss(t => hump(0.1, 0.16)(t) * arc(t), [['hp', 1100, 0.6], ['lp', 3800, 0.6]], { gain: 0.35, at: 0.02 }); return p.drive(1.5).room('hall', 0.3).eq(['hp', 40, 0.7], ['lp', 3800, 0.6]).out(0.3);
}
function levSink(r) {
  const p = new Patch(4.6, r), bubble = grain(r, 13, 0); for (const [at, from, to, len] of [[0.05, 235, 96, 2.1], [0.9, 164, 61, 2.6], [1.9, 118, 48, 2.3]]) groan(p, r, { at, len, from: from * j(r, 0.1), to, gain: 1.3 });
  for (const m of [1, 1.51, 2.7]) p.tone(t => m * (74 - 9 * t + 5 * Math.sin(TAU * 0.6 * t)), t => ease(t / 0.7) * exp(Math.max(0, t - 1.6), 0.8), { gain: 0.34 / m, wave: 2 }); p.hiss(t => ease(t / 0.5) * exp(Math.max(0, t - 1.2), 1) * (0.6 + 0.4 * bubble(t)), [['hp', 80, 0.6], ['lp', 1500, 0.6]], { gain: 1.3, colour: 'pink' });
  for (let i = 0; i < 40; i++) { const f = 170 + 480 * r(); p.tone(t => f * (1 + 7 * t), pop(0.03, 0.004), { gain: 0.16, at: 0.6 + 3 * r(), len: 0.14 }); } return p.drive(1.5).room('hall', 0.26).eq(['hp', 40, 0.7], ['lp', 3600, 0.6]).out(1.4);
}

function halTell(r) {
  const p = new Patch(0.64, r), len = 0.48, up = swell(len, 1.4, 0.03); for (const [n, g] of [['A4', 0.4], ['E5', 0.34], ['B5', 0.22]]) p.fm(glide(N(n) * 0.75, N(n), len, 0.7), 1.002, t => 0.3 + 0.8 * t / len, up, { gain: g });
  p.hiss(up, null, { gain: 1, sweep: ['bp', glide(700, 3400, len), 0.45] }); return p.drive(1.4).room('sky', 0.24).eq(['hp', 260, 0.7], ['lp', 6500, 0.6]).out(0.1);
}
function halLattice(r) {
  const p = new Patch(1.05, r), len = 0.88, notes = ['D5', 'G#5', 'D5', 'G#5', 'D6', 'G#5', 'D6', 'G#6', 'D6', 'G#6', 'D6', 'G#6']; let t = 0.0001, d = 0.115;
  for (const n of notes) { if (t > len - 0.03) break; p.fm(N(n), 3.01, q => 2 * exp(q, 0.02) + 0.3, pop(0.03, 0.0015), { gain: 0.55, at: t, len: 0.18 }); t += d; d = Math.max(0.05, d * 0.9); } p.tone(glide(120, 480, len, 1.4), swell(len, 1.8), { gain: 0.45, wave: 4 });
  p.hiss(swell(len, 2), null, { gain: 0.4, sweep: ['bp', glide(900, 4200, len), 0.7] }); return p.drive(1.4).room('sky', 0.2).eq(['hp', 130, 0.7], ['lp', 6500, 0.6]).out(0.07);
}
function halBeam(r) {
  const p = new Patch(1.2, r), fizz = grain(r, 260, 0.2), hold = t => (1 - exp(t, 0.002)) * (t < 0.45 ? 1 - 0.5 * t : 0.77 * exp(t - 0.45, 0.13)); smack(p, r, 0.003, 700, 8000, 1.2); p.tone(fall(320, 82, 0.04), pop(0.14), { gain: 0.9, wave: 2 });
  p.hiss(t => hold(t) * fizz(t), [['hp', 900, 0.6], ['pk', 3000, 1, 4], ['lp', 8500, 0.6]], { gain: 1 }); for (const f of [147, 208, 294]) p.fm(f, 1.5, 2.2, hold, { gain: 0.3 }); return p.drive(1.7).room('sky', 0.18).eq(['hp', 70, 0.7], ['lp', 8000, 0.6]).out(0.3);
}
function halCharge(r) {
  const p = new Patch(1.3, r), len = 1.18, up = swell(len, 1.6, 0.03); for (const m of [1, 1.498, 2.02]) p.tone(glide(62 * m, 250 * m, len, 1.3), t => up(t) * (0.65 + 0.35 * Math.sin(TAU * (6 * t + 9 * t * t))), { gain: 0.42 / Math.sqrt(m), wave: 3 });
  p.hiss(up, null, { gain: 0.7, sweep: ['bp', glide(300, 5000, len, 1.5), 0.6] }); p.clicks(60, t => (t / len) ** 1.6, { gain: 0.35, len, lo: 1500, hi: 6000 }); return p.drive(1.6).room('hall', 0.2).eq(['hp', 55, 0.7], ['lp', 6500, 0.6]).out(0.05);
}
function halHatch(r) {
  const p = new Patch(0.8, r); steam(p, r, 0.0001, 0.5, 1, 3600, 1300); clank(p, r, 0.14, 1, 290, 0.07); p.tone(fall(170, 72, 0.03), pop(0.06), { gain: 0.6, at: 0.14, len: 0.3 }); clank(p, r, 0.34, 0.6, 390, 0.05); return p.drive(1.5).room('field', 0.22).eq(['hp', 80, 0.7], ['lp', 5600, 0.6]).out(0.2);
}
function halWing(r) {
  const p = new Patch(4.2, r), grit = grain(r, 60, 0), k = j(r, 0.1); p.metal(30, 180, 2600, 0.16, { gain: 0.9 }); p.hiss(t => ease(t / 0.02) * (1 - ease((t - 0.4) / 0.25)) * grit(t), null, { gain: 1.6, sweep: ['bp', t => 2600 - 2600 * t, 0.55] }); groan(p, r, { at: 0.1, len: 0.8, from: 420, to: 180, gain: 1.2 });
  const away = t => ease(t / 0.5) * exp(Math.max(0, t - 1.3), 0.55); for (const m of [1, 1.34, 2.05]) p.tone(t => m * k * (520 * exp(t, 1.5) + 110) * (1 + 0.03 * Math.sin(TAU * 4.2 * t)), away, { gain: 0.24 / m, at: 0.35, wave: 1.4 });
  p.hiss(t => away(t) * (0.6 + 0.4 * Math.sin(TAU * 5.1 * t)), null, { gain: 1.1, at: 0.35, colour: 'pink', sweep: ['bp', t => 300 + 1500 * exp(t, 1.1), 0.4] }); p.hiss(hump(0.09, 0.5), [['hp', 45, 0.6], ['lp', 420, 0.6]], { gain: 1.3, at: 2.5, colour: 'brown' }); p.tone(fall(70, 36, 0.1), pop(0.3, 0.02), { gain: 0.6, at: 2.52 });
  return p.drive(1.5).room('sky', 0.3).eq(['hp', 42, 0.7], ['lp', 5600, 0.6]).out(1.1);
}

function sovTell(r) {
  const p = new Patch(0.78, r), len = 0.53, up = swell(len, 1.5, 0.03); for (const [f, g] of [[1175, 0.42], [1181, 0.36], [1760, 0.24], [2637, 0.12]]) p.tone(t => f * (1 + 0.004 * Math.sin(TAU * 7 * t)), up, { gain: g }); p.hiss(up, [['bp', 1500, 3]], { gain: 0.5 }); p.ring([[2350, 0.6, 0.05], [3890, 0.35, 0.03], [6210, 0.2, 0.02]], { gain: 0.8, at: len });
  return p.room('plate', 0.3).eq(['hp', 420, 0.7], ['lp', 7600, 0.6]).out(0.14);
}
function sovCrack(r) {
  const p = new Patch(0.74, r); let t = 0.0001, d = 0.15; while (t < 0.55) { const u = t / 0.55; smack(p, r, 0.0015, 1500, 9000, 0.5 + 0.6 * u, t); p.ring([[900 * j(r, 0.3), 0.4, 0.03], [2350 * j(r, 0.3), 0.4, 0.02], [4100 * j(r, 0.3), 0.3, 0.012]], { gain: 0.5 + 0.7 * u, at: t, len: 0.2 }); t += d * (0.6 + 0.8 * r()); d *= 0.74; if (d < 0.018) d = 0.018; }
  p.tone(glide(180, 300, 0.56), swell(0.56, 1.5), { gain: 0.25, wave: 2 }); return p.drive(1.4).room('plate', 0.22).eq(['hp', 180, 0.7], ['lp', 8500, 0.6]).out(0.1);
}
function sovEye(r) {
  const p = new Patch(0.78, r), len = 0.58; for (let i = 0; i < 6; i++) clank(p, r, 0.0001 + i * 0.085 * (1 - i * 0.045), 0.35 + i * 0.07, 1500 * 0.86 ** i, 0.016); for (const m of [1, 1.5, 2.24]) p.fm(glide(138 * m, 92 * m, len), 1.01, t => 0.5 + 2.6 * t / len, swell(len, 1.3), { gain: 0.42 / m });
  return p.drive(1.5).room('plate', 0.2).eq(['hp', 80, 0.7], ['lp', 5600, 0.6]).out(0.1);
}
function sovTether(r) {
  const p = new Patch(3, r), len = 2.85, env = t => ease(t / 0.12) * (0.55 + 0.45 * t / len) * (1 - ease((t - len + 0.08) / 0.08)), pull = t => 0.6 + 0.4 * Math.sin(TAU * (3 * t + 1.5 * t * t));
  for (const [m, g] of [[1, 0.4], [1.006, 0.4], [2.01, 0.2], [3.02, 0.1]]) p.tone(glide(294 * m, 880 * m, len, 1.5), t => env(t) * pull(t), { gain: g, wave: 1.3 }); p.hiss(t => env(t) * pull(t), null, { gain: 0.8, sweep: ['bp', glide(500, 2600, len), 0.75] }); return p.drive(1.3).room('plate', 0.22).eq(['hp', 200, 0.7], ['lp', 5600, 0.6]).out(0.08);
}
function sovGrow(r) {
  const p = new Patch(1.5, r); clank(p, r, 0.0001, 1, 520, 0.05); smack(p, r, 0.02, 90, 800, 0.9); ['A5', 'Eb5', 'D5', 'A4'].forEach((n, i) => { p.fm(N(n), 2.76, t => 1.8 * exp(t, 0.08) + 0.2, pop(0.2, 0.002), { gain: 0.4, at: 0.05 + i * 0.075 }); p.tone(N(n) / 4, pop(0.16, 0.004), { gain: 0.3, at: 0.05 + i * 0.075, wave: 2 }); });
  return p.drive(1.4).room('plate', 0.3).eq(['hp', 75, 0.7], ['lp', 6500, 0.6]).out(0.5);
}
function sovStrain(r) {
  const p = new Patch(1.5, r), len = 1.28, up = swell(len, 1.8, 0.03), shake = grain(r, 31, 0.4); for (const n of ['D3', 'A3', 'D4', 'G#4', 'D5', 'E5', 'A5']) p.fm(glide(N(n) * 0.9, N(n) * 1.12, len, 1.6), 1.004, t => 0.4 + 2.6 * (t / len) ** 2, t => up(t) * shake(t), { gain: 0.26 });
  p.hiss(up, null, { gain: 0.8, sweep: ['bp', glide(300, 6000, len, 1.4), 0.5] }); glass(p, r, 24, { lo: 1400, hi: 5200, spread: len, shape: 0.5, tau: 0.03, gain: 0.3 }); return p.drive(1.5).room('plate', 0.24).eq(['hp', 90, 0.7], ['lp', 8000, 0.6]).out(0.18);
}
function sovRain(r) {
  const p = new Patch(5.4, r), notes = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']; glass(p, r, 64, { spread: 4, shape: 1.7, tau: 0.22, gain: 0.3, notes }); p.hiss(t => ease(t / 0.2) * exp(t, 1.1), [['hp', 1600, 0.6], ['lp', 6500, 0.6]], { gain: 0.12 }); return p.room('hall', 0.5).eq(['hp', 300, 0.7], ['lp', 7000, 0.6]).out(1.4);
}

function grapnelTell(r) {
  const p = new Patch(0.86, r), len = 0.68; ratchet(p, r, { len: 0.64, first: 0.1, last: 0.04, base: 560, rise: 1.45, gain: 0.8 });
  for (const [at, hold, f] of [[0.0001, 0.17, 196], [0.27, 0.36, 293.7]]) { const env = t => ease(t / 0.014) * (1 - ease((t - hold) / 0.05)) * (0.8 + 0.2 * Math.sin(TAU * 34 * t)); for (const [m, g] of [[1, 0.55], [1.006, 0.45], [1.5, 0.3], [0.5, 0.45]]) p.tone(f * m, env, { gain: g, at, len: hold + 0.06, wave: 7 }); smack(p, r, 0.004, 400, 4500, 0.8, at); }
  p.tone(glide(52, 118, len, 1.3), swell(len, 0.9), { gain: 0.5, wave: 3 }); return p.drive(1.8).room('field', 0.24).eq(['hp', 62, 0.7], ['pk', 1350, 1, 4], ['lp', 5200, 0.6]).out(0.12);
}
function grapnelFire(r) {
  const p = new Patch(1.5, r); for (const [at, g, base] of [[0.0001, 1, 176], [0.3, 0.7, 208]]) { voiced(p, r, { from: 330, to: 76, tau: 0.13, gain: g, at }); anvil(p, r, at, 0.7 * g, base, 0.24); p.tone(fall(170, 50, 0.03), pop(0.12), { gain: g, at, len: 0.6, wave: 1.6 }); } return p.drive(1.8).room('field', 0.24).eq(['hp', 48, 0.7], ['lp', 5200, 0.6]).out(0.4);
}
function grapnelDown(r) {
  const p = new Patch(3.2, r); p.add(blast(r, { len: 1.8, low: 54, tau: 0.3, bright: 2800, debris: 1.6, lumps: 5, wet: 0.16, front: 0.7, earthy: true })[0], 1, 0.0001); for (let t = 0.12, d = 0.028; t < 1.2; t += d, d *= 1.02) clank(p, r, t, 0.5 * (1 - 0.4 * t), 460 * (1 - 0.25 * t) * j(r, 0.12), 0.024);
  anvil(p, r, 0.95, 1, 132, 0.5); splash(p, r, 1.7, 1.02, false); return p.drive(1.7).room('field', 0.24).eq(['hp', 40, 0.7], ['lp', 5600, 0.6]).out(0.9);
}
function forgeTell(r) {
  const p = new Patch(0.86, r), len = 0.68; for (const [at, gain, base] of [[0.0001, 0.9, 349], [0.22, 1, 440], [0.44, 1.15, 587]]) { anvil(p, r, at, gain, base, 0.16); p.tone(fall(190, 62, 0.025), pop(0.07), { gain: 0.9, at, len: 0.22, wave: 1.8 }); }
  p.tone(glide(74, 148, len), swell(len, 1), { gain: 0.5, wave: 3 }); p.hiss(swell(len, 1.4), null, { gain: 1, colour: 'pink', sweep: ['bp', glide(300, 2600, len), 0.45] });
  return p.drive(1.7).room('field', 0.22).eq(['hp', 60, 0.7], ['lp', 6200, 0.6]).out(0.14);
}
function forgeFire(r) {
  const p = new Patch(1.9, r); anvil(p, r, 0.0001, 1.2, 392, 0.42); p.tone(fall(200, 46, 0.025), pop(0.16), { gain: 1.3, wave: 2 }); smack(p, r, 0.024, 90, 1100, 1.2); p.clicks(90, t => exp(t, 0.12), { gain: 0.35, at: 0.01, len: 0.5, lo: 2200, hi: 6500 }); anvil(p, r, 0.3, 0.55, 466, 0.3); p.tone(fall(150, 52, 0.025), pop(0.1), { gain: 0.7, at: 0.3, len: 0.5 });
  return p.drive(1.6).room('hall', 0.2).eq(['hp', 46, 0.7], ['lp', 6500, 0.6]).out(0.6);
}
function forgeDown(r) {
  const p = new Patch(3.4, r); p.add(blast(r, { len: 1.8, low: 52, tau: 0.3, bright: 3000, debris: 1.2, lumps: 5, wet: 0.16, front: 0.8, earthy: true })[0], 1, 0.0001); for (const [at, g, base] of [[0.34, 0.8, 330], [0.61, 0.55, 415], [0.8, 0.5, 294], [0.93, 0.35, 440]]) anvil(p, r, at, g, base, 0.4);
  splash(p, r, 1.5, 1.05, false); steam(p, r, 1.08, 2.1, 1.3, 5000, 1000); return p.drive(1.6).room('hall', 0.2).eq(['hp', 42, 0.7], ['lp', 6000, 0.6]).out(1);
}
function rodTell(r) {
  const p = new Patch(0.86, r), len = 0.68, up = swell(len, 1.1), arc = grain(r, 120, 0.1); for (const [at, gain, f] of [[0.0001, 0.9, 311], [0.24, 0.95, 311], [0.48, 1.15, 440]]) { smack(p, r, 0.003, 600, 6500, 0.9, at); p.ring([[1, 0.4, 0.2], [2, 0.5, 0.22], [2.99, 0.36, 0.17], [4.17, 0.26, 0.11], [5.42, 0.18, 0.07]].map(([m, g, tau]) => [f * m, g, tau, r() * TAU]), { gain, at }); }
  for (const [n, g] of [['D3', 0.42], ['A3', 0.3], ['Eb4', 0.3]]) p.fm(N(n), 2.003, t => 0.6 + 2.6 * t / len, up, { gain: g }); p.hiss(t => up(t) * arc(t), [['hp', 1200, 0.6], ['lp', 6000, 0.6]], { gain: 0.7 });
  return p.drive(1.6).room('hall', 0.24).eq(['hp', 100, 0.7], ['lp', 6200, 0.6]).out(0.14);
}
function rodFire(r) {
  const p = new Patch(1.7, r); for (const [at, g, k] of [[0.0001, 1, 1], [0.3, 0.7, 0.89]]) { for (const n of ['D3', 'G#3', 'D4', 'A4']) p.fm(N(n) * k, 1.41, t => 4 * exp(t, 0.09) + 0.3, pop(0.24, 0.002), { gain: 0.36 * g, at }); smack(p, r, 0.006, 300, 5000, 0.9 * g, at); p.tone(fall(190, 58, 0.03), pop(0.12), { gain: 0.9 * g, at, len: 0.5 }); }
  return p.drive(1.6).room('hall', 0.26).eq(['hp', 50, 0.7], ['lp', 6000, 0.6]).out(0.5);
}
function rodDown(r) {
  const p = new Patch(3.4, r), dying = t => ease(t / 0.04) * exp(t, 0.6) * (0.6 + 0.4 * Math.sin(TAU * (17 * t - 4.6 * t * t))); p.add(blast(r, { len: 1.8, low: 52, tau: 0.3, bright: 2800, debris: 1.6, lumps: 5, wet: 0.18, front: 0.7, earthy: true })[0], 1, 0.0001);
  for (const n of ['D4', 'A4', 'Eb5']) p.fm(t => N(n) * (0.35 + 0.65 * exp(t, 0.7)), 2.003, 1.6, dying, { gain: 0.32 }); glass(p, r, 22, { at: 0.1, lo: 900, hi: 3800, spread: 1.2, tau: 0.07, gain: 0.22 }); splash(p, r, 1.6, 1.05, false); return p.drive(1.6).room('hall', 0.26).eq(['hp', 42, 0.7], ['lp', 6000, 0.6]).out(1);
}
const c = (n, make, bank) => ({ n, make, bank });
export default {
  'boss.shot': c(4, r => { const [x] = deckGun(r); return [x, x.slice()]; }, 'vesper'), 'vesper.main': c(2, r => { const [x] = vesperMain(r); return [x, x.slice()]; }, 'vesper'), 'vesper.side': c(2, r => { const [x] = vesperSide(r); return [x, x.slice()]; }, 'vesper'), 'vesper.fail': c(1, vesperFail, 'vesper'),
  'aurelia.tell': c(2, stoke, 'aurelia'), 'aurelia.crane': c(1, crane, 'aurelia'), 'aurelia.doors': c(1, doors, 'aurelia'), 'aurelia.craze': c(1, craze, 'aurelia'), 'aurelia.cold': c(1, cold, 'aurelia'), 'aurelia.pool': c(1, pool, 'aurelia'),
  'crown.tell': c(2, crownTell, 'crown-wide'), 'crown.wake': c(1, crownWake, 'crown-wide'), 'crown.seek': c(1, crownSeek, 'crown-wide'), 'crown.lock': c(1, crownLock, 'crown-wide'), 'crown.lance': c(1, crownLance, 'crown-wide'), 'crown.sunder': c(1, crownSunder, 'crown-wide'), 'crown.fall': c(1, crownFall, 'crown-wide'),
  'leviathan.ready': c(2, levReady, 'leviathan'), 'leviathan.tell': c(2, levTell, 'leviathan'), 'leviathan.open': c(1, levOpen, 'leviathan'), 'leviathan.beat': c(2, levBeat, 'leviathan'), 'leviathan.sink': c(1, levSink, 'leviathan'),
  'halcyon.tell': c(2, halTell, 'halcyon'), 'halcyon.lattice': c(1, halLattice, 'halcyon'), 'halcyon.beam': c(2, halBeam, 'halcyon'), 'halcyon.charge': c(1, halCharge, 'halcyon'), 'halcyon.hatch': c(1, halHatch, 'halcyon'), 'halcyon.wing': c(1, halWing, 'halcyon'),
  'sovereign.tell': c(2, sovTell, 'sovereign'), 'sovereign.crack': c(2, sovCrack, 'sovereign'), 'sovereign.eye': c(2, sovEye, 'sovereign'), 'sovereign.tether': c(1, sovTether, 'sovereign'), 'sovereign.grow': c(1, sovGrow, 'sovereign'), 'sovereign.strain': c(1, sovStrain, 'sovereign'), 'sovereign.rain': c(1, sovRain, 'sovereign'),
  'grapnel.tell': c(2, grapnelTell, 'grapnel'), 'grapnel.fire': c(2, grapnelFire, 'grapnel'), 'grapnel.down': c(1, grapnelDown, 'grapnel'), 'dropforge.tell': c(2, forgeTell, 'dropforge'), 'dropforge.fire': c(2, forgeFire, 'dropforge'), 'dropforge.down': c(1, forgeDown, 'dropforge'), 'rod.tell': c(2, rodTell, 'rod'), 'rod.fire': c(2, rodFire, 'rod'), 'rod.down': c(1, rodDown, 'rod'),
};
export { anvil, clank, ease, glide, grain, swell };
