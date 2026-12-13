import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkReport, checkWitness, predictions, replayWitnesses } from './check-witnesses.mjs';
import { replayUpstream } from './test-upstream-blind.mjs';
import { distanceTests, fidelity } from './go-fidelity.mjs';
import { witnesses } from './go-witnesses.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url)));

test('Blind targets and control alarms are separate from output fidelity', () => {
  const reports = read('fidelity-reports');
  const result = replayUpstream(reports, undefined, 'fidelity');
  assert.deepEqual(result.rows.flatMap(r => r.target), Array(6).fill('warning'));
  assert.deepEqual(result.rows.flatMap(r => r.control), Array(6).fill(null));
  assert.throws(() => replayUpstream(reports, undefined, 'transfer'));
  assert.equal(result.sameDiagnoses, 0);
  const { counts, results, historical } = replayWitnesses();
  assert.deepEqual(counts, { verified: 12, mismatch: 3, unresolved: 1 });
  assert.deepEqual(results.filter(r => r.status === 'mismatch').map(r => r.observed.after),
    ['PostgreSql', 'PostgreSql', 'postgreSql']);
  assert.deepEqual(historical.map(r => [r.status, r.observed.after]), [['mismatch', ''], ['mismatch', 'a\n']]);
});

test('Execution archives retain the reviewed patch, setup, call and baseline', () => {
  for (const [projects, archive] of [[fidelity, 'fidelity-measurements'], [witnesses, 'witnesses']]) {
    const inputs = projects.flatMap(project => project.probes.map(([id, from, to, call, baseline, setup]) =>
      [project.commit, id, from, to, call, baseline, setup]));
    assert.deepEqual(read(archive).map(r => [r.source, r.id, ...r.patch, ...r.args, r.baseline, r.setup]), inputs);
  }
  assert.deepEqual(read('fidelity-measurements').map(r => r.outcome), ['escape', 'covered', 'escape', 'covered']);
  assert.equal(distanceTests('package levenshtein_test\nagnivade.ComputeDistance(a,b)\n// Benchmarks\nother'),
    'package levenshtein\nComputeDistance(a,b)\n');
});

test('Case, whitespace and numeric types are exact and covered changes cannot verify a gap', () => {
  const [row, caught] = read('fidelity-measurements');
  const prediction = { call: row.args[0], before: row.baseline, after: row.changed };
  const check = (p, rows = [row]) => checkWitness(p, row.source, row.id, rows);
  for (const change of [{ before: row.baseline + ' ' }, { after: row.changed + '\n' }, { after: 'X2y' }]) {
    assert.equal(check({ ...prediction, ...change }).status, 'mismatch');
  }
  assert.equal(check({ ...prediction, before: '1', after: 2 }, [{ ...row, baseline: 1, changed: 2 }]).status, 'mismatch');
  assert.equal(checkWitness({ call: caught.args[0], before: caught.baseline, after: caught.changed },
    caught.source, caught.id, [caught]).status, 'covered');
  assert.throws(() => check(prediction, [row, row]));
  for (const change of [{ source: 'other' }, { changed: row.baseline }, { baselinePassed: false },
    { assertion: 'failure' }, { changed: undefined }]) {
    assert.throws(() => check(prediction, [{ ...row, ...change }]));
  }
  assert.throws(() => check({ ...prediction, call: 'other()' }));
});

test('Reject incomplete bindings, malformed predictions and missing evidence', () => {
  const run = read('fidelity-reports').runs[0];
  assert.throws(() => checkReport({ ...run, bindings: [] }, []));
  assert.throws(() => checkReport({ ...run, bindings: [], answer: run.answer.replace(/^Witness:.*$/m, '') }, []));
  for (const value of ['{}', 'not-json', '{"call":"f()","before":null,"after":1}']) {
    assert.throws(() => predictions('Witness: ' + value));
  }
});
