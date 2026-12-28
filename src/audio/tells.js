import { panOf } from './voices.js';

export const MIDBOSS = { 1: 'grapnel', 2: 'dropforge', 3: 'rod' };
const HOLED = [0.26, 0.2, 0.14, 0.09, 0.05];
const EASE = 7, HEAVY = 0.7, SPACE = 2.6, AIM_SPACE = 4.6, AFTER_CALL = 1.3, BRIEF = { offset: 0.08, edge: 0.002, rate: 1.25 };
const STRAIGHT = new Set(['escort', 'sidewinder']);

const BOSSES = {
  1: (w, b) =>
    w.aiming(b, tell => {
      if (tell.includes('b')) w.call('vesper.main', b.x);
      if (/[lr]/.test(tell)) w.call('vesper.side', b.x);
      return b.phase === 1 ? tell.length > 1 : tell.includes('a');
    }),
  2: (w, b) =>
    w.aiming(b, tell => {
      w.call('aurelia.tell', b.x);
      return tell.includes('t');
    }),
  3: (w, b) => {
    if (b.age >= 2.1 && b.age < 2.5 && w.once('wake', true)) w.say('crown.wake', b.x);
    w.aiming(b, tell => {
      w.call('crown.tell', b.x);
      return tell.includes('s');
    });
    if (w.once('lance', b.lance) && b.lance && !b.lance.locked && !b.lance.cancelled) w.say('crown.seek', b.lance.x);
  },
  4: (w, b) => {
    if (b.phase === 1 && w.near('fireAt', 0.45)) {
      w.say('leviathan.tell', b.x);
      if (!b.turretsAlive && b.salvo % 2) w.aim(b.x);
    }
    if (b.phase === 2 && w.near('wallAt', 0.8)) w.say('leviathan.ready', b.x - b.broadsideSide * 170);
    if (b.phase === 2 && w.near('torpedoAt', 0.72)) w.say('leviathan.ready', b.x, { rate: 1.4, gain: -2 });
    if (b.phase > 1 && w.near('voidAt', 0.5)) w.aim(b.x);
    let holes = 0;
    for (let i = 0; i < HOLED.length; i++) if (b.hp < b.maxHp * HOLED[i]) holes++;
    if (w.once('holes', holes) && holes) w.sounds.play('boss.burst', { x: b.x, gain: -9 + holes });
    if (b.phase === 3 && b.core >= 1 && b.age >= (w.beat ?? 0)) {
      w.beat = b.age + (b.guard ? 0.8 : 1.05);
      w.say('leviathan.beat', b.x);
    }
  },
  5: (w, b) => {
    if (b.phase === 1 && w.near('fireAt', 0.5)) {
      w.say('halcyon.tell', b.x);
      if (!b.baysAlive || b.salvo % 2) w.aim(b.x);
    }
    if (b.phase === 3 && w.near('rowAt', 0.55)) w.say('halcyon.tell', b.x, { rate: 0.8 });
    if (b.phase > 1 && !(b.phase === 3 && b.guard) && w.near('aimAt', 0.5)) w.aim(b.x);
  },
  6: (w, b) => {
    if (b.phase === 1 && (b.memory || b.rank > 0 || !b.escortsAlive) && w.near('aimAt', 0.5)) w.aim(b.x);
    if (b.phase < 3 || !b.guard) {
      if (w.near('mirrorAt', 0.55)) {
        const next = b.phase === 2 ? ((b.volley2 || 0) + 1) % 3 : 1;
        w.say(['sovereign.eye', 'sovereign.tell', 'sovereign.crack'][next], b.x);
        if (!next) w.aim(b.x);
      }
    }
    for (const gun of b.weapons ?? [])
      if (!STRAIGHT.has(gun.type) && gun.fireAt > b.age && gun.fireAt - b.age < 0.4 && w.once(gun, gun.fireAt)) w.aim(b.x + gun.ox);
    if (b.phase < 3) return;
    if (w.near('ringAt', 0.58)) w.say('sovereign.eye', b.x);
    if (w.near(b.guard ? 'curtainAt' : 'rowAt', 0.56)) w.say('sovereign.crack', b.x);
  },
};

export class Tells {
  constructor(sounds) {
    this.sounds = sounds;
    this.boss = null;
    this.last = new Map();
    this.minis = new WeakMap();
    this.marks = new WeakSet();
    this.called = this.aimed = -9;
    this.hushed = false;
  }
  say(name, x, options) {
    return this.sounds.play(name, { x, ...options, gain: (options?.gain ?? 0) - (options?.ease ?? EASE) * this.sounds.tire(name, 0.22, 4) });
  }
  aim(x) {
    const { age, phase } = this.boss;
    if (phase === this.aimedIn && age - this.aimed < AIM_SPACE) {
      this.sounds.play('alert.aim', { x, ...BRIEF });
      return;
    }
    this.aimed = age;
    this.aimedIn = phase;
    this.say('alert.aim', x, { ease: 2.5 });
  }
  once(key, value) {
    if (this.last.get(key) === value) return false;
    this.last.set(key, value);
    return true;
  }
  near(key, lead) {
    const { age } = this.boss, at = Math.max(this.boss[key] || 0, 3.6);
    return at > age && at - age <= lead && this.once(key, this.boss[key]);
  }
  call(name, x) {
    if (!this.hushed) this.say(name, x);
  }
  aiming(boss, voice) {
    if (!this.once('tell', boss.tell || null) || !boss.tell) return;
    this.hushed = boss.phase > 1 && boss.age - this.called < SPACE;
    if (!this.hushed) this.called = boss.age;
    if (voice(boss.tell)) this.aim(boss.x);
  }
  mini(e, stage) {
    const name = MIDBOSS[stage], volley = e.volley || 0;
    let m = this.minis.get(e);
    if (!m) {
      this.minis.set(e, (m = { volley, told: -1, hurt: e.hurt || 0 }));
      this.say(name + '.come', e.x, e.fromX === undefined || stage !== 2 ? {} : { sweep: [panOf(e.fromX), panOf(e.baseX)] });
    }
    if ((e.hurt || 0) > m.hurt) {
      m.hurt = e.hurt;
      this.say(name + '.reel', e.x, { gain: m.hurt - 1 });
    }
    if (volley % 2 && m.told !== volley && e.y < 680 && e.fireAt - e.age < HEAVY) {
      m.told = volley;
      this.say(name + '.tell', e.x);
    }
    if (volley !== m.volley) {
      m.volley = volley;
      if (volley && volley % 2 === 0) this.say(name + '.fire', e.x);
    }
  }
  watch(game, s) {
    const { sounds } = this;
    for (const mark of game.tells ?? [])
      if (!(mark.age < 0) && mark.kind !== 'heron' && !this.marks.has(mark)) {
        this.marks.add(mark);
        if (mark.dy < 0) this.say('alert.behind', mark.x, { ease: 2, delay: sounds.told === sounds.now && sounds.has('hunters') ? AFTER_CALL : 0 });
        else this.say(mark.dy > 0 ? 'alert.dive' : 'alert.flank', mark.x);
      }
    if (MIDBOSS[s.stage]) for (const e of game.enemies ?? []) if (e.type === 'mini' && !e.dead) this.mini(e, s.stage);
    const boss = s.boss ? game.boss : null;
    if (boss !== this.boss) {
      this.boss = boss;
      this.last.clear();
      this.beat = 0;
      this.called = this.aimed = -9;
    }
    if (boss) BOSSES[s.stage]?.(this, boss);
  }
}
