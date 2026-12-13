import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { measureBoundaries, replay } from './test-boundaries.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/test-boundary-' + name + '.json', import.meta.url)));

test('Adding type checks catches both type mutations without changing casing coverage', () => {
  const original = measureBoundaries(false);
  const typed = measureBoundaries(true);
  for (const panel of [original, typed]) {
    assert.deepEqual(panel.map(r => r.caught.casing), [false, false, true, false, false, true]);
  }
  // An exact JS assertion already rejects boxed strings. Python accepts str subclasses.
  assert.deepEqual(original.map(r => r.caught.type), [false, false, false, false, false, true]);
  assert.deepEqual(typed.map(r => r.caught.type), Array(6).fill(true));
});

test('Repeated reviews separate required casing, optional characterization and covered controls', () => {
  const original = replay(read('original'), false);
  const typed = replay(read('typed'), true);
  for (const panel of [original, typed]) {
    for (const index of [0, 3]) {
      assert.deepEqual(panel.rows[index].casing, Array(3).fill('warning'));
      assert.deepEqual(panel.rows[index + 2].casing, Array(3).fill(null));
    }
    assert.deepEqual(panel.rows[1].casing, Array(3).fill('suggestion'));
    assert.equal(panel.rows[4].casing.filter(s => s === 'suggestion').length, 2);
    assert.equal(panel.rows[4].casing.filter(s => s === null).length, 1);
  }
  assert.deepEqual(original.snapshots.map(s => s.range), [1, 0, 1, 0, 6, 0]);
  assert.deepEqual(typed.snapshots.map(s => s.range), [0, 0, 0, 0, 1, 0]);
  assert.deepEqual(typed.rows.flatMap(r => r.type), Array(18).fill(null));
});

test('Replay rejects swapped panels, stale fixture digests and unknown behavior labels', () => {
  const original = read('original');
  const typed = read('typed');
  assert.throws(() => replay(original, true));
  assert.throws(() => replay(typed, false));
  typed.runs[0].files = original.runs[0].files;
  assert.throws(() => replay(typed, true));
  original.runs[0].labels = [['unrelated']];
  assert.throws(() => replay(original, false));
});

test('Calibration is opt-in and tied to the actual review prompt', () => {
  const data = read('calibrated');
  const result = replay(data, true, undefined, true);
  assert.equal(result.counts.suggestion.suggestion, 6);
  assert.equal(result.counts.warning.warning, 6);
  assert.equal(result.counts.covered.absent, 6);
  assert.equal(result.sameBehaviors, result.pairs);
  assert.equal(result.meanGap, 0);
  assert.throws(() => replay(data, true));
  delete data.calibrated;
  assert.throws(() => replay(data, true));
});
