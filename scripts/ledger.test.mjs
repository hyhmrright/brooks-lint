import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combinedScore, ledger, link, measure } from './ledger.mjs';
import { evaluate } from './ledger-panel.mjs';
import { examples } from '../skills/brooks-test/scripts/obligation-evidence.mjs';

const change = (group, k, failures = 0) => ({ group, failures, delta: { [k]: false } });
const rows = [change('a', 0), change('a', 1), change('b', 0), change('c', 1, 1), change('extra', 2)];

test('links require one common decision, preserve ambiguity and never use a partial witness', () => {
  const match = (...claims) => link({ claims }, rows).group;
  assert.equal(match({ ids: [0, 2] }, { ids: [1] }), 'a');
  assert.equal(match({ ids: [0, 2] }), null);
  assert.equal(match({ ids: [0] }, { ids: [2] }), null);
  assert.equal(match({ ids: [0] }, { status: 'wrong baseline' }), null);
  assert.equal(match(), null);
  assert.equal(link({ group: 'b', claims: [{ ids: [0] }] }, rows).group, null);
});

test('generated probes distinguish suite improvements and exclude report-only inputs', () => {
  const full = ledger(rows, [0, 1]);
  assert.equal(full.score, 90);
  assert.deepEqual(full.unresolved, [4]);
  assert.equal(ledger([...rows, rows[0]], [1, 0, 1]).score, 90);
  const strengthened = rows.map(r => r.group === 'a' ? { ...r, failures: 1 } : r);
  assert.equal(ledger(strengthened, [0, 1]).score, 95);
  assert.equal(ledger(rows.map(r => ({ ...r, failures: 1 })), [0, 1]).score, 100);
  assert.equal(combinedScore(full, [{ group: 'a', severity: 'critical' }], [{ severity: 'warning' }]), 75);
  assert.equal(combinedScore(full, [{ group: 'extra', severity: 'warning' }], []), 85);
});

test('incomplete reports suppress full comparisons and equal scores can hide lost edits', () => {
  const result = measure({ inputs: [0, 1, 2], rows }, {
    open: [0, 1, 2, 4], swept: [0, 1, 2], rounds: [{ findings: [], hits: [] }],
  }, { scores: [{ computed: null }] }, [0, 1]);
  assert.equal(result.combined, null);
  assert.equal(result.grouped, null);
  assert.ok(result.folds.some(f => f.omitted.length));
  assert.ok(result.folds.every(f => f.restoredScore === 90));
  assert.equal(ledger(rows.slice(0, 2), [0]).score, ledger(rows.slice(0, 2), [1]).score);
  assert.notDeepEqual(ledger(rows.slice(0, 2), [0]).unresolved, ledger(rows.slice(0, 2), [1]).unresolved);
});

test('new witnesses are bounded data with typed arguments and outcomes', () => {
  const parse = (entry, value) => examples(entry, { riskCode: 'T5', symptom: '`' + value + '`' })[0];
  assert.ok(parse('capacityPool', '[[0,0,0],[true,0,0],[false,0,0]]'));
  assert.equal(parse('capacityPool', '[[0,-1,0],[true,0,0],[false,0,0]]'), null);
  assert.ok(parse('isPlainObject', '[["null",false,"Module"],true,false]'));
  assert.equal(parse('isPlainObject', '[["class",1,"Module"],true,false]'), null);
});

test('a unique source fragment resolves an outcome collision only at the cited decision', () => {
  const edits = [{ group: 'a', change: 'x > cap -> false' }, { group: 'b', change: 'cap < 1 -> true' }];
  const finding = { line: 5, claims: [{ ids: [0, 1] }] };
  const site = { line: 5, promise: 'if x > cap {' };
  assert.equal(link(finding, edits, [site]).group, 'a');
  assert.equal(link(finding, edits, [site, { ...site, line: 6 }]).group, null);
  assert.equal(link({ ...finding, line: 6 }, edits, [site]).group, null);
});

test('freeze blind recall and score ranges separately from report-informed rechecks', () => {
  const { results } = evaluate();
  assert.deepEqual(results.map(r => [r.hits.length, r.open.length, r.raw, r.grouped, r.combined,
    r.probeSpread, r.recheck.combined, r.arithmeticErrors]), [
    [16, 19, 15, 10, 5, 0, 5, 0],
    [9, 11, 17, 17, 10, 5, 5, 1],
    [4, 5, 10, 10, 10, 0, 5, 0],
    [2, 7, 6, 6, 10, 5, 10, 1],
  ]);
  assert.deepEqual(results.slice(0, 2).map(r => [r.baseline.lost, r.baseline.gained]),
    [[[21], [14, 19]], [[13, 17], [14, 15]]]);
  assert.deepEqual(results[0].unresolved, [9]);
  assert.equal(results[1].rounds.filter(r => r.pending.some(f =>
    f.claims.some(c => c.blocked?.includes(18)))).length, 2);
  for (const r of results) {
    assert.deepEqual(r.queue.map(c => c.id), r.missed);
    assert.ok(r.folds.every(f => f.restoredScore === r.full.score));
    assert.ok(r.rounds.every((round, i) => round.hits.every(id => r.recheck.rounds[i].hits.includes(id))));
  }
});
