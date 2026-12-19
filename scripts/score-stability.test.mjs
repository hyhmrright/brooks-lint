import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreStability } from './score-stability.mjs';

const row = (round, baseline, candidate) => ({ round, baseline, candidate });

test('equal candidate scores can conceal large paired gaps in either direction', () => {
  assert.deepEqual(scoreStability(3, [row(2, 89, 80), row(1, 70, 80), row(3, 75, 80)]),
    { missing: 0, over: 2, maxGap: 10, spread: 0, passes: false });
});

test('both limits include five and a wider spread fails independently', () => {
  const first = row(1, 5, 0);
  assert.equal(scoreStability(2, [first, row(2, 0, 5)]).passes, true);
  assert.equal(scoreStability(2, [first, row(2, 6, 6)]).passes, false);
});

test('absent rounds and missing reports cannot pass', () => {
  assert.deepEqual(scoreStability(3, [row(1, null, 100), row(3, 0, null)]),
    { missing: 3, over: 0, maxGap: null, spread: null, passes: false });
});

test('rejects ambiguous schedules and malformed scores', () => {
  const first = row(1, 100, 100);
  assert.throws(() => scoreStability(1, []));
  for (const invalid of [first, row(0, 1, 1), row(3, 1, 1), row(2, 101, 1),
    row(2, 1, -1), row(2, 1, 0.5), row(2, undefined, 1), row(2, 1, '90')])
    assert.throws(() => scoreStability(2, [first, invalid]));
});
