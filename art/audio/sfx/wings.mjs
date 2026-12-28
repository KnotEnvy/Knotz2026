import { eq, noise, normalise, secs } from '../lib/dsp.mjs';
import { note } from '../lib/band.mjs';
import { reverb } from '../lib/space.mjs';
import { brass } from '../instruments/winds.mjs';
import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { steady } from './guns.mjs';
import { blast, smack, splash } from './impacts.mjs';
import { N, phrase, thunk, tidy } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k, IDLE = 122, HURT = 94;

function bugle(p, name, at, len, gain, { from = 0.78, roll = 27, droop = 0.05 } = {}) {
  const f = N(name), pitch = t => f * (from + (1 - from) * ease(t / 0.05)) * (1 - droop * ease((t - len + 0.12) / 0.12)), blow = t => ease(t / 0.022) * (1 - ease((t - len + 0.09) / 0.09)), env = t => blow(t) * (0.64 + 0.36 * Math.sin(TAU * roll * t));
  p.fm(pitch, 1, t => 0.7 + 1.7 * blow(t), env, { gain, at, len }); p.fm(t => 2.004 * pitch(t), 1, 0.8, env, { gain: gain * 0.3, at, len }); p.hiss(env, [['bp', 2.4 * f, 0.7]], { gain: gain * 0.35, at, len });
}
const CALLS = [[['A4', 0.0001, 0.1, 0.5], ['D5', 0.11, 0.3, 0.8], ['D5', 0.52, 0.08, 0.36], ['A5', 0.61, 0.36, 0.5]], [['D5', 0.0001, 0.09, 0.5], ['A5', 0.1, 0.27, 0.7], ['A4', 0.47, 0.09, 0.4], ['D5', 0.57, 0.15, 0.45], ['A5', 0.73, 0.28, 0.4]]];
function call(r, take) {
  const p = new Patch(1.45, r); for (const [name, at, len, gain] of CALLS[take]) bugle(p, name, at, len, gain, { roll: 27 * j(r, 0.08) });
  p.hiss(t => (t / 1.2) ** 1.4 * (1 - ease((t - 1.15) / 0.25)) * Math.max(0, Math.sin(TAU * 6.2 * t)) ** 1.5, null, { gain: 0.8, colour: 'pink', sweep: ['bp', t => 620 + 700 * (t / 1.3), 0.6] }); return p.room('sky', 0.34).eq(['hp', 280, 0.7], ['pk', 3300, 0.9, -2], ['lp', 5600, 0.6]).out(0.25);
}
function proud(r) {
  const p = new Patch(1.62, r), blow = (names, at, dur, stab) => names.forEach(name => brass({ kind: 'trumpets', p: note(name), dur, v: 1, r, attack: 0.012, stab }).forEach(side => p.add(side, 0.3, at)));
  blow(['D4', 'A4'], 0.0001, 0.07, 0.4); blow(['D4', 'A4'], 0.12, 0.07, 0.4); blow(['A4', 'D5'], 0.24, 0.09, 0.4); blow(['D4', 'D5', 'A5'], 0.38, 0.5, 0.35);
  for (const [at, g] of [[0.0001, 0.5], [0.12, 0.4], [0.24, 0.5], [0.38, 0.9]]) thunk(p, g, at); p.tone(fall(150, 73, 0.04), pop(0.14), { gain: 0.8, at: 0.38 });
  const q = new Patch(1.2, r); phrase(q, 'A5 D6 A6', { step: 0.075, gain: 0.42, body: 0.25 }); bugle(q, 'D5', 0.34, 0.09, 0.16); bugle(q, 'A5', 0.44, 0.34, 0.22); p.add(q.c[0], 1, 0.39); return tidy(p, 0.24, 'hall');
}
function sigh(r) {
  const p = new Patch(0.78, r); for (const [name, to, at, gain] of [['A5', 'D5', 0.0001, 0.5], ['D5', 'A4', 0.09, 0.32]]) p.fm(glide(N(name), N(to) * 0.985, 0.4, 1.2), 1.002, t => 0.9 * exp(t, 0.2), hump(0.05, 0.15), { gain, at });
  p.hiss(hump(0.09, 0.15), null, { gain: 0.5, colour: 'pink', sweep: ['bp', glide(1900, 520, 0.4), 0.5] }); return p.room('hall', 0.36).eq(['hp', 260, 0.7], ['lp', 2800, 0.7]).out(0.22);
}
function surf(r, take) {
  const p = new Patch(0.66, r), k = [1, 1.09][take], pull = t => ease(t / 0.07) * (1 - ease((t - 0.2) / 0.24)), chop = t => pull(t) * (0.7 + 0.3 * Math.sin(TAU * 29 * k * t)); smack(p, r, 0.008, 160, 2600, 1.1); p.tone(t => k * (230 + 420 * Math.min(1, t / 0.09) ** 1.5), hump(0.05, 0.03), { gain: 1.1, len: 0.3 }); splash(p, r, 0.7, 0.0001, false);
  for (const [m, g] of [[1, 0.34], [2.01, 0.4], [3.02, 0.32], [4.97, 0.2]]) p.tone(t => m * k * glide(74, 138, 0.36)(t), chop, { gain: g, wave: 3 }); p.hiss(pull, null, { gain: 0.5, sweep: ['bp', glide(800, 1900, 0.4), 0.45] });
  return p.drive(1.5).room('field', 0.12).eq(['hp', 95, 0.7], ['pk', 700, 0.8, 2], ['lp', 5000, 0.6]).out(0.14);
}

