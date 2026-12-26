import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MANIFEST } from '../../src/audio/manifest.js';
import { CUES } from '../../src/audio/cues.js';
import { findStart } from '../../src/audio/bank.js';
import { keysOf } from '../../src/audio/score.js';

const root = resolve(import.meta.dirname, '../..'), out = resolve(process.argv[2] || join(root, 'artifacts/audio/listen')), RATE = 48000;
mkdirSync(out, { recursive: true });
const run = (args, input) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { input, maxBuffer: 1 << 30 }); if (r.status !== 0) throw new Error(String(r.stderr)); return r.stdout; };
const decoded = new Map();
function open(key) {
  if (!decoded.has(key)) { const [file, range] = key.split('@'), all = readFileSync(join(root, 'assets/audio', file + '.mp3')), [from, length] = range ? range.split('+').map(Number) : [0, all.length], raw = run(['-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', String(RATE), '-'], all.subarray(from, from + length)), x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), left = Float32Array.from({ length: x.length / 2 }, (_, i) => x[2 * i]); decoded.set(key, { x, start: findStart(left.subarray(0, 12000), RATE) }); }
  return decoded.get(key);
}
class Tape {
  constructor() { this.x = new Float32Array(RATE * 2 * 420); this.end = 0; }
  add(file, at, from, seconds, gain = 1, fade = 0) { const { x, start } = open(file), src = Math.round((start + from) * RATE), dst = Math.round(at * RATE), n = Math.round(seconds * RATE), edge = fade * RATE; for (let i = 0; i < n * 2; i++) this.x[dst * 2 + i] += (x[src * 2 + i] || 0) * gain * (edge ? Math.min(1, (i >> 1) / edge, (n - (i >> 1)) / edge) : 1); this.end = Math.max(this.end, dst + n); }
  save(name) { const x = this.x.subarray(0, this.end * 2); run(['-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '256k', join(out, name + '.mp3')], Buffer.from(x.buffer, 0, x.byteLength)); }
}
const amp = db => 10 ** (db / 20), clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, list = [];
for (const [name, p] of Object.entries(MANIFEST.music)) {
  const order = p.phases ? [p.order[0], ...Object.values(p.phases).flat()] : [...p.order, ...(p.loop === null || p.order.length === 1 ? [] : [p.order[p.loop]])], tape = new Tape(), marks = []; let at = 0;
  for (const s of order) { const e = p.sections[s]; e.chunks.forEach((c, i) => { for (const key of keysOf(name, s, i)) tape.add(key, at + c.at, MANIFEST.sync.start, c.full); }); marks.push(clock(at) + ' ' + s); at += e.seconds; }
  tape.save('music-' + name); list.push(`music-${name}.mp3  ${p.bpm} bpm  ${marks.join(', ')}`);
}
const reel = new Tape(), marks = []; let at = 0.5;
for (const [name, cue] of Object.entries(CUES)) {
  if (/\.(loop|loop\.hi|run|tail)$/.test(name)) continue;
  const { file, takes } = MANIFEST.cues[name], gain = trim => amp(cue.level + trim - 3); marks.push(clock(at) + '  ' + name + (takes.length > 1 ? ` (${takes.length} takes)` : ''));
  if (name.startsWith('gun.')) {
    const part = (suffix, k = 0) => ({ level: CUES[name + suffix].level, take: MANIFEST.cues[name + suffix].takes[k] }), sound = ({ level, take: [from, seconds, trim] }, t, length = seconds, fade = 0) => reel.add(file, t, from, length, amp(level + trim - 3), fade);
    for (const [k, loop] of ['.loop', '.loop.hi'].entries()) { sound(part('', k), at); sound(part(loop), at + 0.03, 1, 0.3); sound(part('.run'), at + 0.8, 3.2, 0.3); sound(part('.tail', k), at + 4); at += 5.4; }
    continue;
  }
  for (const [from, seconds, trim] of takes.slice(0, 3)) { reel.add(file, at, from, seconds, gain(trim)); at += Math.max(0.35, seconds * 0.85) + 0.1; } at += 0.35;
}
reel.save('effects-reel');
writeFileSync(join(out, 'README.txt'), `Music (every layer at full)\n${list.join('\n')}\n\neffects-reel.mp3: each cue at its in-game relative level, up to three takes; guns as a held burst with its opening shot and release, first at low level, then at level 8 and up\n${marks.join('\n')}\n`);
console.log(out, clock(reel.end / RATE));
