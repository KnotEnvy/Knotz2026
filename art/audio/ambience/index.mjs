import { SR, TAU, Drift, eq, exp, noise, normalise, rng, secs, sweepFilter } from '../lib/dsp.mjs';
import { reverb } from '../lib/space.mjs';
import { gull } from '../sfx/armour.mjs';
import { thunder } from '../sfx/aurelia.mjs';
import { clank } from '../sfx/bosses.mjs';
import { Patch } from '../sfx/kit.mjs';

const wrap = (x, len, cross) => { const n = secs(len), c = secs(cross), out = x.slice(0, n); for (let i = 0; i < c; i++) { const k = i / c; out[i] = x[i] * Math.sin(k * Math.PI / 2) + x[n + i] * Math.cos(k * Math.PI / 2); } return out; };
function wave(n, r, at, size, len) {
  const b = noise(secs(len), r, 'pink'), rise = len * 0.44;
  sweepFilter(b, 'lp', t => 180 + 820 * size * (t < rise ? (t / rise) ** 2 : exp(t - rise, len * 0.22)), 0.08); eq(b, ['hp', 90, 0.6], ['pk', 480, 0.8, 3]);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= size * (t < rise ? (t / rise) ** 2.4 : exp(t - rise, len * 0.2)) * Math.min(1, (len - t) / 0.4); }
  return b;
}
function reef() {
  const len = 23, cross = 4, total = len + cross, r = rng('reef'), out = [new Float32Array(secs(total)), new Float32Array(secs(total))];
  for (let c = 0; c < 2; c++) {
    const far = noise(out[c].length, r, 'brown'), sway = new Drift(r, 0.12, 0.5); eq(far, ['hp', 70, 0.6], ['lp', 420, 0.6]); for (let i = 0; i < far.length; i++) out[c][i] += far[i] * 0.5 * (0.8 + sway.step());
    const wind = noise(out[c].length, r, 'pink'), gust = new Drift(r, 0.09, 1), g2 = new Drift(r, 0.2, 0.25); const lv = new Float32Array(wind.length); for (let i = 0; i < wind.length; i++) lv[i] = Math.max(0.1, 0.55 + 0.45 * gust.step() + 0.2 * g2.step());
    sweepFilter(wind, 'lp', t => 170 + 260 * lv[Math.min(lv.length - 1, Math.round(t * SR))], 0.35); for (let i = 0; i < wind.length; i++) out[c][i] += wind[i] * lv[i] * 0.4;
  }
  for (let t = 0; t < total - 9; t += 4.2 + r() * 2.6) { const b = wave(0, r, 0, 0.5 + 0.5 * r(), 6.5 + r() * 2.5), pan = r.bi() * 0.8, gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), at = secs(t + 0.001); for (let i = 0; i < b.length && at + i < out[0].length; i++) { out[0][at + i] += b[i] * gl * 1.4; out[1][at + i] += b[i] * gr * 1.4; } }
  const lap = [new Float32Array(out[0].length), new Float32Array(out[0].length)];
  for (let t = 0.2; t < total - 0.3; t += -Math.log(1 - r()) / 2.2) { const f = 240 + r() * 650, at = secs(t), g = 0.09 + 0.14 * r(), c = r() < 0.5 ? 0 : 1; let p = 0; for (let i = 0; i < secs(0.09); i++) { const q = i / SR; p += f * (1 + 1.5 * q / 0.06) / SR; const s = Math.sin(TAU * p) * (1 - exp(q, 0.004)) * exp(q, 0.02) * g; lap[c][at + i] += s; lap[1 - c][at + i] += s * 0.35; } }
  const wet = reverb(lap, 'field', 0.5); for (let c = 0; c < 2; c++) for (let i = 0; i < out[c].length; i++) out[c][i] += lap[c][i] + wet[c][i];
  for (let t = 2.2; t < total - 3.4; t += 5.1 + r() * 3) drop(out, breaker(r, 0.5 + 0.4 * r()), t, 1.5, r.bi() * 0.85);
  const birds = two(out[0].length); for (const [k, t] of [1.2, 4.6, 9.1, 13.8, 17.5, 21.6, 25.2].entries()) drop(birds, gull(r, k % 4)[0], t, 0.24 + 0.2 * r(), r.bi() * 0.9);
  const far = reverb(birds, 'sky', 0.8); for (let c = 0; c < 2; c++) for (let i = 0; i < out[c].length; i++) out[c][i] += birds[c][i] * 0.6 + far[c][i];
  eq(out, ['hp', 60, 0.7], ['pk', 2600, 0.8, 1.5], ['lp', 5600, 0.6]);
  return normalise(out.map(x => wrap(x, len, cross)), 0.7);
}
function engine() {
  const len = 6, cross = 0.5, total = len + cross, r = rng('engine'), out = [new Float32Array(secs(total)), new Float32Array(secs(total))], base = 82;
  for (let c = 0; c < 2; c++) {
    let p = r(); const d = new Drift(r, 1.4, 0.004), n = out[c].length;
    for (let i = 0; i < n; i++) { p += base * (1 + d.step()) * (c ? 1.0018 : 1) / SR; const q = p % 1; let s = 0; for (const [k, a] of [[1, 0.5], [2, 0.6], [3, 0.34], [4, 0.26], [6, 0.18], [8, 0.1]]) s += a * Math.sin(TAU * q * k + k * k); out[c][i] = Math.tanh(s * 0.9) * (0.86 + 0.14 * Math.sin(TAU * (p / 4))); }
    const jet = noise(n, r, 'pink'); eq(jet, ['bp', 520, 0.5], ['lp', 2600, 0.6]); const hi = noise(n, r); eq(hi, ['bp', 1900, 1.4]); for (let i = 0; i < n; i++) out[c][i] = out[c][i] * 0.6 + jet[i] * 0.9 + hi[i] * 0.05;
  }
  eq(out, ['hp', 70, 0.7], ['pk', 250, 0.8, -2], ['lp', 1500, 0.6]);
  return normalise(out.map(x => wrap(x, len, cross)), 0.7);
}
const pans = pan => [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];
function drop(out, b, at, gain, pan) { const g = pans(pan), from = secs(at); for (let c = 0; c < 2; c++) for (let i = 0; i < b.length && from + i < out[c].length; i++) out[c][from + i] += b[i] * g[c] * gain; }
function gusts(n, r, rate, floor) { const slow = new Drift(r, rate, 0.8), fast = new Drift(r, rate * 4, 0.3); return Float32Array.from({ length: n }, () => Math.max(floor, 0.6 + 0.4 * slow.step() + 0.25 * fast.step())); }
function breaker(r, size) {
  const len = 3.2, b = noise(secs(len), r, 'pink'), hit = 0.7; sweepFilter(b, 'lp', t => 240 + 2600 * size * (t < hit ? 0.12 * (t / hit) ** 2 : exp(t - hit, 0.5)), 0.08); eq(b, ['hp', 70, 0.6]);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= size * (t < hit ? 0.3 * (t / hit) ** 3 : (1 - exp(t - hit, 0.02)) * (0.6 * exp(t - hit, 0.28) + 0.4 * exp(t - hit, 0.9)) + 0.3 * exp(t - hit, 0.02)) * Math.min(1, (len - t) / 0.5); } return b;
}
function bell(r, gain) { const b = new Float32Array(secs(4)); for (const [f, a, tau] of [[291, 0.5, 1.1], [586, 0.35, 0.8], [703, 0.4, 0.6], [1168, 0.2, 0.35], [1663, 0.1, 0.2]]) { const w = f * (1 + r.bi() * 0.003), ph = r(); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += Math.sin(TAU * (w * t + ph)) * a * (1 - exp(t, 0.002)) * exp(t, tau) * gain; } } return b; }
function halyards(out, r, total) { for (let t = 1.7; t < total - 3; t += 4.5 + r() * 4) { const pan = r.bi() * 0.9, f = 1750 + 900 * r(); for (let k = 0, at = t; k < 5 + 5 * r(); k++, at += 0.17 + 0.16 * r()) { const b = new Float32Array(secs(0.25)), g = 0.03 + 0.05 * r(); for (let i = 0; i < b.length; i++) { const q = i / SR; b[i] = (Math.sin(TAU * f * q) * exp(q, 0.05) + 0.6 * Math.sin(TAU * f * 2.71 * q) * exp(q, 0.02)) * g; } drop(out, b, at, 1, pan); } } }
function horn(r, gain) { const b = new Float32Array(secs(3.4)); for (const [f, a] of [[110, 0.7], [164.8, 0.45], [220.5, 0.4], [330, 0.2], [441, 0.12]]) for (let i = 0; i < b.length; i++) { const q = i / SR; b[i] += Math.sin(TAU * f * q) * a * Math.min(1, q / 0.35) ** 2 * Math.min(1, Math.max(0, (3.3 - q) / 0.9)) * gain; } return b; }
function hollow(n, r, tones, gale, gain) { const x = noise(n, r), out = new Float32Array(n); for (const [f, g, q] of tones) { const b = Float32Array.from(x); eq(b, ['bp', f, q], ['bp', f, q]); for (let i = 0; i < n; i++) out[i] += b[i] * g * gale[i] ** 2 * gain; } return out; }
function harbour() {
  const len = 24, cross = 4, total = len + cross, r = rng('harbour'), out = [new Float32Array(secs(total)), new Float32Array(secs(total))], n = out[0].length, gale = gusts(n, r, 0.16, 0.2);
  for (let c = 0; c < 2; c++) {
    const wind = noise(n, r, 'pink'), wires = noise(n, r), rain = noise(n, r), side = gusts(n, r, 0.3, 0.3), at = t => Math.min(n - 1, Math.round(t * SR));
    sweepFilter(wind, 'lp', t => 190 + 520 * gale[at(t)] ** 1.5, 0.3); sweepFilter(wires, 'bp', t => 430 + 330 * gale[at(t)] + 50 * side[at(t)], 0.9); eq(rain, ['hp', 1700, 0.6], ['lp', 6200, 0.6]);
    for (let i = 0; i < n; i++) out[c][i] += wind[i] * gale[i] * 0.42 + wires[i] * gale[i] ** 2 * 0.035 * side[i] + rain[i] * 0.05 * (0.6 + 0.5 * side[i]);
  }
  for (let t = 1; t < total - 3.4; t += 3 + r() * 3.4) drop(out, breaker(r, 0.6 + 0.5 * r()), t, 1.5, r.bi() * 0.75);
  const far = [new Float32Array(n), new Float32Array(n)]; for (const [t, g] of [[0.9, 0.34], [2.3, 0.22], [8.4, 0.3], [9.7, 0.2], [15.2, 0.34], [16.5, 0.22], [21.9, 0.26]]) drop(far, bell(r, g), t, 1, 0.45);
  for (let t = 0.1; t < total - 0.2; t += -Math.log(1 - r()) / 26) { const f = 900 + 2600 * r(), b = new Float32Array(secs(0.03)); for (let i = 0; i < b.length; i++) b[i] = Math.sin(TAU * f * i / SR) * exp(i / SR, 0.003 + 0.004 * r()) * 0.09 * r(); drop(far, b, t, 1, r.bi() * 0.9); }
  halyards(far, r, total); for (const at of [7.4, 21.2]) drop(far, horn(r, 0.26), at, 1, -0.55);
  for (const [t, pan] of [[4.2, 0.6], [12.1, -0.7], [18.6, 0.5]]) drop(far, crane(r), t, 0.5, pan);
  for (let t = 0.3; t < total - 0.8; t += 0.9 + r() * 1.3) drop(out, slap(r), t, 0.5 + 0.4 * r(), r.bi() * 0.9);
  const wet = reverb(far, 'field', 0.8); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += far[c][i] * 0.7 + wet[c][i];
  eq(out, ['hp', 55, 0.7], ['pk', 2400, 0.7, 2], ['lp', 6500, 0.6]); return normalise(out.map(x => wrap(x, len, cross)), 0.7);
}
function crane(r) {
  const p = new Patch(3, r);
  p.tone(t => 118 + 34 * Math.min(1, t / 0.5) - 40 * Math.max(0, t - 2), t => Math.min(1, t / 0.2) * Math.min(1, Math.max(0, 2.5 - t) / 0.3), { gain: 0.3, wave: 3 });
  for (let t = 0.05; t < 2.4; t += 0.105) clank(p, r, t, 0.3 + 0.15 * r(), 640 + 60 * r(), 0.02);
  clank(p, r, 2.52, 1, 190, 0.12);
  return p.out(0.3)[0];
}
function slap(r) {
  const b = noise(secs(0.5), r, 'pink'), size = 0.6 + 0.8 * r();
  sweepFilter(b, 'bp', t => 420 + 900 * exp(t, 0.06), 0.3);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= (1 - exp(t, 0.008)) * exp(t, 0.07 * size) * Math.min(1, (0.5 - t) / 0.1); }
  return b;
}
function furnace() {
  const len = 11, cross = 2, total = len + cross, r = rng('furnace'), out = [new Float32Array(secs(total)), new Float32Array(secs(total))], n = out[0].length;
  for (let c = 0; c < 2; c++) {
    const roar = noise(n, r, 'brown'), fire = noise(n, r, 'pink'), body = gusts(n, r, 0.5, 0.4), lick = gusts(n, r, 3.5, 0.15); eq(roar, ['hp', 45, 0.6], ['lp', 300, 0.6]); eq(fire, ['hp', 160, 0.6], ['lp', 1100, 0.6]);
    for (let i = 0; i < n; i++) out[c][i] += roar[i] * body[i] * 0.8 + fire[i] * lick[i] ** 2 * 0.42;
  }
  for (let t = 0.8; t < total - 1.6; t += 1.6 + r() * 1.8) { const b = noise(secs(1.2), r); eq(b, ['hp', 1300, 0.6], ['lp', 4200, 0.6]); for (let i = 0; i < b.length; i++) { const q = i / SR; b[i] *= Math.min(1, q / 0.05) * exp(q, 0.25); } drop(out, b, t, 0.05 + 0.05 * r(), r.bi() * 0.8); }
  eq(out, ['hp', 40, 0.7], ['lp', 4500, 0.6]); return normalise(out.map(x => wrap(x, len, cross)), 0.7);
}
const two = n => [new Float32Array(n), new Float32Array(n)];
const settle = (out, len, cross, ...bands) => { eq(out, ...bands); return normalise(out.map(x => wrap(x, len, cross)), 0.7); };
function maelstrom() {
  const len = 16, cross = 4, r = rng('maelstrom'), n = secs(len + cross), out = two(n), turn = 8, gale = gusts(n, r, 0.12, 0.3);
  const race = noise(n, r, 'pink'), deep = noise(n, r, 'brown'); eq(race, ['hp', 120, 0.6], ['lp', 1500, 0.6]); eq(deep, ['hp', 45, 0.6], ['lp', 260, 0.6]);
  for (let i = 0; i < n; i++) { const a = TAU * i / SR / turn, near = 0.55 + 0.45 * Math.sin(a), pan = Math.cos(a) * 0.8, g = pans(pan); for (let c = 0; c < 2; c++) out[c][i] += race[i] * near ** 1.5 * g[c] * 0.26 + deep[i] * (0.13 + 0.07 * near); }
  for (let c = 0; c < 2; c++) { const wind = noise(n, r); sweepFilter(wind, 'bp', t => 330 + 240 * gale[Math.min(n - 1, Math.round(t * SR))], 0.85); for (let i = 0; i < n; i++) out[c][i] += wind[i] * gale[i] ** 2 * 0.045; }
  for (let c = 0; c < 2; c++) { const pipe = hollow(n, r, [[98, 0.6, 14], [146, 0.9, 16], [233, 0.9, 18], [294, 0.6, 20]], gusts(n, r, 0.3, 0.15), 3.4); for (let i = 0; i < n; i++) out[c][i] += pipe[i]; }
  const drip = two(n); for (let t = 0.4; t < len + cross - 0.3; t += 0.5 + r() * 1.7) { const f = 700 + 900 * r(), b = new Float32Array(secs(0.12)); let p = 0; for (let i = 0; i < b.length; i++) { const q = i / SR; p += f * (1 + 2 * q) / SR; b[i] = Math.sin(TAU * p) * (1 - exp(q, 0.002)) * exp(q, 0.03) * 0.42; } for (const [k, side] of [0, 1, 2, 3].map(k => [k, r.bi() * 0.9])) drop(drip, b, t + 0.31 * k, 0.55 ** k, side); }
  const wet = reverb(drip, 'hall', 1); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += drip[c][i] * 0.4 + wet[c][i]; return settle(out, len, cross, ['hp', 85, 0.7], ['pk', 1300, 0.7, 3], ['lp', 5200, 0.6]);
}
function swell() {
  const len = 18, cross = 4, total = len + cross, r = rng('swell'), n = secs(total), out = two(n), gale = gusts(n, r, 0.28, 0.2), at = t => Math.min(n - 1, Math.round(t * SR));
  for (let c = 0; c < 2; c++) {
    const wind = noise(n, r, 'pink'), howl = noise(n, r), whistle = noise(n, r), rain = noise(n, r), sheet = gusts(n, r, 0.9, 0.3);
    sweepFilter(wind, 'lp', t => 260 + 620 * gale[at(t)], 0.25);
    sweepFilter(howl, 'bp', t => 330 + 420 * gale[at(t)] ** 1.4 + 25 * Math.sin(TAU * 0.6 * t + c), 0.94);
    sweepFilter(whistle, 'bp', t => 780 + 760 * gale[at(t)] ** 1.4, 0.95);
    eq(rain, ['hp', 900, 0.6], ['pk', 1800, 0.7, 3], ['lp', 3800, 0.6]);
    for (let i = 0; i < n; i++) out[c][i] += wind[i] * gale[i] * 0.4 + howl[i] * gale[i] ** 2 * 1.9 + whistle[i] * gale[i] ** 3 * 0.8 + rain[i] * sheet[i] * 0.2;
  }
  for (let t = 0.02; t < total - 0.1; t += -Math.log(1 - r()) / 55) {
    const b = noise(secs(0.03), r), g = 0.1 + 0.4 * r() ** 3;
    eq(b, ['lp', 3200, 0.6]);
    for (let i = 0; i < b.length; i++) b[i] *= exp(i / SR, 0.004) * g;
    drop(out, b, t, 1, r.bi());
  }
  for (let t = 1.2; t < total - 3.4; t += 3.8 + r() * 2) drop(out, breaker(r, 1 + 0.4 * r()), t, 1.5, r.bi() * 0.75);
  for (const [t, g, pan] of [[0.6, 1.5, -0.6], [8.2, 1.1, 0.7], [13.4, 1.6, 0.2]]) drop(out, thunder(r)[0], t, g * 0.6, pan);
  return settle(out, len, cross, ['hp', 48, 0.7], ['lp', 5200, 0.6]);
}
function burner(r) {
  const len = 1.9, b = noise(secs(len), r, 'pink'), lick = gusts(b.length, r, 9, 0.35);
  sweepFilter(b, 'lp', t => 240 + 1700 * Math.min(1, t / 0.09) * exp(t, 0.7), 0.12);
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= Math.min(1, t / 0.07) ** 2 * exp(Math.max(0, t - 0.5), 0.32) * lick[i] * Math.min(1, (len - t) / 0.3); }
  return b;
}
function foundry() {
  const len = 16.488, cross = 4, r = rng('foundry'), n = secs(len + cross), out = two(n), thin = gusts(n, r, 0.2, 0.25), at = t => Math.min(n - 1, Math.round(t * SR));
  for (let c = 0; c < 2; c++) {
    const wind = noise(n, r), hum = noise(n, r, 'brown'), air = noise(n, r);
    sweepFilter(wind, 'bp', t => 900 + 1000 * thin[at(t)] + 50 * Math.sin(TAU * 0.7 * t + c), 0.94);
    eq(hum, ['hp', 50, 0.6], ['lp', 190, 0.6]);
    eq(air, ['hp', 2600, 0.6], ['lp', 7000, 0.6]);
    for (let i = 0; i < n; i++) out[c][i] += wind[i] * thin[i] ** 2 * 1.5 + hum[i] * 0.3 + air[i] * thin[i] * 0.05;
  }
  const burners = [-0.7, 0.55, 0.1, -0.35];
  for (let t = 0.1, k = 0; t < len + cross - 2; t += 1.03125 * (k % 3 ? 2 : 1), k++) drop(out, burner(r), t, 1.5 + 0.5 * r(), burners[k % 4]);
  const yard = two(n);
  for (let t = 0.6; t < len + cross - 1.5; t += 1.03125 * (1 + Math.floor(r() * 3))) { const p = new Patch(1, r); clank(p, r, 0.0001, 1, 260 + 420 * r(), 0.09); drop(yard, p.out(0.2)[0], t, 0.16 + 0.12 * r(), r.bi() * 0.8); }
  const wet = reverb(yard, 'sky', 1); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += yard[c][i] * 0.6 + wet[c][i]; return settle(out, len, cross, ['hp', 55, 0.7], ['lp', 5600, 0.6]);
}
function orbit() {
  const len = 16, cross = 4, r = rng('orbit'), n = secs(len + cross), out = two(n);
  for (let c = 0; c < 2; c++) { const hull = noise(n, r, 'brown'), air = noise(n, r, 'pink'), slow = gusts(n, r, 0.1, 0.5); eq(hull, ['hp', 38, 0.6], ['lp', 150, 0.6]); eq(air, ['hp', 300, 0.6], ['lp', 1400, 0.6]); for (let i = 0; i < n; i++) { const t = i / SR; out[c][i] += hull[i] * slow[i] * 0.045 + air[i] * 0.012 * slow[i] + 0.008 * Math.sin(TAU * 60 * t) * (0.7 + 0.3 * Math.sin(TAU * t / 8 + c)) + 0.005 * Math.sin(TAU * (90 + 0.1 * c) * t) + 0.004 * Math.sin(TAU * (240 + 0.15 * c) * t) * (0.5 + 0.5 * Math.sin(TAU * t / 16)); } }
  const talk = two(n); for (const [t, seconds] of [[0.7, 1.3], [4.6, 0.8], [6.2, 1.7], [10.9, 1.2], [13.6, 1.5], [17.2, 0.9]]) { const b = noise(secs(seconds), r), gate = Array.from({ length: 40 }, () => (r() < 0.35 ? 0 : 0.4 + 0.6 * r())); eq(b, ['bp', 1250, 1.6], ['pk', 700, 1, 5]); for (let i = 0; i < b.length; i++) b[i] *= gate[Math.floor(i / SR * 17) % 40] * 0.3; drop(talk, b, t, 1, r.bi() * 0.6); for (const [at, f] of [[t - 0.16, 1250], [t + seconds + 0.06, 1180]]) { const tone = new Float32Array(secs(0.12)); for (let i = 0; i < tone.length; i++) tone[i] = Math.sin(TAU * f * i / SR) * Math.min(1, i / 200, (tone.length - i) / 200) * 0.1; drop(talk, tone, at, 1, 0); } }
  for (const [t, f] of [[2.6, 182], [5.7, 131], [9.2, 236], [12.6, 158], [15.6, 205], [18.8, 141]]) { const p = new Patch(1.6, r); clank(p, r, 0.0001, 1, f, 0.16); p.ring([[f * 0.5, 0.5, 0.4], [f * 1.31, 0.3, 0.3]], { gain: 0.5 }); drop(talk, p.out(0.3)[0], t, 0.16, r.bi() * 0.9); }
  for (let t = 0.2; t < len + cross - 0.2; t += -Math.log(1 - r()) / 3) { const b = noise(secs(0.012), r); for (let i = 0; i < b.length; i++) b[i] *= exp(i / SR, 0.0015) * 0.11 * r(); drop(talk, b, t, 1, r.bi() * 0.8); } eq(talk, ['hp', 190, 0.6], ['lp', 3600, 0.6]);
  const wet = reverb(talk, 'plate', 0.5); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] += talk[c][i] + wet[c][i]; return settle(out, len, cross, ['hp', 36, 0.7], ['lp', 4000, 0.6]);
}
function downpour() {
  const len = 9, cross = 1.5, r = rng('downpour'), n = secs(len + cross), out = two(n), gust = gusts(n, r, 0.35, 0.45), at = t => Math.min(n - 1, Math.round(t * SR));
  const shared = noise(n, r);
  for (let c = 0; c < 2; c++) {
    const sheet = noise(n, r).map((v, i) => 0.6 * v + 0.8 * shared[i]), drum = noise(n, r, 'pink');
    eq(sheet, ['hp', 2600, 0.6], ['lp', 8500, 0.6]);
    eq(drum, ['hp', 260, 0.6], ['lp', 1100, 0.6]);
    for (let i = 0; i < n; i++) out[c][i] += (sheet[i] * 0.035 + drum[i] * 0.04) * gust[i];
  }
  for (let t = 0.05; t < len + cross - 0.1; t += -Math.log(1 - r()) / (210 * gust[at(t)])) {
    const deck = r() < 0.3, f = deck ? 520 + 700 * r() : 1500 + 3600 * r() ** 1.3, tau = deck ? 0.009 : 0.0022 + 0.004 * r(), g = 0.05 + 0.4 * r() ** 4, b = new Float32Array(secs(tau * 7));
    let p = 0;
    for (let i = 0; i < b.length; i++) { const q = i / SR; p += f * (deck ? 1 : 1 + 22 * q) / SR; b[i] = (Math.sin(TAU * p) + 0.8 * (r() * 2 - 1) * exp(q, 0.0006)) * exp(q, tau) * g; }
    drop(out, b, t, 1, r.bi() * 0.95);
  }
  return settle(out, len, cross, ['hp', 200, 0.7], ['lp', 9000, 0.6]);
}
export default { downpour: { seconds: 9, rate: 16000, quality: 7, render: downpour }, maelstrom: { seconds: 16, rate: 16000, render: maelstrom }, swell: { seconds: 18, rate: 16000, quality: 5, render: swell }, foundry: { seconds: 16.488, rate: 16000, quality: 4, render: foundry }, orbit: { seconds: 16, rate: 16000, render: orbit }, reef: { seconds: 23, rate: 16000, render: reef }, harbour: { seconds: 24, rate: 16000, render: harbour }, furnace: { seconds: 11, rate: 16000, render: furnace }, engine: { seconds: 6, rate: 16000, render: engine } };
