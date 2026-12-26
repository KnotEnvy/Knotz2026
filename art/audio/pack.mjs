import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SR, TAU, applyGain, db, eq, limiterGain, mixStereo, scale, secs } from './lib/dsp.mjs';
import { integrated, punch } from './lib/meter.mjs';
import { f32, loadPieces, readF32 } from './lib/files.mjs';
import { cues } from './sfx/index.mjs';
import loops from './ambience/index.mjs';

const root = resolve(import.meta.dirname, '../..'), cache = join(root, 'artifacts/audio/render'), assets = join(root, 'assets/audio');
export const SYNC = { at: 0.06, length: 0.012, start: 0.12 };
const pulse = t => Math.sin(Math.PI * t / SYNC.length) ** 2 * Math.sin(TAU * (1400 * t + 110000 * t * t)) * 0.7;
const round = (v, k = 1e4) => Math.round(v * k) / k;

const GLOSS = [['pk', 340, 0.7, -2.2], ['hs', 4200, 0.7, 4]];
function finish(name, chans) {
  if (!/^(gun|ui|hit|water)\.|^boom\.(small|medium|large|huge)|^alert\.(lane|flank)|^(player\.lost|critical|intercept)$/.test(name)) eq(chans, ...GLOSS);
  let top = 0; for (const c of chans) for (const v of c) top = Math.max(top, Math.abs(v));
  if (top > 0.89) for (const c of chans) scale(c, 0.89 / top);
  return chans;
}
function encode(name, chans, quality, preview) {
  for (const c of chans) for (let i = 0; i < secs(SYNC.length); i++) c[secs(SYNC.at) + i] = pulse(i / SR);
  const raw = join(cache, name + '.pack.f32'), out = join(assets, name + '.mp3'); f32(raw, chans);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', String(chans.length), '-i', raw, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libmp3lame', '-compression_level', '0', '-q:a', String(quality), '-id3v2_version', '0', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg ' + name + ': ' + r.stderr);
  rmSync(raw); return statSync(out).size;
}
function layout(parts, channels, gap = 0.05) {
  let at = SYNC.start; const places = [];
  for (const p of parts) { places.push(at); at += Math.ceil((p[0].length / SR + gap) * 300) / 300; }
  const out = Array.from({ length: channels }, () => new Float32Array(secs(at + 0.08)));
  parts.forEach((p, i) => { for (let c = 0; c < channels; c++) out[c].set(p[c], secs(places[i])); });
  return { out, places };
}
export async function pack() {
  mkdirSync(assets, { recursive: true });
  const manifest = { sync: SYNC, files: {}, music: {}, cues: {}, ambience: {} }, files = readdirSync(cache), pieces = await loadPieces(), report = [];
  const put = (name, chans, q) => { const bytes = encode(name, chans, q); manifest.files[name] = { channels: chans.length, seconds: round(chans[0].length / SR), bytes }; };
  for (const [name, p] of Object.entries(pieces)) {
    const names = Object.keys(p.sections), data = {};
    for (const s of names) data[s] = Object.fromEntries(p.stems.map(k => [k, readF32(join(cache, `${name}.${s}.${k}.f32`))]));
    const mixes = Object.fromEntries(names.map(s => { const m = [new Float32Array(data[s][p.stems[0]][0].length), new Float32Array(data[s][p.stems[0]][0].length)]; for (const k of p.stems) mixStereo(m, data[s][k]); return [s, m]; }));
    const whole = [0, 1].map(c => { const o = new Float32Array(names.reduce((a, s) => a + mixes[s][c].length, 0)); let at = 0; for (const s of names) { o.set(mixes[s][c], at); at += mixes[s][c].length; } return o; });
    const gain = db(p.loudness - integrated(whole));
    let reduction = 0;
    for (const s of names) { for (const c of mixes[s]) scale(c, gain); const g = limiterGain(mixes[s], db(-1.5)); reduction = Math.min(reduction, 20 * Math.log10(g.reduce((a, b) => Math.min(a, b), 1))); for (const k of p.stems) { for (const c of data[s][k]) scale(c, gain); applyGain(data[s][k], g); } applyGain(mixes[s], g); }
    const beat = 60 / p.bpm, entry = { bpm: p.bpm, beatsPerBar: 4, files: {}, sections: {}, order: p.form.order, loop: p.form.loop || null, ...(p.phases ? { phases: p.phases } : {}) };
    for (const k of p.stems) {
      const { out, places } = layout(names.map(s => data[s][k]), 2), file = 'music-' + name + (p.stems.length > 1 ? '-' + k : ''); put(file, out, p.stems.length > 1 ? 5 : 4); entry.files[k] = file;
      names.forEach((s, i) => { entry.sections[s] = { at: round(places[i], 1e6), bars: p.sections[s].bars, seconds: round(p.sections[s].bars * 4 * beat, 1e6), full: round(data[s][k][0].length / SR, 1e6) }; });
    }
    manifest.music[name] = entry; report.push({ name, loudness: integrated([0, 1].map(c => { const o = []; for (const s of names) o.push(mixes[s][c]); const t = new Float32Array(o.reduce((a, b) => a + b.length, 0)); let at = 0; for (const b of o) { t.set(b, at); at += b.length; } return t; })).toFixed(1), limiter: reduction.toFixed(1) });
    for (const s of names) f32(join(cache, `${name}.${s}.master.f32`), mixes[s]);
  }
  const banks = {};
  for (const [name, c] of Object.entries(cues)) for (let i = 0; i < c.n; i++) {
    const file = files.find(f => f.startsWith(`sfx.${name}.${i}.`)); if (!file) throw new Error('Missing render: ' + name);
    const channels = Number(file.split('.').at(-2)), bank = c.bank === 'ui' && channels === 2 ? 'ui-wide' : c.bank; (banks[bank] ||= { channels, items: [] }).items.push({ name, i, data: finish(name, readF32(join(cache, file), channels)) });
  }
  for (const [bank, b] of Object.entries(banks)) {
    const { out, places } = layout(b.items.map(x => x.data), b.channels, 0.03), file = 'sfx-' + bank; put(file, out, b.channels === 1 ? 3 : 4);
    b.items.forEach((x, k) => { const cue = manifest.cues[x.name] ||= { file, takes: [] }, chans = b.channels === 1 ? [x.data[0], x.data[0]].map(d => { const y = Float32Array.from(d); return scale(y, Math.SQRT1_2); }) : x.data; cue.takes.push([round(places[k], 1e6), round(x.data[0].length / SR, 1e6), round(-punch(chans), 100)]); });
  }
  for (const [name, l] of Object.entries(loops)) {
    const x = readF32(join(cache, `amb.${name}.f32`)), n = x[0].length, pad = secs(0.3), out = x.map(c => { const o = new Float32Array(secs(SYNC.start) + pad + n + pad); for (let i = 0; i < pad + n + pad; i++) o[secs(SYNC.start) + i] = c[(i - pad + n * 2) % n] * Math.min(1, i / 480); return o; });
    put('amb-' + name, out, 5); manifest.ambience[name] = { file: 'amb-' + name, at: round(SYNC.start + pad / SR, 1e6), seconds: n / SR, level: round(-integrated(x), 100) };
  }
  writeFileSync(join(root, 'src/audio/manifest.js'), 'export const MANIFEST = ' + JSON.stringify(manifest, null, 1).replace(/\n\s+(?=-?\d|\])/g, ' ') + ';\n');
  console.table(report); console.table(Object.fromEntries(Object.entries(manifest.files).map(([k, v]) => [k, { s: v.seconds, kB: Math.round(v.bytes / 1024) }])));
  console.log('total MB', (Object.values(manifest.files).reduce((a, f) => a + f.bytes, 0) / 1048576).toFixed(2));
}
