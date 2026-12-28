import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { smack } from './impacts.mjs';
import { bubbles } from './shape.mjs';

const j = (r, k) => 1 + r.bi() * k, held = (from, to, lead = 0.02, tail = 0.05) => t => ease((t - from) / lead) * (1 - ease((t - to) / tail));
const near = (p, lo, hi, tail = 0.12, wet = 0.16) => p.room('field', wet).eq(['hp', lo, 0.7], ['lp', hi, 0.6]).out(tail);
function mouth(p, note, env, vowels, { gain = 1, buzz = 5 } = {}) {
  const lit = (m, f, t) => vowels.reduce((sum, [at, wide, g]) => sum + g / (1 + ((m * f - at(t)) / wide) ** 2), 0.03);
  for (let m = 1; m <= 16; m++) p.tone(t => m * note(t), t => env(t) * lit(m, note(t), t) * (m > buzz ? 0.8 : 1), { gain: gain * 0.5 });
}
function flap(p, r, { at = 0, len, from, to, gain, body = 900 }) {
  let q = r(); const beat = t => { q += (from + (to - from) * t / len) / 48000; return Math.max(0, Math.sin(TAU * q)) ** 3; };
  p.hiss(t => beat(t) * ease(t / 0.03) * (1 - ease((t - len + 0.2) / 0.2)), null, { gain, at, len, colour: 'pink', sweep: ['bp', t => body * (1.4 - 0.6 * t / len), 0.5] });
}

