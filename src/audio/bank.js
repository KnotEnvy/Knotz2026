import { MANIFEST } from './manifest.js';

const { sync } = MANIFEST;
const pulse = t => Math.sin(Math.PI * t / sync.length) ** 2 * Math.sin(2 * Math.PI * (1400 * t + 110000 * t * t));

export function findStart(samples, rate) {
  const n = Math.round(sync.length * rate), template = Float32Array.from({ length: n }, (_, i) => pulse(i / rate));
  const last = Math.min(samples.length - n, Math.round((sync.at + 0.09) * rate));
  const score = lag => { let s = 0; for (let i = 0; i < n; i++) s += samples[lag + i] * template[i]; return s; };
  let best = 0, at = -1;
  for (let lag = 0; lag <= last; lag++) { const s = score(lag); if (s > best) { best = s; at = lag; } }
  if (at < 0) return 0;
  const a = at ? score(at - 1) : 0, b = at < last ? score(at + 1) : 0, curve = a - 2 * best + b;
  return (at + (curve ? (a - b) / (2 * curve) : 0)) / rate - sync.at;
}

const bytes = new Map();
async function download(file, tries = 3) {
  for (let i = 0; ; i++) {
    try {
      const response = await fetch(new URL('../../assets/audio/' + file + '.mp3', import.meta.url));
      if (!response.ok) throw new Error(file + ' ' + response.status);
      return await response.arrayBuffer();
    } catch (error) {
      if (i + 1 >= tries) throw error;
      await new Promise(done => setTimeout(done, 600 * (i + 1)));
    }
  }
}
export function prefetch(file) {
  if (!bytes.has(file)) { const job = download(file); job.catch(() => bytes.delete(file)); bytes.set(file, job); }
  return bytes.get(file);
}

export class Bank {
  constructor(ctx, onError = () => {}) { this.ctx = ctx; this.onError = onError; this.ready = new Map(); this.jobs = new Map(); this.failed = new Set(); this.wanted = new Set(); }
  get(file) { return this.ready.get(file) || null; }
  has(files) { return files.some(f => this.ready.has(f)) && files.every(f => this.ready.has(f) || this.failed.has(f)); }
  load(file) {
    this.wanted.add(file);
    if (this.ready.has(file) || this.failed.has(file)) return Promise.resolve(this.get(file));
    if (!this.jobs.has(file)) this.jobs.set(file, this._load(file).finally(() => this.jobs.delete(file)));
    return this.jobs.get(file);
  }
  async _load(file) {
    try {
      const data = await prefetch(file);
      const buffer = await new Promise((done, fail) => { const job = this.ctx.decodeAudioData(data.slice(0), done, fail); job?.then?.(done, fail); });
      const entry = { buffer, start: findStart(buffer.getChannelData(0), buffer.sampleRate) };
      if (this.wanted.has(file)) this.ready.set(file, entry);
      return entry;
    } catch (error) { this.failed.add(file); this.onError(file, error); return null; }
  }
  keep(files) { this.failed.clear(); for (const file of [...this.wanted]) if (!files.has(file)) { this.wanted.delete(file); this.ready.delete(file); } }
}
