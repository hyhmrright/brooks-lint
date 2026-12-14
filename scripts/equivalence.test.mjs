import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, normalized } from './equivalence.mjs';
import { panel, prior, witness } from './equivalence-panel.mjs';

test('finite precision reversal requires the right comparator, site, output and unique edit', () => {
  const matrix = JSON.parse(readFileSync(new URL('../evals/codex/contrast-observations.json', import.meta.url)))[0];
  const site = { line: 93, promise: "return round('round', number, precision, options);" };
  const after = 'precision < 0 ? undefined : options';
  const check = (expr, output = 10, line = 93, m = matrix) =>
    resolve('roundTo', m, { ...site, line }, [[11, -1, 'up'], 20, output, 'options', expr]);
  assert.equal(check(after).equivalent, true);
  assert.equal(check(after.replace('<', '<=')).status, 'unbound');
  assert.equal(check(after, 11).change, undefined);
  assert.equal(check(after, 10, 92).change, undefined);
  const row = matrix.rows.find(r => r.line === 93);
  assert.equal(check(after, 10, 93, { ...matrix, rows: [row, row] }).status, 'unbound');
  const near = resolve('roundTo', matrix, { line: 18, promise: 'return Math.ceil(scaledPrecise) / power;' },
    [[1, 0, 'up'], 1, 2, 'Math.ceil(scaledPrecise)', 'Math.floor(scaledPrecise) + 1']);
  assert.equal(near.status, 'unbound');
});

test('recover one explicit literal pair only and reject ambiguous string fields', () => {
  const site = { promise: 'if r.URL.RawPath != "" {' };
  const input = JSON.stringify([['', '/%61', '/a'], '/%61', '/a', 'before', 'after']);
  const pair = 'replace `r.URL.RawPath != ""` with `false`';
  const parse = text => witness('CleanPath', input, site, text);
  assert.deepEqual(parse(pair).slice(3), ['r.URL.RawPath != ""', 'false']);
  assert.equal(parse(pair + ' and ' + pair), null);
  assert.equal(parse('replace `bad` with `false`'), null);
  assert.equal(witness('CleanPath', JSON.stringify([['', '', ''], 'if', 'x', 'RawPath', 'y']), site), null);
  assert.equal(witness('remap', '[[0,0,1,0,1],0,1e999,"a","b"]', site), null);
});

test('pending deductions cannot saturate or establish stability by compression', () => {
  const base = { total: 10, covered: 2, gaps: ['a'], unresolved: [], rate: 20 };
  const pending = { severity: 'warning', claims: [] };
  const verified = { severity: 'critical', claims: [{ status: 'verified', group: 'a' }] };
  const round = (n, item = pending) => ({ raw: 0, findings: Array(n).fill(item) });
  const result = normalized(base, [round(100), round(120)]);
  assert.ok(result.scores[0] > result.scores[1] && result.scores[1] > 0 && result.spread < 5);
  assert.equal(result.withinTarget, false);
  assert.equal(normalized(base, [round(1, verified), round(100, verified)]).spread, 0);
  assert.ok(normalized(base, [round(1, verified)]).scores[0] < base.rate);
  assert.equal(normalized(base, [{ raw: null, findings: [] }]).spread, null);
  assert.equal(normalized({ ...base, covered: 0 }, [round(0)]).withinTarget, false);
});

test('preserve exact historical edits and incomplete reports', () => {
  const results = prior();
  assert.deepEqual(results.map(r => [r.exact.length, r.verified.length]), [[0, 1], [4, 4], [0, 0], [9, 12]]);
  assert.equal(results[0].spread, null);
  assert.ok(results.every(r => !r.withinTarget));
});

test('equal scores with different verified diagnoses cannot pass', () => {
  const base = { total: 3, covered: 1, gaps: ['a', 'b'], unresolved: [], rate: 100 / 3 };
  const round = group => ({ raw: 95, findings: [{ severity: 'warning', claims: [{ status: 'verified', group, change: group }] }] });
  assert.equal(normalized(base, ['a', 'b', 'a'].map(round)).withinTarget, false);
  assert.equal(normalized(base, ['a', 'a', 'a'].map(round)).withinTarget, false);
  const full = { raw: 90, findings: [round('a').findings[0], round('b').findings[0]] };
  assert.equal(normalized(base, [full, full, full]).withinTarget, true);
});

test('all cross-language blocked controls stay blocked, including ambiguous outputs', () => {
  const projects = JSON.parse(readFileSync(new URL('../evals/codex/semantic94-projects.json', import.meta.url)));
  const { matrices, results } = panel();
  assert.deepEqual(results.map(r => [r.base.covered, r.base.total, r.survivors, r.exact.length, r.verified.length]),
    [[2, 4, 5, 2, 3], [3, 7, 4, 2, 2], [3, 5, 3, 1, 1]]);
  assert.deepEqual(results.map(r => r.raw), [[75, 70, 80], [70, 75, 85], [75, 70, 80]]);
  assert.ok(results.every(r => !r.withinTarget && r.spread > 5));
  let controls = 0;
  matrices.forEach((m, i) => {
    const p = projects[i];
    for (const row of m.rows.filter(r => r.failures)) {
      const site = p.rows.find(s => s.line === row.line);
      for (const [k, changed] of Object.entries(row.delta)) {
        const claim = [m.inputs[k], m.baseline[k], changed, ...row.change.split(' -> ')];
        assert.equal(resolve(p.entry, m, site, claim).status, 'blocked');
        controls++;
      }
    }
  });
  assert.equal(controls, 40);
});

test('same raw path outcome with a different predicate stays unbound', () => {
  const m = panel().matrices[0];
  const site = { line: 18, promise: 'if r.URL.RawPath != "" {' };
  const check = op => resolve('CleanPath', m, site, [m.inputs[1], m.baseline[1], '/a/b/c',
    'r.URL.RawPath != ""', 'r.URL.RawPath ' + op + ' r.URL.Path']);
  assert.equal(check('==').equivalent, true);
  assert.equal(check('!=').status, 'unbound');
});

test('equal group scores require the same verified edits and severities without blocked claims', () => {
  const base = { total: 2, covered: 1, gaps: ['a'], unresolved: [], rate: 50 };
  const finding = (change, severity = 'warning', status = 'verified') =>
    ({ severity, claims: [{ status, group: 'a', change }] });
  const run = (...findings) => ({ raw: 90, findings });
  const x = finding('x'), y = finding('y');
  const first = run(x, y);
  const compare = last => normalized(base, [first, run(y, x), last]);
  assert.equal(compare(run(x, y)).withinTarget, true);
  for (const last of [run({ severity: 'warning', claims: [...x.claims, ...y.claims] }),
    run(x, finding(undefined)), run(x, finding('z')), run(x, finding('y', 'suggestion')),
    run(x, y, finding('z', 'warning', 'blocked'))]) {
    const result = compare(last);
    assert.equal(result.spread, 0);
    assert.equal(result.sameDuties, true);
    assert.equal(result.withinTarget, false);
  }
});
