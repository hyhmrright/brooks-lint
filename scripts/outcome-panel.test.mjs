import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { challenge } from '../skills/brooks-test/scripts/outcome-challenge.mjs';
import { drift } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { bundles, controls, replay, zeroWitness } from './outcome-panel.mjs';

test('separate same-line transformations and skip nested functions and loop updates', () => {
  const script = fileURLToPath(new URL('../skills/brooks-test/scripts/python-outcomes.py', import.meta.url));
  const input = `def f(é):
    def g():
        return é.lower()
    while '--' in é:
        é = é.replace('--', '-')
    return é.lower().replace('_', '-') if é else ''
`;
  const { rows } = JSON.parse(execFileSync('python3', ['-I', script, 'f'], { input }));
  const bytes = Buffer.from(input);
  assert.deepEqual(rows.map(r => bytes.subarray(r.start, r.end).toString()),
    ['é.lower()', "é.lower().replace('_', '-')", 'é']);
  assert.equal(rows[1].edits.hidden.replacement, "(é.lower()).replace('_', '-', 1)");
});

test('public fitting misses held-out outcomes while repetitions add no protection', () => {
  const results = controls();
  assert.deepEqual(results.map(r => r.fitted.publicCaught), [4, 4, 2]);
  assert.deepEqual(results.map(r => r.fitted.rate), [25, 100, 50]);
  assert.deepEqual(results.map(r => r.selected.rate), [75, 25, 50]);
  assert.deepEqual(results.map(r => r.fitted.novel), [4, 1, 2]);
  for (const r of results) {
    assert.deepEqual(r.selected, r.repeated);
    assert.equal(r.exhaustive.rate, 100);
  }
});

test('fail closed on tampering, missing evidence, unresolved edits or no novel challenge', () => {
  const a = bundles()[0], pin = fingerprint(a);
  a.domain.selected++;
  assert.throws(() => challenge(a, pin), /drift/);
  a.evidence.results.pop();
  assert.throws(() => challenge(a, fingerprint(a)));
  const b = bundles()[1];
  b.evidence.results[1].outputs = b.evidence.results[0].outputs;
  assert.equal(challenge(b, fingerprint(b)).exhaustive.rate, null);
  const c = bundles()[2];
  c.evidence.results[1].outputs = c.evidence.baseline;
  assert.equal(challenge(c, fingerprint(c)).exhaustive.rate, null);
});

test('flag equal totals with different IDs, evidence or unmapped findings, ignoring order', () => {
  const finding = symptom => ({ symptom, title: 'Title', riskCode: 'T5', severity: 'warning' });
  const report = (...values) => ({ score: 90, findings: values.map(finding) });
  const base = report('[O1] a', '[O2] b');
  const pair = other => drift([base, other], 2).pairs[0];
  assert.equal(pair(report('[O2] b', '[O1] a')).review, false);
  assert.equal(pair(report('[O1] a', '[O1] b')).mappedChange, true);
  assert.equal(pair(report('[O1] c', '[O2] b')).review, true);
  assert.equal(pair(report('[OTHER] a', '[O3] b')).incomplete, true);
});

test('all nine blind reports replay and Django ties keep their disagreements', () => {
  const rows = replay();
  assert.deepEqual(rows.map(r => r.spread), [15, 10, 0]);
  assert.ok(rows.every(r => !r.arithmeticErrors));
  assert.deepEqual(rows[2].pairs.map(p => p.mappedChange), [true, true, false]);
  assert.deepEqual(rows[2].zeroWitnesses, [true, true, true]);
});

test('a correct ID and operator alone cannot establish a literal zero witness', () => {
  const report = { findings: [{ riskCode: 'T5', symptom: '[O1] `<` to `<=` at `datetime.timedelta(0)`' }] };
  assert.equal(zeroWitness(report, bundles()[2]), false);
});
