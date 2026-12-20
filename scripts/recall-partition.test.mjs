import test from 'node:test';
import assert from 'node:assert/strict';
import { recallPartition } from './recall-partition.mjs';

const grid = [
  { input: 'a', behaviors: [1, 2] },
  { input: 'b', behaviors: [2, 3, 4] },
  { input: 'c', behaviors: [2] }
];
const baseline = { inputs: ['a'], named: [1] };

test('separates mention gains, extra detectors, unnamed exposure and losses', () => {
  assert.deepEqual(recallPartition(grid, baseline, {
    inputs: ['b', 'b', 'c'], named: [2, 3, 3]
  }), {
    newInputs: ['b', 'c'], lostInputs: ['a'], newlyExposed: [3, 4], lostExposure: [1],
    namedOnExisting: [2], namedOnNew: [3], lost: [1]
  });
});

test('an extra detector alone cannot improve body recall', () => {
  const result = recallPartition(grid, baseline, { inputs: ['a', 'c'], named: [1] });
  assert.deepEqual(result.newInputs, ['c']);
  assert.deepEqual([...result.namedOnExisting, ...result.namedOnNew, ...result.newlyExposed], []);
});

test('rejects ambiguous evidence, missing observations and unsupported claims on either side', () => {
  for (const bad of [[...grid, grid[0]], [{ input: 'a', behaviors: [] }], [{ input: 'a', behaviors: [0] }]])
    assert.throws(() => recallPartition(bad, baseline, baseline), /grid/);
  for (const bad of [{}, { inputs: ['unknown'], named: [] }, { inputs: ['a'], named: [3] }]) {
    assert.throws(() => recallPartition(grid, bad, baseline));
    assert.throws(() => recallPartition(grid, baseline, bad));
  }
});
