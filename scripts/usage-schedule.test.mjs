import assert from 'node:assert/strict';
import test from 'node:test';
import { usageSchedule } from './usage-schedule.mjs';

const trace = n => [{ type: 'turn.started' }, { type: 'turn.completed',
  usage: { input_tokens: n, cached_input_tokens: 0, output_tokens: 1 } }];
const pair = (project, round, n = 1) => ({ project, round, baseline: trace(100), candidate: trace(n) });

test('no savings elsewhere can compensate for a tie or missing pair', () => {
  const observations = [pair('b', 1), pair('a', 2, 100), pair('a', 1)];
  const result = usageSchedule(['a', 'b'], 2, observations);
  assert.equal(result.lower, 2);
  assert.equal(result.missing, 1);
  assert.equal(result.allLower, false);
  assert.deepEqual(result.rows[3], { project: 'b', round: 2, comparison: null });
  assert.equal(usageSchedule(['a'], 2, observations.slice(1)).allLower, false);
  assert.equal(usageSchedule(['b'], 1, observations.slice(0, 1)).allLower, true);
});

test('reject ambiguous schedules and malformed turns', () => {
  const run = (...rows) => usageSchedule(['a'], 1, rows);
  assert.throws(() => usageSchedule([], 1, []));
  assert.throws(() => usageSchedule(['a', 'a'], 1, []));
  assert.throws(() => usageSchedule(['a'], 0, []));
  assert.throws(() => run(pair('b', 1)));
  assert.throws(() => run(pair('a', 2)));
  assert.throws(() => run(pair('a', 1), pair('a', 1)));
  assert.throws(() => run(pair('a', 1, -1)));
  assert.equal(run().allLower, false);
});
