import { MAX_ESCORTS } from '../arsenal.js';
import { SALVAGE_LIFE } from '../pickups.js';
import { RESCUE_THREAT_S6 } from '../threat.js';

const SOVEREIGN_ESCORT_HP = 2000;
const TETHER_HP = 60;
export const SOVEREIGN_SPECS = { mirrorEscort: [SOVEREIGN_ESCORT_HP, 20, 0, 3000], tether: [TETHER_HP, 11, 0, 600] };
export const SOVEREIGN_HP = 300000;
const SOVEREIGN_SWAY = 20;
const SOVEREIGN_FADE = 0.12, SOVEREIGN_GIVE = 0.4, SOVEREIGN_FRAIL = 6, SOVEREIGN_FRAIL_FULL = 30;
const SOVEREIGN_TOLL = 0.03;
const MEMORIES = 5, MEMORY_STAY = 2.8;
const KEEPSAKE_BELOW = 60, KEEPSAKE_SHARE = 12, KEEPSAKE_BARE = 30, KEEPSAKE_EVERY = 9;
const SOVEREIGN_ECHO_CYCLE = 10;
const SOVEREIGN_RANK_FROM = 0.45, SOVEREIGN_RANK_FULL = 0.84;
export const SOVEREIGN_RANK_HP = 0.3;
const SOVEREIGN_VOID_FROM = { kestrel: 0.65, manta: 0.5, wraith: 0.5 },
  SOVEREIGN_THIRD_FROM = { kestrel: 1, manta: 0.75, wraith: 0.75 };
const SOVEREIGN_STUD_SCALE = { kestrel: 0.7, manta: 1, wraith: 1 };
const SOVEREIGN_ROW_PACE = { kestrel: 1.15, manta: 0.85, wraith: 0.85 };
const TETHER_TIME = 2.9, SOVEREIGN_WEAPONS_MAX = 4;
const SOVEREIGN_STATION = 464;
const SOVEREIGN_EYE = 30, SOVEREIGN_SILL = 104, SOVEREIGN_PORT = [110, 4], SOVEREIGN_MUZZLE = 70;
const SOVEREIGN_SOCKETS = [[-44, 132], [44, 132], [-100, 132], [100, 132]];
const SOVEREIGN_COURT = [
    [178, 36],
    [184, -92],
    [184, 160],
  ],
  SOVEREIGN_COPY_DROP = 22;
const SOVEREIGN_WEST = [-110, 2, 22, 130], SOVEREIGN_EAST = [112, 29, 24, 118];
const THEFT_RESTS = [0.8, 0.9, 1.9, 1.9, 3.2, 1.6], ANSWER_BAR = 3;
const ANSWER_REACH = [70, 150], ANSWER_TURN = 0.95, ANSWER_GAP = [54, 42], ANSWER_STEP = 24;
const SOVEREIGN_GLASS = [[0, -36, 76, 144], [0, 112, 100, 24], SOVEREIGN_WEST, SOVEREIGN_EAST];
const SOVEREIGN_MAST = [[-78, -100, 9, 40], [-62, -144, 13, 22], [-40, -166, 18, 14], [-10, -186, 18, 10]];
const SOVEREIGN_FRAME = [[0, SOVEREIGN_EYE, 56, 56], [-110, 26, 22, 106], SOVEREIGN_EAST, ...SOVEREIGN_MAST];

