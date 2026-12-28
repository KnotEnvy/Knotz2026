import { Patch, TAU, exp, fall, hump, pop } from './kit.mjs';
import { clank, ease, glide, grain } from './bosses.mjs';
import { smack } from './impacts.mjs';

const RUN = 1.3;

function idling(r) {
  const p = new Patch(1.25, r), env = t => ease(t / 0.14) * (1 - ease((t - 0.95) / 0.28)), spool = t => 1 + 0.22 * ease(t / 0.95), rough = grain(r, 23, 0.6);
  p.hiss(t => env(t) * rough(t), null, { gain: 1.3, colour: 'pink', sweep: ['bp', t => 330 * spool(t), 0.35] }); for (const [f, g] of [[74, 0.6], [148, 0.34], [1180, 0.09], [1774, 0.05]]) p.tone(t => f * spool(t) * (1 + 0.004 * Math.sin(TAU * 9 * t)), t => env(t) * rough(t + 1), { gain: g, wave: f < 200 ? 2.4 : 0 });
  clank(p, r, 0.3, 0.3, 610, 0.03); clank(p, r, 0.42, 0.22, 830, 0.02); return p.drive(1.3).room('field', 0.16).eq(['hp', 60, 0.7], ['lp', 5200, 0.6]).out(0.15);
}
function rolling(r) {
  const p = new Patch(1.65, r, 2), push = t => ease(t / 0.05) * (0.5 + 0.5 * ease(t / RUN)) * (1 - ease((t - RUN - 0.05) / 0.2)), burn = grain(r, 36, 0.5), rise = t => 1 + 0.9 * ease(t / RUN) ** 1.5;
  for (const pan of [-0.5, 0.5]) { smack(p, r, 0.0035, 900, 8000, 0.9, 0.001); p.hiss(t => exp(t, 0.05), null, { gain: 0.7, len: 0.3, pan, sweep: ['bp', glide(3400, 900, 0.12), 0.6] }); p.hiss(t => push(t) * burn(t + pan + 1), null, { gain: 1.6, colour: 'pink', pan, sweep: ['bp', t => 260 * rise(t) ** 1.7, 0.2] }); }
  p.tone(fall(150, 48, 0.06), t => ease(t / 0.004) * exp(t, 0.2), { gain: 1.2, at: 0.03, wave: 1.8 }); p.hiss(t => push(t) * burn(t), null, { gain: 1.4, colour: 'brown', wide: true, sweep: ['lp', t => 170 * rise(t) ** 2, 0.3] });
  for (const [f, g] of [[55, 0.6], [82.4, 0.4], [164.8, 0.2]]) p.tone(t => f * rise(t), t => push(t) * burn(t + f), { gain: g, wave: 3 });
  for (let at = 0.16, gap = 0.17; at < RUN; at += gap, gap = Math.max(0.035, gap * 0.83)) { p.tone(fall(210, 104, 0.01), pop(0.022, 0.001), { gain: 0.42, at, len: 0.1, pan: r.bi() * 0.3 }); p.hiss(pop(0.012, 0.001), [['bp', 900, 0.6]], { gain: 0.4, at, len: 0.08 }); }
  return p.drive(1.7).room('field', 0.14).eq(['hp', 36, 0.7], ['pk', 3000, 0.8, -2], ['lp', 7000, 0.6]).out(0.2);
}
function lifting(r) {
  const p = new Patch(2.1, r, 2), gust = t => ease(t / 0.09) * (0.75 * exp(Math.max(0, t - 0.1), 0.2) + 0.25 * exp(Math.max(0, t - 0.1), 0.62)), air = grain(r, 14, 0.6);
  p.tone(fall(132, 42, 0.07), t => ease(t / 0.004) * exp(t, 0.22), { gain: 1.2, wave: 1.7 }); clank(p, r, 0.0001, 0.5, 300, 0.06);
  for (const side of [-1, 1]) p.hiss(t => gust(t) * air(t + 1 + side * 0.4), null, { gain: 1.8, colour: 'pink', pan: side * 0.7, sweep: ['bp', t => 420 + 2100 * hump(0.12, 0.3)(t) + 240 * t, 0.25] });
  p.hiss(t => gust(t), null, { gain: 1, colour: 'brown', wide: true, sweep: ['lp', t => 160 + 620 * exp(t, 0.24), 0.2] }); for (const [f, g] of [[110, 0.4], [165, 0.24]]) p.tone(t => f * (1.35 - 0.35 * ease(t / 0.5)), gust, { gain: g, wave: 2.4 });
  clank(p, r, 0.46, 0.34, 520, 0.03); clank(p, r, 0.57, 0.42, 390, 0.045); p.tone(fall(160, 82, 0.02), pop(0.045), { gain: 0.4, at: 0.57, len: 0.2 }); return p.drive(1.5).room('sky', 0.12).eq(['hp', 34, 0.7], ['lp', 6800, 0.6]).out(0.7);
}

const c = (make, bank) => ({ n: 1, make, bank });
export default { 'deck.ready': c(idling, 'deck'), 'deck.run': c(rolling, 'deck-wide'), 'deck.away': c(lifting, 'deck-wide') };
