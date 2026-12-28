import { GROUND } from './constants.js';

export const POSTMAN = { from: -56, row: 330, rise: 15, bob: 7, speeds: [64, 104, 150], sack: 150, first: 1.7, spare: 1, aghast: 0.7, letters: 7, fling: 150, fall: 92, bump: 0.8, hop: 330, climb: 420, tier: 3 };
export const CRANE = {
  at: [446, 2180], arm: 208, squat: 0.72, reach: [66, 204], cable: 50, crate: [40, 28], grip: 5, wire: 100, seen: 64, heave: 0.55, swing: 1, sway: 58, beat: 2.5, follow: 150, low: 640,
  haul: 1, fall: 0.42, drop: 26, crush: 104, weight: 2600, head: 42, wave: 330, spread: 250, medals: 10, value: 3200,
};
export const SLEEPERS = {
  count: 7, row: 1188, from: 142, to: 402, sag: 26, near: 150, shows: 64, yawn: 0.95, elbow: [0.62, 0.36], hp: 900, bare: 0.3, tumble: 1.05, drop: 150, lean: 74, meet: 30, daze: 0.45, bounce: 120, wake: 0.3,
  speed: 330, steer: 2, hunt: 1.3, shot: 215, medals: 2,
};
export const CAST_ONE = {
  postman: { update: '_updatePostman', hurt: '_rob' },
  crane: { update: '_updateCrane', hurt: '_dent' },
  roost: { update: '_updateRoost' },
  sleeper: { update: '_updateSleeper', hurt: '_rouse', fall: '_lull' },
};
export const CAST_ONE_SPECS = { postman: [POSTMAN.sack, 28, 0, 0], crane: [950, 40, GROUND, 0], roost: [1, 10, GROUND, 0], sleeper: [SLEEPERS.hp, 15, GROUND, 420] };

const smooth = k => k * k * (3 - 2 * k);

