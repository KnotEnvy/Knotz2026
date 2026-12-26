import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { f32, loadPieces } from './lib/files.mjs';

const root = resolve(import.meta.dirname, '../..'), cache = join(root, 'artifacts/audio/render');
async function job({ kind, name, section }) {
  if (kind === 'music') {
    const { Band } = await import('./lib/band.mjs'), piece = (await loadPieces())[name], s = piece.sections[section];
    const b = new Band({ bpm: piece.bpm, bars: s.bars, tail: piece.tail ?? 1.8, seed: name + section });
    s.play(b); const stems = b.finish(piece.stems, piece.chain);
    for (const k of piece.stems) f32(join(cache, `${name}.${section}.${k}.f32`), stems[k]);
    writeFileSync(join(cache, `${name}.${section}.levels.json`), JSON.stringify(b.levels));
  } else if (kind === 'sfx') {
    const { renderCue } = await import('./sfx/index.mjs'); for (const f of readdirSync(cache)) if (f.startsWith(`sfx.${name}.`) && /^\d+\.\d\.f32$/.test(f.slice(name.length + 5))) rmSync(join(cache, f)); renderCue(name).forEach((v, i) => f32(join(cache, `sfx.${name}.${i}.${v.length}.f32`), v));
  } else if (kind === 'ambience') {
    const loops = (await import('./ambience/index.mjs')).default; f32(join(cache, `amb.${name}.f32`), loops[name].render());
  }
}
if (!isMainThread) {
  try { await job(workerData); parentPort.postMessage('ok'); } catch (e) { parentPort.postMessage(e.stack || String(e)); }
} else {
  const only = process.argv.slice(2).filter(a => !a.startsWith('-')), wants = k => !only.length || only.some(o => k === o || k.startsWith(o + '.'));
  mkdirSync(cache, { recursive: true });
  const pieces = await loadPieces(), jobs = [];
  for (const [name, p] of Object.entries(pieces)) for (const section of Object.keys(p.sections)) if (wants(`music.${name}.${section}`)) jobs.push({ kind: 'music', name, section });
  const sfx = (await import('./sfx/index.mjs')).cueNames;
  for (const name of sfx) if (wants('sfx.' + name)) jobs.push({ kind: 'sfx', name });
  const amb = Object.keys((await import('./ambience/index.mjs')).default);
  for (const name of amb) if (wants('ambience.' + name)) jobs.push({ kind: 'ambience', name });
  if (!process.argv.includes('--pack-only')) {
    const t0 = Date.now(); let next = 0, failed = 0;
    await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(1, availableParallelism() - 4)) }, async () => {
      while (next < jobs.length) {
        const j = jobs[next++], t = Date.now();
        const m = await new Promise(done => { const w = new Worker(new URL(import.meta.url), { workerData: j }); let r; w.on('message', v => { r = v; }); w.on('error', e => done(e.stack)); w.on('exit', () => done(r)); });
        if (m !== 'ok') { failed++; console.error('FAILED', j, m); } else if (Date.now() - t > 8000) console.log(j.kind, j.name, j.section || '', ((Date.now() - t) / 1000).toFixed(1) + 's');
      }
    }));
    console.log(`${jobs.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)}s`); if (failed) process.exit(1);
  }
  if (!process.argv.includes('--no-pack')) await (await import('./pack.mjs')).pack();
}
