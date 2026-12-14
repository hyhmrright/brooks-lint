import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

import { assertionsFor, classify, contrast, protection } from './duty-contrast.mjs';
import { evaluate, parseWitness, probes, prompt, scopedPrompt } from './contrast-panel.mjs';

const projects = JSON.parse(readFileSync(new URL('../evals/codex/contrast-projects.json', import.meta.url)));

test('helper scoring is explicit and opt-in', () => {
  const p = { entry: 'roundTo', scope: 'including applyRoundingRule', rows: [{ line: 1, promise: 'return x' }] };
  assert.match(prompt(p), /confined to helpers outside/);
  assert.match(scopedPrompt(p), /explicitly including helpers round and applyRoundingRule/);
  assert.doesNotMatch(scopedPrompt(p), /confined to helpers outside/);
  const q = { ...p, entry: 'normalizeUrl' };
  assert.equal(prompt(q), scopedPrompt(q));
});

test('same output from a different edit cannot confirm or reject a claim', () => {
  const site = { line: 8, promise: 'return x < y;' };
  const row = { group: 'comparison', line: 8, change: '< -> <=', replacement: 'return x <= y;', failures: 0, delta: { 0: true } };
  const blocked = { ...row, change: '< -> ==', replacement: 'return x == y;', failures: 1 };
  const matrix = { inputs: [[1]], baseline: [false], rows: [row, blocked] };
  const check = (after, line = 8) => classify(matrix, { ...site, line }, [[1], false, true, '<', after]);
  assert.equal(check('<=').status, 'verified');
  assert.equal(check('==').status, 'blocked');
  assert.equal(check('>=').status, 'unbound');
  assert.equal(check('<=', 7).status, 'unbound');
  assert.equal(classify(matrix, site, [[1], true, false, '<', '<=']).status, 'wrong baseline');
});

test('witness parser limits JSON data and keeps negative zero distinct', () => {
  assert.ok(parseWitness('roundTo', '[[-0.1,0,"up"],0,"-0","x","y"]'));
  assert.equal(parseWitness('roundTo', '[[-0,0,"up"],0,1,"x","y"]'), null);
  assert.equal(parseWitness('normalizeUrl', '[["https://example.com/?x",{"__proto__":{}}],"x","y","x","y"]'), null);
  assert.equal(parseWitness('windowsReservedNameRegex', '[["a"],false,true,"","x"]'), null);
});

test('a surviving sibling prevents credit and repeated assertions cannot inflate it', () => {
  const row = { group: 'first', failures: 0, delta: { 0: false } };
  const rows = [row, { ...row, failures: 1 }, { ...row, group: 'second', delta: { 1: false } }];
  assert.deepEqual(protection([...rows, row], 2), protection(rows, 2));
  assert.equal(protection(rows, 2).rate, 0);
  assert.equal(protection(rows, 2, Array(50).fill(0)).rate, 50);
  assert.equal(protection(rows, 2, [0, 1]).rate, 100);
  const limited = protection(rows, 1, [0, 1]);
  assert.deepEqual(limited.unresolved, ['second']);
  assert.equal(limited.rate, 50);
});

test('pending, critical, incomplete and below-zero results stay visible', () => {
  const base = { rate: 16, gaps: ['a'], unresolved: [] };
  const pending = { severity: 'warning', claims: [] };
  const critical = { severity: 'critical', claims: [{ status: 'verified', group: 'a' }] };
  const result = contrast(base, [1, 2, 3].map(n => ({ raw: 0, findings: [critical, ...Array(n).fill(pending)] })));
  assert.deepEqual(result.values.map(r => r.adjusted), [1, -4, -9]);
  assert.equal(result.spread, 10);
  assert.equal(result.withinTarget, false);
  assert.equal(contrast(base, [{ raw: null, findings: [] }]).spread, null);
});

test('all generated assertions and blocked controls stay bound to the fixed panel', () => {
  const { matrices, results } = evaluate();
  for (const [i, m] of matrices.entries()) {
    const r = results[i];
    const rows = m.rows.filter(row => !row.challenge);
    const size = probes(r.entry).length;
    const generated = assertionsFor({ ...m, rows }, size);
    assert.deepEqual(generated, r.generated);
    assert.deepEqual(generated.missing, []);
    assert.equal(protection(rows, size, generated.assertions.map(a => a.position)).rate, 100);
    assert.deepEqual(protection(rows.map(row => ({ ...row,
      delta: Object.fromEntries(Object.entries(row.delta).filter(([k]) => +k < size)),
    })), size), r.base);
    assert.equal(r.arithmeticErrors, 0);
    assert.equal(r.scores.filter(s => s.computed === null).length, i === 0 ? 1 : 0);
    for (const row of rows.filter(row => row.failures)) {
      for (const [k, changed] of Object.entries(row.delta)) {
        const [before, after] = row.change.split(' -> ');
        const site = projects[i].rows.find(s => s.line === row.line);
        const check = classify({ ...m, rows }, site, [m.inputs[k], m.baseline[k], changed, before, after]);
        assert.equal(check.status, 'blocked');
      }
    }
  }
  assert.deepEqual(results[0].base, results[3].base);
});

test('only wholly refuted evidence leaves the experimental deductions', () => {
  const blocked = { status: 'blocked' };
  const findings = [[blocked], [blocked, { status: 'outside' }], [], [blocked, { status: 'verified', group: 'a' }]]
    .map(claims => ({ severity: 'warning', claims }));
  const result = contrast({ rate: 80, gaps: ['a'], unresolved: [] }, [{ raw: 80, findings }]);
  assert.deepEqual(result.values[0].rejected, [1]);
  assert.deepEqual(result.values[0].pending, [2, 3, 4]);
  assert.equal(result.values[0].adjusted, 65);
});

test('scope contrast preserves adverse results and keeps follow-up edits separate', () => {
  const { results } = evaluate();
  assert.deepEqual(results.map(r => [r.base.covered, r.base.total, r.open.length, r.candidates.length,
    r.exact.length, r.adjusted.spread, r.adjusted.withinTarget]), [
    [4, 25, 23, 3, 0, null, false],
    [4, 9, 6, 6, 4, 40, false],
    [9, 9, 0, 0, 0, 10, false],
    [4, 25, 23, 17, 9, 10, false],
  ]);
  assert.deepEqual(results[2].challenges.map(c => c.matches.map(m => m.status)), [['verified'], ['verified'], ['blocked']]);
  assert.equal(results[3].arithmeticErrors, 2);
});
