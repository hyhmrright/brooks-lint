import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { replayUpstream } from './test-upstream-blind.mjs';

const read = () => JSON.parse(readFileSync(new URL('../evals/codex/test-upstream-blind-reports.json', import.meta.url)));

test('Upstream replay rejects stale projects, missing skill reads and cross-panel prompts', () => {
  for (const change of [{ commit: read().runs[3].commit }, { reads: [] }, { prompt_sha256: 'a'.repeat(64) }]) {
    const data = read();
    Object.assign(data.runs[0], change);
    assert.throws(() => replayUpstream(data));
  }
});

test('Upstream replay counts a mislabeled covered behavior as a false alarm', () => {
  const data = read();
  data.runs[0].labels[0] = ['one-lf'];
  const result = replayUpstream(data);
  assert.equal(result.rows[0].target[0], null);
  assert.equal(result.rows[0].control[0], 'warning');
});

test('Tied upstream scores can conceal distinct behaviors and missed targets', () => {
  const result = replayUpstream(read());
  assert.deepEqual(result.rows[0].target, Array(3).fill('warning'));
  assert.deepEqual(result.rows[1].target, Array(3).fill(null));
  assert.deepEqual(result.rows.flatMap(row => row.control), Array(6).fill(null));
  assert.deepEqual(result.snapshots.map(s => s.scores), [[95, 90, 90], [90, 90, 85]]);
  assert.equal(result.pairs, 6);
  assert.equal(result.sameBehaviors, 0);
  assert.equal(result.ties, 2);
  assert.equal(result.differentTies, 2);
});
