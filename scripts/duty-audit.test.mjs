import test from 'node:test';
import assert from 'node:assert/strict';
import { signatures, adjudicate } from './duty-audit.mjs';
import { retrospective, trial } from './duty-panel.mjs';

test('different outcomes, sites and duties split apparent semantic matches', () => {
  const matrix = { budget: 2, inputs: [['A'], ['B'], ['C']], baseline: ['A', 'B', 'C'],
    rows: [{}, { delta: { 0: '', 2: 'extra' } }, { line: 2 }, { group: 'another' },
      { delta: { 0: '', 1: '' } }, { delta: { 2: 'outside' } }, { failures: 1 }]
      .map((r, i) => ({ line: 1, group: 'remove', change: String(i), failures: 0, delta: { 0: '' }, ...r })) };
  const decisions = signatures(matrix, s => s);
  assert.equal(decisions.length, 6);
  assert.equal(decisions[0].group, decisions[1].group);
  assert.equal(new Set(decisions.slice(0, 5).map(d => d.group)).size, 4);
  assert.equal(decisions[5].reason, null);
  assert.throws(() => signatures(matrix, () => 'A'));
});

test('output evidence alone never confirms a wrong edit, missing change or blocked witness', () => {
  const row = [1, ['a'], 'a', '', 'old', 'new'];
  const edit = { line: 1, promise: 'old', replacement: 'new', change: 'c', failures: 0, delta: { 0: '' } };
  const matrix = { inputs: [['a']], baseline: ['a'], budget: 1, rows: [edit] };
  const status = r => adjudicate(matrix, r, [{ change: 'c', reason: 'loss' }]);
  assert.equal(status(row), 'confirmed');
  assert.equal(status(row.with(5, 'other')), 'unknown edit');
  assert.equal(status(row.with(3, 'z')), 'wrong output');
  assert.equal(status(row.with(2, 'z')), 'wrong baseline');
  assert.equal(status(row.with(1, ['b'])), 'unmeasured');
  assert.equal(adjudicate(matrix, row, []), 'pending contract');
  edit.failures++;
  assert.equal(status(row), 'blocked');
});

test('historical corrections and later confirmations leave original recall intact', () => {
  const [go, js] = retrospective();
  assert.deepEqual(go.additional, [0, 2, 2]);
  assert.deepEqual(js.additional, [0, 0, 3]);
  assert.deepEqual(js.original.corrections, [{ round: 2, reported: 80, computed: 85 }]);
  assert.equal(js.original.statuses.flat().filter(s => s === 'wrong output').length, 5);
  assert.equal(js.original.stable.length, 3);
  assert.equal(go.original.stable.length, 0);
});

test('new panels separate preregistered edits, behavioral overlap and score collisions', () => {
  const [trim, bom] = trial();
  for (const { frozen, exploratory } of [trim, bom]) {
    assert.equal(frozen.accepted, false);
    assert.equal(frozen.stable.length, 0);
    assert.equal(frozen.arithmeticErrors, 0);
    assert.equal(frozen.supported.length, frozen.behaviors === 5 ? 5 : 4);
    assert.equal(exploratory.statuses.flat().filter(s => s === 'confirmed').length,
      frozen.behaviors === 5 ? 15 : 8);
  }
  assert.deepEqual(trim.frozen.raw, [79, 80, 70]);
  assert.deepEqual(bom.frozen.raw, [85, 90, 85]);
  assert.deepEqual(bom.frozen.rawConflicts, [[1, 3]]);
  assert.deepEqual(bom.exploratory.conflicts, [[1, 3]]);
  assert.deepEqual(trim.exploratory.matched, [1, 1, 1]);
  assert.deepEqual(bom.exploratory.matched, [1, 1, 2]);
  assert.equal(bom.exploratory.stable, 0);
});
