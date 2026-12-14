import test from 'node:test';
import assert from 'node:assert/strict';
import { partition, resolve, timeline } from './cross-duty.mjs';
import { align, panel } from './cross-panel.mjs';
import { oracle, extract } from './margin-design.mjs';
import { oracle as pathOracle } from './separator-design.mjs';
import { signatures } from './duty-audit.mjs';

test('reference functions preserve internal separators, common partial margins and trailing content', () => {
  assert.equal(oracle('  a\n \tb'), ' a\n\tb');
  assert.equal(oracle('\t  a\n\t b\t\n \n'), ' a\nb\t\n\n');
  assert.equal(pathOracle('a/'), 'a');
  assert.equal(pathOracle('a//b\\///'), 'a//b\\');
  assert.equal(pathOracle('//'), '/');
  assert.throws(() => extract('return text', true));
});

test('only validated single-line changes can shed surrounding literal context', () => {
  const row = [2, ['a'], '  old\n}', '  new\n}', 'a', 'b'];
  assert.deepEqual(align('f {\n  old\n}', row, 'a').slice(2, 4), ['old', 'new']);
  assert.equal(align('f {\n  old\nend', row, 'a'), row);
  assert.equal(align('f {\n  old\n}', row.with(3, '  new\nend'), 'a')[3], '  new\nend');
  assert.equal(align('f {\n  old\n}', row.with(3, 'new\n}'), 'a')[3], 'new\n}');
});

test('a wrong baseline and an output-compatible different edit cannot earn credit', () => {
  const matrix = { budget: 2, inputs: [['a'], ['b'], ['c']], baseline: ['wrong', 'b', 'c'],
    rows: ['A', 'B'].map(change => ({ change, group: 'lost', line: 2, promise: 'old', replacement: change,
      failures: 0, delta: { 0: 'bad', 1: '', 2: '' } })) };
  const { clean, conflicts } = partition(matrix, s => s);
  assert.deepEqual(conflicts, [0]);
  assert.equal(clean.budget, 1);
  const decisions = signatures(clean, s => s);
  const status = row => resolve(clean, row, decisions);
  const row = [2, ['b'], 'old', 'A', 'b', ''];
  assert.equal(status(row).status, 'confirmed');
  assert.equal(status(row.with(1, ['a'])).status, 'baseline conflict');
  assert.equal(status(row.with(5, 'x')).status, 'wrong output');
  assert.deepEqual(status(row.with(3, 'C')).candidates, ['lost']);
  assert.equal(status(row.with(3, 'C')).status, 'unknown edit');
  const history = timeline(decisions, [{ hits: ['A', 'B'] }, { hits: [] }, { hits: ['B'] }]);
  assert.deepEqual(history.coverage, [1, 1, 0]);
  assert.deepEqual(history.cumulative, [1, 1, 1]);
  assert.deepEqual(history.history[0].rounds, [1, 3]);
});

test('source checklists improve repeated coverage without erasing misses, score errors or substitutions', () => {
  const [go, py, js] = panel().map(p => p.results);
  const all = [...go, ...py, ...js];
  assert.deepEqual(all.map(r => r.frozen.rawSpread), [10, 5, 8, 5, 5]);
  assert.deepEqual(all.map(r => r.frozen.coverage), [
    [1, 0, 0], [3, 3, 2], [0, 0, 0], [2, 2, 2], [1, 1, 1],
  ]);
  assert.deepEqual(all.map(r => r.frozen.behaviors), [3, 3, 2, 2, 2]);
  assert.deepEqual(all.map(r => r.frozen.baselineConflicts.length), [8, 8, 0, 0, 2]);
  assert.deepEqual(py[0].frozen.corrections, [{ round: 1, reported: 80, computed: 88 }]);
  assert.deepEqual(go[1].frozen.rawConflicts, [[1, 2]]);
  assert.deepEqual(go[1].followup.behaviorConflicts, []);
  assert.deepEqual(py[1].followup.behaviorConflicts, [[1, 3]]);
  assert.deepEqual(js[0].followup.behaviorConflicts, [[1, 2]]);
  const statuses = all.flatMap(r => r.followup.statuses.flat().map(s => s.status));
  assert.equal(statuses.length, 59);
  assert.deepEqual(statuses.filter(s => s !== 'confirmed'), ['wrong output']);
  for (const { frozen } of all) {
    assert.equal(frozen.accepted, false);
    assert.ok(frozen.checks.every(c => c.checked === 2 && c.expected !== c.observed && !c.disagreements.length));
  }
});
