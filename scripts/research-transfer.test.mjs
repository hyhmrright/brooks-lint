import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const docs = new URL('../docs/', import.meta.url);
const read = path => readFileSync(new URL(path, docs), 'utf8');

test('every numbered result has one decision and shipped checks have paired controls', () => {
  const controls = read('../evals/behavior/transfer.md').split('\n');
  const entries = read('research-transfer.md').split('\n').filter(line => line.startsWith('| `'));
  const results = readdirSync(docs).filter(name => /\d+-results\.md$/.test(name));
  results.push('verify125.md');
  assert.deepEqual(entries.map(row => row.split('`')[1]).sort(), results.sort());
  for (const row of entries) {
    const [, , decision, target, scenario, reason] = row.split('|').map(s => s.trim());
    assert.ok(reason, row);
    if (decision === 'Hold') {
      assert.equal(target + scenario, '——');
      continue;
    }
    assert.equal(decision, 'Apply');
    const [path, phrase] = target.split('#');
    assert.ok(phrase && read('../skills/' + path).includes(phrase), target);
    const pair = controls.filter(line => line.startsWith('| ' + scenario + ' |'));
    assert.equal(pair.length, 1, scenario);
    assert.ok(pair[0].split('|')[2]?.trim() && pair[0].split('|')[3]?.trim(), scenario);
  }
});
