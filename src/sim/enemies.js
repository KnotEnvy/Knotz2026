import { ACT_TWO_STAGE, BOSS_WARNING_LEAD, CEASEFIRE, FIELD_TOP } from './constants.js';
import { LOW_THREAT } from './threat.js';
import { ACT_ONE_HP } from './act-one.js';
import { SECTOR_FOUR_SPECS, HULL_CLASSES } from './sector4.js';
import { SECTOR_FIVE_SPECS, FOUNDRY_CLASSES } from './sector5.js';
import { SECTOR_SIX_SPECS, STATION_CLASS } from './sector6.js';
import { SOVEREIGN_SPECS } from './bosses/sovereign.js';
import { BOATS, BOAT_SPECS } from './boats.js';
import { STRAYS, STRAY_SPECS } from './strays.js';
import { HERONS, HERON_SPECS } from './herons.js';
import { GIANT_SPECS, GIANT_TYPES } from './giant.js';
import { HUNTER_SPECS, HUNTERS } from './hunters.js';
import { CAST_ONE, CAST_ONE_SPECS } from './cast-one.js';
import { CAST_TWO, CAST_TWO_SPECS } from './cast-two.js';

const UPDATES = {
  interceptor: '_updateInterceptor', hull: '_updateHull', hullTurret: '_updateHullTurret', scavenger: '_updateScavenger',
  mine: '_updateMine', torpedoEnemy: '_updateTorpedo', boxBomber: '_updateBoxBomber', tailGunner: '_updateTailGunner', skyAce: '_updateAce',
  foundry: '_updateFoundry', foundryBay: '_updateFoundryBay', drone: '_updateDrone', echo: '_updateEcho', satellite: '_updateSatellite',
  station: '_updateStation', stationTurret: '_updateStationTurret', mirrorEscort: '_updateMirrorEscort', tether: '_updateTether',
};
export const CAST = { ...BOATS, ...STRAYS, ...HERONS, ...GIANT_TYPES, ...HUNTERS, ...CAST_ONE, ...CAST_TWO };
export const ACT_TWO_TYPES = new Set(Object.keys(UPDATES));
export const CREWS = { hullTurret: 'turretsAlive', stationTurret: 'turretsAlive', foundryBay: 'baysAlive', tailGunner: 'gunnersAlive', mirrorEscort: 'escortsAlive', giantPart: 'partsAlive' };
export const CHILD_TYPES = new Set(Object.keys(CREWS));
const SPECS = {
  scout: [22, 15, 150, 160],
  wing: [30, 17, 155, 220],
  bomber: [72, 25, 98, 470],
  ace: [50, 20, 170, 400],
  turret: [90, 22, 94, 420],
  carrier: [125, 27, 75, 600],
  mini: [250, 34, 54, 1200],
  ...SECTOR_FOUR_SPECS,
  ...SECTOR_FIVE_SPECS,
  ...SECTOR_SIX_SPECS,
  ...SOVEREIGN_SPECS,
  ...BOAT_SPECS,
  ...STRAY_SPECS,
  ...HERON_SPECS,
  ...GIANT_SPECS,
  ...HUNTER_SPECS,
  ...CAST_ONE_SPECS,
  ...CAST_TWO_SPECS,
};
const ACT_TWO_HP_SCALE = [1, 1, 1, 1, 1, 2.2, 3.1];
const POPCORN_HP_SCALE = [1, 1, 1, 1, 1, 1.35, 1.6];
const POPCORN_TYPES = new Set(['interceptor', 'scavenger', 'mine', 'torpedoEnemy', 'drone', 'echo']);
const oval = (w, h, x = 0, y = 0) => [x, y, w, h];
const SHAPES = {
  scout: [oval(24, 20)],
  wing: [oval(28, 24)],
  heron: [oval(30, 26)],
  ace: [oval(30, 32)],
  bomber: [oval(46, 24), oval(20, 44)],
  turret: [oval(24, 54)],
  carrier: [oval(54, 42)],
  giant: [oval(26, 148), oval(200, 32, 0, -44), oval(66, 18, 0, 122)],
  interceptor: [oval(24, 24)],
  fireboat: [oval(20, 48, 0, -14)],
  periscope: [oval(17, 66)],
  boxBomber: [oval(60, 24), oval(22, 50)],
  satellite: [oval(46, 9), oval(15, 22, 0, -2)],
  station: [
    oval(166, 16, 0, 4), oval(47, 60, 0, 13), oval(20, 20, -72, 38), oval(20, 20, 72, 38), oval(24, 28, -126, 40), oval(24, 28, 126, 40),
    oval(32, 28, -95, -40), oval(32, 28, 95, -40), oval(22, 20, -140, 4), oval(22, 20, 140, 4),
  ],
  echo: [oval(30, 36)],
};
const POINT_BLANK = 150;
const HEAVY_FULL_THREAT = 0.84, HEAVY_EASE = 1.6;

