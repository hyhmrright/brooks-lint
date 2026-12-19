import test from 'node:test';
import assert from 'node:assert/strict';
import { compareUsage } from './cache-usage.mjs';

const turn = (input, cached, output) => [{ type: 'turn.started' }, {
  type: 'turn.completed', usage: { input_tokens: input, cached_input_tokens: cached, output_tokens: output }
}];

test('lower total can hide extra uncached input even when output falls', () => {
  const result = compareUsage(turn(100, 80, 10), turn(60, 30, 8));
  assert.deepEqual(result.delta, { cached: -50, uncachedInput: 10, output: -2, uncached: 8, total: -42 });
  assert.equal(result.baseline.cachedFraction, 0.8);
  assert.equal(result.candidate.cachedFraction, 0.5);
  assert.equal(result.bothLower, false);
});

test('require two strict reductions and complete usage on both sides', () => {
  const base = turn(100, 80, 10);
  assert.equal(compareUsage(base, turn(90, 70, 10)).bothLower, false);
  assert.equal(compareUsage(base, turn(100, 90, 10)).bothLower, false);
  assert.equal(compareUsage(base, turn(90, 71, 10)).bothLower, true);
  assert.equal(compareUsage(base, turn(0, 0, 1)).candidate.cachedFraction, null);
  assert.throws(() => compareUsage(turn(1, 2, 3), base));
  assert.throws(() => compareUsage(base, turn(1, undefined, 3)));
});