const engine = (p, note, env, gain = 1, at = 0) => { for (const [m, g] of [[1, 0.24], [2, 0.36], [3.01, 0.3], [4, 0.2], [6.02, 0.1]]) p.tone(t => m * note(t), t => env(t) * (0.74 + 0.26 * Math.sin(TAU * 24 * t)), { gain: g * gain, at, wave: 1.6 }); };
function knock(r, take) {
  const p = new Patch(0.5, r), base = [740, 660, 820][take] * j(r, 0.03); smack(p, r, 0.0022, 550, 5400, 0.9); clank(p, r, 0.0001, 1, base, 0.034); clank(p, r, 0.055 * j(r, 0.2), 0.4, base * 1.55, 0.018); p.tone(fall(230, 118, 0.014), pop(0.034), { gain: 0.8 });
  return p.drive(1.3).room('field', 0.14).eq(['hp', 165, 0.7], ['pk', 1100, 0.8, 2], ['lp', 5400, 0.6]).out(0.14);
}
function sputter(r) {
  const beats = 46, n = secs(2), out = [new Float32Array(n)], hiss = noise(n, r, 'pink'); let held = 0;
  for (let i = 0; i < beats; i++) {
    if (held > 0) { held--; continue; } if (r() < 0.12) held = 1 + Math.floor(3 * r()); const loud = r() < 0.09 ? 1.7 : 0.55 + 0.45 * r(), q = new Patch(0.16, r);
    q.tone(fall(168 * loud ** 0.3, HURT, 0.012), pop(0.026), { gain: 0.8 * loud, wave: 2 }); q.hiss(pop(0.012 * loud, 0.001), [['hp', 220, 0.6], ['lp', 1900, 0.6]], { gain: 0.8 * loud, colour: 'pink' }); const from = Math.round((i + 0.16 * r.bi() + 1) * n / beats); q.c[0].forEach((v, k) => { out[0][(from + k) % n] += v; });
  }
  for (let i = 0; i < n; i++) out[0][i] += 0.35 * hiss[i] * (0.6 + 0.4 * Math.sin(TAU * 3 * i / n));
  const done = steady(out, x => { const wet = reverb([x[0], x[0]], 'field', 0.3)[0]; for (let i = 0; i < x[0].length; i++) x[0][i] += 0.3 * wet[i]; return eq(x, ['hp', 105, 0.7], ['pk', 430, 0.8, 4], ['lp', 2300, 0.7]); }); normalise(done, 0.92); return done;
}
function lost(r, take) {
  const p = new Patch(1, r), k = j(r, 0.05); p.add(blast(r, { len: 0.9, low: 68 * k, tau: 0.13, bright: 2800, debris: 1, lumps: 4, wet: 0.16, front: 0.6, earthy: true })[0], 1, 0.0001); clank(p, r, 0.03, 0.8, 410 * k, 0.07);
  const race = t => ease(t / 0.05) * (1 - ease((t - 0.34) / 0.12)) * (Math.sin(TAU * (take ? 11 : 13) * t) > -0.5 ? 1 : 0.35); engine(p, t => k * (IDLE + 85 * ease(t / 0.3)), race, 1.5, 0.09); return p.drive(1.5).room('field', 0.18).eq(['hp', 60, 0.7], ['lp', 5200, 0.6]).out(0.28);
}
function falling(r, take) {
  const p = new Patch(1.2, r), k = j(r, 0.04) * (take ? 0.9 : 1), env = t => ease(t / 0.09) * (1 - ease((t - 0.98) / 0.1)), turn = t => env(t) * (0.74 + 0.26 * Math.sin(TAU * (6 * t + 5 * t * t))), pitch = glide(820, 262, 1.05, 1.15);
  for (const [m, g] of [[1, 0.42], [1.5, 0.2], [2.02, 0.2], [0.25, 0.26]]) p.tone(t => m * k * pitch(t), turn, { gain: g, wave: 2 }); p.hiss(turn, null, { gain: 0.7, sweep: ['bp', t => 2.3 * k * pitch(t), 0.55] }); return p.drive(1.2).room('field', 0.26).eq(['hp', 180, 0.7], ['lp', 3800, 0.6]).out(0.12);
}
function tumbling(r) {
  const p = new Patch(3.4, r), over = t => Math.max(0, Math.sin(TAU * (2.4 * t - 0.12 * t * t))) ** 1.4, env = t => ease(t / 0.08) * exp(t, 1.7) * (1 - ease((t - 3) / 0.35)); p.hiss(t => env(t) * over(t), null, { gain: 1.2, colour: 'pink', sweep: ['bp', t => 300 + 620 * over(t), 0.5] });
  engine(p, t => 40 + (IDLE + 30) * exp(t, 0.9), t => env(t) * (0.35 + 0.65 * over(t)) * exp(t, 1.1), 1.1); for (let at = 0.2; at < 2.8; at += 0.42 * j(r, 0.4)) clank(p, r, at, 0.2 * exp(at, 1.5), 520 * j(r, 0.3), 0.03); return p.room('sky', 0.3).eq(['hp', 90, 0.7], ['lp', 1900, 0.6]).out(0.4);
}
function thud(r) { const p = new Patch(0.85, r); p.add(blast(r, { len: 0.75, low: 58, tau: 0.11, bright: 1500, debris: 1.1, lumps: 3, wet: 0.2, front: 0.25, earthy: true })[0], 1, 0.0001); clank(p, r, 0.02, 0.4, 260, 0.05); return p.drive(1.4).room('field', 0.24).eq(['hp', 55, 0.7], ['lp', 2700, 0.6]).out(0.25); }
function mended(r) {
  const p = new Patch(1.12, r), rough = grain(r, 21, 0), smooth = t => ease((t - 0.3) / 0.16); engine(p, t => HURT + (IDLE + 12 - HURT) * ease((t - 0.22) / 0.22) - 12 * ease((t - 0.5) / 0.2), t => ease(t / 0.04) * (1 - ease((t - 0.62) / 0.36)) * (smooth(t) + (1 - smooth(t)) * (rough(t) > 0.45 ? 1 : 0.12)), 1.2);
  clank(p, r, 0.3, 0.3, 900, 0.018); const q = new Patch(0.62, r); phrase(q, 'A4 D5', { step: 0.075, gain: 0.36, body: 0.35 }); return tidy(p.drive(1.2).add(q.c[0], 0.6, 0.46), 0.16);
}
function wave(r) { const p = new Patch(0.52, r), k = j(r, 0.1), by = hump(0.16, 0.085); p.hiss(by, null, { gain: 1, colour: 'pink', sweep: ['bp', t => k * (480 + 1150 * by(t)), 0.5] }); engine(p, t => k * (IDLE + 42 * ease(t / 0.16) - 30 * ease((t - 0.17) / 0.2)), by, 0.55); return p.room('field', 0.2).eq(['hp', 150, 0.7], ['lp', 3600, 0.6]).out(0.12); }
function silk(r) {
  const p = new Patch(1, r), tear = grain(r, 95, 0.1), flap = grain(r, 15, 0); p.hiss(t => ease(t / 0.03) * (1 - ease((t - 0.13) / 0.05)) * tear(t), null, { gain: 1, len: 0.2, sweep: ['bp', glide(2100, 950, 0.17), 0.5] });
  p.hiss(pop(0.055, 0.007), [['lp', 780, 0.6]], { gain: 2, at: 0.17, colour: 'pink', len: 0.5 }); p.tone(fall(165, 82, 0.03), pop(0.07, 0.003), { gain: 0.9, at: 0.17 }); p.hiss(t => ease(t / 0.05) * exp(t, 0.24) * flap(t), [['bp', 940, 0.6]], { gain: 0.9, at: 0.24, colour: 'pink' }); return p.drive(1.2).room('field', 0.2).eq(['hp', 105, 0.7], ['lp', 4600, 0.6]).out(0.2);
}

const c = (n, make) => ({ n, make, bank: 'wings' });
export default {
  'heron.enter': c(2, call), 'heron.wiped': c(1, proud), 'heron.escaped': c(1, sigh), 'alert.surf': c(2, surf),
  'escort.hit': c(3, knock), 'escort.smoke': { ...c(1, sputter), loop: true }, 'escort.down': c(2, lost), 'escort.fall': c(2, falling), 'escort.tumble': c(1, tumbling), 'escort.land': c(1, thud), 'escort.mend': c(1, mended), 'escort.wave': c(2, wave), 'escort.chute': c(1, silk),
};
