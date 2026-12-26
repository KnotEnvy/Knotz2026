import { readFileSync, writeFileSync } from 'node:fs';

const PIECES = { title: '../score/title.mjs', sector1: '../score/sector1.mjs', vesper: '../score/vesper.mjs', interlude: '../score/interlude.mjs', sector2: '../score/sector2.mjs', aurelia: '../score/aurelia.mjs', sector3: '../score/sector3.mjs', crown: '../score/crown.mjs', actbreak: '../score/actbreak.mjs', sector4: '../score/sector4.mjs', leviathan: '../score/leviathan.mjs', sector5: '../score/sector5.mjs', halcyon: '../score/halcyon.mjs', sector6: '../score/sector6.mjs', sovereign: '../score/sovereign.mjs', ending: '../score/ending.mjs' };
export async function loadPieces() {
  const out = {};
  for (const [k, file] of Object.entries(PIECES)) out[k] = (await import(file)).default;
  for (const [k, p] of Object.entries((await import('../score/stingers.mjs')).default)) out[k] = p;
  return out;
}
export function f32(path, chans) { const n = chans[0].length, o = new Float32Array(n * chans.length); chans.forEach((c, k) => { for (let i = 0; i < n; i++) o[i * chans.length + k] = c[i]; }); writeFileSync(path, Buffer.from(o.buffer)); }
export function readF32(path, count = 2) { const b = readFileSync(path), x = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = x.length / count; return Array.from({ length: count }, (_, k) => { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = x[i * count + k]; return c; }); }
