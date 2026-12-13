import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { assessMatrix, compareGrid, gridInputs, witness } from '../skills/brooks-test/scripts/behavior-grid.mjs';
import { drift } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { conditions, projects, compactPrompt, gridPrompt, replay, transfer } from './grid-panel.mjs';

test('Go alternatives distribute nested guards, keep endpoints and skip closure bodies', t => {
  if (spawnSync('go', ['version']).error?.code === 'ENOENT') return t.skip('No Go toolchain');
  const code = `package p
func f(x int, mode bool) {
  if (x < 0 || x >= 5) && (mode || x == 6) { return }
  _ = func() { if x <= 3 {} }
}
func g(y bool) { if y {} }`;
  const { flags, rows } = conditions(code, 'f');
  assert.deepEqual(flags, ['mode']);
  assert.deepEqual(rows.map(r => r.promise), [
    '(x < 0) && (mode)', '(x < 0) && (x == 6)', '(x >= 5) && (mode)',
    '(x >= 5) && (x == 6)', 'Equality endpoint of x >= 5',
  ]);
  assert.ok(rows.every(r => r.line === 3));
  const large = Array(7).fill('(mode || !mode)').join(' && ');
  assert.throws(() => conditions('package p\nfunc f(mode bool){ if ' + large + ' {} }', 'f'), /limit exceeded/);
});

test('discovery prompts withhold outputs and known counterexamples', () => {
  for (const prompt of [gridPrompt(projects[0]), compactPrompt(projects[0])]) {
    assert.ok(prompt.includes('nextIsNum') && !prompt.includes('HTTPServerURLParser'));
    assert.doesNotMatch(prompt, /\bABc\b|\bA1\b|\b1A\b/);
  }
});

test('partial reports cannot establish a tie even with identical findings', () => {
  const r = { findings: [], score: null };
  const [pair] = drift([r, r], 1).pairs;
  assert.ok(!pair.tied && pair.incomplete && pair.review);
});

test('only one literal typed witness per T5 finding, never execute expressions', () => {
  const read = (text, riskCode = 'T5') => witness({ symptom: text, riskCode });
  const good = '`["A1",".","",true,"A.1","A1"]`';
  assert.equal(read(good)[0], 'A1');
  for (const text of [good + good, good.replace('.', 'é'), good.replace('true', '1'),
    good.replace('true', 'eval()'), good.replace('A.1', 'A1')]) assert.equal(read(text), null);
  assert.equal(read(good, 'T3'), null);
});

test('separate assertion detection, ambiguous outputs, unmatched changes and wrong baselines', () => {
  const rows = ['b', 'c', 'c'].map(x => ['test', '.', '', false, 'a', x]);
  const inputs = [...gridInputs(), ...rows.map(r => r.slice(0, 4))];
  const baseline = Array(inputs.length + 2).fill('a');
  const changes = [{ 1: 'x' }, { 2: 'y' }];
  for (let j = baseline.length - 2; j <= baseline.length; j++) changes.forEach(c => c[j] = 'b');
  const reference = { tests: ['test'], baseline: ['a', 'a'], changes: [{ 1: 'x' }, { 2: 'y' }] };
  rows[2][4] = 'wrong';
  const bundle = { rounds: [rows], reference, observations: { inputs, baseline, changes, tests: ['test'] } };
  const pin = fingerprint(bundle);
  const [r] = compareGrid(bundle, pin).reviews;
  assert.deepEqual(r.claims.map(c => c.status), ['ambiguous', 'outside panel', 'wrong baseline']);
  assert.deepEqual(r.caught, [1, 2]);
  assert.deepEqual(r.matched, []);
  changes[0][baseline.length] = 'c';
  assert.throws(() => compareGrid(bundle, pin), /drift/);
  assert.throws(() => compareGrid(bundle, fingerprint(bundle)), /Conflicting/);
});

test('keep missed transfer cases visible before the repeated-boundary follow-up', () => {
  const { assessments, ...comparison } = transfer();
  assert.deepEqual(assessments.comparisons.map(c => c.caught.length), [2, 2, 6, 4, 8, 9]);
  assert.equal(assessments.groups.length, 9);
  assert.equal(assessments.unique.filter(i => i === null).length, 1);
  assert.deepEqual(comparison, { initial: 9, total: 11, caught: 11, expanded: 11,
    escaped: ['ABcABc', 'HTTPServerURLParser'] });
});

test('duplicate assertions and variants cannot inflate protection, retain rejected and unknown claims', () => {
  const row = { line: 12, before: 'early return', delta: { 0: 'b' }, failed: [], agrees: true };
  const matrix = { baseline: ['a', 'b'], rows: [row, row, { ...row, line: 13 }, { ...row, failed: ['TestX'] }] };
  const evaluate = () => assessMatrix(matrix, fingerprint(matrix), [[0], [0, 0], [1]]);
  const result = evaluate();
  assert.deepEqual(result.groups, [[1, 2], [3]]);
  assert.deepEqual(result.unique, [null, null]);
  assert.deepEqual(result.refuted, [4]);
  assert.deepEqual(result.comparisons.map(c => c.rate), [100, 100, 0]);
  matrix.rows.push({ ...row, delta: {} });
  assert.equal(evaluate().comparisons[0].rate, null);
});

test('retain the incomplete pass and require observed baseline agreement in the compact follow-up', () => {
  const { reviews, compact, verified, arms } = replay();
  assert.deepEqual(reviews.map(r => r.spread), [null, 25, 10, 5]);
  assert.equal(reviews[0].arithmeticErrors, 1);
  assert.equal(reviews[0].scores[1].computed, null);
  assert.equal(compact[0].spread, 20);
  assert.deepEqual(arms[0].counts, [9, 4, 10]);
  assert.equal(arms[0].spread, null);
  assert.deepEqual(arms[1].counts, [10, 12, 7]);
  assert.deepEqual(arms[1].common, [4, 5, 6, 7, 10, 13]);
  assert.equal(arms[1].pending.length, 7);
  assert.deepEqual(arms[1].missed, []);
  assert.equal(verified.reviews[4].claims[8].status, 'wrong baseline');
  assert.equal(verified.generated.filter(Boolean).length, 13);
});
