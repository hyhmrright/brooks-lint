import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cycleThrough, debtEstimate, checkRun } from '../skills/_shared/checks.mjs';

test('cycle must close through the selected directed edge', () => {
  const graph = [['a','b'], ['b','c'], ['c','b'], ['c','d'], ['d','a']];
  assert.deepEqual(cycleThrough(graph, 'a', 'b'), ['a','b','c','d','a']);
  assert.equal(cycleThrough(graph.slice(0, -1), 'a', 'b'), null);
  assert.deepEqual(cycleThrough([...graph, ['b','a']], 'a', 'b'), ['a','b','a']);
  assert.deepEqual(cycleThrough([['a','a']], 'a', 'a'), ['a','a']);
  assert.throws(() => cycleThrough(graph, 'a', 'd'), /absent/);
  assert.throws(() => cycleThrough(['ab'], 'a', 'b'), /pair/);
});

test('priority and measured break-even remain independent', () => {
  const costs = { setup: 10, saved: 4, upkeep: 1 };
  assert.deepEqual(debtEstimate(costs), { priority: null, breakEven: 4 });
  assert.deepEqual(debtEstimate({ ...costs, pain: [1,3], spread: 2, upkeep: 4 }),
    { priority: [2,6], breakEven: null });
  assert.deepEqual(debtEstimate({ pain: 3, spread: 3, setup: 1, saved: 2 }),
    { priority: [9,9], breakEven: null });
  assert.throws(() => debtEstimate({ pain: [3,1] }), /factor/);
  assert.throws(() => debtEstimate({ saved: -1 }), /cost/);
});

test('trusted checker output must match exit, bytes, contract and certificate presence', () => {
  const bytes = Buffer.from('example\r\n'), contract = { n: 1 };
  const run = { status: 'verified', contract, lean_certificate: 'fixture only',
    source_sha256: createHash('sha256').update(bytes).digest('hex') };
  assert.equal(checkRun(run, 0, bytes, contract), 'consistent');
  assert.throws(() => checkRun(run, null, bytes, contract), /exit/);
  assert.throws(() => checkRun({ ...run, status: 'unverified', reason: ' ' }, 2), /exit/);
  assert.throws(() => checkRun({ ...run, contract: { n: '1' } }, 0, bytes, contract), /contract/);
  assert.equal(checkRun({ ...run, status: 'counterexample' }, 1, bytes, contract), 'consistent');
  assert.equal(checkRun({ status: 'unverified', reason: 'unsupported' }, 2), 'incomplete');
  assert.throws(() => checkRun(run, 1, bytes, contract), /exit/);
  assert.throws(() => checkRun(run, 0, Buffer.from('example\n'), contract), /source/);
  assert.throws(() => checkRun(run, 0, bytes, { n: 2 }), /contract/);
  assert.throws(() => checkRun({ ...run, lean_certificate: ' ' }, 0, bytes, contract), /certificate/);
});

test('exclusive registrations cannot be stitched into a runtime cycle', () => {
  const production = [['router','live'],['live','store']];
  const development = [['router','fake'],['live','router']];
  assert.equal(cycleThrough(production,'router','live'), null);
  assert.equal(cycleThrough(development,'live','router'), null);
  // This apparent cycle disappears in both reachable builds.
  assert.deepEqual(cycleThrough([...production,...development],'router','live'),
    ['router','live','router']);
});

test('one supported factor step can reverse the leading repayment order', () => {
  const rank = pain => debtEstimate({pain,spread:3}).priority;
  const alternative = debtEstimate({pain:2,spread:2}).priority[0];
  assert.deepEqual(rank([1,2]),[3,6]);
  assert.ok(rank(2)[0] > alternative && rank(1)[0] < alternative);
  assert.ok(rank([2,3])[0] > alternative);
  assert.equal(rank(undefined),null);
});

test('debt categories cover exactly the attainable products', async () => {
  const products = new Set();
  for (const pain of [1,2,3]) for (const spread of [1,2,3])
    products.add(debtEstimate({pain,spread}).priority[0]);
  assert.deepEqual([...products].sort(), [1,2,3,4,6,9]);
  const {readFileSync} = await import('node:fs');
  const guide = readFileSync(new URL('../skills/brooks-debt/debt-guide.md',import.meta.url),'utf8');
  assert.deepEqual([...guide.matchAll(/^\| ([^|]+) \| \w+ debt \|/gm)].map(m=>m[1]),
    ['9','4 or 6','1–3']);
});

test('Verify binds both exits and emits only replayed certificates', t => {
  const dir = mkdtempSync(join(tmpdir(), 'verify-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'gate.py'), spec = join(dir, 'contract.json');
  writeFileSync(spec, JSON.stringify({ function: 'gate', parameter: 'n', reference: 'policy', predicate: 'n >= 3' }));
  function run(expr, checker = 'lean_review') {
    writeFileSync(source, 'def gate(n):\n    return ' + expr + '\n');
    const child = spawnSync(process.execPath, ['skills/brooks-verify/scripts/run.mjs', checker, source, spec],
      { encoding: 'utf8' });
    const result = JSON.parse(child.stdout);
    assert.equal(child.status, result.checkerExit ?? 2);
    return result;
  }
  assert.equal(run('True', '../lean_review').status, 'unverified');
  if (spawnSync('python3', ['--version']).status !== 0) return t.skip('requires python3');
  assert.equal(run('unknown(n)').consistency, 'incomplete');
  if (spawnSync('lean', ['--version']).status !== 0) return t.skip('requires Lean');
  for (const [exit, expr] of ['n > 2', 'n > 3'].entries()) {
    const r = run(expr);
    assert.equal(r.consistency, 'consistent', r.reason);
    t.after(() => rmSync(dirname(r.certificate), { recursive: true, force: true }));
    assert.equal(r.checkerExit, exit);
    assert.equal(r.replayExit, 0);
    assert.match(readFileSync(r.certificate, 'utf8'), /def impl/);
    assert.ok(!r.lean_certificate);
  }
});
