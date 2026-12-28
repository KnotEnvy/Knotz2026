import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SR, TAU, applyGain, db, eq, limiterGain, mixStereo, scale, secs } from './lib/dsp.mjs';
import { integrated, punch } from './lib/meter.mjs';
import { f32, loadPieces, readF32 } from './lib/files.mjs';
import { cues, parts } from './sfx/index.mjs';
import loops from './ambience/index.mjs';

const root = resolve(import.meta.dirname, '../..'), cache = join(root, 'artifacts/audio/render'), assets = join(root, 'assets/audio');
const SYNC = { at: 0.06, length: 0.012, start: 0.2 };
const pulse = t => Math.sin(Math.PI * t / SYNC.length) ** 2 * Math.sin(TAU * (1400 * t + 110000 * t * t)) * 0.7;
const round = (v, k = 1e4) => Math.round(v * k) / k;

const GLOSS = [['pk', 340, 0.7, -2.2], ['hs', 4200, 0.7, 4]];
function finish(name, chans) {
  if (!/^(gun|ui|hit|water|pass|fall|near)\.|^(stamp|gull)$|^boom\.(small|medium|large|huge)|^alert\.(lane|aim|dive|climb|behind|flank)|^(player\.lost|critical|intercept|thunder|reactor\.break)$|^(plate|place|card|hull|vesper|aurelia|crown|leviathan|halcyon|sovereign|mirror|grapnel|dropforge|rod)\.|^(alert\.boss|boss\.(phase|last|burst|end)|hit\..*|intercept|brush|medal|medal\.pour|shot\..*|boss\.shot)$/.test(name)) eq(chans, ...GLOSS);
  let top = 0; for (const c of chans) for (const v of c) top = Math.max(top, Math.abs(v));
  if (top > 0.89) for (const c of chans) scale(c, 0.89 / top);
  return chans;
}
function mp3(chans, quality, rate = SR) {
  for (const c of chans) for (let i = 0; i < secs(SYNC.length); i++) c[secs(SYNC.at) + i] = pulse(i / SR);
  const x = new Float32Array(chans[0].length * chans.length); chans.forEach((c, k) => { for (let i = 0; i < c.length; i++) x[i * chans.length + k] = c[i]; });
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', String(chans.length), '-i', '-', '-ar', String(rate), '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libmp3lame', '-compression_level', '0', '-q:a', String(quality), '-id3v2_version', '0', '-f', 'mp3', '-write_xing', '0', '-'], { input: Buffer.from(x.buffer), maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr);
  return r.stdout;
}
function encode(file, chans, quality, rate) { return { file, bytes: mp3(chans, quality, rate), info: { seconds: round(chans[0].length / SR), ...(rate ? { rate } : {}) } }; }
function layout(parts, channels, gap = 0.05) {
  let at = SYNC.start; const places = [];
  for (const p of parts) { places.push(at); at += Math.ceil((p[0].length / SR + gap) * 300) / 300; }
  const out = Array.from({ length: channels }, () => new Float32Array(secs(at + 0.08)));
  parts.forEach((p, i) => { for (let c = 0; c < channels; c++) out[c].set(p[c], secs(places[i])); });
  return { out, places };
}
const CHUNK_BARS = 8, SEAM = 0.02, LEAD = 0.1;
function chunks(section, bars, beat) {
  const n = section[0].length, count = Math.ceil(bars / CHUNK_BARS), size = secs(CHUNK_BARS * 4 * beat), seam = secs(SEAM);
  return Array.from({ length: count }, (_, i) => {
    const from = i * size, last = i === count - 1, to = last ? n : from + size + seam;
    return { at: round(from / SR, 1e6), seconds: round(last ? bars * 4 * beat - from / SR : size / SR, 1e9), data: section.map(c => { const x = c.slice(from, to); for (let k = 0; k < seam; k++) { if (i) x[k] *= k / seam; if (!last) x[x.length - 1 - k] *= k / seam; } return x; }) };
  });
}
const peakDb = x => 20 * Math.log10(x.reduce((a, c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), a), 1e-9));
function trimTail(mix, stems, length) {
  const w = secs(0.02); let end = mix[0].length;
  while (end - w > length + secs(0.3) && peakDb(mix.map(c => c.subarray(end - w, end))) < -43) end -= w;
  const cut = c => { const x = c.slice(0, end); if (end < c.length) for (let i = 0; i < 4 * w; i++) x[end - 1 - i] *= i / (4 * w); return x; };
  return [mix.map(cut), stems.map(s => s.map(cut))];
}
async function packMusic(name) {
  const p = (await loadPieces())[name], names = Object.keys(p.sections), data = {}, file = 'music-' + name, parts = []; let offset = 0;
  for (const s of names) data[s] = Object.fromEntries(p.stems.map(k => { const x = readF32(join(cache, `${name}.${s}.${k}.f32`)); return [k, p.master ? eq(x, ...p.master) : x]; }));
  const mixes = Object.fromEntries(names.map(s => { const m = [new Float32Array(data[s][p.stems[0]][0].length), new Float32Array(data[s][p.stems[0]][0].length)]; for (const k of p.stems) mixStereo(m, data[s][k]); return [s, m]; }));
  const joined = () => [0, 1].map(c => { const o = new Float32Array(names.reduce((a, s) => a + mixes[s][c].length, 0)); let at = 0; for (const s of names) { o.set(mixes[s][c], at); at += mixes[s][c].length; } return o; });
  const gain = db(p.loudness - integrated(joined())), beat = 60 / p.bpm, entry = { file, bpm: p.bpm, stems: p.stems, sections: {}, order: p.form.order, loop: p.form.loop ?? null, ...(p.phases ? { phases: p.phases } : {}) };
  let reduction = 0;
  for (const s of names) {
    for (const c of mixes[s]) scale(c, gain); const g = limiterGain(mixes[s], db(-1.5)); reduction = Math.min(reduction, 20 * Math.log10(g.reduce((a, b) => Math.min(a, b), 1)));
    for (const k of p.stems) { for (const c of data[s][k]) scale(c, gain); applyGain(data[s][k], g); } applyGain(mixes[s], g);
    const { skip = 0 } = p.sections[s], bars = p.sections[s].bars - skip;
    if (skip) for (const list of [mixes[s], ...p.stems.map(k => data[s][k])]) list.forEach((x, i) => { list[i] = x.slice(secs(skip * 4 * beat)); for (let q = 0; q < secs(0.008); q++) list[i][q] *= q / secs(0.008); });
    const [mix, trimmed] = trimTail(mixes[s], p.stems.map(k => data[s][k]), secs(bars * 4 * beat)); mixes[s] = mix; p.stems.forEach((k, i) => { data[s][k] = trimmed[i]; });
    const cut = Object.fromEntries(p.stems.map(k => [k, chunks(data[s][k], bars, beat)]));
    entry.sections[s] = { seconds: round(bars * 4 * beat, 1e9), chunks: cut[p.stems[0]].map((c, i) => ({ at: c.at, seconds: c.seconds, full: round(c.data[0].length / SR, 1e6), bytes: Object.fromEntries(p.stems.filter(k => peakDb(cut[k][i].data) > -70).map(k => { const { out } = layout([cut[k][i].data], 2), bytes = mp3(out, p.stems.length > 1 || p.phases ? 6 : 5), place = [offset, bytes.length]; parts.push(bytes); offset += bytes.length; return [k, place]; })) })) };
    f32(join(cache, `${name}.${s}.master.f32`), mixes[s]);
  }
  return { file, bytes: Buffer.concat(parts), info: { seconds: round(names.reduce((a, s) => a + mixes[s][0].length / SR, 0) * p.stems.length) }, entry, report: { name, loudness: integrated(joined()).toFixed(1), limiter: reduction.toFixed(1) } };
}
function takes() {
  const banks = {}, files = readdirSync(cache);
  for (const [name, c] of Object.entries(cues)) for (let i = 0; i < c.n; i++) {
    const file = files.find(f => f.startsWith(`sfx.${name}.${i}.`)); if (!file) throw new Error('Missing render: ' + name);
    const channels = Number(file.split('.').at(-2)), bank = c.bank === 'ui' && channels === 2 ? 'ui-wide' : c.bank; (banks[bank] ||= { channels, items: [] }).items.push({ name, i, loop: c.loop, file });
  }
  return banks;
}
const DULL = /^(field-|cast-|fates$|giant$)/;
const rateOf = bank => (bank.startsWith('ui') ? 32000 : DULL.test(bank) ? 16000 : 24000);
const FINE = new Set(['gun-kestrel', 'gun-manta', 'boss', 'dread-wide', 'sovereign-wide', 'dropforge-wide', 'ui-wide']), BUSY = /^(combat|crown|wings|giant|fates)$/, MURKY = /^(field-|cast-)/;
const qualityOf = (bank, channels) => (bank === 'ui' ? 3 : MURKY.test(bank) ? 7 : channels === 2 ? (FINE.has(bank) ? 6 : 7) : BUSY.test(bank) ? 6 : 5);
function packBank(bank) {
  const b = takes()[bank], lead = secs(LEAD), items = b.items.map(x => ({ ...x, data: finish(x.name, readF32(join(cache, x.file), b.channels)) }));
  const around = x => x.loop ? x.data.map(c => Float32Array.from({ length: c.length + 2 * lead }, (_, i) => c[(i - lead + c.length) % c.length])) : x.data, { out, places } = layout(items.map(around), b.channels, 0.03), file = 'sfx-' + bank, entry = {};
  items.forEach((x, k) => { const cue = entry[x.name] ||= { file, takes: [] }, chans = b.channels === 1 ? [x.data[0], x.data[0]].map(d => scale(Float32Array.from(d), Math.SQRT1_2)) : x.data; if (x.loop) cue.loop = true; cue.takes.push([round(places[k] + (x.loop ? LEAD : 0), 1e6), round(x.data[0].length / SR, 1e6), round(-punch(chans), 100)]); });
  for (const [part, [of, skip, length]] of Object.entries(parts)) if (entry[of]) entry[part] = { file, takes: entry[of].takes.map(([at, , level]) => [round(at + skip, 1e6), length, level]) };
  return { ...encode(file, out, qualityOf(bank, b.channels), rateOf(bank)), entry };
}
function packLoop(name) {
  const x = readF32(join(cache, `amb.${name}.f32`), name === 'slip' ? 1 : 2), n = x[0].length, pad = secs(0.3), from = secs(loops[name].from ?? 0), out = x.map(c => { const o = new Float32Array(secs(SYNC.start) + pad + n + pad); for (let i = 0; i < pad + n + pad; i++) o[secs(SYNC.start) + i] = c[(i + from - pad + n * 2) % n] * Math.min(1, i / 480); return o; });
  return { ...encode('amb-' + name, out, loops[name].quality ?? 7, loops[name].rate), entry: { file: 'amb-' + name, at: round(SYNC.start + pad / SR, 1e6), seconds: n / SR, level: round(-integrated(x), 100) } };
}
export const packUnit = ({ part, name }) => part === 'music' ? packMusic(name) : part === 'bank' ? packBank(name) : packLoop(name);
export const packUnits = async (scored = true) => [...Object.keys(scored ? await loadPieces() : {}).map(name => ({ part: 'music', name })), ...Object.keys(takes()).map(name => ({ part: 'bank', name })), ...Object.keys(loops).map(name => ({ part: 'loop', name }))];
const printed = (value, depth = 0) => depth > 1 && !value.sections ? JSON.stringify(value) : `{\n${Object.entries(value).map(([key, inner]) => ' '.repeat(depth + 1) + JSON.stringify(key) + ': ' + (Object(inner) === inner && !Array.isArray(inner) ? printed(inner, depth + 1) : JSON.stringify(inner))).join(',\n')}\n${' '.repeat(depth)}}`;
export async function writePack(units, results) {
  const kept = units.some(u => u.part === 'music') ? { files: {}, music: {} } : (await import('../../src/audio/manifest.js')).MANIFEST, stays = f => f.startsWith('music-') && f in kept.files;
  const manifest = { sync: SYNC, files: Object.fromEntries(Object.entries(kept.files).filter(([f]) => stays(f))), music: { ...kept.music }, cues: {}, ambience: {} }, report = [];
  mkdirSync(assets, { recursive: true }); for (const f of readdirSync(assets)) if (f.endsWith('.mp3') && !stays(f.slice(0, -4))) rmSync(join(assets, f));
  units.forEach(({ part, name }, i) => {
    const r = results[i]; writeFileSync(join(assets, r.file + '.mp3'), r.bytes); manifest.files[r.file] = { ...r.info, bytes: r.bytes.length };
    if (part === 'music') { manifest.music[name] = r.entry; report.push(r.report); } else if (part === 'bank') Object.assign(manifest.cues, r.entry); else manifest.ambience[name] = r.entry;
  });
  writeFileSync(join(root, 'src/audio/manifest.js'), `export const MANIFEST = ${printed(manifest)};\n`);
  console.table(report); console.table(Object.fromEntries(Object.entries(manifest.files).map(([k, v]) => [k, { s: v.seconds, kB: Math.round(v.bytes / 1024) }])));
  console.log('total MB', (Object.values(manifest.files).reduce((a, f) => a + f.bytes, 0) / 1048576).toFixed(2));
}
