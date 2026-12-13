import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digest } from './codex-eval.mjs';
import { claimText, locate, promptFor, reconcile } from './verify-upstream.mjs';

const contract = 'Return the full name';
const implementation = 'return user.fullName';
const check = 'assert.ok(name.length)';
const input = {
  claims: ['Shortened name passes', 'Empty name passes'],
  files: [
    { path: 'readme.md', content: contract },
    { path: 'index.js', content: implementation },
    { path: 'test.js', content: check },
  ],
};
function votes() {
  const rows = ['survives', 'caught'].map((status, id) => ({
    id, status, contract, implementation, test: check, reason: 'Only length is checked.',
  }));
  return [0, 1].map(i => ({
    rows: i ? structuredClone(rows).reverse() : rows,
    trace_sha256: digest(String(i)), prompt_sha256: digest(promptFor(input, i)),
  }));
}

test('Static verdicts require agreement by id and evidence in each source role', () => {
  assert.deepEqual(reconcile(input, votes()), ['survives', 'caught']);
  for (const drift of [{ test: implementation }, { implementation: contract }, { contract: check },
    { test: 'assert.ok' }, { reason: '' }, { status: 'caught' }, { status: 'unresolved' }]) {
    const runs = votes();
    Object.assign(runs[1].rows[1], drift);
    assert.deepEqual(reconcile(input, runs), ['unresolved', 'caught']);
  }
});

test('Duplicate ids, reused traces, changed claims and missing votes invalidate the panel', () => {
  for (const mutate of [
    runs => runs[0].rows[0].id = 1,
    runs => runs[0].trace_sha256 = runs[1].trace_sha256,
    runs => runs[1].rows.pop(),
    runs => runs[1].prompt_sha256 = runs[0].prompt_sha256,
  ]) {
    const runs = votes();
    mutate(runs);
    assert.throws(() => reconcile(input, runs));
  }
  assert.throws(() => reconcile({ ...input, claims: [...input.claims].reverse() }, votes()));
});

test('Archived evidence must match its source file, range and digest', () => {
  const runs = votes();
  const row = runs[0].rows[0];
  const span = locate(input.files, 'test', row.test);
  row.test = span;
  assert.equal(reconcile(input, runs)[0], 'survives');
  for (const drift of [{ path: 'index.js' }, { start: -1 }, { length: 999 }, { sha256: digest('other') }]) {
    row.test = { ...span, ...drift };
    assert.equal(reconcile(input, runs)[0], 'unresolved');
  }
});

test('A table reference carries its witness without the separate verdict column', () => {
  const answer = '| option | x → y | z → q, survives |\nOther findings';
  const finding = { symptom: 'Missing check', consequence: 'See table above' };
  assert.equal(claimText(answer, finding), 'Missing check\nSee table above\nx → y');
  assert.equal(claimText(answer, { ...finding, consequence: 'Other' }), 'Missing check\nOther');
});