function sack(r, take) {
  const p = new Patch(0.98, r), k = j(r, 0.06) * (take ? 0.88 : 1), teeth = grain(r, 95, 0); p.hiss(t => ease(t / 0.01) * (1 - ease((t - 0.17) / 0.05)) * teeth(t), null, { gain: 1.9, len: 0.3, sweep: ['bp', t => k * (1300 + 9500 * t), 0.5] });
  p.hiss(pop(0.03, 0.002), [['bp', 420, 0.6]], { gain: 1.2, at: 0.19, len: 0.2, colour: 'pink' }); for (let i = 0; i < 6; i++) flap(p, r, { at: 0.2 + 0.05 * i, len: 0.62 - 0.05 * i, from: 24 + 9 * r(), to: 13, gain: 0.55, body: k * (2100 + 1900 * r()) }); return near(p, 230, 7200, 0.16);
}
function bulbHorn(r) {
  const p = new Patch(0.6, r), squeeze = t => Math.max(held(0, 0.1, 0.012, 0.04)(t), held(0.17, 0.4, 0.012, 0.07)(t)), note = t => (t < 0.16 ? 318 : 292) * (0.93 + 0.07 * ease((t < 0.16 ? t : t - 0.17) / 0.03)) * (1 - 0.1 * ease((t - 0.34) / 0.12));
  mouth(p, note, squeeze, [[() => 940, 190, 1.2], [() => 1650, 260, 0.8], [() => 2700, 400, 0.3]]); p.hiss(squeeze, [['bp', 1100, 0.8]], { gain: 0.16 }); return near(p.drive(2), 240, 5200, 0.1, 0.14);
}
function winding(r) {
  const p = new Patch(1.3, r), pull = held(0, 1.02, 0.08, 0.12), slip = grain(r, 19, 0.2); for (let at = 0.02, gap = 0.13; at < 1.02; at += gap, gap = Math.max(0.062, gap * 0.92)) { clank(p, r, at, 0.3, 620 * j(r, 0.05), 0.02); p.ring([[2150, 0.7, 0.02], [3240, 0.6, 0.016], [4870, 0.3, 0.01]].map(([f, g, t]) => [f * j(r, 0.03), g, t]), { gain: 1.25, at, len: 0.12 }); }
  p.tone(t => 78 + 34 * ease(t / 0.6), pull, { gain: 0.5, wave: 3 }); for (const [m, g] of [[1, 0.36], [1.51, 0.2], [2.43, 0.12]]) p.tone(t => m * (430 + 260 * Math.sin(Math.PI * Math.min(1, t / 1.05)) ** 2 + 20 * slip(t)), t => pull(t) * slip(t + 1) * ease((t - 0.1) / 0.3), { gain: g, wave: 2.2 });
  clank(p, r, 1.06, 0.9, 300, 0.05); return near(p.drive(1.4), 70, 6400, 0.16);
}
function twang(r, take) {
  const p = new Patch(0.36, r), f = [196, 233][take] * j(r, 0.03), slack = t => 1 + 0.28 * exp(t, 0.03) + 0.02 * Math.sin(TAU * 13 * t); smack(p, r, 0.002, 900, 7000, 0.4); for (let m = 1; m < 9; m++) p.tone(t => f * m * (1 + 0.004 * m * m) * slack(t), pop(0.11 / m ** 0.5, 0.001), { gain: 0.6 / m ** 0.75 }); return near(p.drive(1.3), 160, 6200, 0.1, 0.12);
}
function parting(r) {
  const p = new Patch(0.72, r); smack(p, r, 0.0035, 500, 9000, 1.4); for (let m = 1; m < 8; m++) p.tone(t => m * (150 + 420 * exp(t, 0.05)) * (1 + 0.05 * Math.sin(TAU * 21 * t)), pop(0.13 / m ** 0.4, 0.001), { gain: 0.55 / m ** 0.7 });
  p.hiss(t => ease(t / 0.06) * exp(Math.max(0, t - 0.06), 0.09), null, { gain: 1, sweep: ['bp', glide(900, 4400, 0.28), 0.7] }); clank(p, r, 0.3, 0.7, 520, 0.04); clank(p, r, 0.41, 0.4, 690, 0.03); return near(p.drive(1.5), 110, 7600, 0.14);
}
function container(r) {
  const p = new Patch(1, r); smack(p, r, 0.009, 110, 1900, 1.3); p.tone(fall(120, 46, 0.05), pop(0.16, 0.002), { gain: 1, wave: 1.6 }); p.ring([[97, 0.7, 0.34], [143, 0.6, 0.28], [226, 0.42, 0.18], [351, 0.3, 0.12], [587, 0.16, 0.06]].map(([f, g, t]) => [f, g, t, r() * TAU]), { gain: 1 });
  p.ring([[104, 0.5, 0.2], [238, 0.3, 0.1]], { gain: 0.6, at: 0.19, len: 0.5 }); bubbles(p, r, 9, { at: 0.35, spread: 0.45, lo: 120, hi: 380, gain: 0.16 }); return near(p.drive(1.5), 55, 3000, 0.3);
}
function snore(r, take) {
  const p = new Patch(1.25, r), rattle = grain(r, 44, 0.1), draw = t => ease(t / 0.18) * (1 - ease((t - 0.46) / 0.07)); mouth(p, t => 62 + 16 * ease(t / 0.5), t => draw(t) * (0.35 + 0.65 * rattle(t)), [[t => 430 + 260 * t, 110, 1], [t => 1150 + 500 * t, 200, 0.55]], { gain: 1.1 });
  p.hiss(t => draw(t) * rattle(t), null, { gain: 0.8, colour: 'pink', sweep: ['bp', t => 520 + 700 * t, 0.6] }); p.ring([[318, 0.2, 0.09], [477, 0.12, 0.06]], { gain: 0.6, at: 0.5, len: 0.4 });
  const out = held(0.6, 1, 0.09, 0.14), tune = take ? t => 1060 - 330 * ease((t - 0.6) / 0.45) : t => 880 + 190 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.6) / 0.42))); p.tone(t => tune(t) * (1 + 0.012 * Math.sin(TAU * 8 * t)), out, { gain: 0.3 }); p.hiss(out, null, { gain: 0.32, sweep: ['bp', tune, 0.8] }); return near(p.drive(1.2), 130, 4200, 0.14, 0.24);
}
function yawn(r) {
  const p = new Patch(0.88, r), wide = held(0, 0.62, 0.12, 0.2), gape = t => Math.sin(Math.PI * Math.min(1, t / 0.8)) ** 1.2, rust = grain(r, 33, 0.5); mouth(p, t => 128 + 96 * gape(t) - 46 * ease((t - 0.45) / 0.3), t => wide(t) * rust(t), [[t => 380 + 520 * gape(t), 130, 1.1], [t => 950 + 420 * gape(t), 190, 0.7]], { gain: 1.1 });
  for (const m of [1, 1.5]) p.tone(t => m * (520 + 480 * gape(t)), t => wide(t) * rust(t + 1) * ease(t / 0.3), { gain: 0.14, wave: 2.4 }); clank(p, r, 0.72, 0.4, 640, 0.025); return near(p.drive(1.4), 130, 4600, 0.12, 0.2);
}
function bonk(r) { const p = new Patch(0.42, r), k = j(r, 0.06); smack(p, r, 0.003, 300, 3600, 0.8); p.ring([[392 * k, 0.6, 0.08], [604 * k, 0.45, 0.06], [1022 * k, 0.26, 0.035]].map(([f, g, t]) => [f, g, t, r() * TAU]), { gain: 1 }); p.tone(fall(310 * k, 170 * k, 0.012), pop(0.035), { gain: 0.8 }); return near(p.drive(1.2), 150, 4800, 0.12); }
function settling(r) {
  const p = new Patch(1.2, r); [0.0001, 0.13, 0.27, 0.42, 0.58].forEach((at, i) => clank(p, r, at, 0.55 - 0.08 * i, 560 * 0.9 ** i, 0.03)); const sigh = held(0.5, 0.78, 0.12, 0.3);
  mouth(p, t => 150 - 50 * ease((t - 0.5) / 0.5), sigh, [[t => 620 - 260 * ease((t - 0.5) / 0.5), 130, 1], [() => 1020, 180, 0.4]], { gain: 0.8 }); p.hiss(sigh, [['bp', 700, 0.5]], { gain: 0.4, colour: 'pink' }); return near(p.drive(1.2), 120, 3800, 0.2, 0.24);
}
const steamy = (p, len, chord, env, gain, bend) => { chord.forEach((f, i) => p.tone(t => f * bend(t) * (1 + 0.006 * Math.sin(TAU * (7 + i) * t)), env, { gain: gain * (0.5 - 0.1 * i), wave: 1.2, len })); p.hiss(env, [['bp', chord[0] * 2.6, 0.5]], { gain: gain * 0.5, len }); };
function whistle(r) { const p = new Patch(0.78, r), env = held(0, 0.52, 0.035, 0.1); steamy(p, 0.7, [622, 784, 1047], t => env(t) * (0.8 + 0.2 * Math.sin(TAU * 23 * t)), 1, t => 0.86 + 0.14 * ease(t / 0.09) - 0.08 * ease((t - 0.44) / 0.16)); p.hiss(t => exp(t, 0.04), [['hp', 1800, 0.6], ['lp', 7000, 0.6]], { gain: 0.6, len: 0.2 }); return near(p.drive(1.3), 300, 6200, 0.14, 0.22); }
function toots(r) {
  const p = new Patch(0.66, r), on = [0, 0.13, 0.25, 0.36], lift = [1, 1.06, 1.13, 1.26], env = t => Math.max(...on.map((at, i) => held(at, at + (i > 2 ? 0.13 : 0.065), 0.012, 0.03)(t))), step = t => lift[on.findLastIndex(at => t >= at)] ?? 1; steamy(p, 0.6, [698, 880, 1175], env, 1, step); return near(p.drive(1.3), 320, 6400, 0.12, 0.2);
}
function squeak(r, take) { const p = new Patch(0.32, r), k = [1, 1.16][take] * j(r, 0.05), press = held(0, 0.12, 0.014, 0.05), note = t => k * (640 + 470 * Math.sin(Math.PI * Math.min(1, t / 0.17)) ** 0.8); p.fm(note, 1.5, t => 0.9 * press(t), press, { gain: 0.8 }); p.tone(t => 2 * note(t), press, { gain: 0.12 }); p.hiss(press, null, { gain: 0.3, sweep: ['bp', note, 0.7] }); return near(p, 360, 3800, 0.08, 0.12); }
function heave(r) {
  const p = new Patch(0.62, r), push = held(0, 0.19, 0.03, 0.05); mouth(p, t => 118 + 58 * ease(t / 0.18), push, [[t => 480 + 900 * t, 120, 1.1], [t => 1080 + 1200 * t, 200, 0.7], [() => 2500, 300, 0.2]], { gain: 1.2 }); p.hiss(hump(0.09, 0.09), null, { gain: 0.9, at: 0.17, len: 0.4, colour: 'pink', sweep: ['bp', glide(1500, 520, 0.3), 0.5] }); return near(p.drive(1.3), 120, 4400, 0.1, 0.12);
}
function stove(r) {
  const p = new Patch(0.98, r); smack(p, r, 0.004, 240, 5600, 1); for (const [at, base, g] of [[0.0001, 196, 1], [0.17, 262, 0.5], [0.29, 233, 0.4]]) clank(p, r, at, g, base, 0.1); for (let i = 0, at = 0.36; i < 7; at += 0.075 * 0.84 ** i, i++) p.ring([[940, 0.5, 0.05], [1480, 0.4, 0.04], [2390, 0.2, 0.02]], { gain: 0.42 * 0.86 ** i, at, len: 0.2 });
  p.tone(fall(190, 78, 0.02), pop(0.07), { gain: 0.8 }); return near(p.drive(1.4), 90, 5800, 0.2);
}
function trousers(r) { const p = new Patch(0.98, r); flap(p, r, { len: 0.9, from: 15, to: 8, gain: 1.6, body: 620 }); flap(p, r, { at: 0.02, len: 0.86, from: 16, to: 8.5, gain: 0.8, body: 1700 }); p.tone(t => 980 - 420 * t, held(0, 0.7, 0.08, 0.16), { gain: 0.1 }); return near(p, 170, 4600, 0.16); }
function balloonBurst(r) {
  const p = new Patch(0.78, r), k = grain(r, 60, 0.3), wag = t => 1 + 0.22 * Math.sin(TAU * (9 * t + 9 * t * t)); smack(p, r, 0.006, 200, 7800, 1.5); p.tone(fall(260, 84, 0.012), pop(0.04), { gain: 1 });
  const rip = held(0.05, 0.5, 0.03, 0.12); mouth(p, t => (250 - 260 * t) * wag(t), t => rip(t) * k(t), [[t => 900 - 700 * t, 240, 1], [() => 1700, 320, 0.4]], { gain: 0.8 }); p.hiss(t => rip(t) * k(t), null, { gain: 0.8, sweep: ['bp', t => (1900 - 1700 * t) * wag(t), 0.5] }); return near(p.drive(1.5), 120, 6600, 0.12);
}
function ping(r, take) { const p = new Patch(0.4, r), f = [1870, 2210][take] * j(r, 0.02); smack(p, r, 0.0015, 2200, 10000, 0.4); p.ring([[f, 0.6, 0.09], [f * 1.504, 0.3, 0.06], [f * 2.71, 0.16, 0.03]], { gain: 0.9 }); p.tone(t => f * (1 + 0.35 * exp(t, 0.02)), pop(0.03, 0.001), { gain: 0.3 }); return near(p, 700, 9500, 0.12, 0.2); }
function wobble(r) { const p = new Patch(0.66, r), env = held(0, 0.42, 0.03, 0.14), sway = t => 1 + 0.2 * Math.sin(TAU * (9 * t - 5 * t * t)); for (const [m, g] of [[1, 0.5], [1.52, 0.3], [2.31, 0.2], [3.7, 0.1]]) p.tone(t => m * (330 - 90 * t) * sway(t), env, { gain: g, wave: 1.4 }); p.hiss(env, null, { gain: 0.6, sweep: ['bp', t => 1300 * sway(t), 0.6] }); return near(p.drive(1.2), 190, 6000, 0.14, 0.2); }
function dizzy(r) {
  const p = new Patch(1.75, r); for (let i = 0, at = 0.01; at < 1.42; i++, at += i % 3 ? 0.085 : 0.16) { const f = 2350 * [1, 1.19, 1.33, 1.12, 1.5, 1.26][i % 6] * j(r, 0.02), up = i % 2 ? -0.18 : 0.24; p.tone(t => f * (1 + up * Math.min(1, t / 0.05)), pop(0.024, 0.006), { gain: 0.5 * (0.7 + 0.3 * Math.sin(TAU * 0.9 * at)), at, len: 0.12 }); }
  const round = held(0, 1.35, 0.1, 0.25); p.tone(t => 640 * (1 + 0.16 * Math.sin(TAU * 1.9 * t)), t => round(t) * (0.6 + 0.4 * Math.sin(TAU * 1.9 * t + 1)), { gain: 0.15 }); return near(p, 380, 7600, 0.2, 0.3);
}
function shell(r) {
  const p = new Patch(1.25, r); smack(p, r, 0.004, 600, 9000, 1.2); p.tone(fall(240, 90, 0.018), pop(0.05), { gain: 0.7 }); for (let i = 0; i < 18; i++) { const f = 1150 * 3.6 ** r(), at = 0.003 + r() ** 1.8 * 0.4; p.ring([[f, 0.5, 0.03 + 0.03 * r()], [f * 1.48, 0.3, 0.025], [f * 2.63, 0.15, 0.012]], { gain: 0.26, at, len: 0.26 }); }
  for (let i = 0, at = 0.42; i < 13; i++, at += Math.max(0.018, 0.098 * 0.86 ** i)) p.ring([[1010, 0.5, 0.05], [1530, 0.34, 0.04], [2740, 0.14, 0.02]], { gain: 0.34 * 0.95 ** i, at, len: 0.16 }); return near(p.drive(1.2), 200, 8200, 0.2, 0.2);
}
const VOICES = [[205, 0, 1], [262, 0.07, 0.8], [331, 0.03, 0.7], [178, 0.14, 0.9], [392, 0.2, 0.5], [236, 0.62, 0.7], [298, 0.7, 0.6]];
function cheering(r) {
  const p = new Patch(1.75, r); for (const [f, at, gain] of VOICES) { const k = j(r, 0.04), len = 0.6 + 0.25 * r(); mouth(p, t => k * f * (0.84 + 0.3 * ease((t - at) / 0.16) - 0.2 * ease((t - at - len * 0.6) / 0.35)), held(at, at + len, 0.06, 0.22), [[t => 520 + 260 * ease((t - at) / 0.2), 150, 1], [t => 1700 - 500 * ease((t - at) / 0.25), 260, 0.5]], { gain: 0.5 * gain }); }
  p.clicks(26, t => ease((t - 0.3) / 0.2) * (1 - ease((t - 1.1) / 0.4)), { gain: 0.25, lo: 900, hi: 2400, tau: 0.005 }); return p.room('sky', 0.5).eq(['hp', 260, 0.7], ['lp', 3200, 0.6]).out(0.4);
}
function barking(r) {
  const p = new Patch(0.7, r); for (const [at, k] of [[0.0001, 1], [0.21, 1.08]]) { const env = held(at, at + 0.07, 0.012, 0.05); mouth(p, t => k * (300 + 230 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - at) / 0.12)))), env, [[() => 850, 240, 1.2], [() => 1650, 340, 0.7]]); p.hiss(env, [['bp', 1100, 0.6]], { gain: 0.6 }); } return p.drive(1.6).room('field', 0.34).eq(['hp', 280, 0.7], ['lp', 3800, 0.6]).out(0.2);
}
function sparking(r) {
  const p = new Patch(0.4, r); for (let i = 0; i < 5; i++) { const at = 0.002 + 0.2 * r(), len = 0.018 + 0.03 * r(), f = 2100 + 2300 * r(); p.hiss(t => 1 - ease((t - len + 0.01) / 0.01), [['bp', f, 0.7]], { gain: 0.5 + 0.7 * r(), at, len }); p.tone(100, pop(0.012, 0.001), { gain: 0.3, at, len: 0.06, wave: 4 }); } clank(p, r, 0.03, 0.16, 880, 0.015); return near(p, 300, 7600, 0.1, 0.12);
}

