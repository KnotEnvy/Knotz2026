import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { f32, loadPieces } from './lib/files.mjs';

const root = resolve(import.meta.dirname, '../..'), cache = join(root, 'artifacts/audio/render');
async function job({ kind, name, section, part, split }) {
  if (kind === 'music') {
    const { Band } = await import('./lib/band.mjs'), piece = (await loadPieces())[name], s = piece.sections[section];
    const b = new Band({ bpm: piece.bpm, bars: s.bars, tail: piece.tail ?? 1.8, seed: name + section });
    s.play(b); const parts = split ? {} : null, stems = b.finish(piece.stems, piece.chain, parts);
    for (const [k, bus] of Object.entries(parts ?? {})) f32(join(cache, `part.${name}.${section}.${k}.f32`), bus);
    for (const k of piece.stems) f32(join(cache, `${name}.${section}.${k}.f32`), stems[k]);
    writeFileSync(join(cache, `${name}.${section}.levels.json`), JSON.stringify(b.levels));
  } else if (kind === 'sfx') {
    const { renderCue } = await import('./sfx/index.mjs'); for (const f of readdirSync(cache)) if (f.startsWith(`sfx.${name}.`) && /^\d+\.\d\.f32$/.test(f.slice(name.length + 5))) rmSync(join(cache, f)); renderCue(name).forEach((v, i) => f32(join(cache, `sfx.${name}.${i}.${v.length}.f32`), v));
  } else if (kind === 'ambience') {
    const loops = (await import('./ambience/index.mjs')).default; f32(join(cache, `amb.${name}.f32`), loops[name].render());
  } else return (await import('./pack.mjs')).packUnit({ part, name });
}
if (!isMainThread) {
  try { parentPort.postMessage({ value: await job(workerData) }); } catch (e) { parentPort.postMessage({ error: e.stack || String(e) }); }
} else {
  const only = process.argv.slice(2).filter(a => !a.startsWith('-')), scored = !process.argv.includes('--keep-music'), wants = k => !only.length || only.some(o => k === o || k.startsWith(o + '.'));
  mkdirSync(cache, { recursive: true });
  const pieces = scored ? await loadPieces() : {}, jobs = [];
  for (const [name, p] of Object.entries(pieces)) for (const section of Object.keys(p.sections)) if (wants(`music.${name}.${section}`)) jobs.push({ kind: 'music', name, section, split: process.argv.includes('--parts') });
  const sfx = (await import('./sfx/index.mjs')).cueNames;
  for (const name of sfx) if (wants('sfx.' + name)) jobs.push({ kind: 'sfx', name });
  const amb = Object.keys((await import('./ambience/index.mjs')).default);
  for (const name of amb) if (wants('ambience.' + name)) jobs.push({ kind: 'ambience', name });
  const perform = async list => {
    const t0 = Date.now(), results = []; let next = 0, failed = 0;
    await Promise.all(Array.from({ length: Math.min(list.length, Number(process.env.JOBS) || Math.max(1, availableParallelism() - 4)) }, async () => {
      while (next < list.length) {
        const i = next++, j = list[i], t = Date.now();
        const m = await new Promise(done => { const w = new Worker(new URL(import.meta.url), { workerData: j }); let r = { error: 'no result' }; w.on('message', v => { r = v; }); w.on('error', e => done({ error: e.stack })); w.on('exit', () => done(r)); });
        if (m.error) { failed++; console.error('FAILED', j, m.error); } else if (Date.now() - t > 8000) console.log(j.kind, j.name, j.section || '', ((Date.now() - t) / 1000).toFixed(1) + 's');
        results[i] = m.value;
      }
    }));
    console.log(`${list.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)}s`); if (failed) process.exit(1); return results;
  };
  if (!process.argv.includes('--pack-only')) await perform(jobs);
  if (!process.argv.includes('--no-pack')) { const { packUnits, writePack } = await import('./pack.mjs'), units = await packUnits(scored); await writePack(units, await perform(units.map(u => ({ kind: 'pack', ...u })))); }
}
