import test from 'node:test';
import assert from 'node:assert/strict';
import { mutations, domain } from './text-probes.mjs';
import { check, decode, panel } from './text-panel.mjs';
import { located, projects, request } from './text-design.mjs';

test('extract occurrence-specific edits from unfamiliar names without a line inventory', () => {
  const source = String.raw`// foo.match(/^x/g)
const clean = payload.replace(/^[ \t]*abc[ \t]*$/gm, '');
const network = name.startsWith('xyz');`;
  const rows = mutations(source);
  assert.ok(rows.every(r => r.line > 1));
  assert.equal(rows.filter(r => r.replacement.includes('\\s')).length, 2);
  assert.ok(rows.some(r => r.replacement.includes("name.startsWith('xy')")));
  assert.ok(rows.some(r => r.replacement.includes('/m,')));
  assert.ok(rows.some(r => r.replacement.includes('/g,')));
  assert.equal(new Set(rows.map(r => r.change)).size, rows.length);
  for (const p of projects) {
    assert.ok(located(p).startsWith(request(p)));
    assert.doesNotMatch(request(p), /automatically located/);
    assert.ok(domain(p.entry).every(args => decode(p.entry, '`' +
      JSON.stringify([1, args, '', 'a', 'b', 'c']) + '`')));
  }
});

test('a string delta needs the exact line, replacement and observations', () => {
  const row = { line: 2, promise: 'return input;', replacement: "return '';",
    failures: 0, delta: { 0: '' }, group: 'return', change: 'omit' };
  const m = { budget: 1, inputs: [['a']], baseline: ['a'], rows: [row] };
  const valid = [2, ['a'], 'a', '', 'input', "''"];
  assert.equal(check(m, valid).status, 'verified');
  assert.equal(check(m, [2, ['a'], 'input', "''", 'a', '']).status, 'verified');
  assert.equal(check(m, [3, ...valid.slice(1)]).status, 'unsupported');
  assert.equal(check(m, [2, ['a'], 'b', '', 'input', "''"]).status, 'unsupported');
  assert.equal(check(m, [2, ['a'], 'a', '', 'input', 'other']).status, 'unsupported');
  assert.equal(check({ ...m, budget: 0 }, valid).status, 'outside grid');
  row.failures = 1;
  assert.equal(check(m, valid).status, 'blocked');
  for (const args of [['a', null], ['a', {}], [], [1], ['x'.repeat(257)]]) {
    assert.equal(decode('normalize', '`' + JSON.stringify([2, args, 'a', '', 'x', 'y']) + '`'), null);
  }
});

test('source search preserves negative controls, ambiguous edits and raw score collisions', () => {
  const { results, matrices } = panel();
  assert.deepEqual(matrices.map(m => [m.size, m.rows.length, m.rows.filter(r => r.failures).length]),
    [[326, 6, 1], [1388, 24, 20], [978, 19, 11]]);
  assert.deepEqual(results.map(r => [r.raw, r.signatures.any.length, r.signatures.stable.length,
    r.cover.assertions.length, r.strengthened.unresolved.length]), [
    [[75, 70, 75], 4, 2, 2, 0], [[85, 85, 80], 1, 0, 1, 0], [[70, 70, 65], 1, 1, 3, 2],
  ]);
  assert.deepEqual(results[0].signatures.collisions.map(c => c.pair), [[1, 3]]);
  assert.equal(results[0].normalizedCollisions.length, 1);
  assert.equal(results[2].scores.sameEvidence, true);
  for (const r of results) {
    assert.equal(r.accepted, false);
    assert.deepEqual(r.strengthened.gaps, []);
  }
});

test('post-hoc edits are disjoint and cannot inflate primary recall', () => {
  const first = panel();
  const extra = panel({ followup: true });
  assert.deepEqual(extra.results.map(r => r.signatures.any.length), [2, 3, 5]);
  for (const [i, m] of extra.matrices.entries()) {
    const prior = new Set(first.matrices[i].rows.map(r => r.change));
    assert.ok(m.rows.every(r => !prior.has(r.change)));
  }
});

test('location hints preserve the inventory and cannot substitute for independent discovery', () => {
  const first = panel();
  const second = panel({ positions: true });
  const counts = second.results.map((r, i) => {
    const identity = m => m.rows.map(({ delta, ...edit }) => edit);
    assert.deepEqual(identity(first.matrices[i]), identity(second.matrices[i]));
    assert.deepEqual(r.base, first.results[i].base);
    assert.equal(r.accepted, false);
    const before = first.results[i].signatures;
    const paired = r.signatures.signatures.map((run, j) => new Set([...run.edits, ...before.signatures[j].edits]));
    return [r.raw, r.signatures.any.length, r.signatures.stable.length,
      new Set([...before.any, ...r.signatures.any]).size, [...paired[0]].filter(c => paired.every(s => s.has(c))).length];
  });
  assert.deepEqual(counts, [
    [[70, 70, 75], 3, 3, 4, 3], [[85, 75, 80], 2, 0, 2, 1], [[74, 65, 79], 1, 1, 1, 1],
  ]);
  assert.equal(second.results[1].normalizedCollisions.length, 1);
});
