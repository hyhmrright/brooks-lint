import test from 'node:test';
import assert from 'node:assert/strict';
import { pairedRounds } from './paired-rounds.mjs';

const turn = (input, cached = 0) => [
  { type: 'turn.started' },
  { type: 'turn.completed', usage: { input_tokens: input, cached_input_tokens: cached, output_tokens: 10 } }
];
const row = (project, round, score = 85) => ({
  project, round, baseline: turn(100, 50), candidate: turn(80, 40),
  baselineScore: 90, candidateScore: score
});

test('match scores and costs by project and round regardless of arrival order', () => {
  const data = [row('b', 2), row('a', 1, 90), row('b', 1), row('a', 2)];
  assert.equal(pairedRounds(['a','b'], 2, data).passes, true);
  data[0].candidate = turn(80, 30);
  data[1].candidateScore = 84;
  const result = pairedRounds(['a','b'], 2, data);
  assert.deepEqual(result.rows.map(r => [r.gap, r.passes]), [[6,false],[5,true],[5,true],[5,false]]);
  assert.equal(result.passes, false);
});

test('within-project drift blocks promotion even when each pair passes', () => {
  const result = pairedRounds(['a'], 2, [row('a', 1), row('a', 2, 95)]);
  assert.ok(result.rows.every(r => r.passes));
  assert.equal(result.stability.a.spread, 10);
  assert.equal(result.passes, false);
});

test('keep missing runs and unverified scores visible and reject duplicates', () => {
  const r = row('a', 2, null);
  const result = pairedRounds(['a'], 2, [r]);
  assert.deepEqual(result.rows.map(x => x.gap), [null, null]);
  assert.equal(result.rows[1].comparison.bothLower, true);
  assert.equal(result.passes, false);
  assert.throws(() => pairedRounds(['a'], 2, [r, r]));
  assert.throws(() => pairedRounds(['a'], 2, [row('a', 1, 101)]));
});
