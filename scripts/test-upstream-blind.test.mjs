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

test('A tied score and identical behaviors can still hide regrouped findings', () => {
  const data = read();
  const first = data.runs[1], second = data.runs[2];
  first.labels = [['a', 'b'], ['c']];
  second.labels = [['a'], ['b', 'c']];
  const result = replayUpstream(data);
  assert.equal(result.sameBehaviors, 1);
  assert.equal(result.sameDiagnoses, 0);
  second.labels = [['c'], ['b', 'a']];
  assert.equal(replayUpstream(data).sameDiagnoses, 1);
});

test('Interaction prompt recovers both targets while three ties still conceal drift', () => {
  const data = JSON.parse(readFileSync(new URL('../evals/codex/test-upstream-interactions.json', import.meta.url)));
  const result = replayUpstream(data);
  assert.deepEqual(result.rows.flatMap(row => row.target), Array(6).fill('warning'));
  assert.deepEqual(result.rows.flatMap(row => row.control), Array(6).fill(null));
  assert.deepEqual(result.snapshots.map(s => s.scores), [[90, 90, 90], [90, 80, 80]]);
  assert.equal(result.meanGap, 20 / 6);
  assert.equal(result.sameDiagnoses, 1);
  assert.equal(result.ties, 4);
  assert.equal(result.differentTies, 3);
  data.interactions = false;
  assert.throws(() => replayUpstream(data));
});

test('Go transfer reuses the interaction prompt and keeps all four divergent ties', () => {
  const data = JSON.parse(readFileSync(new URL('../evals/codex/test-upstream-go-reports.json', import.meta.url)));
  assert.throws(() => replayUpstream(data));
  const result = replayUpstream(data, undefined, true);
  assert.deepEqual(result.rows[0].target, ['warning', null, 'warning']);
  assert.deepEqual(result.rows[1].target, Array(3).fill('warning'));
  assert.deepEqual(result.rows.flatMap(r => r.control), Array(6).fill(null));
  assert.deepEqual(result.snapshots.map(s => s.scores), [[90, 90, 90], [85, 85, 80]]);
  assert.equal(result.differentTies, 4);
  assert.equal(result.sameBehaviors, 0);
  assert.equal(data.runs[0].prompt_sha256, JSON.parse(readFileSync(
    new URL('../evals/codex/test-upstream-interactions.json', import.meta.url))).runs[0].prompt_sha256);
});

test('Fresh discovery distinguishes margin shrinkage, space indentation and supplementary width', () => {
  const data = JSON.parse(readFileSync(new URL('../evals/codex/go-transfer-reports.json', import.meta.url)));
  const result = replayUpstream(data, undefined, 'transfer');
  assert.deepEqual(result.rows.map(row => row.target.filter(Boolean).length), [1, 3, 0]);
  assert.deepEqual(result.rows.flatMap(row => row.control), Array(9).fill(null));
  assert.equal(result.sameDiagnoses, 1);
  assert.equal(result.ties, 7);
  assert.equal(result.differentTies, 6);
  assert.throws(() => replayUpstream(data, undefined, true));
});
