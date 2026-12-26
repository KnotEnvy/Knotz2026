import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { gull } from './armour.mjs';
import { smack, splash } from './impacts.mjs';
import { anvil, clank, ease, glide, grain, swell } from './bosses.mjs';
import { N, groan } from './player.mjs';

const j = (r, k) => 1 + r.bi() * k;

function tide(r) {
  const p = new Patch(1.7, r), drag = grain(r, 38, 0.25);
  p.tone(fall(118, 52, 0.08), pop(0.2, 0.01), { gain: 0.8, wave: 1.6 });
  p.hiss(hump(0.16, 0.26), null, { gain: 1.3, colour: 'pink', sweep: ['lp', t => 420 + 4200 * Math.min(1, t / 0.16) * exp(t, 0.3), 0.15] });
  splash(p, r, 1.1, 0.08);
  p.hiss(t => ease(t / 0.3) * exp(Math.max(0, t - 0.3), 0.32) * drag(t), null, { gain: 0.8, at: 0.4, sweep: ['bp', glide(3600, 1100, 1.1), 0.4] });
  p.clicks(150, t => ease(t / 0.25) * exp(Math.max(0, t - 0.25), 0.24), { gain: 0.16, at: 0.45, lo: 1400, hi: 4800, tau: 0.002 });
  return p.drive(1.3).room('field', 0.2).eq(['hp', 60, 0.7], ['pk', 1500, 0.6, 3], ['lp', 9000, 0.6]).out(0.45);
}
function harbour(r) {
  const p = new Patch(1.8, r), roll = grain(r, 11, 0.3);
  smack(p, r, 0.02, 80, 1900, 1.4);
  p.tone(fall(160, 44, 0.035), pop(0.2), { gain: 1.3, wave: 2.2 });
  p.ring([[131, 0.5, 0.1], [207, 0.4, 0.09], [318, 0.3, 0.07], [497, 0.2, 0.05], [840, 0.14, 0.03]].map(([f, g, tau]) => [f * j(r, 0.02), g, tau, r() * TAU]), { gain: 1 });
  p.hiss(pop(0.07, 0.003), [['hp', 200, 0.6], ['lp', 3200, 0.6]], { gain: 1.1, at: 0.2, colour: 'pink', len: 0.5 });
  p.hiss(t => ease(t / 0.06) * exp(t, 0.42) * roll(t), [['hp', 44, 0.6], ['pk', 260, 0.7, 5], ['lp', 900, 0.6]], { gain: 2.1, at: 0.2, colour: 'brown' });
  return p.drive(1.7).room('field', 0.26).eq(['hp', 42, 0.7], ['pk', 900, 0.6, 5], ['lp', 6000, 0.6]).out(0.6);
}
function basalt(r) {
  const p = new Patch(1.5, r), grit = grain(r, 52, 0.1);
  for (const [at, gain, k] of [[0.0001, 0.7, 1.32], [0.13, 0.8, 1.12], [0.29, 1.2, 0.84]]) {
    smack(p, r, 0.006, 240, 4200, gain, at);
    p.ring([[212, 0.6, 0.05], [349, 0.5, 0.042], [586, 0.36, 0.03], [941, 0.2, 0.018]].map(([f, g, tau]) => [f * k * j(r, 0.02), g, tau, r() * TAU]), { gain: 1.3 * gain, at, len: 0.5 });
    p.tone(fall(150 * k, 56, 0.03), pop(0.1), { gain, at, len: 0.6, wave: 1.8 });
  }
  p.hiss(t => ease(t / 0.05) * exp(Math.max(0, t - 0.2), 0.2) * grit(t), [['hp', 160, 0.6], ['pk', 620, 0.8, 5], ['lp', 2600, 0.6]], { gain: 1.2, at: 0.31, colour: 'pink' });
  for (let i = 0; i < 7; i++) p.ring([[1300 + 1900 * r(), 0.4, 0.016], [640 + 500 * r(), 0.4, 0.024]], { gain: 0.35, at: 0.42 + 0.5 * r(), len: 0.2 });
  return p.drive(1.6).room('hall', 0.3).eq(['hp', 50, 0.7], ['pk', 1300, 0.6, 4], ['lp', 6500, 0.6]).out(0.45);
}
function plate(r) {
  const p = new Patch(1.7, r);
  for (let i = 0; i < 5; i++) clank(p, r, 0.0001 + i * 0.062, 0.45 + 0.07 * i, 690 * j(r, 0.05), 0.03);
  anvil(p, r, 0.35, 1.1, 104, 0.3);
  p.metal(34, 160, 1900, 0.2, { gain: 1, at: 0.35 });
  p.tone(fall(150, 46, 0.035), pop(0.18), { gain: 1.2, at: 0.35, len: 0.9, wave: 2 });
  groan(p, r, { at: 0.5, len: 0.9, from: 250, to: 150, gain: 0.6 });
  return p.drive(1.7).room('hall', 0.24).eq(['hp', 44, 0.7], ['pk', 1300, 0.6, 3], ['lp', 6000, 0.6]).out(0.6);
}
function iron(r) {
  const p = new Patch(1.7, r), lick = grain(r, 34, 0.3), len = 0.75;
  p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - len), 0.2) * lick(t), null, { gain: 1.8, colour: 'pink', sweep: ['lp', t => 380 + 1500 * ease(t / 0.4), 0.15] });
  for (const [m, g] of [[1, 0.6], [1.5, 0.3], [2.02, 0.24]]) p.tone(t => m * (62 + 14 * ease(t / 0.7)), t => ease(t / 0.1) * exp(Math.max(0, t - len), 0.22), { gain: g, wave: 3 });
  p.hiss(t => ease(t / 0.04) * exp(t, 0.26), null, { gain: 1.9, at: len, sweep: ['bp', glide(5200, 1700, 0.7), 0.4] });
  p.clicks(60, t => exp(t, 0.35), { gain: 0.3, at: len, lo: 1300, hi: 4600, tau: 0.004 });
  clank(p, r, len, 0.8, 236, 0.08);
  return p.drive(1.7).room('hall', 0.2).eq(['hp', 48, 0.7], ['pk', 1500, 0.6, 4], ['lp', 7500, 0.6]).out(0.5);
}
function meridian(r) {
  const p = new Patch(2, r);
  p.hiss(pop(0.03), [['hp', 300, 0.6], ['lp', 4200, 0.6]], { gain: 0.5, len: 0.3, colour: 'pink' });
  for (const [n, g, at] of [['D3', 0.6, 0.0001], ['A3', 0.42, 0.0001], ['D4', 0.4, 0.05], ['A4', 0.36, 0.1], ['E5', 0.26, 0.17], ['A5', 0.16, 0.24]]) for (const k of [0.9985, 1.0018])
    p.fm(N(n) * k, 2.001, t => 1.7 * exp(t, 0.22) + 0.15, t => (1 - exp(t, 0.006)) * exp(t, 0.55), { gain: g * 0.6, at });
  for (let i = 0; i < 9; i++) p.ring([[2349 * [1, 1.5, 2][i % 3] * j(r, 0.004), 0.4, 0.09]], { gain: 0.13, at: 0.24 + 0.05 * i, len: 0.6 });
  return p.room('plate', 0.34).eq(['hp', 110, 0.7], ['lp', 8000, 0.6]).out(0.7);
}
const BUOY = [[0.5, 0.3, 1.1], [1, 0.5, 0.8], [1.183, 0.42, 0.6], [1.506, 0.3, 0.42], [2, 0.34, 0.36], [2.66, 0.22, 0.2], [3.76, 0.14, 0.1]];
function gulls(r) {
  const p = new Patch(3, r);
  for (const [take, at, gain] of [[1, 0.02, 0.9], [2, 0.62, 0.5], [0, 1.02, 0.8], [3, 1.78, 0.36]]) p.add(gull(r, take)[0], gain, at);
  for (const [at, gain] of [[1.36, 0.34], [1.93, 0.16], [2.2, 0.24]]) p.ring(BUOY.map(([m, g, tau]) => [392 * m, g, tau * 0.7, r() * TAU]), { gain, at });
  for (let i = 0; i < 26; i++) {
    const f = 330 + 700 * r();
    p.tone(t => f * (1 + 5 * t), pop(0.02, 0.004), { gain: 0.16, at: 0.1 + 2.6 * r(), len: 0.1 });
  }
  return p.room('field', 0.14).eq(['hp', 180, 0.7], ['lp', 9000, 0.6]).out(0.5);
}
function rigging(r) {
  const p = new Patch(3.1, r), breath = grain(r, 13, 0.5), blow = t => ease(t / 0.16) * (1 - ease((t - 1.55) / 0.3));
  for (const [m, g] of [[1, 0.5], [1.498, 0.4], [2.01, 0.3], [3.02, 0.24], [4.03, 0.14]]) p.tone(t => 104 * m * (1 - 0.05 * exp(t, 0.09) - 0.04 * ease((t - 1.5) / 0.3)), t => blow(t) * breath(t), { gain: g, at: 0.25, wave: 3 });
  p.hiss(blow, [['bp', 620, 0.7]], { gain: 0.5, at: 0.25, colour: 'pink' });
  for (const [from, count, base, step] of [[0.02, 5, 2150, 0.1], [0.78, 4, 2620, 0.14], [1.35, 7, 1870, 0.085], [2.2, 4, 2400, 0.16]])
    for (let i = 0, at = from; i < count; i++, at += step * j(r, 0.45)) {
      const k = base * j(r, 0.02), gain = 0.9 * j(r, 0.4);
      smack(p, r, 0.0012, 1600, 9500, gain, at);
      p.ring([[k, 0.4, 0.035], [k * 1.47, 0.36, 0.025], [k * 2.32, 0.24, 0.014]], { gain, at, len: 0.25 });
    }
  groan(p, r, { at: 1.7, len: 1, from: 620, to: 470, gain: 0.7 });
  return p.drive(1.3).room('field', 0.3).eq(['hp', 90, 0.7], ['lp', 9500, 0.6]).out(0.6);
}
function cavern(r) {
  const p = new Patch(3.1, r), gale = t => 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t / 2.9)) ** 1.5;
  for (const [f, g, sway] of [[196, 0.9, 0.8], [311, 0.7, 1.1], [523, 0.34, 1.6]]) p.hiss(gale, null, { gain: g, sweep: ['bp', t => f * (1 + 0.1 * Math.sin(TAU * 0.31 * sway * t + sway)), 0.955] });
  for (const [at, gain, f] of [[0.16, 0.9, 980], [0.71, 0.5, 1320], [1.07, 0.8, 860], [1.95, 1, 1120], [2.13, 0.4, 1530]]) {
    p.tone(t => f * (1 + 11 * t), pop(0.02, 0.0025), { gain: 1.1 * gain, at, len: 0.12 });
    p.hiss(pop(0.003, 0.0002), [['hp', 2200, 0.6]], { gain: 0.5 * gain, at, len: 0.04 });
  }
  for (let i = 0; i < 6; i++) p.ring([[1100 + 900 * r(), 0.4, 0.012], [640 + 300 * r(), 0.4, 0.018]], { gain: 0.35 * (1 - i / 8), at: 1.4 + 0.085 * i * j(r, 0.4), len: 0.14 });
  return p.room('hall', 1.1).eq(['hp', 120, 0.7], ['lp', 8500, 0.6]).out(0.7);
}
function deckRain(r) {
  const p = new Patch(3.1, r), gust = t => 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, (t + 0.35) / 2.4)) ** 2, drum = grain(r, 43, 0.4);
  p.hiss(t => gust(t) * drum(t), [['hp', 1500, 0.6], ['pk', 3400, 0.7, 3], ['lp', 9500, 0.6]], { gain: 0.55 });
  for (let t = 0.01; t < 2.9; t += -Math.log(1 - r()) / (46 * gust(t))) {
    const f = 620 * 7 ** r(), gain = 0.24 + 0.5 * r() ** 2;
    p.ring([[f, 0.5, 0.011], [f * 1.73, 0.4, 0.007], [f * 2.9, 0.24, 0.004]], { gain, at: t, len: 0.08 });
    p.hiss(pop(0.0008, 0.0001), [['hp', 2000, 0.6]], { gain: gain * 0.8, at: t, len: 0.015 });
  }
  for (const [at, gain] of [[0.92, 0.7], [2.02, 0.5]]) {
    p.hiss(hump(0.09, 0.22), [['hp', 300, 0.6], ['lp', 5200, 0.6]], { gain: 1.1 * gain, at });
    p.ring([[92, 0.6, 0.16], [151, 0.5, 0.12], [243, 0.4, 0.08], [388, 0.3, 0.05]], { gain, at: at + 0.05, len: 0.8 });
  }
  return p.drive(1.2).room('hall', 0.1).eq(['hp', 80, 0.7], ['lp', 10000, 0.6]).out(0.6);
}
function smithy(r) {
  const p = new Patch(3.1, r), rasp = grain(r, 29, 0.35);
  for (const [at, len, from, to, gain] of [[0.0001, 0.75, 320, 1500, 1.2], [0.8, 0.55, 900, 260, 0.8], [1.95, 0.8, 320, 1500, 1]])
    p.hiss(t => Math.sin(Math.PI * Math.min(1, t / len)) ** 1.2 * rasp(t), null, { gain, at, len: len + 0.02, colour: 'pink', sweep: ['bp', glide(from, to, len), 0.3] });
  for (const [at, gain, k] of [[0.98, 0.8, 1], [1.16, 0.35, 1.02], [1.44, 1, 0.99], [1.62, 0.4, 1.01], [1.9, 0.9, 1], [2.5, 0.3, 0.75]]) {
    smack(p, r, 0.0018, 900, 9500, gain, at);
    p.ring([[1, 0.5, 0.09], [1.62, 0.5, 0.07], [2.71, 0.4, 0.045], [4.3, 0.3, 0.028], [6.7, 0.2, 0.016]].map(([m, g, tau]) => [505 * k * m * j(r, 0.01), g, tau, r() * TAU]), { gain: 1.1 * gain, at, len: 0.6 });
    p.tone(fall(180, 82, 0.02), pop(0.05), { gain: 0.9 * gain, at, len: 0.3 });
  }
  p.clicks(26, t => 0.3 + 0.7 * ease(t / 0.6), { gain: 0.3, lo: 1500, hi: 6500, tau: 0.002 });
  return p.drive(1.3).room('hall', 0.14).eq(['hp', 85, 0.7], ['lp', 9500, 0.6]).out(0.6);
}
function thinAir(r) {
  const p = new Patch(3.1, r), waver = grain(r, 3, 0.3), fizz = grain(r, 37, 0);
  p.hiss(t => ease(t / 0.8) * (1 - ease((t - 2.3) / 0.7)) * waver(t), [['hp', 5200, 0.7], ['lp', 10500, 0.6]], { gain: 0.32 });
  for (const [at, f, gain] of [[0.12, 3150, 0.8], [0.34, 2420, 0.5], [0.95, 3600, 0.7], [1.72, 2050, 0.8], [1.83, 2890, 0.4], [2.44, 3300, 0.45]]) {
    p.hiss(pop(0.0008, 0.0001), [['hp', 1800, 0.6]], { gain, at, len: 0.02 });
    p.ring([[f, 0.4, 0.02], [f * 0.41, 0.45, 0.03], [f * 1.63, 0.24, 0.01]], { gain, at, len: 0.2 });
  }
  p.hiss(t => ease(t / 0.02) * (1 - ease((t - 0.5) / 0.03)) * fizz(t), [['bp', 1700, 1.2]], { gain: 0.22, at: 1.1, len: 0.6 });
  for (const [f, g] of [[1318.5, 0.035], [1320.1, 0.035], [2640, 0.01]]) p.tone(f, t => ease(t / 1.4) * (1 - ease((t - 1.7) / 1.2)), { gain: g, at: 0.1, len: 2.95 });
  return p.room('plate', 0.3).eq(['hp', 300, 0.7], ['lp', 11000, 0.6]).out(0.7);
}
function wipe(r) {
  const p = new Patch(0.95, r), len = 0.46;
  p.hiss(t => swell(len, 0.6, 0.12)(t), null, { gain: 0.9, sweep: ['bp', glide(7600, 900, len), 0.62] });
  for (let i = 0; i < 24; i++) {
    const u = (i + r()) / 24, f = 5200 * (900 / 5200) ** u;
    p.ring([[f, 0.5, 0.05], [f * 2.76, 0.16, 0.02]], { gain: 0.3, at: 0.0001 + u * len, len: 0.4 });
  }
  smack(p, r, 0.004, 500, 6000, 0.8, len);
  p.ring([[587, 0.5, 0.14], [1621, 0.3, 0.09], [3170, 0.16, 0.05]], { gain: 0.8, at: len });
  return p.drive(1.3).room('plate', 0.26).eq(['hp', 190, 0.7], ['lp', 9000, 0.6]).out(0.25);
}
function quench(r) {
  const p = new Patch(1.8, r), spit = grain(r, 27, 0.35);
  p.hiss(t => ease(t / 0.12) * exp(Math.max(0, t - 0.2), 0.42) * spit(t), null, { gain: 1.2, sweep: ['bp', glide(4600 * j(r, 0.1), 1500, 1.5), 0.3] });
  p.hiss(t => ease(t / 0.2) * exp(Math.max(0, t - 0.3), 0.4), [['hp', 90, 0.6], ['lp', 620, 0.6]], { gain: 0.8, colour: 'pink' });
  for (let i = 0; i < 16; i++) {
    const f = 240 + 460 * r();
    p.tone(t => f * (1 + 7 * t), pop(0.024, 0.004), { gain: 0.2, at: 0.25 + 1.1 * r(), len: 0.12 });
  }
  return p.drive(1.2).room('field', 0.16).eq(['hp', 90, 0.7], ['lp', 7500, 0.6]).out(0.5);
}
function shadow(r) {
  const p = new Patch(3.5, r), over = t => 0.12 + 0.88 * hump(0.75, 0.55)(t) + 0.95 * ease((t - 2.1) / 0.75), shut = t => 1 - ease((t - 2.95) / 0.5), turn = [0, 0, 0];
  for (const [i, f] of [38.5, 41.2, 44].entries()) {
    const pace = t => f * (1.09 - 0.15 * ease((t - 0.45) / 0.7) - 0.1 * ease((t - 1.4) / 0.5) + 0.34 * ease((t - 2.05) / 0.8));
    p.tone(pace, t => over(t) * shut(t), { gain: 0.55, wave: 2.6 });
    p.hiss(t => { turn[i] += pace(t) * 0.5 / 48000; return over(t) * shut(t) * exp((turn[i] % 1) / pace(t), 0.014); }, [['hp', 60, 0.6], ['pk', 190, 0.8, 5], ['lp', 620, 0.6]], { gain: 1.1, colour: 'pink' });
  }
  p.hiss(t => over(t) * shut(t), null, { gain: 0.7, colour: 'pink', sweep: ['lp', t => 160 + 620 * over(t), 0.1] });
  for (const [at, len, from, to, k] of [[1.5, 0.5, 17, 34, 1], [2.3, 0.42, 26, 52, 0.84]])
    for (let t = 0; t < len; t += j(r, 0.2) / (from * (to / from) ** (t / len))) p.ring([[196 * k, 0.5, 0.03], [334 * k, 0.5, 0.022], [561 * k, 0.36, 0.014]], { gain: 0.4 * Math.sin(Math.PI * Math.min(1, t / len + 0.05)), at: at + t, len: 0.15 });
  p.tone(fall(92, 38, 0.09), pop(0.24, 0.006), { gain: 1.1, at: 2.9, len: 0.6, wave: 1.6 });
  return p.drive(1.3).room('field', 0.14).eq(['hp', 30, 0.7], ['pk', 270, 0.6, 6], ['lp', 2400, 0.6]).out(0.35);
}
function stoop(r) {
  const p = new Patch(3.2, r), near = t => 0.1 + 0.9 * ease(t / 2.15) ** 1.7, past = t => 1 - ease((t - 2.25) / 0.85), slow = grain(r, 3.2, 0.6), sheet = grain(r, 9, 0.3);
  p.hiss(t => near(t) * past(t) * slow(t), null, { gain: 2.4, colour: 'brown', sweep: ['lp', t => 90 + 330 * near(t), 0.12] });
  p.hiss(t => near(t) ** 2 * past(t) * slow(t + 4), null, { gain: 0.7, colour: 'pink', sweep: ['bp', glide(260, 760, 2.2, 1.5), 0.3] });
  for (const [f, g] of [[46.2, 0.7], [69.8, 0.4], [117, 0.22], [186, 0.12]]) p.tone(t => f * (1 - 0.06 * ease((t - 2) / 0.8)), t => near(t) * past(t) * (0.75 + 0.25 * sheet(t)), { gain: 0.6 * g });
  p.tone(fall(74, 34, 0.14), pop(0.34, 0.02), { gain: 0.8, at: 2.17, len: 1, wave: 1.3 });
  return p.drive(1.2).room('sky', 0.16).eq(['hp', 28, 0.7], ['pk', 320, 0.6, 4], ['lp', 1700, 0.6]).out(0.4);
}
function lintel(r) {
  const p = new Patch(5, r), rest = 3.8, sink = t => 0.16 + 0.84 * ease(t / 1.05), held = t => sink(t) * (1 - 0.45 * ease((t - 1.3) / 1.2)) * (1 - ease((t - rest) / 0.7)), slip = grain(r, 7, 0.5);
  for (const [f, g] of [[73.4, 0.6], [74.2, 0.5], [110.1, 0.3], [146.8, 0.22]]) p.tone(t => f * (1 - 0.5 * ease(t / rest)), held, { gain: g, wave: 1.3 });
  p.hiss(t => held(t) * slip(t), null, { gain: 1.6, colour: 'brown', sweep: ['lp', glide(420, 120, rest), 0.12] });
  for (const [f, g] of [[303, 0.2], [594, 0.13], [981, 0.07]]) p.tone(t => f * (1 - 0.05 * t / rest) * (1 + 0.002 * Math.sin(TAU * 4 * t)), t => held(t) * (0.5 + 0.5 * slip(t + f)), { gain: g });
  p.tone(fall(88, 29, 0.12), pop(0.42, 0.005), { gain: 1.7, at: rest, len: 1.1, wave: 1.5 });
  p.hiss(pop(0.09, 0.003), [['hp', 50, 0.6], ['lp', 420, 0.6]], { gain: 1.3, at: rest, len: 0.5, colour: 'pink' });
  p.ring([[422, 0.4, 0.3], [711, 0.3, 0.2], [1165, 0.18, 0.12]], { gain: 0.3, at: rest + 0.01, len: 1 });
  return p.drive(1.25).room('hall', 0.2).eq(['hp', 26, 0.7], ['lp', 2600, 0.6]).out(0.5);
}
const c = (n, make, bank = 'place') => ({ n, make, bank });
export default {
  'card.1': c(1, gulls), 'card.2': c(1, rigging), 'card.3': c(1, cavern), 'card.4': c(1, deckRain), 'card.5': c(1, smithy), 'card.6': c(1, thinAir),
  'place.1': c(1, tide), 'place.2': c(1, harbour), 'place.3': c(1, basalt), 'place.4': c(1, plate), 'place.5': c(1, iron), 'place.6': c(1, meridian),
  'vesper.arrive': c(1, shadow), 'halcyon.arrive': c(1, stoop), 'sovereign.arrive': c(1, lintel),
  'mirror.wipe': c(1, wipe, 'sovereign'), 'hull.quench': c(1, quench, 'combat'),
};
