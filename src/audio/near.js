import { layout } from '../gfx/core/atlas.js';
import { along } from '../gfx/sectors/stage.js';
import { SCROLL_RATE } from '../sim/constants.js';
import { panOf } from './voices.js';

const PACE = 60, VIEW = 450, TOP = 40, CRY = 190, BESIDE = 240, AHEAD = 60;
const ROOM = 0.9, LOOK = 0.15, STARTLED = 110, COLUMN = 50, STARTLE_TOP = 60, FARTHEST = 5, WIDTH = 540;
const gull = { cue: 'gull', every: CRY }, bell = { cue: 'near.bell' }, petrel = { cue: 'near.petrel' }, horn = { cue: 'near.horn', at: AHEAD }, skiff = { cue: 'near.skiff' },
  chain = { cue: 'near.chain' }, crane = { cue: 'near.crane' }, tug = { cue: 'near.tug' }, hull = { cue: 'near.hull' }, whale = { cue: 'near.whale', at: 170 }, yard = { cue: 'near.yard' }, tick = { cue: 'near.tick' },
  timber = { cue: 'near.timber' }, airship = { cue: 'near.airship' };
const PASSED = {
  1: { gull, skiff, skiff_moored: skiff, fisher: skiff, seaplane: skiff, shoal: { cue: 'near.shoal' }, ray: { cue: 'near.shoal', rate: 0.72, gain: -3 }, 'wader#piper': { cue: 'near.piper' }, 'wader#egret': { cue: 'near.egret' } },
  2: {
    gull, buoy_red: bell, buoy_green: { ...bell, rate: 1.12 }, workboat: tug, tug: { ...tug, rate: 0.86 }, gantry_east: crane, gantry_west: { ...crane, rate: 0.92 }, hammerhead: { ...crane, rate: 0.8, gain: 1 },
    coaster: horn, coaster_light: { ...horn, rate: 1.16 }, liner: { ...horn, rate: 0.8, gain: 1.5 }, barge: chain, barge_ore: { ...chain, rate: 0.85 }, net_boom: { ...chain, rate: 0.75 },
  },
  3: { petrel, wreck_bow: timber },
  4: {
    petrel, buoy_red: bell, buoy_green: bell, lightship: { cue: 'near.foghorn', at: AHEAD }, tanker: hull, freighter: { ...hull, rate: 1.1 }, dock: { ...hull, rate: 0.85 }, barge: { ...hull, rate: 1.25, gain: -3 }, tanker_stern: hull,
    tanker_bow: { ...hull, rate: 0.9 }, capsized: { ...hull, rate: 1.2 }, sea_fire: { cue: 'near.blaze' }, waterspout: { cue: 'near.spout' }, whale, whale_turn: { ...whale, rate: 1.08 }, whale_calf: { ...whale, rate: 1.5, gain: -4 }, whale_sound: whale, whale_round: { cue: 'near.blow' },
  },
  5: { flare_stack: { cue: 'near.flare', every: 130 }, crane: { cue: 'near.skein', every: CRY }, airship, sky_liner: { ...airship, rate: 0.82, gain: 1 }, sky_works: { ...yard, every: 150 }, sky_town: yard, sky_pipeline: { cue: 'near.flare', rate: 0.8 }, pipeline_severed: { cue: 'near.flare', every: 110 }, mooring_mast: { ...yard, rate: 1.22, gain: -3 } },
  6: { atlas: { ...tick, rate: 0.75 }, station_hub: { cue: 'near.beacon' }, station_gate: { cue: 'near.beacon', rate: 0.84 }, dead_satellite: { cue: 'near.ghost' }, dead_hull: tick, dead_quay: tick, dead_ferry: { ...tick, rate: 1.15 } },
};
const DOGS = { 1: ['skiff_moored', 16, 13], 2: ['barge', 17, 9] }, LOW = 46, BARKS = 7;
const RAIN = ['near.glass'], STONE = ['near.basalt', 'near.cave', 'near.basalt'];
const NOW_AND_THEN = { 2: [RAIN, 1.3, 2.4], 3: [STONE, 5, 5], 4: [RAIN, 1.1, 1.9], 6: [['near.ghost'], 6, 8] };
const IDLE = ['gull', 4.5, 6], INSIDE = [900, 4500], WET = 12;
const still = () => 0;

