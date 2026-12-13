import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { generate } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { challenge, fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { experiments, reviews } from './semantic-panel.mjs';

test('semantic plans isolate the selected function and preserve keyword names and UTF-8 offsets', () => {
  const source = 'def f(x,y):\n    def g(): return h(x,y)\n    if "é" and x: return call(lo=x, hi=y)\n';
  const plan = generate('a.py', source, 'f', undefined, true);
  assert.deepEqual(plan.edits.map(e => e.replacement), ['False', 'True', '("é")', '(x)', 'y, hi=x']);
  assert.equal(plan.edits.at(-1).start, Buffer.from(source).indexOf('x, hi'));
  assert.deepEqual(generate('a.py', 'def f(x): return h(x,x)', 'f', undefined, true).edits, []);
});

test('Go guards retain initializer references and exclude nested functions', t => {
  if (spawnSync('go', ['version']).error?.code === 'ENOENT') return t.skip('No Go toolchain');
  const source = 'package p\nfunc f() { if x:=h(a,b); x { use(func(){h(a,b)}) } }';
  const plan = generate('a.go', source, 'f', undefined, true);
  assert.deepEqual(plan.edits.map(e => e.replacement), ['b,a', '(x) && false', '(x) || true']);
});

test('TypeScript semantic sites include ternaries and skip nested callbacks', t => {
  const compiler = process.env.BROOKS_TEST_TYPESCRIPT;
  if (!compiler) return t.skip('Set BROOKS_TEST_TYPESCRIPT to a trusted absolute compiler path');
  const src = 'function f(x,y){ const g = () => h(x,y); return x ? x || y : h(x,y) }';
  assert.deepEqual(generate('a.ts', src, 'f', compiler, true).edits.map(e => e.kind),
    ['branch', 'branch', 'omit', 'omit', 'swap']);
});

test('public-only selection can reach the ceiling and still miss withheld obligations', () => {
  const rows = experiments();
  assert.deepEqual(rows.map(r => [r.visible.caught, r.visible.total, r.withheld.caught, r.withheld.total,
    r.novel, r.escaped, r.rejected.length, r.visible.unresolved + r.withheld.unresolved]),
  [[9, 10, 5, 6, 3, 1, 0, 2], [2, 4, 5, 5, 5, 0, 0, 0], [10, 10, 8, 8, 6, 0, 1, 2]]);
  assert.deepEqual(rows.map(r => r.tuned), [[100, 100], [100, 40], [100, 75]]);
  assert.deepEqual(rows.map(r => r.drift), [[[4, 1, 2]], [], []]);
  for (const row of rows) {
    assert.deepEqual(row.empty, [0, 0]);
    assert.deepEqual(row.tuned, row.repeated);
    assert.deepEqual(row.exhaustive, [100, 100]);
    assert.equal(row.followup.failed, 0);
  }
});

test('changing family assignments cannot silently remove the holdout', () => {
  const [run] = JSON.parse(readFileSync(new URL('../evals/codex/semantic-results.json', import.meta.url)));
  const pin = fingerprint(run);
  for (const edit of run.plan.edits) edit.kind = 'branch';
  assert.throws(() => challenge(run, pin), /Evidence drift/);
  assert.throws(() => challenge(run, fingerprint(run)));
});

test('nine blind reviews separate arithmetic errors from discovery variation', () => {
  const rows = reviews();
  assert.deepEqual(rows.map(r => r.scores.map(s => s.computed)), [[5, 60, 60], [75, 79, 65], [85, 80, 75]]);
  assert.deepEqual(rows.map(r => r.arithmeticErrors), [0, 1, 0]);
});
