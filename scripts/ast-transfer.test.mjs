import assert from 'node:assert/strict';
import test from 'node:test';
import { assertions, compile, evaluate, compare } from './ast-consensus.mjs';
import { duties } from './ast-duties.mjs';
import { panel } from './ast-transfer.mjs';

test('typed Python assertion inputs preserve floats without evaluating report text', () => {
  assert.deepEqual(assertions('`[36,[5.0],"ValueError"]` and `[38,[2,2e0],"ValueError"]`', 1),
    [[36, [{ float: 5 }], 'ValueError'], [38, [2, { float: 2 }], 'ValueError']]);
  for (const text of ['`[36,[{"float":5}],1]`', '`[36,[f()],1]`', '`[36,[1e999],1]`']) {
    assert.deepEqual(assertions(text, 1), [null]);
  }
  assert.deepEqual(assertions('`[23,[10,1],0]`', 2), [null]);
  assert.deepEqual(assertions('`[15,[1],"Less than a second"]`', 0), [[15, [1], 'Less than a second']]);
});

test('TS returned closures retain loops, updates and distinct same-line sites', {
  skip: !process.env.BROOKS_TEST_TYPESCRIPT && 'Set BROOKS_TEST_TYPESCRIPT to a trusted compiler',
}, () => {
  const content = 'export const f = () => { function unrelated(){return 8} return (x: number) => { while(x>1) x=x-1; if(x) return 1; return 0; }; };';
  const rows = duties({ path: 'sample.ts', content }, 'f', process.env.BROOKS_TEST_TYPESCRIPT);
  assert.deepEqual(rows.map(r => r.kind), ['While', 'update', 'If', 'Return', 'Return']);
  assert.equal(new Set(rows.map(r => r.id)).size, 5);
  assert.throws(() => duties({ path: 'sample.ts', content }, 'g', process.env.BROOKS_TEST_TYPESCRIPT));
});

const row = (id, line, delta, failures = 0) => ({ id, line, family: 'guard', delta, failures });
const matrix = { inputs: [[8, 2], [9, 3], [20, 2]], baseline: [3, 2, 2], budget: 2,
  rows: [row('a', 2, { 0: 0 }), row('b', 3, { 1: 0 }), row('c', 4, { 0: 2 }, 1)] };

test('untrusted examples never add coverage or merge different sites', () => {
  const plan = compile(matrix, 2);
  assert.equal(plan.verify([2, [8, 2], 3]).status, 'verified assertion');
  assert.equal(plan.verify([3, [8, 2], 3]).status, 'unmatched');
  assert.equal(plan.verify([2, [8, 2], 4]).status, 'wrong expected');
  assert.equal(plan.verify([4, [8, 2], 3]).status, 'caught only');
  const add = r => compile({ ...matrix, rows: [...matrix.rows, r] }, 2);
  assert.equal(add(row('d', 5, { 2: 0 })).unresolved.length, 1);
  assert.equal(add(row('d', 2, { 0: 0 })).verify([2, [8, 2], 3]).status, 'ambiguous');
  assert.equal(add(row('a', 2, { 0: 0, 2: 1 })).verify([2, [8, 2], 3]).status, 'ambiguous');
});

test('equal scores cannot hide replacement, loss or later rediscovery', () => {
  const plan = compile(matrix, 2);
  const a = { severity: 'warning', riskCode: 'T5', probes: [[2, [8, 2], 3]] };
  const b = { ...a, probes: [[3, [9, 3], 2]] };
  const evaluateThree = batches => evaluate(plan, batches, batches.map(batch => ({
    reported: 100 - 5 * batch.length, computed: 100 - 5 * batch.length,
  })));
  const mixed = evaluateThree([[a], [b], [a]]);
  assert.deepEqual(mixed.collisions, [[1, 2], [2, 3]]);
  assert.deepEqual(mixed.coverage, [2, 1, 0]);
  const result = compare(plan, mixed, evaluateThree([[a], [a], [a]]));
  assert.equal(result.lost.length, 1);
  assert.equal(result.retained.length, 2);
  assert.equal(result.accepted, false);
  const complete = evaluateThree([[a, b], [b, a], [a, b]]);
  assert.equal(compare(plan, mixed, complete).accepted, true);
});

test('frozen paired sessions keep unresolved evidence and stress splits out of acceptance', () => {
  const results = panel();
  assert.deepEqual(results.map(r => r.base.coverage), [[7, 3, 1], [3, 1, 1], [1, 1, 0]]);
  assert.deepEqual(results.map(r => r.assisted.coverage), [[7, 7, 6], [3, 3, 3], [2, 2, 2]]);
  assert.deepEqual(results.map(r => r.base.spread), [35, 25, 13]);
  assert.deepEqual(results.map(r => r.assisted.spread), [4, 29, 8]);
  assert.deepEqual(results.map(r => r.retained.length), [7, 3, 2]);
  assert.deepEqual(results.map(r => r.splits.length), [1, 0, 0]);
  assert.equal(results[0].splits[0].line, 23);
  assert.deepEqual(results[1].assisted.uniformCollisions, [[2, 3]]);
  assert.equal(results[1].assisted.uniformSpread, 5);
  const statuses = results.flatMap(r => r.followup.flat(2));
  assert.equal(statuses.length, 110);
  assert.equal(statuses.filter(s => s === 'verified assertion').length, 57);
  assert.equal(statuses.filter(s => s === 'follow-up only').length, 49);
  assert.equal(statuses.filter(s => s === 'reference conflict').length, 4);
  for (const r of results) {
    assert.equal(r.accepted, false);
    assert.deepEqual(r.lost, []);
    assert.deepEqual(r.stableLost, []);
    assert.equal(r.assisted.contradictions, 0);
    assert.equal(r.base.contradictions, 0);
    for (const arm of [r.base, r.assisted]) {
      assert.ok(arm.rounds.every(round => round.raw === round.reported));
      assert.equal(arm.same, false);
    }
  }
});
