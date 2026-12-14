import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcile, verdict } from './behavior-verdict.mjs';
import { historical, match, probes, study } from './verdict-panel.mjs';

const design = ['a', 'b', 'c'].map(id => ({
  id, behavior: id === 'c' ? 'precision' : 'threshold', severity: 'warning',
}));
const verify = id => ({ id, status: id ? 'verified assertion' : 'unmatched' });
const finding = (...args) => ({ riskCode: 'T5', symptom: 'fixture', severity: 'suggestion', probes: args });

test('grouping preserves member differences even when behavior, grade and score agree', () => {
  const r = reconcile([[finding('a'), finding('b')], [finding('a', 'b')], [finding('a')]], verify, design);
  assert.deepEqual(r.raw, [98, 99, 99]);
  assert.deepEqual(r.adjusted, [95, 95, 95]);
  assert.deepEqual(r.memberCollisions, [[1, 3], [2, 3]]);
  assert.deepEqual(r.pairs[2].missed, ['b']);
  assert.equal(verdict(r, r, ['a', 'b'], false).accepted, false);
});

test('a complete panel passes only with stable diagnoses, arithmetic and no missing historical hits', () => {
  const complete = reconcile([[finding('a', 'b')], [finding('b', 'a')], [finding('a', 'b')]], verify, design);
  const changed = reconcile([[finding('a')], [finding('c')], [finding('c')]], verify, design);
  assert.equal(verdict(complete, complete, ['a', 'b'], false).accepted, true);
  assert.equal(verdict(complete, complete, ['a', 'b'], true).accepted, false);
  assert.deepEqual(changed.collisions, [[1, 2], [1, 3]]);
  assert.deepEqual(verdict(complete, changed, ['a', 'b', 'c'], false).lost, ['b']);
  assert.equal(verdict(complete, changed, ['a', 'b', 'c'], false).accepted, false);
});

test('partial matches, critical findings and non-T5 claims keep their original deductions', () => {
  const batch = [finding('a', null), { ...finding('b'), severity: 'critical' }, { ...finding('c'), riskCode: 'T2' }];
  const r = reconcile([batch, batch, batch], verify, design);
  assert.deepEqual(r.adjusted, [83, 83, 83]);
  assert.deepEqual(r.stable, ['a', 'b']);
  assert.equal(verdict(r, r, ['a', 'b'], false).accepted, false);
  assert.throws(() => reconcile([[], [], []], verify, [...design, { ...design[0], id: 'd', severity: 'suggestion' }]));
});

test('typed evidence rejects unsafe inputs and ambiguous or caught-only matches', () => {
  assert.deepEqual(probes('range `[0,1]` and `[407,[0.25,0,1],0.25]`', 1), [[407, [0.25, 0, 1], 0.25]]);
  assert.deepEqual(probes('`[57,[9007199254740992],"x"]`', 0), [null]);
  assert.deepEqual(probes('`[71,[12,1],12]`', 2), [null]);
  const m = { inputs: [[1]], baseline: [1], rows: [
    { line: 1, caught: true, delta: { 0: 2 } },
    { line: 2, behavior: 'a', delta: { 0: 2 } },
    { line: 2, behavior: 'b', delta: { 0: 0 } },
  ] };
  assert.equal(match(m, [1, [1], 1]).status, 'caught only');
  assert.equal(match(m, [2, [1], 0]).status, 'wrong expected');
  assert.equal(match(m, [2, [1], 1]).status, 'ambiguous');
  m.rows[2].behavior = 'a';
  assert.deepEqual(match(m, [2, [1], 1]).ids, ['1', '2']);
});

test('historical replay retains original hits and exposes collisions after challenge execution', () => {
  const h = historical();
  assert.deepEqual(h.map(p => p.assisted.union.length), [7, 3, 2]);
  assert.deepEqual(h.map(p => p.followup[1].spread), [4, 5, 10]);
  assert.deepEqual(h[1].followup[1].collisions, [[2, 3]]);
  assert.ok(h.every(p => !p.followup[1].same));
});

test('blind transfer preserves the union but exposes one stable loss and misleading pair scores', () => {
  const results = study();
  assert.deepEqual(results.map(p => p.base.union.length), [5, 1, 2]);
  assert.deepEqual(results.map(p => p.assisted.union.length), [11, 3, 2]);
  assert.deepEqual(results.map(p => p.assisted.stable.length), [6, 1, 1]);
  assert.deepEqual(results.map(p => p.stableLost), [[], [], ['2']]);
  assert.deepEqual(results.map(p => p.arithmeticErrors), [[0, 0], [0, 0], [1, 0]]);
  assert.deepEqual(results.map(p => p.assisted.spread), [5, 30, 10]);
  assert.deepEqual(results.map(p => p.followup[1].spread), [5, 25, 5]);
  for (const p of results) {
    assert.deepEqual(p.lost, []);
    assert.equal(new Set(p.assisted.pairs.map(r => r.measuredScore)).size, 1);
    assert.ok(!p.accepted && !p.assisted.same && !p.assisted.wrong && !p.base.wrong);
  }
  assert.deepEqual(results[2].base.collisions, [[1, 2], [1, 3], [2, 3]]);
  assert.equal(results[2].followup[0].same, true);
});
