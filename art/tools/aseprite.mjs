import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const aseprite = process.env.ASEPRITE || 'aseprite';
const script = join(import.meta.dirname, 'dump.lua');

async function readSlices(path, scratch) {
  const data = join(scratch, 'slices.json');
  execFileSync(aseprite, ['--batch', '--list-slices', '--format', 'json-array', '--data', data, path], { stdio: ['ignore', 'ignore', 'inherit'] });
  return JSON.parse(await readFile(data, 'utf8')).meta.slices;
}

export async function withSheets(sources, use) {
  const scratch = await mkdtemp(join(tmpdir(), 'storm-atlas-'));
  try {
    const job = join(scratch, 'job.json'), result = join(scratch, 'result.json');
    await writeFile(job, JSON.stringify({ out: scratch, sources }));
    execFileSync(aseprite, ['--batch', '--script-param', 'job=' + job, '--script', script], { stdio: 'inherit' });
    if (!existsSync(result)) throw new Error('Aseprite wrote no result; run it by hand to see why');
    const sheets = JSON.parse(await readFile(result, 'utf8')).map((sheet, index) => ({
      ...sheet,
      tags: Object.values(sheet.tags || {}),
      layers: Object.values(sheet.layers || {}),
      slices: () => readSlices(sources[index].path, scratch),
      read: async (frame, layer = 'color') => ({ w: sheet.w, h: sheet.h, data: await readFile(join(scratch, `${index}-${layer}-${frame}.raw`)) }),
    }));
    const failed = sheets.filter(sheet => sheet.error);
    if (failed.length) throw new Error('Art problems:\n  ' + failed.map(sheet => sheet.name + ': ' + sheet.error).join('\n  '));
    return await use(sheets);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
