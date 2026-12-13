import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, baseline, focused } from './token-panel.mjs';
import { measure, probes, stringClaim } from '../skills/brooks-test/scripts/token-recall.mjs';

test('focused discovery receives no mutation plan or hidden outputs', () => {
  const p = { entry: 'asbool', scope: 'asbool tests', rows: [{ line: 2, promise: 'return s in words' }],
    seed: 'hidden-seed', witness: 'secret!', expression: 'hidden-change' };
  assert.ok(focused(p).startsWith(baseline(p)));
  assert.doesNotMatch(focused(p), /hidden-|secret!/);
  assert.deepEqual(stringClaim({ riskCode: 'T5', symptom: '`[["tr"],"ValueError",true]`' }),
    [['tr'], 'ValueError', true]);
  assert.equal(stringClaim({ riskCode: 'T5', symptom: '`[[true],true,1]`' }), null);
  const inputs = probes(['yes', 't', 'true']);
  for (const input of ['yes', 'xyes', 'yesx', 'ye', 'es']) assert.ok(inputs.includes(input));
});

test('denominators reject missing, duplicated or ineffective variants', () => {
  const matrix = evaluate().evidence.matrices[0];
  // Reconstruct the argument set for this structural check only.
  const arms = [[matrix.inputs.map(s => [[s], null, true])]];
  const invalid = measure(matrix, arms);
  assert.equal(invalid.byArm[0].union, 0);
  assert.equal(invalid.controls.robust, invalid.suite.total);
  for (const tamper of [
    m => m.edits.pop(),
    m => { m.edits.at(-1).slot = 1; },
    m => { m.edits.at(-1).outputs = m.baseline; },
    m => { m.edits.at(-1).expression = m.edits.at(-2).expression; },
  ]) {
    const copy = structuredClone(matrix);
    tamper(copy);
    assert.throws(() => measure(copy, arms));
  }
});

test('paired sessions distinguish autonomous hits from supplemental probes and targeted controls', () => {
  const { results } = evaluate();
  assert.deepEqual(results[0].previous.slice(0, 2).map(m => m.union.length), [1, 4]);
  assert.deepEqual(results.map(m => m.open), [12, 12, 14]);
  assert.deepEqual(results.map(m => m.byArm.slice(0, 2).map(a => a.union)), [[2, 5], [2, 3], [2, 8]]);
  assert.deepEqual(results.map(m => m.rotation.byArm.slice(0, 2).map(a => a.union)), [[2, 6], [2, 4], [2, 7]]);
  for (const m of results) {
    assert.equal(m.targeted.seen, m.suite.total);
    assert.ok(m.rotation.transfer.robust < m.targeted.seen);
    for (const arm of [m, m.rotation]) {
      assert.equal(arm.controls.robust, arm.suite.total);
      const focused = arm.byArm[1];
      assert.equal(focused.union + focused.added.length + focused.missed.length, arm.open);
      assert.ok(focused.missed.every(([group]) => group === 'alias'));
    }
  }
});

test('protected omissions do not earn discovery credit and repeated witnesses count once', () => {
  const m = evaluate().evidence.matrices[0];
  const fill = m.inputs.map(s => [[s], null, true]);
  const omission = m.edits.find(e => e.failures);
  const open = m.edits.find(e => !e.failures);
  const check = e => [[e.witness], m.baseline[m.inputs.indexOf(e.witness)], e.outputs[m.inputs.indexOf(e.witness)]];
  const result = measure(m, [[fill, [check(omission)], [check(open), check(open)]]]);
  const a = result.byArm[0];
  assert.equal(a.perRound[1].hits, 0);
  assert.equal(a.perRound[2].hits, a.union);
  assert.ok(a.union > 0);
});

test('updated guide under the baseline prompt retains a separate discovery denominator', () => {
  const { results } = evaluate();
  assert.equal(results[0].previous[2].union.length, 3);
  assert.deepEqual(results.map(m => m.byArm[2].union), [4, 2, 5]);
  assert.deepEqual(results.map(m => m.byArm[2].remaining), [0, 1, 1]);
  assert.deepEqual(results.map(m => m.rotation.byArm[2].remaining), [1, 1, 1]);
  assert.deepEqual(results.map(m => m.summaries[2].spread), [5, 5, 5]);
});
