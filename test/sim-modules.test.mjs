import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Game } from '../src/game.js';

const root = new URL('../src/sim/', import.meta.url);

test('every simulation method has one owner and is installed on Game', async () => {
  const owners = new Map();
  for (const file of readdirSync(root, { recursive: true }).filter(name => name.endsWith('.js'))) {
    for (const value of Object.values(await import(new URL(file, root)))) {
      if (!value || Object.getPrototypeOf(value) !== Object.prototype) continue;
      for (const [name, method] of Object.entries(value)) {
        if (typeof method !== 'function') continue;
        assert.ok(!owners.has(name), `${name} is defined in both ${owners.get(name)} and ${file}`);
        owners.set(name, file);
        assert.equal(Game.prototype[name], method, `${name} from ${file} is not on Game`);
      }
    }
  }
  assert.ok(owners.size > 300);
});
