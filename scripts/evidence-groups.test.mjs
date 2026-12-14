import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRounds, groupRound } from './evidence-groups.mjs';
import { previous, fresh, contracts } from './group-panel.mjs';

const matrix = {
  inputs: [['x']], baseline: ['x'], budget: 1,
  rows: ['a', 'b'].map((change, i) => ({
    line: i + 1, promise: 'before', replacement: 'after', change, delta: { 0: '' }, failures: 0,
  })),
};
const decisions = matrix.rows.map(({ change }) => ({ change, group: change, reason: 'lost text' }));
const finding = (line, severity = 'warning') => ({ riskCode: 'T5', severity, symptom: 'gap',
  records: [[line, ['x'], 'x', '', 'before', 'after']] });

test('repeat evidence once per decision and expose same-score substitutions', () => {
  const score = (...fs) => groupRound(matrix, decisions, fs);
  const a = score(finding(1)), b = score(finding(2));
  const both = score({ ...finding(1), records: [...finding(1).records, ...finding(2).records] });
  assert.equal(both.grouped, 90);
  assert.equal(score(finding(1), finding(1)).grouped, 95);
  assert.equal(score(finding(1), finding(1, 'critical')).grouped, null);
  assert.equal(score().grouped, null);
  const result = compareRounds(decisions, [a, b, both]);
  assert.deepEqual(result.stable, []);
  assert.deepEqual(result.groupedConflicts, [[1, 2]]);
});

test('pending, malformed and blocked evidence cannot become verified by proximity', () => {
  const mixed = { ...finding(1), records: [null, ...finding(1).records, ...finding(2).records] };
  const result = groupRound(matrix, [decisions[0], { ...decisions[1], reason: null }], [mixed]);
  assert.deepEqual(result.unsupported, ['unsupported', 'pending']);
  assert.equal(result.residual, 95);
  assert.deepEqual(result.hits, ['a']);
  const blocked = structuredClone(matrix);
  blocked.rows[0].failures++;
  assert.deepEqual(groupRound(blocked, decisions, [finding(1)]).unsupported, ['blocked']);
  assert.deepEqual(contracts({ ...matrix, budget: 0 }, 0).map(d => d.reason), [null, null]);
});

test('historical assisted reports retain the residual variation and diagnosis collisions', () => {
  const results = previous();
  assert.deepEqual(results.map(r => r.stable.length), [9, 4, 0]);
  assert.deepEqual(results.map(r => r.groupedSpread), [5, 0, null]);
  assert.deepEqual(results.map(r => r.residualSpread), [10, 10, 0]);
  assert.deepEqual(results.map(r => r.groupedConflicts.length), [1, 3, 0]);
});

test('independent runs keep post-hoc evidence separate and reject blocked claims', () => {
  const [go, js] = fresh().results;
  assert.deepEqual(go.raw, [90, 79, 80]);
  assert.deepEqual(js.raw, [80, 85, 60]);
  assert.deepEqual(js.reported, [80, 80, 60]);
  assert.equal(js.arithmeticErrors, 1);
  assert.ok(js.rounds[1].unsupported.includes('blocked'));
  assert.equal(js.decisions.filter(d => !d.reason).length, 6);
  assert.equal(go.stable.length, 0);
  assert.equal(go.stableSites.length, 2);
  assert.equal(js.stable.length, 3);
  for (const r of [go, js]) {
    assert.equal(r.groupedSpread, 0);
    assert.equal(r.groupedConflicts.length, 3);
    assert.equal(r.accepted, false);
  }
});

test('only complete repeated evidence with correct arithmetic passes', () => {
  const both = groupRound(matrix, decisions, [finding(1), finding(2)]);
  const repeat = [both, both, both];
  assert.equal(compareRounds(decisions, repeat).accepted, true);
  assert.equal(compareRounds(decisions, repeat, 1).accepted, false);
  assert.equal(compareRounds(decisions, [both, both, groupRound(matrix, decisions, [finding(1)])]).accepted, false);
});
