import { art, layout } from '../core/atlas.js';
import { LIT, color, rgba } from '../core/batch.js';
import { between } from '../core/math.js';
import { sector } from '../registry.js';
import { Clouds, hash, rising } from '../sky/clouds.js';
import { folk } from './folk.js';
import { along } from './stage.js';

const STAGE = layout('world/sector5');
const TILES = [art('world/cloudscape'), art('world/cloud_bank'), art('world/far_sea')];
const SHIP = art('world/far_ship');
const SLAG = art('world/slag');
const FLARE = art('world/gas_flare');
const STEAM = art('world/steam'), THUNDER = art('world/thunder'), WISP = art('world/wisp');
const RAIN = [color('#4a5f86'), color('#7f93b4')];
const FURNACE = '#e0642c', LANTERN = '#c8803c';
const PART = '#ff0000';
const RIFT = [
  [0, 0, 70, 0], [-30, 62, 56, 0], [26, -66, 54, 0], [-54, 122, 44, 0], [46, -120, 40, 0], [40, 26, 46, 0], [-46, -22, 44, 0],
  [64, 92, 30, 0.3], [72, -40, 26, 0.35], [-78, 60, 24, 0.45], [10, 168, 30, 0.5], [-70, -78, 26, 0.55], [-20, -150, 24, 0.6], [88, 20, 16, 0.6], [-96, 10, 16, 0.7],
];
const SCRAPS = [[-52, 60, 4, 0.2, 5], [38, 250, 5, 0.4, -4], [-16, 420, 4, 0.65, 3]];
const FLEET = [[70, 60], [112, 118], [58, 170], [206, 300], [176, 356], [90, 470], [132, 540], [214, 610]];
const HOURS = [
  { at: 0, light: [1, 0.96, 0.98] },
  { at: 2500, light: [1, 0.95, 0.98] },
  { at: 3900, light: [0.98, 0.94, 0.98] },
  { at: 4500, light: [1, 0.95, 0.94] },
  { at: 5500, light: [0.92, 0.92, 1] },
];
const ambient = [1, 1, 1];

function hour(scroll) {
  const { a, b, k } = between(HOURS, scroll);
  for (let i = 0; i < 3; i++) ambient[i] = a.light[i] + (b.light[i] - a.light[i]) * k;
}

const DEPTH = {
  foundry: e => rising(e.age, 3.2, 0.8, 0.13) + Math.sin(e.age * 0.7) * 0.04,
  boxBomber: e => (e.climb ? rising(e.age, 1.5, 0.7, 0) : 0),
  HALCYON: e => rising(e.age ?? e.t ?? 9, 4.5, 0.85, 0.1) + Math.sin((e.age ?? 0) * 0.5) * 0.04,
};

const sky = new Clouds(TILES, {
  pace: [0.55, 0.16],
  plan: STAGE,
  depth: e => DEPTH[e.type === 'boss' ? e.name : e.type]?.(e) || 0,
  wall: ['#5a3c6e', '#3a2a58', '#231c46'],
  fire: ['#a8443c', '#e2703a', '#ffb050', '#ffe9b0'],
  shade: '#7670aa',
  rim: '#a883a8',
  bolt: '#cdbcff',
});

function tone() {
  return rgba(
    Math.round(Math.min(1, ambient[0]) * 255),
    Math.round(Math.min(1, ambient[1]) * 255),
    Math.round(Math.min(1, ambient[2]) * 255),
  );
}

let torn = 0;
const scraps = SCRAPS.map(() => ({ y: 0, out: false }));

function calm() {
  torn = 0;
  scraps.forEach((scrap, i) => Object.assign(scrap, { y: SCRAPS[i][1], out: false }));
}