function passing(stage, scroll) {
  const { life, loop } = layout('world/sector' + stage);
  if (stage !== 6) return along(life, loop, scroll, still);
  return life.flatMap(item => {
    const span = loop[1] - loop[0], lap = item.y >= loop[0] ? Math.max(0, Math.round((scroll + VIEW / 2 - item.y) / span)) : 0, y = VIEW / 2 + (scroll + VIEW / 2 - item.y - lap * span) * item.pace;
    return y > 0 && y < VIEW ? [{ item, y, lap }] : [];
  });
}
function ashore(stage, scroll) {
  if (stage > 2) return [];
  const { pieces, loop } = layout('world/sector' + stage);
  return along(pieces, loop, scroll, still).flatMap(({ item, y, lap }) => {
    if (stage === 2) return item.weld && y > BESIDE ? [{ id: 'w' + item.y, cue: 'near.weld', x: (item.x + item.weld[0][0]) * 2 }] : [];
    const edge = item.sprite.shoreline?.flat() ?? [], [dx] = edge[edge.length >> 1] ?? [];
    return dx === undefined || y < BESIDE ? [] : [{ id: ['s', item.y, item.x, lap].join(), cue: edge.length > 60 && item.y % 4 ? 'near.palm' : 'near.surf', x: (item.x + dx) * 2 }];
  });
}
const lifeIndexMaps = new WeakMap();
function lifeIndicesOf(life) {
  let map = lifeIndexMaps.get(life);
  if (!map) {
    map = new Map();
    for (let i = 0; i < life.length; i++) map.set(life[i], i);
    lifeIndexMaps.set(life, map);
  }
  return map;
}
export function nearAt(stage, scroll) {
  const book = PASSED[stage] ?? {}, art = (scroll * PACE) / SCROLL_RATE(stage), found = ashore(stage, art);
  const { life } = layout('world/sector' + stage), indices = lifeIndicesOf(life);
  for (const { item, y, lap } of passing(stage, art)) {
    const name = item.sprite.name.slice('world/'.length), how = book[name] ?? book[`${name}#${item.tag}`];
    if (!how) continue;
    const from = how.every ? TOP : (how.at ?? BESIDE);
    if (y <= from || y >= VIEW - TOP) continue;
    const step = how.every ? Math.floor((y - TOP) / how.every) : 0;
    found.push({ id: `${stage},${indices.get(item) ?? -1},${lap},${step}`, ...how, x: item.x * 2 + (item.vx || 0) * 2 * Math.max(0, y / PACE), y: y * 2, drift: (item.vx || 0) * 2 });
  }
  return found;
}
function dogsAt(stage, scroll) {
  const [host, dx, dy] = DOGS[stage] ?? [];
  if (!host) return [];
  return passing(stage, (scroll * PACE) / SCROLL_RATE(stage))
    .filter(({ item }) => item.sprite.name === 'world/' + host)
    .map(({ item: { x, sprite }, y }) => ({ x: x + dx - (sprite.px || 0), y: y + dy - (sprite.py || 0) }));
}

export class Near {
  constructor(sounds) {
    this.sounds = sounds;
    this.told = new Set();
    this.free = this.next = this.time = this.looked = this.barked = -9;
    this.turn = 0;
    this.stage = 0;
  }
  say({ cue, x, rate = 1, gain = 0, drift = 0 }, player) {
    const side = panOf(x), away = Math.min(1, Math.abs(x - (player?.x ?? WIDTH / 2)) / WIDTH);
    return this.sounds.play(cue, { sweep: [side * 0.55, Math.max(-1, Math.min(1, side * 1.35 + drift / 300))], rate, gain: gain - FARTHEST * away });
  }
  watch(game, s, t, shots) {
    if (s.time < this.time || s.stage !== this.stage) {
      this.told.clear();
      this.next = t + 2;
      this.stage = s.stage;
    }
    this.time = s.time;
    if (t - this.looked < LOOK) return;
    this.looked = t;
    if (this.sounds.falling) {
      shots.length = 0;
      return;
    }
    for (const it of nearAt(s.stage, game.scroll || 0)) {
      if (it.cue === 'gull' && it.y > STARTLE_TOP) this.scare(it, shots, game.player);
      if (this.told.has(it.id) || t < this.free) continue;
      this.told.add(it.id);
      if (this.say(it, game.player)) this.free = t + ROOM;
    }
    shots.length = 0;
    this.greet(game, s, t);
    this.weather(s, t, game);
  }
  greet({ scroll, player }, s, t) {
    if (!player || t < this.barked) return;
    const dog = dogsAt(s.stage, scroll || 0).find(({ x, y }) => Math.abs(player.x / 2 - x) < LOW && Math.abs(player.y / 2 - y) < LOW);
    if (!dog) return;
    this.barked = t + BARKS;
    this.sounds.play('folk.bark', { x: dog.x * 2, rate: s.stage > 1 ? 0.86 : 1 });
  }
  scare(it, shots, player) {
    const key = 'fled' + it.id.split(',', 3);
    if (this.told.has(key)) this.told.add(it.id);
    else if (shots.some(e => (e.type === 'shoot' ? Math.abs(e.x - it.x) < COLUMN && e.y > it.y : Math.hypot(e.x - it.x, e.y - it.y) < STARTLED))) {
      this.told.add(key).add(it.id);
      this.say({ ...it, cue: 'near.startle', gain: 2 }, player);
    }
  }
  weather(s, t, game) {
    const [cues, least, more] = NOW_AND_THEN[s.stage] ?? [];
    if (!cues || t < this.next) return;
    this.next = t + least + more * this.sounds.random();
    const rain = cues === RAIN, art = ((game.scroll || 0) * PACE) / SCROLL_RATE(s.stage);
    if (rain ? s.stageTime < WET : t < this.free || (cues === STONE && (art < INSIDE[0] || art > INSIDE[1]))) return;
    const heard = this.say({ cue: cues[this.turn++ % cues.length], x: WIDTH * this.sounds.random(), gain: rain ? 2 * s.thrust - 3 * this.sounds.random() : 0 }, game.player);
    if (heard && !rain) this.free = t + ROOM;
  }
  idle(s, t) {
    if (s.screen !== 'title' && s.screen !== 'hangar') return;
    if (t < this.next) return;
    const first = this.next < 0;
    this.next = t + IDLE[1] + IDLE[2] * this.sounds.random();
    if (!first) this.sounds.play(IDLE[0], { x: 40 + 460 * this.sounds.random(), gain: -4 });
  }
}