export const castOne = {
  _sendPostman() {
    const P = POSTMAN, side = this.player.x < 270 ? -1 : 1;
    this._tell(side > 0 ? 26 : 514, P.row, side, 0, 1);
    return this._enter('postman', side > 0 ? P.from : 540 - P.from, P.row, { side, state: 'round', sacks: 3, robbed: P.first - P.spare, bumped: -9, pace: 0, w: 42, h: 27 });
  },
  _updatePostman(e, h, p) {
    const P = POSTMAN, t = e.age - e.since, x = e.x, y = e.y;
    if (e.state === 'away') {
      e.x += e.side * P.speeds[2] * h;
      e.y -= (P.hop * Math.exp(-3 * t) + P.climb * Math.min(1, t * 0.9)) * h;
      if (e.y < -60) e.dead = true;
    } else {
      const want = P.speeds[3 - e.sacks] * (e.state === 'aghast' ? 0.45 : 1);
      e.pace += (want - e.pace) * Math.min(1, h * 5);
      e.x += e.side * e.pace * h;
      e.y += (P.bob * Math.cos(e.age * 2.1) - P.rise) * h;
      if (e.state === 'aghast' && t >= P.aghast) this._turn(e, 'hurry', false);
      if ((e.x - 270) * e.side > 330) e.dead = true;
      else if (e.age - e.bumped > P.bump && this._craftTouches(e)) {
        e.bumped = e.age;
        this._event('postman', e.x, e.y, 'bump');
        this._tearSack(e);
      }
    }
    this._track(e, h, x, y);
  },
  _rob(e, amount) {
    if (e.state === 'away') return 0;
    if (e.hp > amount) return amount;
    if (e.age - e.robbed < POSTMAN.spare) e.hp = 1;
    else this._tearSack(e);
    return 0;
  },
  _tearSack(e) {
    const P = POSTMAN, route = { total: P.letters, left: P.letters };
    e.robbed = e.age;
    e.hp = e.maxHp;
    e.sacks--;
    for (let i = 0; i < P.letters; i++) {
      const a = (i / (P.letters - 1) - 0.5) * 2;
      this.medals.push({ x: e.x, y: e.y + 16, vx: a * P.fling, vy: P.fall + (i % 3) * 14, age: 0, tier: P.tier, route, laid: true, flutter: 1 + i * 1.7 });
    }
    this._growChain(0.13);
    e.phasing = !e.sacks;
    this._turn(e, e.sacks ? 'aghast' : 'away', false);
    this._event('postman', e.x, e.y, e.sacks ? 'sack' : 'away').left = e.sacks;
  },

  _raiseCrane() {
    const C = CRANE, [x, row] = C.at, by = GROUND * this.stageTime - (row - 450) * 2;
    return this._enter('crane', x, by - C.arm, { state: 'doze', bx: x, by, turn: 1, want: x - C.reach[1], swing: 0, wire: C.wire * this._hpScale, wave: 0, phasing: true, shapes: [[0, 0, ...C.crate]], w: C.crate[0], h: C.crate[1] });
  },
  _jib(e) {
    const { arm, squat } = CRANE, a = (e.turn * Math.PI) / 2;
    return [e.bx - arm * Math.cos(a), e.by - arm * squat * Math.sin(a)];
  },
  _updateCrane(e, h, p) {
    const C = CRANE, t = e.age - e.since;
    e.by += GROUND * h;
    if (e.state === 'drop' || e.state === 'empty') {
      e.y += GROUND * h;
      this._dropCrate(e, h, p, t);
      return;
    }
    const out = e.state === 'swing' || e.state === 'hold';
    if (out) {
      const want = this._clamp(p.x, e.bx - C.reach[1], e.bx - C.reach[0]);
      e.want += this._clamp(want - e.want, -C.follow * h, C.follow * h);
    }
    const far = (Math.acos((e.bx - e.want) / C.arm) * 2) / Math.PI;
    if (e.state === 'doze' && e.by > C.seen) this._turn(e, 'heave');
    else if (e.state === 'heave' && t >= C.heave) {
      e.phasing = false;
      this._turn(e, 'swing');
    } else if (e.state === 'swing') {
      e.turn = 1 + (far - 1) * smooth(Math.min(1, t / C.swing));
      if (t >= C.swing) this._turn(e, 'hold', false);
    } else if (e.state === 'hold') {
      e.turn = far;
      if (e.by > C.low) {
        e.phasing = true;
        this._turn(e, 'haul', false);
      }
    } else if (e.state === 'haul') e.turn += (1 - e.turn) * Math.min(1, (h * 3) / C.haul);
    const [x, y] = this._jib(e);
    if (out) e.swing += h;
    const ease = Math.min(1, e.swing);
    e.tip = [x, y];
    e.x = x + C.sway * ease * Math.sin(e.swing * C.beat);
    e.y = y + C.cable + 6 * ease * Math.cos(e.swing * C.beat * 2);
    if (e.state === 'hold') this._fray(e);
  },
  _fray(e) {
    const C = CRANE, [x, y] = e.tip, top = e.y - C.crate[1];
    for (const shot of this.shots) {
      if (shot.dead || shot.y < y || shot.y > top || shot.hitIds?.includes(-e.id)) continue;
      const k = (shot.y - y) / (top - y);
      if (Math.abs(shot.x - x - (e.x - x) * k) > C.grip + (shot.hitR || shot.r)) continue;
      this._spend(shot, -e.id, shot.kind === 'torpedo');
      e.wire -= shot.damage;
      if (this._cueReady('wire', 0.09)) this._event('crane', shot.x, shot.y, 'twang');
      if (e.wire <= 0) {
        this._letGo(e);
        return;
      }
    }
  },
  _dent(e, amount) {
    if (e.state === 'drop' || e.state === 'empty' || e.phasing) return 0;
    if (e.hp > amount) return amount;
    this._letGo(e);
    return 0;
  },
  _letGo(e) {
    e.phasing = true;
    this._turn(e, 'drop');
  },
  _dropCrate(e, h, p, t) {
    const C = CRANE;
    if (e.state === 'drop') {
      e.y += (C.drop / C.fall) * h;
      if (t < C.fall) return;
      this._turn(e, 'empty', false);
      this._awardScore(Math.round(C.value * this.combo));
      this._growChain(0.3);
      this._payMedals(e, C.medals);
      let crushed = 0;
      for (const o of this.enemies) {
        if (o === e || o.dead || o.hidden || o.phasing || o.type === 'boss' || Math.hypot(o.x - e.x, o.y - e.y) > C.crush) continue;
        crushed++;
        this._damageEnemy(o, C.weight, 'blast', e.x, e.y);
        o.flash = 1;
        if (o.hp <= 0) this._killEnemy(o);
      }
      this._event('crane', e.x, e.y, 'splash').crushed = crushed;
      if (p.roll <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < C.head) this._hurtPlayer(e.x, e.y);
    } else if (e.wave < C.spread) {
      e.wave += C.wave * h;
      this._turnToMedals(b => (b.x - e.x) ** 2 + (b.y - e.y) ** 2 < e.wave * e.wave);
    }
  },

  _hangRoost() {
    const S = SLEEPERS, y = GROUND * this.stageTime - (S.row - 450) * 2, mid = (S.count - 1) / 2;
    const roost = this._enter('roost', (S.from + S.to) / 2, y, { phasing: true });
    const row = Array.from({ length: S.count }, (_, slot) => {
      const k = slot / mid - 1;
      return this._enter('sleeper', S.from + ((S.to - S.from) * (slot + 0.5)) / S.count, y + S.sag * (1 - k * k), { state: 'asleep', asleep: true, roost: roost.id, slot, snores: slot === 2 });
    });
    return row[mid];
  },
  _updateRoost(e, h) {
    e.y += GROUND * h;
  },
  _wakeSleeper(e) {
    if (!e || !e.asleep) return;
    e.asleep = false;
    this._turn(e, 'yawn');
  },
  _startle(e) {
    const roost = this._enemyById(e.roost);
    if (!roost || roost.stirred || e.y < SLEEPERS.shows) return;
    roost.stirred = e.first = true;
    this._wakeSleeper(e);
  },
  _bedfellow(e, way) {
    return this.enemies.find(o => o.type === 'sleeper' && !o.dead && o.roost === e.roost && o.slot === e.slot + way);
  },
  _updateSleeper(e, h, p) {
    const S = SLEEPERS, t = e.age - e.since, x = e.x, y = e.y;
    if (e.state === 'asleep' || e.state === 'yawn') {
      e.y += GROUND * h;
      if (e.asleep) {
        if (Math.hypot(p.x - e.x, p.y - e.y) < S.near) this._startle(e);
      } else {
        if (t >= S.elbow[e.first ? 0 : 1] && !e.told) {
          e.told = true;
          for (const way of [-1, 1]) this._wakeSleeper(this._bedfellow(e, way));
        }
        if (t >= S.yawn) this._unfold(e, 'tumble');
      }
    } else if (e.state === 'tumble') this._tumble(e, h, t);
    else if (e.state === 'daze') {
      e.x += e.kick * Math.exp(-4 * t) * h;
      e.y += 40 * h;
      if (t >= S.daze) this._turn(e, 'glare');
    } else if (e.state === 'glare') {
      e.y += 20 * h;
      e.course = Math.atan2(p.y - e.y, p.x - e.x);
      if (t >= S.wake) {
        this._turn(e, 'hunt', false);
        e.fireAt = e.age + 0.12;
      }
    } else {
      if (t < S.hunt && e.y < p.y - 60) e.course = this._turnTowards(e.course, e, p, S.steer * h);
      this._fly(e, h, e.course, S.speed * Math.min(1, 0.35 + t * 1.4));
      if (e.age >= e.fireAt) {
        if (e.slot % 2 && this._mayFire(e, p)) this._aimed(e.x, e.y + 8, p.x, p.y, S.shot, 'amber', 4.5);
        e.fireAt = Infinity;
      }
      return;
    }
    this._track(e, h, x, y);
  },
  _tumble(e, h, t) {
    const S = SLEEPERS, mate = this._bedfellow(e, e.slot % 2 ? -1 : 1), way = e.slot % 2 ? -1 : 1;
    e.x = this._clamp(e.x + way * S.lean * Math.sin(Math.min(1, t / S.tumble) * Math.PI) * h, 24, 516);
    e.y += S.drop * Math.min(1, t * 2.5) * h;
    if (mate && (mate.state === 'tumble' || mate.state === 'yawn') && Math.abs(mate.x - e.x) < S.meet && Math.abs(mate.y - e.y) < S.meet && t > 0.15) {
      for (const [o, side] of [[e, -way], [mate, way]]) {
        Object.assign(o, { told: true, kick: side * S.bounce * 2 });
        if (o.state === 'yawn') this._unfold(o);
        this._turn(o, 'daze', false);
      }
      this._event('sleeper', (e.x + mate.x) / 2, (e.y + mate.y) / 2, 'bump');
    } else if (t >= S.tumble) this._turn(e, 'glare');
  },
  _unfold(e, state) {
    e.maxHp *= SLEEPERS.bare;
    e.hp = Math.min(e.hp, e.maxHp);
    if (state) this._turn(e, state);
  },
  _rouse(e, amount) {
    if (!e.asleep) return amount;
    this._startle(e);
    return 0;
  },
  _lull(e) {
    if (e.state !== 'yawn' || e.told) return;
    const row = this.enemies.filter(o => o.type === 'sleeper' && !o.dead && o.roost === e.roost), left = row.filter(o => o.asleep).length;
    this._growChain(0.2);
    if (!left || row.some(o => o.state === 'yawn' && !o.told)) return;
    this._payMedals(e, left * SLEEPERS.medals);
    this._event('sleeper', e.x, e.y, 'lull').left = left;
  },
};
