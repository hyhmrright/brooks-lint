import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareRounds, literalClaim, mergeRounds } from '../skills/brooks-test/scripts/replay-rounds.mjs';
import { goMerge, panel } from './replay-panel.mjs';

test('literal-only replay keeps types and rejects unsupported claims', () => {
  const read = (s, riskCode = 'T5') => literalClaim({ riskCode, symptom: '`' + s + '`' }, 'booleanize');
  assert.deepEqual(read('[["yes"],true,1]'), [['yes'], true, 1]);
  assert.equal(read('[["yes"],true,1]', 'T4'), null);
  for (const s of ['[[1],true,false]', '[["x"],true,true]', '[[{}],1,2]', '[[call()],1,2]',
    '[["x"],1,2]` or `[["x"],2,3]', '[["x"],1,1e400]', '[["x"],1,-0]']) assert.equal(read(s), null);
});

test('round support resists duplicate findings and preserves ambiguity', () => {
  const hit = { matches: ['a'] }, ambiguous = { matches: ['a', 'b'], status: 'ambiguous' };
  const x = mergeRounds(['a', 'b'], [[hit, hit, ambiguous], [], [hit]]);
  assert.deepEqual(x.counts, [1, 0, 1]);
  assert.deepEqual(x.common, []);
  assert.deepEqual(x.union[0].refs, [[1, 1], [1, 2], [3, 1]]);
  assert.deepEqual(x.pending[0].ref, [1, 3]);
  assert.deepEqual(x.missed, ['b']);
  assert.throws(() => mergeRounds(['b'], [[hit], []]));
});

test('wrong baselines, protected changes and repeated reports cannot inflate protection', () => {
  const plan = [['a', '', '', ['x'], true], ['b', '', '', ['y'], false]];
  const matrix = { inputs: [['x'], ['y']], baseline: [true, false], rows: [
    { id: 'a', failures: 1, outputs: [false, false] }, { id: 'b', failures: 0, outputs: [true, true] },
  ] };
  const claim = [['y'], false, true];
  const invalid = [[['x'], true, false], [['y'], true, false], [['y'], false, 1]];
  const run = rounds => compareRounds(plan, rounds, matrix);
  const a = run([invalid, []]);
  assert.deepEqual(a.claims[0].map(c => c.status), ['matches protected output', 'wrong baseline', 'outside panel']);
  assert.deepEqual(a.combined, a.suite);
  assert.equal(run([[claim], [claim, claim]]).suite.score, 50);
  assert.equal(run([[claim], [claim, claim]]).combined.score, 100);
  assert.throws(() => compareRounds(plan, [[], []], { ...matrix, rows: matrix.rows.slice(1) }));
  assert.throws(() => compareRounds(plan, [[], []], { ...matrix, inputs: matrix.inputs.toReversed() }));
});

test('Go compact replay preserves single-round discoveries separately from shared ones', () => {
  const merged = goMerge();
  assert.deepEqual(merged.counts, [10, 12, 7]);
  assert.equal(merged.union.length, 13);
  assert.equal(merged.common.length, 6);
});

test('six blind sessions separate scored findings, output matches and paired protection', () => {
  const results = panel();
  assert.deepEqual(results.map(p => p.summary.scores.map(s => s.computed)), [[85, 85, 80], [75, 75, 68]]);
  assert.deepEqual(results.map(p => p.original.merged.counts), [[1, 1, 1], [2, 3, 4]]);
  assert.deepEqual(results.map(p => p.followUp.counts), [[2, 2, 2], [0, 2, 2]]);
  assert.deepEqual(results.map(p => p.paired.originalControls.caught.length), [2, 3]);
  assert.deepEqual(results.map(p => p.paired.reportAssertions.caught.length), [2, 4]);
  for (const { original, challenge, paired } of results) {
    assert.equal(paired.suite.caught.length, 2);
    assert.equal(paired.rotatedControls.score, 100);
    for (const arm of [original, challenge]) {
      assert.ok(arm.suite.score < arm.partial.score && arm.partial.score < arm.full.score);
      assert.equal(arm.full.score, 100);
    }
  }
});
