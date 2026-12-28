import { keep } from './lists.js';

const MAX_ESCORTS = 6;
export const ESCORT_PAIR = 2, ESCORT_HITS = 3, ESCORT_FALL = { peels: 0.24, sinks: 1.45, drifts: 3.4 };
const BERTHS = {
  kestrel: [[54, 20], [50, 54], [24, 66]],
  manta: [[60, 18], [54, 52], [24, 62]],
  wraith: [[54, 20], [50, 54], [24, 72]],
};
const TAIL = 66, TAIL_FOCUS = 42;
const HULL = 6, GRACE = 1.6, COVER = 0.8, WELCOME = 1.2, MEND = 14, RAM = 40;
const PULL = [0, 0.4, 0.8, 1], TRAIL = [0, 9, 0, 0];
const WARY = 0.45, SLIP = 24, NEAR = 3, SETTLED = 0.2, LOOKS = 1 / 30, RISK = [0, 0, 0];
const HEED = 0.55, BERTH_ROOM = 5, SWEEP_ROOM = 22;
const COLUMN = [8, 34, 34, 16], ABREAST = [28, 24, 6];
const BEAMS_BUF = [], FIRE_BEAMS = [], BERTH_OUT = [0, 0], SHELTER_OUT = [0, 0], PROBE = { x: 0, y: 0, r: 0 };