export const sovereign = {
  _sovereignFade(e, h) {
    const step = SOVEREIGN_FADE * h, give = SOVEREIGN_GIVE * h;
    const stripped = this._clamp(1 - this.player.arsenal / e.arrived, 0, 1), frail = SOVEREIGN_FRAIL * Math.min(1, e.arrived / SOVEREIGN_FRAIL_FULL);
    e.rank += this._clamp(Math.min(e.fullRank, this._sovereignRank()) - e.rank, -step, step);
    e.brittle += this._clamp(1 + frail * stripped ** 2 - e.brittle, -give, give);
  },
  _sovereignRank() {
    return this._clamp((this.threat - SOVEREIGN_RANK_FROM) / (SOVEREIGN_RANK_FULL - SOVEREIGN_RANK_FROM), 0, 1);
  },
  _mirrorBand() {
    const l = this.player.level;
    return l >= 40 ? 2 : l >= 20 ? 1 : 0;
  },
  _rigSovereign(boss) {
    const p = this.player, n = Math.min(MAX_ESCORTS, p.escorts);
    Object.assign(boss, {
      sovereign: true,
      shapes: SOVEREIGN_GLASS,
      easeThreat: this.threat,
      style: p.weaponType,
      ship: p.shipId,
      escorts: [],
      escortsAlive: 0,
      escortCount: Math.max(1, n),
      rank: this._sovereignRank(),
      fullRank: this._sovereignRank(),
      arrived: Math.max(1, p.arsenal),
      brittle: 1,
      keepsakeAt: KEEPSAKE_EVERY,
      voidFrom: SOVEREIGN_VOID_FROM[p.shipId],
      thirdFrom: SOVEREIGN_THIRD_FROM[p.shipId],
      studScale: SOVEREIGN_STUD_SCALE[p.shipId],
      rowPace: SOVEREIGN_ROW_PACE[p.shipId],
      weapons: [],
      grown: 0,
      mirror: 0,
      ballet: 0,
      mirrorAt: 0,
      echoAt: 5,
      aimAt: 0,
      volley2: 0,
      answer: null,
      ringAt: 0,
      rowAt: 0,
      curtainAt: 0,
      curtainGap: 150,
      echoes: 0,
      memory: 0,
      memoryAt: 0,
      recalls: 0,
      rails: 0,
    });
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), ox = side * SOVEREIGN_COURT[row][0],
        oy = SOVEREIGN_COURT[row][1] + (side > 0 ? SOVEREIGN_COPY_DROP : 0);
      this._enemy('mirrorEscort', boss.x + ox, boss.y + oy, {
        parent: boss,
        slot: i,
        side,
        rank: row,
        ox,
        oy,
        style: p.shipId,
        hp: SOVEREIGN_ESCORT_HP,
        fireAt: 4 + i * 0.4,
        fireRate: 1.9 - 0.75 * this._sovereignRank(),
        drop: 'power',
        bonusDrops: 1,
        value: 3000,
      });
    }
  },
  _sovereignToll(e) {
    this._woundBoss(e, e.maxHp * SOVEREIGN_TOLL);
    e.flash = 1;
  },
  _sovereignRemember(e) {
    const lost = (1 - e.hp / e.maxHp) / (1 - this._bossGate(1)), due = Math.min(MEMORIES, Math.floor(lost * (MEMORIES + 1)));
    if (e.memory >= due || e.age < e.memoryAt + MEMORY_STAY) return;
    e.memory++;
    e.memoryAt = e.age;
    e.aimAt = e.age + 0.9;
    e.recalls = 0;
    this._event('mirrorMemory', e.x, e.y, e.memory);
    this._sovereignKeepsake(e);
  },
  _sovereignKeepsake(e) {
    const p = this.player, short = KEEPSAKE_BELOW - p.arsenal, held = { signature: p.signature, escort: p.escorts / 2, sidewinder: p.sidewinder };
    e.keepsakeAt = e.age + KEEPSAKE_EVERY;
    if (short <= 0) return;
    const least = Object.keys(held).reduce((a, b) => (held[b] < held[a] ? b : a));
    this._dropMany(e.x, e.y + SOVEREIGN_SILL, [
      { type: 'power', value: Math.ceil(short / KEEPSAKE_SHARE), recovery: true },
      { type: least, recovery: true },
    ]);
  },
  _sovereignRecall(e) {
    const p = this.player, y = e.y + SOVEREIGN_EYE, full = 0.6 + 0.4 * e.rank, some = n => Math.round(n * full);
    if (e.memory === 1) {
      this._radial(e.x, y, some(13), this._vel(165), Math.sin(e.age) * 0.09, 'amber', 4.8, Math.PI * 0.15, Math.PI * 0.85);
      this._spread(e.x, y, p.x, p.y, 3, 0.13, this._vel(225), 'red', 4.8);
    } else if (e.memory === 2)
      for (const side of [-1, 1]) this._radial(e.x + side * 40, y, some(9), this._vel(155), side * 0.2, 'cyan', 4.7, Math.PI * 0.2, Math.PI * 0.8);
    else if (e.memory === 3) {
      this._radial(e.x, y, some(17), this._vel(165), Math.sin(e.age * 0.5) * 0.13, 'magenta', 4.6, Math.PI * 0.1, Math.PI * 0.9);
      this._radial(e.x, y, some(13), this._vel(125), 0.05, 'amber', 4.4, Math.PI * 0.12, Math.PI * 0.88);
    } else if (e.memory === 4) {
      const gap = this._clamp(p.x + this._range(-70, 70), 90, 450);
      for (let x = 18; x <= 522; x += 24) if (Math.abs(x - gap) > 66) this._bullet(x, e.y + SOVEREIGN_SILL + 30, Math.PI / 2, this._vel(150), 'rose', 5);
    } else
      for (const side of [-1, 1])
        for (let i = 0, n = some(9); i < n; i++)
          this._bullet(e.x + side * (30 + i * 9), y - i * 7, Math.PI / 2 - side * (0.12 + i * 0.07), this._vel(150 + i * 7), 'amber', 4.6);
  },
  _sovereignMove(e) {
    const entrance = Math.min(1, e.age / 3.4);
    e.y = -200 + (1 - (1 - entrance) ** 3) * SOVEREIGN_STATION;
    e.x = 270 + Math.sin(Math.max(0, e.age - 3.4) * 0.28) * SOVEREIGN_SWAY;
    e.angle = Math.sin(e.age * 0.5) * 0.015;
  },
  _sovereignGlass(e, x = this.player.x) {
    const p = this.player, sill = e.y + SOVEREIGN_SILL;
    return [e.x + this._clamp((x - e.x) * 0.3, -56, 56), this._clamp(sill - 48 - (p.y - sill) * 0.22, e.y - 130, e.y + 70)];
  },
  _sovereignCopy(e) {
    e.copied = true;
    Object.assign(this._event('mirrorCopy', e.x, e.y, e.style), { escorts: e.escorts.length, band: this._mirrorBand(), ship: e.ship });
  },
  _sovereignEnterPhase(e) {
    this._clearHazards();
    this._sovereignKeepsake(e);
    if (e.phase === 2) {
      e.mirrorAt = e.age + 2.4;
      e.aimAt = e.age + 1.6;
    } else if (e.phase === 3) {
      e.shapes = SOVEREIGN_FRAME;
      e.answer = null;
      e.ringAt = e.age + 1.2;
      e.rowAt = e.age + 2.2;
      e.mirrorAt = e.age + 3.4;
      e.curtainAt = 0;
    }
  },
  _theft() {
    const b = this.boss;
    return !!(b && b.sovereign && !b.dead && b.phase === 2);
  },
  _sovereignFire(e, h) {
    const pace = this._latePace(0.2, 0.2);
    e.mirror = Math.min(1, e.mirror + h / 1.4);
    if (e.phase === 3) e.ballet = Math.min(1, e.ballet + h / 1.5);
    if (!e.copied && e.age >= 3.4) this._sovereignCopy(e);
    if (e.age < 3.6) return;
    this._sovereignFade(e, h);
    if (this.player.arsenal < KEEPSAKE_BARE && e.age >= e.keepsakeAt) this._sovereignKeepsake(e);
    const desperate = e.phase === 3 && e.guard;
    if (!desperate && e.age >= e.echoAt) {
      const pair =
        e.phase === 3
          ? [[e.echoes++ % 2 ? -1 : 1, 0, 340, 0.5]]
          : [
              [1, 0, 300, 0.5],
              [-1, -40, 400],
            ];
      this._spawnEchoes(pair, null, true, 0.3, { bonus: false, x0: e.x, y0: e.y + SOVEREIGN_EYE });
      const rebuild = 0.4 + 0.6 * this._clamp(this.threat / RESCUE_THREAT_S6, 0, 1);
      e.echoAt = e.age + SOVEREIGN_ECHO_CYCLE * rebuild * this._bossPace() * (e.phase === 3 ? 1.3 : 1);
    }
    if (e.phase === 1) {
      this._sovereignRemember(e);
      if (e.age >= e.mirrorAt) {
        this._sovereignMirror(e);
        e.mirrorAt = e.age + this._mirrorCycle(e) * pace;
      }
      if ((e.memory || e.rank > 0 || !e.escortsAlive) && e.age >= e.aimAt) {
        if (e.memory && e.recalls++ % 2 === 0) this._sovereignRecall(e);
        else this._mixedSpread(e.x, e.y + SOVEREIGN_EYE, e.rank >= 0.75 ? 5 : 3, e.rank >= e.voidFrom);
        e.aimAt = e.age + (e.escortsAlive ? 3.8 - 1.6 * e.rank : 2.6) * pace;
        this._event('bossShot', e.x, e.y);
      }
    } else if (e.phase === 2) {
      if (e.age >= e.mirrorAt) {
        const k = e.volley2++ % THEFT_RESTS.length;
        if (k === ANSWER_BAR) e.answer = { gap: 270 + (this._rand() < 0.5 ? -1 : 1) * this._range(...ANSWER_REACH), turnAt: 0 };
        if (k % 3 === 0) this._sovereignMirror(e);
        else if (k % 3 === 2) {
          this._mixedSpread(e.x, e.y + SOVEREIGN_EYE, e.rank >= 0.75 ? 5 : 3, e.rank >= e.voidFrom);
          this._event('bossShot', e.x, e.y);
        } else if (e.answer) {
          this._sovereignAnswer(e);
          Object.assign(e.answer, { gap: 540 - e.answer.gap, turnAt: e.age + ANSWER_TURN });
        } else {
          const from = this.bullets.length;
          for (const side of [-1, 1])
            this._radialShards(e.x + side * SOVEREIGN_PORT[0], e.y + SOVEREIGN_PORT[1], 7, this._vel(150), Math.PI / 2 + side * 0.42, 0.12);
          this._own(from);
        }
        e.mirrorAt = e.age + (1.1 - 0.35 * e.rank) * THEFT_RESTS[k] * pace;
      }
      if (e.answer?.turnAt && e.age >= e.answer.turnAt) {
        this._sovereignAnswer(e);
        e.answer = null;
      }
      this._sovereignGrown(e, pace);
    } else {
      if (e.age >= e.ringAt) {
        const n = desperate ? 12 : 12 + 2 * Math.round(2 * e.rank), off = e.age * 0.37,
          third = e.rank >= e.thirdFrom && this._voidAware();
        for (let i = 0; i < n; i++) {
          const red = !desperate && (third ? i % 3 === 1 : i % 2 === 1);
          this._bullet(e.x, e.y + SOVEREIGN_EYE, off + (i / n) * Math.PI * 2, this._vel(105), red ? 'red' : 'void', red ? 4.8 : 5.2);
        }
        e.ringAt = e.age + (desperate ? 3.8 : 2.6) * pace;
        this._event('bossShot', e.x, e.y);
      }
      if (!desperate) {
        if (e.age >= e.rowAt) {
          this._sovereignShardRow(e, null);
          e.rowAt = e.age + (2.2 - 0.6 * e.rank) * e.rowPace * pace;
        }
        if (e.age >= e.mirrorAt) {
          this._sovereignMirror(e);
          e.mirrorAt = e.age + this._mirrorCycle(e) * 1.3 * pace;
        }
        this._sovereignGrown(e, pace);
      } else if (e.age >= e.curtainAt) {
        e.curtainGap = this._clamp(e.curtainGap + (this._rand() < 0.5 ? -1 : 1) * this._range(40, 80), 70, 230);
        this._sovereignShardRow(e, [e.curtainGap, e.curtainGap + 240]);
        e.curtainAt = e.age + 0.85;
        this._event('bossShot', e.x, e.y);
      }
    }
  },
  _mixedSpread(x, y, count, voidMix) {
    const p = this.player, a = Math.atan2(p.y - y, p.x - x), speed = this._vel(voidMix ? 225 : 245), aware = this._voidAware();
    for (let i = 0; i < count; i++) {
      const v = voidMix && aware && (i === 0 || i === count - 1);
      this._bullet(x, y, a + (i - (count - 1) / 2) * 0.13, speed, v ? 'void' : 'red', v ? 5.6 : 4.8);
    }
  },
  _mirrorCycle(e) {
    return e.style === 'spread' ? 1.6 : e.style === 'missile' ? 1.8 : 2.1;
  },
  _sovereignMirror(e) {
    const p = this.player, band = this._mirrorBand(),
      [gx, gy] = e.phase === 1 ? this._sovereignGlass(e) : [e.x, e.y + SOVEREIGN_EYE - 30];
    if (e.style === 'spread') {
      const n = [5, 7, 9][band], off = Math.sin(e.age * 0.8) * 0.08;
      for (let i = 0; i < n; i++) {
        const b = this._bullet(gx, gy + 30, off + Math.PI * 0.3 + (i / n) * Math.PI * 0.4, this._vel(170), 'mirror', 4.6);
        if (b) b.fragile = true;
      }
    } else if (e.style === 'missile') {
      const n = [2, 3, 5][band];
      for (let i = 0; i < n; i++) {
        const side = i === 4 ? 0 : i % 2 ? 1 : -1, rank = Math.floor(i / 2);
        this._mirrorMissile(gx + side * (20 + rank * 14), gy + 10, Math.PI / 2 + side * (0.95 + rank * 0.25), this._vel(175), 2.6);
      }
    } else {
      const most = Math.min(band, e.rails), frame = ++this._hazardId, bars = [], aimed = e.rails++ % 3 === 2, near = [0, 78, 78][most];
      const xs = aimed || !near ? [p.x, ...(most > 1 ? [p.x - 150, p.x + 150] : [])] : most > 1 ? [p.x - 78, p.x + 78, p.x - 206, p.x + 206] : [p.x - 78, p.x + 78];
      for (const x of xs) bars.push(this._mirrorRail(x, e.y + SOVEREIGN_SILL + 34, 1, 0.22, e.id, frame));
      this._warnLasers(bars);
    }
    this._event('bossShot', e.x, e.y);
  },
  _sovereignAnswer(e) {
    const { gap } = e.answer, [wide, tight] = ANSWER_GAP, half = wide + (tight - wide) * e.rank;
    for (const side of [-1, 1])
      for (let x = gap + side * half; x > 8 && x < 532; x += side * ANSWER_STEP) this._bullet(x, e.y + SOVEREIGN_SILL + 30, Math.PI / 2, this._vel(185), 'mirror', 4.8);
    this._event('bossShot', e.x, e.y);
  },
  _sovereignShardRow(e, gaps) {
    const speed = gaps ? 170 : this._vel(140), y = e.y + 60, stud = 6 - Math.round(2 * e.rank * e.studScale), from = this.bullets.length;
    for (let x = 16, k = 0; x <= 524; x += 24, k++) {
      if (gaps && gaps.some(g => Math.abs(x - g) < 46)) continue;
      if (!gaps && k % stud === 2) this._bullet(x, y, Math.PI / 2, speed, 'void', 5);
      else this._shard(x, y, Math.PI / 2, speed);
    }
    this._own(from);
  },
  _sovereignGrown(e, pace) {
    const p = this.player;
    for (const w of e.weapons) {
      if (e.age < w.fireAt) continue;
      const x = e.x + w.ox, y = e.y + w.oy + SOVEREIGN_MUZZLE;
      if (w.type === 'power') this._spread(x, y, p.x, p.y, 3, 0.1, this._vel(240), 'mirror', 4.6);
      else if (w.type === 'escort') for (const dx of [-10, -4, 4, 10]) this._bullet(x + dx, y, Math.PI / 2, this._vel(240), 'mirror', 4.2);
      else if (w.type === 'sidewinder') for (const s of [-1, 1]) this._mirrorMissile(x + s * 10, y, Math.PI / 2 + s * 0.5, this._vel(150), 1.6);
      else this._spreadShards(x, y, p.x, p.y, 8, 0.12, this._vel(150));
      w.fireAt = e.age + 3.6 * pace;
    }
  },
  _initSovereignEnemy(e, x, y, o) {
    if (e.type === 'mirrorEscort') {
      Object.assign(e, { slot: o.slot, side: o.side, rank: o.rank, style: o.style });
    } else if (e.type === 'tether') {
      Object.assign(e, { parentId: o.parent.id, carrying: o.carrying, progress: 0, x0: x, y0: y, bow: o.bow || 0, ox: o.ox || 0 });
    }
  },
  _updateMirrorEscort(e, h, p) {
    const parent = this._aboard(e);
    if (!parent) return;
    e.x += Math.sin(e.age * 1.7 + e.slot) * 6;
    e.y += Math.cos(e.age * 1.3 + e.slot) * 4;
    e.angle = parent.angle || 0;
    if (parent.age >= 3.6 && e.age >= e.fireAt && e.y < p.y - 140) {
      this._mirrorEscortFire(e, p);
      e.fireAt = e.age + e.fireRate * this._latePace(0.2, 0.2);
    }
  },
  _mirrorEscortFire(e, p) {
    if (e.style === 'kestrel') for (const dx of [-9, 9]) this._bullet(e.x + dx, e.y + 10, Math.PI / 2 + e.side * 0.04, this._vel(240), 'mirror', 4.2);
    else if (e.style === 'manta') this._aimed(e.x, e.y + 10, p.x, p.y, this._vel(205), 'mirror', 5);
    else for (let i = 0; i < 2; i++) this._bullet(e.x, e.y + 10 + i * 16, Math.PI / 2, this._vel(320), 'mirror', 4);
  },
  _launchTethers(tokens, x, y) {
    const boss = this.boss, groups = [];
    for (const t of tokens) {
      const g = groups.find(o => o.type === t.type);
      if (g) g.value += t.value;
      else groups.push({ type: t.type, value: t.value });
    }
    groups.forEach((g, i) => {
      const k = i - (groups.length - 1) / 2;
      this._enemy('tether', this._clamp(x + k * 26, 24, 516), this._clamp(y, 70, 860), {
        parent: boss,
        ox: k * 28,
        bow: k * 90,
        carrying: { type: g.type, value: g.value, life: SALVAGE_LIFE },
        hp: TETHER_HP,
        noScale: true,
      });
      this.events.push({ type: 'tetherLaunch', x, y, value: g.type, amount: g.value, time: TETHER_TIME });
    });
  },
  _updateTether(e, h) {
    const boss = this._enemyById(e.parentId);
    e.progress = Math.min(1, e.progress + h / TETHER_TIME);
    const t = e.progress, tx = boss.x + e.ox, ty = boss.y + SOVEREIGN_EYE;
    const mx = (e.x0 + tx) / 2 + e.bow, my = (e.y0 + ty) / 2;
    const ox = e.x, oy = e.y;
    e.x = (1 - t) * (1 - t) * e.x0 + 2 * (1 - t) * t * mx + t * t * tx;
    e.y = (1 - t) * (1 - t) * e.y0 + 2 * (1 - t) * t * my + t * t * ty;
    e.tx = tx;
    e.ty = ty;
    if (h > 0) e.angle = Math.atan2(-(e.x - ox), e.y - oy);
    if (t >= 1) {
      const c = e.carrying;
      e.carrying = null;
      e.dead = true;
      this.events.push({ type: 'tetherLost', x: tx, y: ty, value: c.type, amount: c.value });
      this._sovereignGrow(boss, c.type);
    }
  },
  _cutTether(e, quiet = false) {
    const c = this._spillCarried(e);
    if (c) this.events.push({ type: 'tetherCut', x: e.x, y: e.y, value: c.type, amount: c.value, quiet });
  },
  _sovereignGrow(boss, type) {
    boss.grown++;
    if (boss.weapons.length < SOVEREIGN_WEAPONS_MAX) {
      const [ox, oy] = SOVEREIGN_SOCKETS[boss.weapons.length];
      boss.weapons.push({ type, ox, oy, fireAt: boss.age + 1.5 });
    }
    this.events.push({ type: 'sovereignGrow', x: boss.x, y: boss.y, value: type, count: boss.weapons.length, grown: boss.grown });
  },
};