function rift({ game, dt, slide, time, low }, tint) {
  const boss = game?.boss, lost = !boss?.maxHp ? 0 : boss.dead ? 1 : 1 - boss.hp / boss.maxHp;
  torn += (lost - torn) * Math.min(1, dt * 1.2);
  scraps.forEach((scrap, i) => {
    const [dx, , look, from, vx] = SCRAPS[i];
    scrap.y += (slide || 0) + dt * 7;
    if (scrap.y > 480) Object.assign(scrap, { y: scrap.y - 560, out: torn > from });
    if (scrap.out) low.sprite(WISP, look * 6 + (Math.floor(time / 0.42 + i * 2) % 6), Math.round(135 + dx + (vx * scrap.y) / 60), Math.round(scrap.y), LIT, tint);
  });
  if (torn < 0.02) return;
  for (const [dx, dy, size, from] of RIFT) {
    const open = (torn - from) / (1 - from);
    if (open > 0) sky.stirs.add(135 + dx, 236 + dy, size * (0.7 + 0.5 * torn), PART, open * 2.2);
  }
}

function stand(view, e, x, y, tint) {
  const { low, light, time } = view;
  sky.shadow(e.sprite, 0, x, y, 30);
  sky.shadow(e.sprite, 0, x, y, 62);
  low.sprite(e.sprite, e.look, x, y, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y);
  folk(view, e, x, y, low, low, LIT, tint);
  if (!e.burn) return;
  low.frame(FLARE, FLARE.glow[FLARE.at(time + e.y * 0.13)], x - 6, y - 87);
  light.add(x + 6, y - 98, 84, FURNACE, 0.46 + 0.1 * Math.sin(time * 13 + e.y) + 0.06 * Math.sin(time * 31));
}

function hang(view, e, x, y, tint) {
  const { low, light, time } = view, bob = Math.round(Math.sin(time * 0.6 + e.y) * 1.5), look = e.look || 0;
  sky.shadow(e.sprite, look, x, y, e.lift);
  if (e.pour) low.frame(SLAG, SLAG.glow[SLAG.at(time + e.y)], x - 48, y + bob + 1);
  low.sprite(e.sprite, look, x, y + bob, LIT, tint);
  if (e.sprite.glow) low.frame(e.sprite, e.sprite.glow[0], x, y + bob);
  folk(view, e, x, y + bob, low, low, LIT, tint);
  if (e.lamps) for (const [dx, dy, size, power] of e.lamps) light.add(x + dx, y + bob + dy, size, LANTERN, power);
  if (e.torn) wound(view, e, x, y + bob);
  if (e.steam) steam(view, e, x, y + bob, tint);
  if (!e.pour) return;
  light.add(x - 2, y - 20, 100, FURNACE, 0.36 + 0.08 * Math.sin(time * 7 + e.y));
  light.add(x - 46, y + 46, 60, FURNACE, 0.42 + 0.12 * Math.sin(time * 11 + e.y));
}

function wound(view, e, x, y) {
  const { low, light, time } = view;
  e.torn.forEach(([dx, dy], i) => {
    if (i < 2) low.frame(SLAG, SLAG.glow[SLAG.at(time + i * 0.3)], x + dx - 1, y + dy + 4);
    low.frame(FLARE, FLARE.glow[FLARE.at(time + i * 0.21)], x + dx, y + dy + 1);
  });
  light.add(x, y - 24, 110, FURNACE, 0.5 + 0.1 * Math.sin(time * 13) + 0.06 * Math.sin(time * 29));
  light.add(x, y + 50, 80, FURNACE, 0.4 + 0.1 * Math.sin(time * 9));
}

const PULSE = [[0.07, 0, 0], [0.16, 1, 0.25], [0.21, -1, 0.1], [0.3, 1, 1], [0.38, 0, 0.8]];

function thunder({ low, light, time, reduced }, { x, size, look }, y) {
  const period = 3.4, at = time / period + look * 0.31, slot = Math.floor(at), age = (at - slot) * period - hash(slot + look) * 2.4;
  if (age < 0 || age > 0.9) return;
  let stage = -1, power = 0.6 * (1 - (age - 0.38) / 0.52);
  for (let i = 0; i < PULSE.length; i++) {
    if (age < PULSE[i][0]) {
      stage = PULSE[i][1];
      power = PULSE[i][2];
      break;
    }
  }
  if (stage >= 0 && !reduced) low.frame(THUNDER, THUNDER.glow[look + stage], x, y);
  light.add(x + (hash(slot + 5) - 0.5) * 30 * size, y - 6 * size, 90 + 170 * size * power, '#cdbcff', power * (reduced ? 0.25 : 2));
}