export const escorts = {
  _addEscorts(crew = ESCORT_PAIR) {
    const p = this.player, joined = Math.min(crew, MAX_ESCORTS - p.escorts);
    let spare = crew - joined;
    p.escorts += joined;
    this._syncEscortSlots();
    while (spare > 0 && this._mendWorst()) spare--;
    if (joined) this._event('escortJoin', p.x, p.y, p.escorts);
    if (spare >= ESCORT_PAIR) this._increasePower(Math.floor(spare / ESCORT_PAIR));
    this._syncArsenal();
  },
  _mendWorst() {
    const worst = this.player.escortSlots.reduce((a, b) => (b.hp < a.hp ? b : a));
    if (worst.hp >= ESCORT_HITS) return false;
    worst.hp = ESCORT_HITS;
    return true;
  },
  _restEscorts() {
    for (const slot of this.player.escortSlots) slot.hp = ESCORT_HITS;
  },
  _escortsWhole() {
    const p = this.player;
    return p.escorts >= MAX_ESCORTS && p.escortSlots.every(slot => slot.hp >= ESCORT_HITS);
  },
  _escortBerth({ side, rank, hp }, out = null) {
    const p = this.player, late = TRAIL[hp];
    let rx, ry;
    if (!side) {
      rx = p.x;
      ry = p.y + (p.focus ? TAIL_FOCUS : TAIL) + late;
    } else if (p.focus) {
      rx = p.x + side * (20 + rank * 13);
      ry = p.y - 8 - rank * 12 + late;
    } else {
      const pair = BERTHS[p.shipId][rank];
      rx = p.x + side * pair[0];
      ry = p.y + pair[1] + late;
    }
    if (out) {
      out[0] = rx;
      out[1] = ry;
      return out;
    }
    return [rx, ry];
  },
  _syncEscortSlots() {
    const p = this.player, slots = p.escortSlots;
    if (slots.length === p.escorts) return;
    slots.length = Math.min(slots.length, p.escorts);
    while (slots.length < p.escorts) {
      const i = slots.length, side = i % 2 ? 1 : -1;
      slots.push({ x: p.x + side * 90, y: Math.min(900, p.y + 110), vx: 0, side, slip: 0, way: 0, look: (i * LOOKS) / MAX_ESCORTS, rank: i >> 1, hp: ESCORT_HITS, guard: WELCOME, mend: 0, age: 0 });
    }
    this._formUp();
  },
  _formUp() {
    const slots = this.player.escortSlots, half = slots.length >> 1, across = [...slots].sort((a, b) => a.x - b.x);
    for (const [side, crew] of [[-1, across.slice(0, half)], [1, across.slice(across.length - half)]])
      crew
        .sort((a, b) => a.rank - b.rank)
        .forEach((slot, rank) => {
          slot.side = side;
          slot.rank = rank;
        });
    if (slots.length % 2) Object.assign(across[half], { side: 0, rank: half });
  },
  _beamsDue(out = null) {
    const due = out || [];
    due.length = 0;
    const hazards = this.hazards;
    for (let i = 0; i < hazards.length; i++) {
      const o = hazards[i];
      if (o.kind === 'laser' && (o.state === 'fire' || (o.state === 'warn' && o.age >= o.warn - HEED))) due.push(o);
    }
    const lance = this.boss?.lance;
    if (lance && !lance.cancelled && (lance.active || (lance.locked && this.boss.age < lance.firesAt))) due.push(lance);
    return due;
  },
  _beamMeets(beam, x, y, room) {
    if (beam.kind === 'laser') {
      PROBE.x = x;
      PROBE.y = y;
      PROBE.r = room;
      return this._laserTouches(beam, PROBE);
    }
    return Math.abs(x - beam.x) < beam.width / 2 + room && y + room > beam.y;
  },
  _spotClear(beams, x, y) {
    for (let i = 0; i < beams.length; i++) {
      const beam = beams[i];
      if (this._beamMeets(beam, x, y, HULL + (beam.rotating ? SWEEP_ROOM : BERTH_ROOM))) return false;
    }
    return true;
  },
  _shelter(slot, beams, out = null) {
    const p = this.player, way = slot.side || 1, berth = this._escortBerth(slot, BERTH_OUT);
    let rx = berth[0], ry = berth[1];
    if (!this._spotClear(beams, rx, ry)) {
      const sx1 = p.x + slot.side * COLUMN[0], sy1 = p.y + COLUMN[1] + slot.rank * COLUMN[2] + (slot.side > 0 ? COLUMN[3] : 0);
      if (this._spotClear(beams, sx1, sy1)) {
        rx = sx1; ry = sy1;
      } else {
        const sx2 = p.x + way * (ABREAST[0] + slot.rank * ABREAST[1]), sy2 = p.y + ABREAST[2];
        if (this._spotClear(beams, sx2, sy2)) {
          rx = sx2; ry = sy2;
        }
      }
    }
    if (out) {
      out[0] = rx; out[1] = ry;
      return out;
    }
    return [rx, ry];
  },
  _sidestep(slot) {
    const room = HULL + NEAR, held = Math.sign(Math.round(slot.slip / SLIP));
    RISK[0] = RISK[1] = RISK[2] = 0;
    RISK[held + 1] = -SETTLED;
    const bullets = this.bullets, sx = slot.x, sy = slot.y, sslip = slot.slip;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i], dy = b.y - sy;
      if (dy > 40 || dy < -170) continue;
      const dx = b.x - sx;
      if (dx > 90 || dx < -90) continue;
      const bvx = b.vx, bvy = b.vy, v2 = bvx * bvx + bvy * bvy || 1, rr = (room + b.r) * (room + b.r);
      for (let way = -1; way <= 1; way++) {
        const ox = dx - (way * SLIP - sslip), t = -(ox * bvx + dy * bvy) / v2;
        if (t <= 0 || t >= WARY) continue;
        const px = ox + bvx * t, py = dy + bvy * t;
        if (px * px + py * py > rr) continue;
        RISK[way + 1] += 1 + WARY - t;
      }
    }
    return RISK[0] <= RISK[1] && RISK[0] <= RISK[2] ? -1 : RISK[1] <= RISK[2] ? 0 : 1;
  },
  _flyEscorts(h) {
    const p = this.player;
    this._syncEscortSlots();
    if (!p.escorts) return;
    const hasHazards = this.hazards.length > 0 || !!this.boss?.lance;
    const beams = hasHazards ? this._beamsDue(BEAMS_BUF) : (BEAMS_BUF.length = 0, BEAMS_BUF);
    const slots = p.escortSlots;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const target = beams.length ? this._shelter(slot, beams, SHELTER_OUT) : this._escortBerth(slot, BERTH_OUT);
      const tx = target[0], ty = target[1], was = slot.x;
      const k = Math.min(1, h * (15 - slot.rank * 2) * PULL[slot.hp]);
      if ((slot.look -= h) <= 0) {
        slot.look += LOOKS;
        slot.way = this._sidestep(slot);
      }
      slot.slip += (slot.way * SLIP - slot.slip) * Math.min(1, h * 12);
      slot.x += (this._clamp(tx + slot.slip, 12, 528) - slot.x) * k;
      slot.y += (Math.min(ty, 892) - slot.y) * k;
      slot.vx = (slot.x - was) / h;
      slot.age += h;
      slot.guard = Math.max(0, slot.guard - h);
      if (slot.hp < ESCORT_HITS && (slot.mend += h) >= MEND) {
        slot.hp++;
        slot.mend = 0;
      }
    }
    BEAMS_BUF.length = 0;
  },
  _meetEscorts() {
    const p = this.player, crew = p.escortSlots;
    if (!crew.length || p.invuln > 0 || p.roll > 0) return;
    FIRE_BEAMS.length = 0;
    if (this.hazards.length || this.boss?.lance) {
      const due = this._beamsDue(BEAMS_BUF);
      for (let i = 0; i < due.length; i++) {
        const beam = due[i];
        if (beam.active || beam.state === 'fire') FIRE_BEAMS.push(beam);
      }
      BEAMS_BUF.length = 0;
    }
    const bullets = this.bullets;
    let lost = false;
    for (let ci = 0; ci < crew.length; ci++) {
      const slot = crew[ci];
      if (slot.guard > 0) continue;
      let hitBullet = null;
      for (let bi = 0; bi < bullets.length; bi++) {
        const o = bullets[bi];
        if (!o.dead && this._strikesEscort(o, slot)) {
          hitBullet = o;
          break;
        }
      }
      if (hitBullet) {
        hitBullet.dead = true;
        this._hurtEscort(slot);
        if (slot.hp <= 0) lost = true;
        continue;
      }
      const e = this._rammedBy(slot, HULL);
      if (e) {
        this._hurtEscort(slot);
        if (slot.hp <= 0) lost = true;
        if (e.type !== 'boss' && (e.hp -= RAM) <= 0) this._killEnemy(e);
      } else if (FIRE_BEAMS.length) {
        for (let bi = 0; bi < FIRE_BEAMS.length; bi++) {
          if (this._beamMeets(FIRE_BEAMS[bi], slot.x, slot.y, HULL)) {
            this._hurtEscort(slot);
            if (slot.hp <= 0) lost = true;
            break;
          }
        }
      }
    }
    FIRE_BEAMS.length = 0;
    if (lost) this._loseEscorts();
  },
  _strikesEscort(b, slot) {
    const reach = HULL + b.r * 0.68, dy = b.y - slot.y;
    if (dy > reach || dy < -reach) return false;
    const dx = b.x - slot.x;
    return dx * dx + dy * dy < reach * reach;
  },
  _hurtEscort(slot) {
    slot.hp--;
    slot.mend = 0;
    for (const mate of this.player.escortSlots) mate.guard = Math.max(mate.guard, mate === slot ? GRACE : COVER);
    if (slot.hp > 0) this._event('escortHit', slot.x, slot.y, slot.hp).slot = this.player.escortSlots.indexOf(slot);
  },
  _loseEscorts() {
    const p = this.player;
    this._hold('wing');
    p.escortSlots.forEach((slot, i) => {
      if (slot.hp <= 0) Object.assign(this._event('escortDown', slot.x, slot.y, --p.escorts), { slot: i, side: slot.side });
    });
    keep(p.escortSlots, slot => slot.hp > 0);
    this._formUp();
    if (!p.escorts) this._resetEmp();
    this._syncArsenal();
  },
  _fireEscorts(stretch) {
    const p = this.player;
    if (!p.escorts || p.empTime > 0) return;
    p.escortBeat = !p.escortBeat;
    if (!p.escortBeat) return;
    const scale = 2 * (1 + (p.level - 1) * 0.04) * stretch;
    for (const slot of p.escortSlots) {
      const spread = p.focus ? 0 : slot.side * (0.035 + slot.rank * 0.02);
      if (p.shipId === 'kestrel')
        this._shot({
          x: slot.x,
          y: slot.y - 12,
          vx: spread * 870,
          vy: -960,
          r: 3.6,
          damage: 14 * scale,
          kind: 'escort',
          style: 'cannon',
          age: 0,
        });
      else if (p.shipId === 'manta')
        this._shot({ x: slot.x, y: slot.y - 12, vx: spread * 700, vy: -760, r: 3.4, damage: 8 * scale, kind: 'escort', style: 'rocket', age: 0 });
      else
        this._shot({
          x: slot.x,
          y: slot.y - 14,
          vx: 0,
          vy: -1080,
          r: 2.6,
          damage: 6.5 * scale,
          kind: 'escort',
          style: 'rail',
          age: 0,
          pierceRemaining: 2,
          hitIds: [],
        });
    }
  },
};
