import { sanitize } from './cross-language.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assess, compare, evaluate } from './obligation-panel.mjs';
import { domain, evidence, examples, reconcile } from '../skills/brooks-test/scripts/obligation-evidence.mjs';

const finding = (symptom, severity = 'warning') => ({ symptom, severity, riskCode: 'T5' });
const probe = finding('[O1] ` [["yes"],true,"invalid"] `');

test('witnesses support grouped spans, string arrays and safe integer durations', () => {
  assert.deepEqual(examples('StrToBool', probe), [['yes', true, 'invalid']]);
  assert.deepEqual(examples('splitByCase', finding('`[["a-b",[]],["a-b"],["a","b"]]`')),
    [[['a-b', []], ['a-b'], ['a', 'b']]]);
  assert.deepEqual(examples('ForAttempt', finding('`[[1,10,2,1.5],2,1]` `[[1,2,3,4],1,1e20]`')),
    [[[1, 10, 2, 1.5], '2', '1'], null]);
  for (const symptom of ['`[[],true,false]`', '`[[call()],true,false]`', '`[["a"],true,true]`'])
    assert.deepEqual(examples('StrToBool', finding(symptom)), [null]);
});

test('exact outcomes must point to one surviving duty before grouping', () => {
  const project = { entry: 'StrToBool', rows: [{line: 34}] }, tables = [[['yes'], ['no']]];
  const reports = [{ findings: [probe, probe, finding('`[["yes"],false,"invalid"]`')] }];
  const inputs = domain(project, reports, tables), baseline = inputs.map(() => true);
  const row = { group: 'normalize case', change: 'one', failures: 0, delta: { [inputs.indexOf('yes')]: 'invalid' } };
  const run = rows => evidence(project, reports, tables, { inputs, baseline, rows });
  const same = run([row, { ...row, change: 'two' }]).rounds[0];
  assert.deepEqual(same.hits, [0, 1]);
  const result = reconcile(same.findings);
  assert.deepEqual(result.groups[0].refs, [1, 2]);
  assert.equal(result.pending[0].claims[0].status, 'wrong baseline');
  const distinct = run([{ ...row, group: 'reject as false' }]).rounds[0];
  assert.equal(reconcile(distinct.findings).pending.length, 3);
  assert.equal(run([{ ...row, failures: 1 }]).open.length, 0);
  assert.deepEqual(run([{ ...row, delta: {} }]).unresolved, [0]);
  assert.throws(() => run([row, row]));
  assert.throws(() => run([{ ...row, delta: { 0: true } }]));
});

test('retain disputed grades and unrelated findings, withhold incomplete scores', () => {
  const a = { riskCode: 'T5', group: 'floor', severity: 'warning', finding: 1 };
  const findings = [a, { ...a, severity: 'suggestion', finding: 2 }, { ...a, riskCode: 'T1', finding: 3 }];
  const result = reconcile(findings, ['floor', 'ceiling']);
  assert.equal(result.pending.length, 3);
  assert.deepEqual(result.conflicts, ['floor']);
  assert.deepEqual(result.missing, ['ceiling']);
  const comparison = compare([{ findings, hits: [] }], [], { scores: [{ computed: null }] });
  assert.deepEqual(comparison.spreads, [null, null, null]);
});

test('historical outliers and fresh Boolean controls keep every hit under grouping', () => {
  const { results } = evaluate();
  assert.deepEqual(results.slice(0, 2).map(m => m.historical.spreads.slice(0, 2)), [[20, 5], [30, 5]]);
  assert.deepEqual(results.map(m => m.arms[0].spreads.slice(0, 2)), [[16, 5], [20, 5], [15, 14], [11, 11]]);
  assert.deepEqual(results.map(m => m.arms.map(a => a.union.length)), [[10, 10], [13, 11], [7, 8], [5, 5]]);
  for (const m of results) {
    for (const [j, arm] of m.arms.entries()) {
      for (const [i, s] of arm.scores.entries()) {
        const round = m.rounds[3 * j + i];
        const ids = [...s.pending, ...s.groups.flatMap(g => g.refs)].sort((a, b) => a - b);
        assert.deepEqual(ids, round.findings.map(f => f.finding));
        assert.deepEqual(s.hits, round.hits);
      }
    }
  }
});

test('archive sanitization handles shortened ephemeral workspace paths in citations', () => {
  for (const dir of ['brooks-codex-abc123', 'brooks-codex-eval-abc123']) {
    assert.equal(sanitize('line (/var/folders/a/b/T/' + dir + '/repo/file.go:1)'), 'line (file.go:1)');
  }
  assert.equal(sanitize('/var/folders/a/b/T/repo/file.go'), '/var/folders/a/b/T/repo/file.go');
});

test('a tied count can hide lost diagnoses and incomplete scores never pass', () => {
  const reference = { union: [2, 3] };
  const result = assess({ union: [2, 4], spreads: [7, 5] }, reference);
  assert.deepEqual(result, { lost: [3], gained: [4], withinTarget: true, preservesHits: false });
  assert.equal(assess({ ...reference, spreads: [null, null] }, reference).withinTarget, false);
});

test('expanded replay distinguishes new guide sessions from retrospective matches', () => {
  const { results } = evaluate({ expanded: true });
  assert.deepEqual(results.map(m => m.open.length), [15, 17, 19, 11]);
  assert.deepEqual(results.map(m => m.arms[2].union.length), [7, 10, 17, 10]);
  assert.deepEqual(results.map(m => m.arms[2].spreads.slice(0, 2)), [[5, 5], [5, 5], [9, 9], [5, 5]]);
  assert.ok(results.every(m => !m.comparisons[2].preservesHits));
  assert.deepEqual(results[2].unresolved, [9]);
});

test('review queue supplies concrete probes without crediting the model', () => {
  const { results } = evaluate({ expanded: true });
  for (const m of results) for (const [i, arm] of m.arms.entries()) {
    const queue = m.comparisons[i].recheck;
    assert.ok(queue.every(item => !arm.union.includes(item.id) && !m.unresolved.includes(item.id)));
    assert.ok(queue.every(item => JSON.stringify(item.original) !== JSON.stringify(item.changed)));
    assert.deepEqual([...arm.union, ...queue.map(item => item.id)].sort((a, b) => a - b), m.open);
  }
});
