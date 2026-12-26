import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

const SIM = new URL('../src/sim/', import.meta.url);

test('no two simulation modules define the same method', async () => {
  const owners = new Map(), files = readdirSync(SIM, { recursive: true }).filter(file => file.endsWith('.js'));
  for (const file of files)
    for (const part of Object.values(await import(new URL(file, SIM)))) {
      if (!part || typeof part !== 'object') continue;
      for (const [name, value] of Object.entries(part)) {
        if (typeof value !== 'function' || !name.startsWith('_')) continue;
        assert.ok(!owners.has(name) || owners.get(name) === value, `${name} is defined twice, the second time in ${file}`);
        owners.set(name, value);
      }
    }
  assert.ok(owners.size > 300);
});