export const enemies = {
  _updateEnemies(h) {
    const p = this.player;
    this._closeRanks(h);
    for (const e of this.enemies) {
      e.age += h;
      e.flash = Math.max(0, e.flash - h * 5);
      e.impactCooldown = Math.max(0, (e.impactCooldown || 0) - h);
      e.burstCooldown = Math.max(0, (e.burstCooldown || 0) - h);
      if (e.type === 'boss') this._updateBoss(e, h);
      else if (e.lays) this._layRow(e, h);
      else if (CAST[e.type]) this[CAST[e.type].update](e, h, p);
      else if (!UPDATES[e.type]) this._updateActOneEnemy(e, h, p);
      else if (!e.dead) this[UPDATES[e.type]](e, h, p);
    }
  },
  _enemy(type, x, y, o = {}) {
    const late = ACT_TWO_TYPES.has(type), capital = type === 'station' ? STATION_CLASS : HULL_CLASSES[o.hullClass] || FOUNDRY_CLASSES[o.foundryClass];
    const [baseHp, r, vy, value] = capital ? [capital.hp, capital.w, capital.vy, capital.value] : SPECS[type];
    const hp = late
      ? (o.hp || baseHp) * (o.noScale ? 1 : this._actTwoScale(type))
      : this.stage < ACT_TWO_STAGE
        ? (ACT_ONE_HP[type]?.[this.stage - 1] ?? baseHp) * this._hpScale
        : baseHp * (1 + (this.stage - 1) * 0.22);
    const e = {
      id: ++this._id,
      type,
      x,
      y,
      baseX: x,
      r,
      hp,
      maxHp: hp,
      age: -(o.delay || 0),
      vx: o.vx || 0,
      vy: o.vy ?? vy,
      turnAt: o.turnAt || 999,
      turnVx: o.turnVx || 0,
      amp: o.amp || 0,
      freq: o.freq || 1.4,
      phase: o.phase || 0,
      fireAt: o.fireAt ?? (late ? 1.2 : this._range(0.9, 2.1)),
      fireRate: o.fireRate || (late ? 2 : 2.4),
      flash: 0,
      angle: 0,
      seed: this._rand(),
      value: o.value ?? value,
      drop: o.drop || null,
    };
    if (o.bonusDrops) e.bonusDrops = o.bonusDrops;
    if (o.rescue) e.rescue = true;
    if (SHAPES[type]) e.shapes = SHAPES[type];
    if (late) {
      this._initSectorFourEnemy(e, x, y, o);
      this._initSectorFiveEnemy(e, x, y, o);
      this._initSectorSixEnemy(e, x, y, o);
      if (CREWS[type]) this._board(e, o);
    } else e.delay = o.delay || 0;
    if (o.hold) Object.assign(e, { holdY: o.hold[0], holdFor: o.hold[1] });
    if (type === 'mini') this._midBossSpawn(e);
    if (o.squad) {
      e.squad = o.squad;
      this._squads.get(o.squad).total++;
    }
    this.enemies.push(e);
    return e;
  },
  _enter(type, x, y, part, delay = 0) {
    return Object.assign(this._enemy(type, x, y, { fireAt: Infinity, delay }), { since: 0, bare: true, ...part });
  },
  _turn(e, state, told = true) {
    e.state = state;
    e.since = e.age;
    if (told) this._event(e.type, e.x, e.y, state);
  },
  _fly(e, h, course, speed) {
    e.vx = Math.cos(course) * speed;
    e.vy = Math.sin(course) * speed;
    e.x += e.vx * h;
    e.y += e.vy * h;
  },
  _track(e, h, x, y) {
    if (h > 0) Object.assign(e, { vx: (e.x - x) / h, vy: (e.y - y) / h });
  },
  _board(e, { parent, ox, oy }) {
    Object.assign(e, { parentId: parent.id, ox, oy, x: parent.x + ox, y: parent.y + oy });
    parent[CREWS[e.type]]++;
  },
  _aboard(e) {
    const parent = this._enemyById(e.parentId);
    if (!parent || parent.dead) {
      if (parent) this._killEnemy(e, false, true);
      else e.dead = true;
      return null;
    }
    e.x = parent.x + e.ox;
    e.y = parent.y + e.oy;
    return parent;
  },
  _actTwoScale(type) {
    const pop = POPCORN_HP_SCALE[this.stage], full = ACT_TWO_HP_SCALE[this.stage];
    if (POPCORN_TYPES.has(type)) return pop;
    return pop + (full - pop) * this._clamp((this.threat - LOW_THREAT) / (HEAVY_FULL_THREAT - LOW_THREAT), 0, 1) ** HEAVY_EASE;
  },
  _inSight(e) {
    return e.y + (e.h || e.r) > 14;
  },
  _targets() {
    return this.enemies.some(e => !e.dead && !e.hidden && this._inSight(e));
  },
  _heralding() {
    return !!this.boss || this.stageTime >= this.stageGoal[this.stage] - BOSS_WARNING_LEAD - CEASEFIRE;
  },
  _mayFire(e, p) {
    return !(e.rattle > this.time) && (this.boss || !this._heralding()) && e.x > 6 && e.x < 534 && e.y > FIELD_TOP && Math.hypot(e.x - p.x, e.y - p.y) >= POINT_BLANK;
  },
  _enemyById(id) {
    for (const e of this.enemies) if (e.id === id) return e;
    return null;
  },
  _newSquad(plain = false) {
    const id = ++this._squadId;
    this._squads.set(id, { total: 0, killed: 0, plain });
    return id;
  },
  _tagDrop(e, type) {
    if (!type) return;
    e.drop = type.length === 1 ? type[0] : type;
    e.tag = this.stageTime.toFixed(1) + ':' + [].concat(type).join('+');
  },
  _turnTowards(angle, from, to, most) {
    const diff = Math.atan2(to.y - from.y, to.x - from.x) - angle;
    return angle + this._clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), -most, most);
  },
  _leadPlayer(e, speed) {
    const p = this.player, time = Math.hypot(p.x - e.x, p.y - e.y) / (speed * this._haste());
    return [this._clamp(p.x + p.vx * time, 20, 520), p.y + this._clamp(p.vy * time, -80, 80)];
  },
  _load(e, rounds) {
    e.burstLeft = rounds;
    e.burstClock = 0;
  },
  _runBurst(e, h, gap, fire) {
    if (!(e.burstLeft > 0) || (e.burstClock -= h) > 0) return;
    fire();
    e.burstLeft--;
    e.burstClock = gap;
  },
};
