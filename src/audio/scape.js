import { MANIFEST } from './manifest.js';
import { amp } from './mixer.js';
import { panOf } from './voices.js';

const PLACES = { 1: 'reef', 2: 'harbour', 3: 'maelstrom', 4: 'swell', 5: 'foundry', 6: 'orbit' }, LAIRS = { 2: 'furnace' }, POURS = { 2: 'downpour' };
const TRIM = { orbit: -2 }, CARD = { reef: -22, harbour: -19, maelstrom: -19, swell: -21.5, foundry: -18, orbit: -21 };
const SLIP = { from: 0.3, low: -37, span: 9 };
const SHIP = { kestrel: 1, manta: 0.8, wraith: 1.2 };
const EVERYWHERE = [...new Set(Object.values(PLACES))], LAIR = [...new Set(Object.values(LAIRS))], RAIN = Object.entries(POURS).map(([stage, name]) => [Number(stage), name]);
export const placeFiles = (stage, boss = false) =>
  [PLACES[stage], POURS[stage], boss && LAIRS[stage], stage < 6 && 'slip', 'engine'].filter(Boolean).map(name => MANIFEST.ambience[name].file);

export class Scape {
  constructor(ctx, mixer, bank) {
    this.ctx = ctx;
    this.mixer = mixer;
    this.bank = bank;
    this.loops = new Map();
  }
  loop(name, t, db, pace = 0.45) {
    const data = MANIFEST.ambience[name], entry = this.bank.get(data.file);
    let l = this.loops.get(name);
    if (!l) {
      if (!entry || db <= -60) return null;
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain(), pan = this.ctx.createStereoPanner(),
        start = entry.start + data.at;
      source.buffer = entry.buffer;
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = start + data.seconds;
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(pan);
      pan.connect(this.mixer.bus(data.file === 'amb-downpour' ? 'ambience' : 'place'));
      source.start(t, start);
      l = { source, gain, pan, db: -99, trim: data.level, rate: 1 };
      this.loops.set(name, l);
    }
    if (db !== l.db) {
      l.db = db;
      l.gain.gain.setTargetAtTime(db <= -60 ? 0 : amp(db + l.trim), t, pace);
      l.quietAt = db <= -60 ? t + 3 : null;
    }
    if (l.quietAt && t > l.quietAt) {
      l.source.stop(t);
      l.source.onended = () => {
        l.source.disconnect();
        l.gain.disconnect();
        l.pan.disconnect();
      };
      this.loops.delete(name);
      return null;
    }
    return l;
  }
  update(s, t) {
    const flying = s.screen === 'play' || s.screen === 'pause',
      fresh = s.card || (flying && s.stageTime < 6 && !s.practice),
      calm = !s.boss && s.warning < 0 && (s.interlude >= 0 || (s.enemies < 3 && s.bullets < 6)),
      air = s.falling ? (s.stage === 2 ? -19 : -29) : s.stage === 4 && s.interlude >= 0 ? -21 : s.card ? (s.ringing > 0.3 ? -22 : CARD[PLACES[s.stage]]) : fresh ? -20 : calm ? -17 : -20,
      place = flying ? PLACES[s.stage] : 'reef', away = s.outcome === 'victory' && s.screen === 'end' ? -16 : -26;
    for (const name of EVERYWHERE)
      this.loop(name, t, name === place ? (flying ? air + (TRIM[name] ?? 0) : away) : -60, s.card || s.falling ? 0.2 : fresh ? 0.25 : calm ? 0.9 : 0.45);
    for (const name of LAIR) this.loop(name, t, flying && s.boss && name === LAIRS[s.stage] ? -23 : -60);
    const storm = Math.min(1, Math.max(0, (s.stageTime - 3) / 55)), pour = s.falling ? -30 : s.card ? -27 : -27 + 4 * storm;
    for (const [stage, name] of RAIN) this.loop(name, t, flying && s.stage === stage ? Math.round(pour * 4) / 4 : -60, s.falling ? 0.2 : 0.6);
    const fast = Math.max(0, (s.thrust - SLIP.from) / (1 - SLIP.from));
    if (!s.paused) this.speed = (this.speed ?? 0) + (fast - (this.speed ?? 0)) * (fast > (this.speed ?? 0) ? 0.12 : 0.05);
    const slip = this.loop('slip', t, flying && !s.outcome && s.stage < 6 && this.speed > 0.04 ? Math.round((SLIP.low + SLIP.span * this.speed) * 2) / 2 : -60, 0.12);
    const engine = this.loop('engine', t, flying && !s.outcome ? -27 : -60);
    if (engine && s.player && !s.paused) {
      const rate = (SHIP[s.ship] ?? 1) * (1 + 0.05 * s.thrust);
      if (Math.abs(rate - engine.rate) > 0.004) {
        engine.rate = rate;
        engine.source.playbackRate.setTargetAtTime(rate, t, 0.12);
      }
      const side = panOf(s.player.x) * 0.6;
      if (slip && side !== slip.side) slip.pan.pan.setTargetAtTime((slip.side = side), t, 0.1);
      if (side !== engine.side) engine.pan.pan.setTargetAtTime((engine.side = side), t, 0.1);
    }
  }
}
