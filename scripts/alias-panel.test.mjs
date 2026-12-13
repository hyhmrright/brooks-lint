import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseline, contrast, evaluate, typed } from './alias-panel.mjs';
import { candidates, summarize, witnesses } from '../skills/brooks-test/scripts/alias-transfer.mjs';

test('factory argument convention varies independently of synonym instructions', () => {
  const p = { scope: 'parseBoolean runtime', entry: 'parseBoolean', rows: [{ line: 154, promise: 'truthy.includes(input)' }], witness: 'withheld' };
  for (const request of [baseline, contrast]) {
    const q = typed(p, request);
    assert.ok(q.startsWith(request(p)));
    assert.match(q, /dataset.value/);
    assert.doesNotMatch(q, /withheld/);
  }
});

test('transfer borrows tokens without inheriting the peer parser outcome', () => {
  const words = [['true', 'yes'], ['false', 'no']];
  const peer = [['enabled'], ['disabled']];
  const local = candidates(words);
  const extended = candidates(words, [words, peer]);
  assert.ok(!local.includes('enabled') && !local.includes('disabled'));
  assert.deepEqual(extended.slice(local.length), ['enabled', 'disabled']);
  assert.ok(local.includes('xno') && local.includes('yesx') && local.includes('fals'));
});

test('duplicates, invented outcomes and protected changes cannot inflate autonomous recall', () => {
  const { evidence } = evaluate();
  const m = evidence.panels[0][0];
  const filler = m.inputs.map(s => [[s], null, false]);
  const witness = e => [[e.witness], m.baseline[m.inputs.indexOf(e.witness)], e.outputs[m.inputs.indexOf(e.witness)]];
  const open = witness(m.edits.find(e => e.kind === 'alias' && !e.failures));
  const protectedClaim = witness(m.edits.find(e => e.failures));
  const arms = [[filler, [protectedClaim], [open, open]]];
  const measure = matrix => summarize(matrix, arms, evidence.tables, 'ValueError');
  const { byArm: [review] } = measure(m);
  assert.deepEqual(review.reviews.map(r => r.count), [0, 0, review.union.length]);
  assert.ok(review.union.length);
  assert.equal(review.union.length, measure(m).byArm[0].reviews[2].claims[0].matches.length);
  for (const tamper of [
    matrix => matrix.edits.pop(),
    matrix => { matrix.edits[2].tokens = matrix.edits[1].tokens; },
    matrix => { matrix.edits[1].outputs = matrix.baseline; },
    matrix => { matrix.edits[1].failures = -1; },
  ]) {
    const copy = structuredClone(m);
    tamper(copy);
    assert.throws(() => measure(copy));
  }
});

test('rotation keeps suite, targeted assertions and full controls distinct', () => {
  const { results: { panels } } = evaluate();
  for (const panel of panels) {
    assert.equal(panel.length, 3);
    for (const m of panel) {
      assert.equal(m.suite.total, 10);
      assert.ok(m.suite.both < m.partial.both && m.partial.both < m.full.both);
      assert.equal(m.full.both, 10);
      assert.equal(m.targeted.first, 10);
      assert.ok(m.targeted.both < m.targeted.first);
      for (const a of m.byArm) {
        assert.ok(a.union.length <= a.withLocal && a.withLocal <= a.withPeers);
        assert.equal(a.withPeers + a.missed.length, m.open.length);
      }
    }
  }
});

test('grouped T5 witnesses retain one source finding and reject empty factory arguments', () => {
  const symptom = '`[["on"],"invalid",true]` and `[[],true,false]` and `[["off"],"invalid",false]`';
  const records = witnesses([{ riskCode: 'T5', symptom }, { riskCode: 'T3', symptom }]);
  assert.deepEqual(records.map(r => r.ref), [[1, 1], [1, 3], [2, null]]);
  assert.deepEqual(records.map(r => r.row), [[['on'], 'invalid', true], [['off'], 'invalid', false], null]);
});

test('Decouple guide and factory follow-ups retain their own session and scoring results', () => {
  const { results: { panels, retest, summaries } } = evaluate();
  assert.deepEqual(retest.byArm.map(a => a.union), [2, 5, 3]);
  assert.deepEqual(panels[0].map(m => m.byArm.map(a => a.union.length)), [[3, 9, 7], [3, 7], [0, 0, 8, 10]]);
  assert.deepEqual(panels[1].map(m => m.byArm.map(a => a.union.length)), [[4, 8, 7], [3, 8], [0, 0, 9, 8]]);
  assert.deepEqual(summaries.flat().map(m => m.spread), [9, 5, 10, 10, 20, 35, 10, 30, 8]);
});
