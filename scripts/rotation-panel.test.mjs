import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { fullDrift } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { rotateOutcomes } from '../skills/brooks-test/scripts/rotate-outcomes.mjs';
import { replay, rotation, samples } from './rotation-panel.mjs';

test('only a direct matching codec path shares its decision anchor', () => {
  const script = fileURLToPath(new URL('../skills/brooks-test/scripts/python-outcomes.py', import.meta.url));
  function plan(codec) {
    const input = `def display(name):
    return name.encode("utf8", "surrogateescape").decode("${codec}", "replace")
`;
    return JSON.parse(execFileSync('python3', ['-I', script, 'display', '--rotate'], { input })).rows;
  }
  const [a, b] = plan('utf8');
  assert.deepEqual(a.decision, b.decision);
  assert.notEqual(a.start, b.start);
  const [x, y] = plan('ascii');
  assert.notDeepEqual(x.decision, y.decision);
});

test('rotate complete distinguishing sets, keep different observable failures', () => {
  const result = rotation();
  assert.deepEqual(result, rotation());
  assert.deepEqual(result.map(r => [r.signatures, r.fittedCaught, r.selectedCaught, r.fresh.length, r.legacyFitCaught]),
    [[12, 5, 10, 4, 2], [5, 1, 3, 1, 1], [6, 3, 5, 2, 2]]);
  assert.deepEqual(result[1].groups[2].modes, [[6], [7, 10], [8], [9], [11]]);
  assert.deepEqual(result.map(r => r.groups.filter(g => g.protected).length), [2, 1, 1]);
  for (const [i, { folds }] of result.entries()) {
    const { evidence } = samples()[i];
    assert.deepEqual(folds.flatMap(f => f.withheld.flat()).sort((a, b) => a - b), evidence.results.map((_, j) => j));
    assert.notDeepEqual(folds, rotation('1'.repeat(64))[i].folds);
    const seen = new Set();
    for (const { withheld } of folds) {
      for (const members of withheld) {
        const signature = i => evidence.results[i].outputs.map((v, j) => v !== evidence.baseline[j]).join();
        const key = signature(members[0]);
        assert.ok(!seen.has(key) && members.every(m => signature(m) === key));
        seen.add(key);
      }
    }
  }
});

test('withhold on unresolved outputs and reject tampering or missing variants', () => {
  const b = samples()[0], seed = '0'.repeat(64), pin = fingerprint(b);
  assert.throws(() => rotateOutcomes(b, pin, ''));
  b.evidence.results[0].outputs = b.evidence.baseline;
  assert.throws(() => rotateOutcomes(b, pin, seed), /drift/);
  assert.equal(rotateOutcomes(b, fingerprint(b), seed).protection, null);
  b.evidence.results.pop();
  assert.throws(() => rotateOutcomes(b, fingerprint(b), seed));
});

test('same score and symptom can hide a changed remedy, duplicates and unknowns remain visible', () => {
  const f = { riskCode: 'T5', severity: 'warning', symptom: '[O1] {policy} wrong replacement', remedy: 'assert output' };
  const report = (...findings) => ({ score: 90, findings });
  const a = report(f, f), b = report(f, { ...f, remedy: 'assert exception' });
  const c = report(f, { ...f, symptom: '[O1] {other} ambiguous' });
  const { candidates, pending, pairs } = fullDrift([a, b, c], 1);
  assert.equal(candidates[0].refs.length, 5);
  assert.deepEqual(pending, [[3, 2]]);
  assert.ok(!pairs[0].textChange && pairs[0].detailChange && pairs[0].review);
  assert.ok(pairs[1].incomplete && pairs[1].mechanismChange);
  assert.equal(fullDrift([b, report(...b.findings.toReversed())], 1).pairs[0].review, false);
});

test('literal witnesses can recur across mechanism changes but distinct inputs stay separate', () => {
  const claim = (tag, input) => ({ score: 95, findings: [{ severity: 'warning', riskCode: 'T5',
    symptom: '[O1] {' + tag + '} change `if enabled:` for `run(' + input + ')`' }] });
  const d = fullDrift([claim('omit', 1), claim('interaction', 1), claim('interaction', 2)], 1);
  assert.deepEqual(d.repeated, [[[1, 1], [2, 1]]]);
  assert.ok(d.pairs[0].mechanismChange && d.pairs[0].review && d.pairs[2].review);
});

test('replay all scopes, preserve both tied disagreements and expose arithmetic errors', () => {
  const reviews = replay();
  assert.deepEqual(reviews.map(r => r.scores.map(s => s.computed)),
    [[70, 65, 75], [60, 70, 60], [65, 35, 85], [75, 75, 85]]);
  assert.deepEqual(reviews.map(r => r.arithmeticErrors), [0, 1, 0, 0]);
  const ties = reviews.flatMap(r => r.pairs.filter(p => p.tied));
  assert.equal(ties.length, 2);
  assert.ok(ties.every(p => p.review && p.mappedChange && p.detailChange));
  const changes = reviews[2].pairs[2].changes;
  assert.equal(changes.filter(c => c.kind === 'absent').length, 4);
  assert.deepEqual(changes.find(c => c.kind === 'multiplicity'),
    { row: ['T5', 7], before: 3, after: 1, kind: 'multiplicity' });
});

test('do not merge independent strcase effects with identical line and mechanism tags', () => {
  const { splits } = replay()[2];
  assert.deepEqual(splits.map(s => s.partitions), [[[4], [5], [6], [7]], [[2], [3]], [[11], [12]]]);
});
