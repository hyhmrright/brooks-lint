import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sourceCoverage, sourceDecisions, sourcePlan } from '../skills/brooks-test/scripts/source-obligations.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { compare, evidence, replay } from './source-panel.mjs';

test('group boundary changes with their enclosing guard using byte offsets', () => {
  const plan = sourcePlan('f.py', 'def f(é):\n    return 1 if é < 0 else (2 if é > 1 else 0)', 'f', undefined, true);
  const groups = Object.values(sourceDecisions(plan));
  assert.deepEqual(groups, [[0, 1, 2], [3, 4, 5]]);
  assert.equal(new Set(plan.edits.map(e => e.line)).size, 1);
  assert.throws(() => sourceDecisions({ ...plan, edits: [plan.edits[2]] }));
  assert.throws(() => sourcePlan('f.py', 'def f(x): return x', 'f'), /No supported/);
});

test('distinct extrema on one line stay separate, each guard remains one decision', () => {
  assert.deepEqual(evidence().map(r => Object.values(sourceDecisions(r.plan)).map(g => g.length)),
    [[3,3], [3,2], [3,1,1]]);
});

test('pin prevents removing an escape or inflating detections', () => {
  const run = evidence()[1], pin = fingerprint(run);
  const index = run.variants.findIndex(v => !v.failed);
  assert.equal(sourceCoverage(run, pin).rate, 50);
  run.variants[index].failed++;
  assert.throws(() => sourceCoverage(run, pin), /drift/);
  run.variants.splice(index, 1);
  run.plan.edits.splice(index, 1);
  assert.throws(() => sourceCoverage(run, pin), /drift/);
});

test('panel distinguishes strengthening from repetition and exposes public tuning', () => {
  const rows = compare();
  assert.deepEqual(rows.map(r => r.expanded.rate), [null, 50, 200/3]);
  assert.deepEqual(rows.map(r => r.exhaustive.rate), [null, 100, 100]);
  assert.deepEqual(rows.map(r => r.first.rate), [null, null, 200/3]);
  assert.equal(rows[0].expanded.unknown, 2);
  for (const r of rows) {
    assert.equal(r.initial.rate, 100);
    assert.equal(r.publicScore.rate, 100);
    assert.deepEqual(r.expanded, r.repeated);
    assert.deepEqual(r.expanded, r.challengeScore);
  }
});

test('nine blind reports replay with independent score arithmetic', () => {
  const rows = replay();
  assert.deepEqual(rows.map(r => r.spread), [5, 15, 5]);
  assert.ok(rows.every(r => !r.arithmeticErrors));
});
