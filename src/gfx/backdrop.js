import { art, arts } from './core/atlas.js';
import { clamp } from './core/math.js';
import { NIGHT } from './kit.js';
import { deepen, drift, hover, look, mount, SHALLOW, show } from './picture.js';

const LAYERS = ['sky', 'storm', 'rain', 'fleet', 'sea', 'glow', 'scud'];
const SCENE = arts('title/scene#', LAYERS);
const FLIGHT = ['slot_wraith', 'slot_manta', 'hero_kestrel'].map(name => ({
  name,
  layers: ['trail', 'hull', 'glow'].map(layer => art('title/' + name + '#' + layer)),
}));
const CLEAR = 44, WIND = 2, LOW = 432, DROP = [12, 28];

export const margin = w => look(SCENE.sky, w).x;

function flight(w, h) {
  if (h < SHALLOW)
    return {
      hero_kestrel: [Math.round(0.56 * w), h - 58],
      slot_manta: [Math.round(0.76 * w), h - 116],
      slot_wraith: [Math.round(0.92 * w), h - 158],
    };
  if (w >= 700)
    return {
      hero_kestrel: [Math.round(0.4 * w) + 12, 330],
      slot_manta: [Math.round(0.62 * w) + 16, 262],
      slot_wraith: [Math.round(0.8 * w) + 10, 222],
    };
  const x = (w >> 1) - 15, y = Math.min(h, 520) - 174;
  return { hero_kestrel: [x, y], slot_manta: [x + 63, y - 62], slot_wraith: [x + 106, y - 102] };
}

export function backdrop(layer, w, h, { time = 0, still = false, strike = false, away = true, lone } = {}) {
  layer.rect(0, 0, w, h, NIGHT);
  const view = look(SCENE.sky, w, h), clock = still ? 0 : time;
  if (w >= 700) view.ox = Math.max(0, view.ox - CLEAR);
  const dy = w < 700 && !view.lift ? clamp(Math.round((h - LOW) / 4), ...DROP) : 0;
  const swell = SCENE.sea.tag('sea'), flash = SCENE.glow.tag('strike'), cycle = clock % (strike ? 8.2 : 9.5);
  const lit = strike && still ? flash[0] : cycle > 7 && cycle < 7.09 ? flash[0] : cycle > 7.16 && cycle < 7.34 ? flash[1] : -1;
  const wave = swell[0] + (Math.floor(clock / 0.22) % (swell[1] - swell[0] + 1));
  for (const name of LAYERS) {
    const sprite = SCENE[name],
      frame = lit >= 0 && (!still || name === 'glow') ? lit : name === 'sea' || name === 'glow' ? wave : 0;
    if (name === 'scud') drift(layer, sprite, 0, view, Math.floor(clock * WIND), { dy });
    else show(layer, sprite, Math.min(frame, sprite.length - 1), view, { dy });
  }
  for (let y = 0; y < dy; y++) show(layer, SCENE.storm, 0, view, { bottom: 1, dy: y });
  deepen(layer, SCENE.sea, wave, view, h, { dy });
  if (away)
    FLIGHT.forEach(({ name, layers }, k) => {
      const place = (lone || flight(view.width, h))[name];
      if (!place) return;
      const { lift, burn } = hover(clock, still, k);
      for (const sprite of layers) layer.sprite(sprite, Math.min(burn, sprite.length - 1), view.x + place[0], place[1] + lift);
    });
  mount(layer, view, w, h);
}
