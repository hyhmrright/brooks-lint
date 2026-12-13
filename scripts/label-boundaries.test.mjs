import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { evaluate } from './label-boundaries.mjs';

const read = () => JSON.parse(readFileSync(new URL('../evals/codex/boundary-labels.json', import.meta.url)));

test('Blind label replay matches the separate reference inventory regardless of row order', () => {
  const data = read();
  data.runs[0].rows.reverse();
  assert.deepEqual(evaluate(data), { total: 41, unresolved: [], mismatches: [] });
});

test('Disagreement and missing evidence stay unresolved even when one vote is correct', () => {
  const data = read();
  const row = data.runs[0].rows.find(r => r.id === 0);
  row.quote = 'This is invented evidence';
  assert.deepEqual(evaluate(data).unresolved, [0]);
  row.quote = read().runs[0].rows.find(r => r.id === 0).quote;
  row.behavior = 'type';
  assert.deepEqual(evaluate(data).unresolved, [0]);
  data.runs[1].rows.find(r => r.id === 0).behavior = 'type';
  assert.deepEqual(evaluate(data).mismatches, [0]);
});

test('Replay rejects duplicate ids, recycled traces and prompt drift', () => {
  for (const mutate of [
    (a, b) => { a.trace_sha256 = b.trace_sha256; },
    (a, b) => { a.prompt_sha256 = b.prompt_sha256; },
    a => { a.rows[0].id = a.rows[1].id; },
  ]) {
    const data = read();
    mutate(...data.runs);
    assert.throws(() => evaluate(data));
  }
});