function rain({ low, time }, { x, w, h, count }, y) {
  for (let i = 0; i < count; i++) {
    const fall = (time * (1.1 + hash(i) * 0.5) + hash(i + 50)) % 1;
    if (fall > 0.82) continue;
    const from = Math.round(x + hash(i + 100) * w + fall * 12), top = Math.round(y - h * 0.5 + hash(i + 150) * h + fall * 40), tint = RAIN[i % 3 ? 0 : 1];
    low.rect(from, top, 1, 4, tint);
    low.rect(from + 1, top + 4, 1, 4, tint);
  }
}

function steam(view, e, x, y, tint) {
  e.steam.forEach(([dx, dy], n) => {
    for (let i = 0; i < 4; i++) {
      const age = (view.time * 0.36 + i / 4 + n * 0.37 + e.y * 0.01) % 1, sway = Math.sin(view.time * 0.8 + i * 2 + n) * 2;
      view.low.sprite(STEAM, Math.floor(age * 10) + 10 * ((i + n) % 3), Math.round(x + dx + age * 17 + sway * age), Math.round(y + dy - 4 - age * 36), LIT, tint);
    }
  });
}

function wisp(view, e, x, y, tint) {
  view.low.sprite(e.sprite, e.look * 6 + (Math.floor(view.time / 0.42 + e.y) % 6), x, y, LIT, tint);
}

function skein(view, e, x, y) {
  const { low, time } = view;
  for (let i = 0; i < e.count; i++) {
    const row = (i + 1) >> 1, side = i % 2 ? 1 : -1, sway = Math.sin(time * 0.7 + i * 1.7) * 1.6;
    const bx = Math.round(x + side * row * 14 + sway),
      by = Math.round(y + row * 11 + (side > 0 ? row * 2 : 0) + Math.sin(time * 0.9 + i) * 1.6),
      frame = e.sprite.at(time + row * 0.13 + (side > 0 ? 0.07 : 0));
    sky.shadow(e.sprite, frame, bx, by, 38);
    low.sprite(e.sprite, frame, bx, by, LIT);
  }
}

const WAYS = { wisp, stand, hang, flock: skein }, LAYERS = Object.keys(WAYS);
const stormReach = () => 110, rainReach = () => 150, lifeReach = e => e.sprite.h + 130;

sector(5, {
  pace: 60,
  ambient,
  sky,
  layers: sky.layers,
  build: (...rest) => sky.build(...rest),
  warm(scene, light) {
    hour(0);
    sky.begin({ time: 0, dt: 0, slide: 0, drift: 0, scroll: 0 });
    sky.render(scene, light, { scroll: 0, across: 0 }, ambient);
  },
  enter() {
    sky.reset();
    calm();
  },
  draw(view) {
    hour(view.scroll);
    const tint = tone();
    rift(view, tint);
    for (let i = 0; i < FLEET.length; i++) {
      const [x, y] = FLEET[i];
      const at = (y + Math.floor(view.scroll * 0.16 - view.time * 1.6)) % 700;
      sky.deep.sprite(SHIP, SHIP.at(view.time + i * 0.3), x, ((at + 700) % 700) - 60);
    }
    const storms = along(STAGE.storms, STAGE.loop, view.scroll, stormReach);
    for (let i = 0; i < storms.length; i++) thunder(view, storms[i].item, Math.round(storms[i].y));
    const rains = along(STAGE.rain, STAGE.loop, view.scroll, rainReach);
    for (let i = 0; i < rains.length; i++) rain(view, rains[i].item, rains[i].y);
    const life = along(STAGE.life, STAGE.loop, view.scroll, lifeReach);
    for (let l = 0; l < LAYERS.length; l++) {
      const layer = LAYERS[l], fn = WAYS[layer];
      for (let i = 0; i < life.length; i++) {
        const { item, y } = life[i];
        if (item.layer !== layer) continue;
        const seen = Math.max(0, y + 60) / 60;
        fn(view, item, Math.round(item.x + (item.vx || 0) * seen), Math.round(y - (item.vy || 0) * seen), tint);
      }
    }
  },
  render(scene, light, view, reuse) {
    sky.render(scene, light, view, ambient, reuse);
  },
  veil(scene, light) {
    sky.veil(scene, light, ambient);
  },
});
