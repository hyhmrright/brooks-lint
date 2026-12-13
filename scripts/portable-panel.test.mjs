import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { design, generate, inputs } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { extract, measure, fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { controls, recorded, blind } from './portable-panel.mjs';

test('Python locations are byte offsets and exclude unrelated functions, strings and comments', () => {
  const source = 'def other(x): return x < 1\ndef choose(x):\n    return "é <" if x < 2 else ">" # <';
  const plan = generate('demo.py', source, 'choose');
  assert.deepEqual(plan.edits.map(e => e.op), ['<', '<']);
  assert.equal(plan.edits[0].start, Buffer.from(source).indexOf(' < 2') + 1);
  assert.equal(generate('a.py', 'def f(x): return x', 'f').edits.length, 0);
  assert.throws(() => generate('demo.py', source, 'missing'));
  assert.throws(() => generate('demo.py', 'bad syntax', 'choose'));
});

test('Go frontend finds binary operators even when a line directive changes reported positions', t => {
  if (spawnSync('go', ['version']).error?.code === 'ENOENT') return t.skip('No Go toolchain');
  const plan = generate('example.go', 'package p\n//line foo:100\nfunc f(v int) bool {return v >= -1}', 'f');
  assert.deepEqual(plan.edits.map(e => [e.line, e.op]), [[3, '>='], [3, '>=']]);
});

test('Optional arity and arithmetic boundaries are generated without using test examples', () => {
  const domain = inputs(design.domains.sorted);
  assert.equal(domain.length, 150);
  assert.ok(domain.some(args => args.length === 2));
  assert.ok(domain.some(([x, y, z]) => x === z && y > x));
  assert.throws(() => inputs(['optionalInteger', 'integer']));
  assert.throws(() => inputs(['constructor']));
});

test('Cross-language replay separates observed scores and unresolved edits', () => {
  const { rows, interventions } = controls();
  assert.deepEqual(rows.map(r => r.changes), [2, 4, 4, 4, 8, 7]);
  assert.deepEqual(rows.map(r => r.total), [1, 4, 4, 4, 8, 6]);
  assert.deepEqual(rows.map(r => r.rate), [100, 100, 100, 100, 62.5, 100]);
  assert.equal(rows[0].unresolved, 1);
  assert.equal(rows[4].misses.length, 3);
  assert.ok(rows.every(r => r.challengeEscaped));
  assert.deepEqual(interventions.map(i => i.rate), [62.5, 75, 87.5, 100]);
  assert.deepEqual(interventions.map(i => i.tests), [10, 6, 6, 6]);
  for (const row of rows) {
    assert.equal(row.none, 0);
    assert.equal(row.single, row.repeated);
    assert.equal(row.exhaustive, 100);
  }
});

test('All changes sharing a behavioral signature must be caught', () => {
  const run = recorded()[5];
  const group = extract(run, fingerprint(run)).obligations.find(g => g.members.length > 1);
  assert.ok(group);
  run.variants.find(v => v.mutation === group.members[0].edit.mutation).failed = 0;
  assert.equal(measure(run, fingerprint(run)).caught, 5);
  assert.throws(() => measure(run, fingerprint(run), { assertions: [9999] }));
});

test('Omitted changes, inflated examples, swapped oracles and test count drift cannot pass a frozen comparison', () => {
  const original = recorded()[4];
  const pin = fingerprint(original);
  for (const change of [
    r => r.variants.pop(),
    r => r.domain.push(r.domain[0]),
    r => { r.variants[0].count++; },
    r => { r.variants[0].mutation = r.variants[1].mutation; },
    r => { r.variants[0].outputs.pop(); },
    r => { r.expected[0] = 'wrong'; },
    r => { r.baseline.failed++; },
  ]) {
    const run = structuredClone(original);
    change(run);
    assert.throws(() => measure(run, pin), /Evidence drift/);
    assert.throws(() => measure(run, fingerprint(run)));
  }
  original.variants[1].failed = 1;
  assert.throws(() => measure(original, pin), /Evidence drift/);
});

test('Open reports separate inconsistent deductions from changes in findings', () => {
  const reports = blind();
  assert.deepEqual(reports.map(r => r.spread), [5, 25, 10, 5, 1, 0]);
  assert.deepEqual(reports.map(r => r.arithmeticErrors), [0, 0, 0, 1, 0, 0]);
  assert.equal(reports.flatMap(r => r.scores).length, 18);
});

test('TypeScript spans use UTF-8 and exclude comments, overloads and other functions', t => {
  const compiler = process.env.BROOKS_TEST_TYPESCRIPT;
  if (!compiler) return t.skip('Set BROOKS_TEST_TYPESCRIPT to a trusted absolute compiler path');
  const source = 'function f(x:number):number; function f(x:number){ /* é > */ return Math.min(x + 1, 2) } function g(){return 1-2}';
  const plan = generate('sample.ts', source, 'f', compiler);
  assert.deepEqual(plan.edits.map(e => e.op), ['Math.min', '+']);
  assert.equal(plan.edits[1].start, Buffer.from(source).indexOf('+'));
  assert.throws(() => generate('sample.ts', 'function f(){', 'f', compiler));
});