const c = (stage, n, make) => ({ n, make, bank: 'cast-' + stage });
export default {
  'folk.cheer': { n: 1, make: cheering, bank: 'field-folk' }, 'folk.bark': { n: 1, make: barking, bank: 'field-folk' }, 'hull.spark': { n: 2, make: sparking, bank: 'fates' },
  'postman.sack': c(1, 2, sack), 'postman.horn': c(1, 1, bulbHorn), 'crane.winch': c(2, 1, winding), 'crane.twang': c(2, 2, twang), 'crane.snap': c(2, 1, parting), 'crane.box': c(2, 1, container),
  'sleeper.snore': c(3, 2, snore), 'sleeper.yawn': c(3, 1, yawn), 'sleeper.bonk': c(3, 1, bonk), 'sleeper.settle': c(3, 1, settling), 'tug.whistle': c(4, 1, whistle), 'tug.toots': c(4, 1, toots), 'duckling.squeak': c(4, 2, squeak),
  'balloonist.heave': c(5, 1, heave), 'balloonist.stove': c(5, 1, stove), 'balloonist.trousers': c(5, 1, trousers), 'balloonist.burst': c(5, 1, balloonBurst), 'copycat.ping': c(6, 2, ping), 'copycat.wobble': c(6, 1, wobble), 'copycat.dizzy': c(6, 1, dizzy), 'copycat.shell': c(6, 1, shell),
};
