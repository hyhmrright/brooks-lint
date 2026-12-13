import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { combined, replaySeed, retest, rotations } from './entry-replay.mjs';
import { entryInstructions, generate } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { fingerprint, extract } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { rotate, evidenceGroups } from '../skills/brooks-test/scripts/rotate-obligations.mjs';

test('keyword drops retain adjacent arguments and ignore nested definitions and unpacking', () => {
  const source = 'def f(x):\n    def hidden(): return g(a=1)\n    return g("é", a=(1,2), b=x, **opts), h(z=x)';
  const edits = generate('a.py', source, 'f', undefined, 'effects').edits;
  assert.deepEqual(edits.map(e => e.op), ['a=(1,2),', 'b=x,', 'z=x']);
  for (const e of edits) {
    assert.equal(Buffer.from(source).subarray(e.start, e.start + Buffer.byteLength(e.op)).toString(), e.op);
    assert.equal(e.replacement, '');
  }
});

test('Go repeated arguments preserve direction and exclude variadic calls', t => {
  if (spawnSync('go', ['version']).error?.code === 'ENOENT') return t.skip('No Go toolchain');
  const source = 'package p\nfunc f(){ a(x,x); b(x,y...); c(x,y) }';
  assert.deepEqual(generate('a.go', source, 'f', undefined, 'effects').edits.map(e => [e.op, e.replacement]),
    [['x', 'y'], ['y', 'x']]);
});

test('TypeScript skip and delimiter changes leave comparisons and nested callbacks intact', t => {
  const compiler = process.env.BROOKS_TEST_TYPESCRIPT;
  if (!compiler) return t.skip('Set BROOKS_TEST_TYPESCRIPT to a trusted absolute compiler path');
  const source = 'function f(){ const g=()=>{x=y}; x===y; x=y; return a.join("?") + b.join("") }';
  assert.deepEqual(generate('a.ts', source, 'f', compiler, 'effects').edits.map(e => [e.kind, e.op]),
    [['skip', 'x=y;'], ['delimiter', '"?"']]);
});

test('all three manually selected changes now appear in native automatic replays', () => {
  const rows = rotations();
  assert.deepEqual(rows.map(r => [r.total, r.nativeCaught, r.fittedCaught, r.unresolved, r.rejected]),
    [[13, 11, 5, 2, 0], [11, 8, 5, 0, 0], [18, 17, 11, 2, 1]]);
  assert.deepEqual(rows.map(r => r.sensitivity), [[4, 7, 10], [4, 6, 7], [7, 11, 14]]);
  assert.deepEqual(rows.map(r => r.evidence.flatMap(e => e.candidates).length), [17, 11, 22]);
});

test('shared witnesses stay together while differing state changes retain separate evidence', () => {
  const [go, , ts] = combined();
  const groups = run => evidenceGroups(run, fingerprint(run)).flatMap(g => g.candidates);
  const changes = ts.plan.edits.filter(e => e.kind === 'skip').map(e => e.mutation);
  const skips = evidenceGroups(ts, fingerprint(ts)).find(g =>
    changes.every(m => g.candidates.some(c => c.mutations.includes(m)))).candidates;
  assert.deepEqual(skips.map(g => g.line), [166, 167]);
  const major = groups(go).find(g => g.line === 131 && g.mutations.length === 3);
  assert.equal(major.caught, false);
  go.variants.find(v => v.mutation === major.mutations[0]).failed = 1;
  assert.equal(groups(go).find(g => g.mutations.length === 3 && g.line === 131).caught, false);
});

test('seeded rotation is reproducible, exhaustive and insensitive to ordering', () => {
  for (const run of combined()) {
    const pin = fingerprint(run);
    const result = rotate(run, pin, replaySeed);
    const ids = extract(run, pin).obligations.map(g => g.id);
    const folds = result.folds.map(f => f.withheld);
    assert.deepEqual(folds.flat().sort(), ids.sort());
    assert.notDeepEqual(rotate(run, pin, '0'.repeat(64)).folds, result.folds);
    assert.throws(() => rotate(run, pin, 'bad seed'));
    run.plan.edits.reverse();
    run.variants.reverse();
    assert.throws(() => rotate(run, pin, replaySeed), /Evidence drift/);
    assert.deepEqual(rotate(run, fingerprint(run), replaySeed).folds, result.folds);
  }
});

test('entry inventories expose lines without leaking mutations or control outcomes', () => {
  const plan = generate('a.py', 'def f(x):\n    if secret(x): return 1\n    return 0', 'f', undefined, true);
  const instructions = entryInstructions(plan);
  assert.match(instructions, /calls: 2\./);
  assert.doesNotMatch(instructions, /secret|True|False|detected/);
  assert.throws(() => entryInstructions({ edits: [] }), /No mapped sites/);
});

test('entry replays report both improvements and regressions using recomputed scores', () => {
  const rows = retest();
  assert.deepEqual(rows.map(r => [r.priorSpread, r.spread, r.arithmeticErrors]),
    [[55, 20, 1], [14, 5, 1], [10, 15, 0]]);
  assert.deepEqual(rows.map(r => r.scores.map(s => s.computed)), [[85, 70, 65], [70, 74, 75], [70, 55, 70]]);
});
