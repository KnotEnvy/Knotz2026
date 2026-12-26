import { art } from './core/atlas.js';
import { NIGHT, piece } from './kit.js';

const LAYERS = ['sky', 'storm', 'rain', 'fleet', 'sea', 'glow', 'scud'];
const SCENE = Object.fromEntries(LAYERS.map(name => [name, art('title/scene#' + name)]));
const FLIGHT = ['slot_wraith', 'slot_manta', 'hero_kestrel'].map(name => ({ name, layers: ['trail', 'hull', 'glow'].map(layer => art('title/' + name + '#' + layer)) }));
const BOB = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1];

const lean = w => Math.min(1, Math.max(0, (w - 270) / 530));

function flight(w, h) {
  if (w >= 700) return { hero_kestrel: [Math.round(.4 * w) + 12, 330], slot_manta: [Math.round(.62 * w) + 16, 262], slot_wraith: [Math.round(.8 * w) + 10, 222] };
  const x = (w >> 1) - 15, y = Math.min(h, 520) - 174;
  return { hero_kestrel: [x, y], slot_manta: [x + 63, y - 62], slot_wraith: [x + 106, y - 102] };
}

function spread(layer, sprite, index, ox, w, h) {
  const across = sprite.w - ox;
  piece(layer, sprite, index, ox, 0, Math.min(w, across), Math.min(h, sprite.h), 0, 0);
  if (w > across) {
    const f = sprite.frames[index], start = sprite.w - (w - across), x0 = Math.max(start, f.ox), wide = f.ox + f.w - x0;
    if (wide > 0) layer.put(across + sprite.w - (f.ox + f.w), f.oy, wide, f.h, f.page, f.u + x0 - f.ox, f.v, 1, 255, 0xffffffff, 0);
  }
}

export function backdrop(layer, w, h, { time = 0, still = false, strike = false, away = true, lone } = {}) {
  layer.rect(0, 0, w, h, NIGHT);
  const k = lean(w), ox = Math.max(0, w > 840 ? 880 - w : Math.round(330 - k * 290)), clock = still ? 0 : time;
  const swell = SCENE.sea.tag('sea'), flash = SCENE.glow.tag('strike'), cycle = clock % (strike ? 8.2 : 9.5);
  const lit = strike && still ? flash[0] : cycle > 7 && cycle < 7.09 ? flash[0] : cycle > 7.16 && cycle < 7.34 ? flash[1] : -1;
  const wave = swell[0] + Math.floor(clock / .22) % (swell[1] - swell[0] + 1);
  for (const name of LAYERS) {
    const sprite = SCENE[name], frame = lit >= 0 && !still ? lit : name === 'sea' || name === 'glow' ? wave : 0;
    if (strike && still && name === 'glow') { spread(layer, sprite, flash[0], ox, w, h); continue; }
    if (name === 'scud') spread(layer, sprite, 0, Math.min(880 - Math.min(w, 880), ox + Math.round(k * 24)), w, h);
    else spread(layer, sprite, Math.min(frame, sprite.length - 1), ox, w, h);
  }
  for (let y = 600; y < h; y += 40) piece(layer, SCENE.sea, wave, ox, 560, Math.min(w, 880), Math.min(40, h - y), 0, y);
  if (!away) return;
  const places = lone || flight(w, h);
  FLIGHT.forEach(({ name, layers }, k) => {
    if (!places[name]) return;
    const [x, y] = places[name], lift = still ? 0 : BOB[Math.floor(clock / .3 + k * 3) % BOB.length], burn = still ? 0 : Math.floor(clock / .07 + k) % 3;
    for (const sprite of layers) layer.sprite(sprite, Math.min(burn, sprite.length - 1), x, y + lift);
  });
}
