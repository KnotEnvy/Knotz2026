import { MANIFEST } from './manifest.js';

const { sync } = MANIFEST;
const pulse = t => Math.sin((Math.PI * t) / sync.length) ** 2 * Math.sin(2 * Math.PI * (1400 * t + 110000 * t * t));

const NEARBY = 16, templates = new Map();
function templateFor(rate) {
  if (!templates.has(rate)) {
    const samples = Float32Array.from({ length: Math.round(sync.length * rate) }, (_, i) => pulse(i / rate));
    templates.set(rate, { samples, power: samples.reduce((sum, v) => sum + v * v, 0) });
  }
  return templates.get(rate);
}

export function findStart(samples, rate) {
  const { samples: template, power } = templateFor(rate), n = template.length,
    last = Math.min(samples.length - n, Math.round((sync.at + 0.12) * rate));
  const score = lag => {
    let s = 0;
    for (let i = 0; i < n; i++) s += samples[lag + i] * template[i];
    return s;
  };
  const loud = new Float64Array(Math.max(0, last + 1));
  let sum = 0, loudest = 0;
  for (let i = 0; i < n && last >= 0; i++) sum += samples[i] * samples[i];
  for (let lag = 0; lag <= last; lag++) {
    loud[lag] = sum;
    if (sum > loud[loudest]) loudest = lag;
    sum += samples[lag + n] ** 2 - samples[lag] ** 2;
  }
  let near = 0;
  for (let lag = Math.max(0, loudest - NEARBY); lag <= Math.min(last, loudest + NEARBY); lag++) near = Math.max(near, score(lag));
  const floor = (near * near * 0.999) / power;
  let best = 0, at = -1;
  for (let lag = 0; lag <= last; lag++) {
    if (loud[lag] < floor) continue;
    const s = score(lag);
    if (s > best) {
      best = s;
      at = lag;
    }
  }
  if (at < 0) return 0;
  const a = at ? score(at - 1) : 0, b = at < last ? score(at + 1) : 0, curve = a - 2 * best + b;
  return (at + (curve ? (a - b) / (2 * curve) : 0)) / rate - sync.at;
}

class Download {
  constructor(file) {
    this.url = new URL('../../assets/audio/' + file + '.mp3', import.meta.url);
    this.data = new Uint8Array(MANIFEST.files[file].bytes);
    this.got = 0;
    this.waiting = [];
    this.error = null;
    this.run();
  }
  arrived(count) {
    this.got = Math.max(this.got, count);
    this.waiting = this.waiting.filter(w => {
      if (w.end > this.got) return true;
      w.done();
      return false;
    });
  }
  async attempt() {
    const response = await fetch(this.url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const reader = response.body?.getReader?.();
    let at = 0;
    const write = part => {
      if (at + part.length > this.data.length) throw new Error('unexpected length');
      this.data.set(part, at);
      at += part.length;
      this.arrived(at);
    };
    if (!reader) write(new Uint8Array(await response.arrayBuffer()));
    else
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        write(value);
      }
    if (at < this.data.length) throw new Error('incomplete');
  }
  async run() {
    for (let i = 0; i < 3; i++) {
      try {
        return await this.attempt();
      } catch (error) {
        this.error = error;
        if (i < 2) await new Promise(done => setTimeout(done, 600 * (i + 1)));
      }
    }
    downloads.delete(this.file);
    for (const w of this.waiting) w.fail(this.error);
    this.dead = true;
  }
  until(end) {
    return this.got >= end
      ? Promise.resolve()
      : this.dead
        ? Promise.reject(this.error)
        : new Promise((done, fail) => this.waiting.push({ end, done, fail }));
  }
}
const downloads = new Map();
export function prefetch(file) {
  if (!downloads.has(file)) {
    const d = new Download(file);
    d.file = file;
    downloads.set(file, d);
  }
  return downloads.get(file);
}

const decoders = new Map();
function decoder(ctx, rate) {
  const Offline = globalThis.OfflineAudioContext;
  if (!rate || rate === ctx.sampleRate || !Offline) return ctx;
  if (!decoders.has(rate)) {
    try {
      decoders.set(rate, new Offline(1, 1, rate));
    } catch {
      decoders.set(rate, null);
    }
  }
  return decoders.get(rate) ?? ctx;
}

export class Bank {
  constructor(ctx, onError = () => {}) {
    this.ctx = ctx;
    this.onError = onError;
    this.ready = new Map();
    this.jobs = new Map();
    this.failed = new Set();
    this.held = new Set();
  }
  get(key) {
    return this.ready.get(key) || null;
  }
  has(keys) {
    return keys.some(k => this.ready.has(k)) && keys.every(k => this.ready.has(k) || this.failed.has(k));
  }
  get bytes() {
    let total = 0;
    for (const { buffer } of this.ready.values()) total += buffer.length * buffer.numberOfChannels * 4;
    return total;
  }
  load(key) {
    this.held.add(key);
    if (this.ready.has(key) || this.failed.has(key)) return Promise.resolve(this.get(key));
    if (!this.jobs.has(key))
      this.jobs.set(
        key,
        this._load(key).finally(() => this.jobs.delete(key)),
      );
    return this.jobs.get(key);
  }
  async _load(key) {
    try {
      const [file, range] = key.split('@'), info = MANIFEST.files[file],
        [from, length] = range ? range.split('+').map(Number) : [0, info.bytes], source = prefetch(file);
      await source.until(from + length);
      const ctx = decoder(this.ctx, info.rate), data = source.data.slice(from, from + length).buffer;
      const buffer = await new Promise((done, fail) => {
        const job = ctx.decodeAudioData(data, done, fail);
        job?.then?.(done, fail);
      });
      const entry = { buffer, start: findStart(buffer.getChannelData(0), buffer.sampleRate) };
      if (this.held.has(key)) this.ready.set(key, entry);
      return entry;
    } catch (error) {
      this.failed.add(key);
      this.onError(key.split('@')[0], error);
      return null;
    }
  }
  hold(keys) {
    for (const key of [...this.held])
      if (!keys.has(key)) {
        this.held.delete(key);
        this.ready.delete(key);
      }
    return Promise.all([...keys].map(k => this.load(k)));
  }
  retry() {
    this.failed.clear();
  }
  pruneDownloads(keepFiles) {
    const busy = new Set(keepFiles);
    for (const key of this.held) busy.add(key.split('@')[0]);
    for (const key of this.jobs.keys()) busy.add(key.split('@')[0]);
    for (const [file, d] of downloads) {
      if (busy.has(file) || d.waiting.length || d.got < d.data.length) continue;
      if (/^(music-(sector|clear|vesper|aurelia|crown|leviathan|halcyon|sovereign)|sfx-(field-|cast-|card-|vesper|aurelia|crown|leviathan|halcyon|sovereign|grapnel|dropforge|rod|giant)|amb-)/.test(file))
        downloads.delete(file);
    }
  }
  settle() {
    return Promise.all([...this.jobs.values()]);
  }
}
