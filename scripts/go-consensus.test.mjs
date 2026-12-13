import { commonMargin, transfer } from './go-transfer.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { settleGo } from './go-consensus.mjs';
import { generate, suiteResult } from './probe-go.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url)));

test('Pinned Go operators regenerate every reviewed replacement and reject ambiguous sites', () => {
  const rows = read('measurements');
  for (const [file, start, end] of [['ftoa.go', 0, 2], ['indent.go', 2, 9]]) {
    const group = rows.slice(start, end);
    const source = [...new Set(group.map(r => r.patch[0]))].join('\n');
    assert.deepEqual(generate(source, file), group.map(r => [r.id, ...r.patch, ...r.args, r.baseline]));
    assert.throws(() => generate('', file));
    assert.throws(() => generate(source + '\n' + source, file));
  }
  assert.equal(rows[6].mutationHash, rows[7].mutationHash);
  assert.deepEqual(rows.slice(6, 8).map(r => r.outcome), ['escape', 'current']);
});

test('Go coverage requires the expected test, assertion and completed suite', () => {
  const failure = { name: 'TestA', location: 'example_test.go:14', message: 'mismatch ' };
  const log = events => events.map(e => JSON.stringify(e)).join('\n');
  const events = [{ Action: 'output', Test: 'TestA', Output: '  example_test.go:14: mismatch value' },
    { Action: 'fail', Test: 'TestA' }, { Action: 'fail' }];
  const result = { status: 1, stdout: log(events), stderr: '' };
  suiteResult(result, ['TestA'], failure);
  for (const change of [{ status: 0 }, { signal: 'SIGTERM' }, { stderr: 'build failed' },
    { stdout: log(events.slice(1)) }, { stdout: log(events.slice(0, 2)) },
    ...['panic:', 'example_test.go:15', 'skip', 'TestB'].map((v, i) => ({
      stdout: result.stdout.replace(['value', 'example_test.go:14', 'fail', 'TestA'][i], v),
    }))]) {
    assert.throws(() => suiteResult({ ...result, ...change }, ['TestA'], failure));
  }
});

test('Execution excludes the false inline claim without losing the cross-line escape or counting it twice', () => {
  const archive = read('checks');
  const result = settleGo(archive);
  assert.deepEqual(result.conflicts, [{ id: 'reset-sel-bol-inline', round: 3, vote: 'warning', outcome: 'current' }]);
  assert.equal(result.decisions[7].ruling.disposition, 'current');
  assert.deepEqual(result.scores.map(r => r.score), [95, 90]);
  archive.runs[0].rows[5].status = 'suggestion';
  assert.deepEqual(settleGo(archive).scores.map(r => r.score), [95, null]);
  archive.runs[1].rows.pop();
  assert.throws(() => settleGo(archive));
});

test('Transfer compares the same change on two inputs and withholds the unrelated width dispute', () => {
  const measurements = read('transfer-measurements');
  for (const project of transfer) {
    const rows = measurements.filter(row => row.source === project.commit);
    assert.deepEqual(rows.map(row => [row.id, ...row.patch, ...row.args, row.baseline]), project.probes);
    assert.deepEqual(rows.map(row => row.outcome), ['escape', 'current', 'covered']);
    assert.equal(rows[0].mutationHash, rows[1].mutationHash);
    assert.equal(rows[2].assertion, project.failure.name + ' at ' + project.failure.location);
  }
  const data = read('transfer-checks');
  const result = settleGo(data, true);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.scores.map(s => s.score), [95, 95, null]);
  assert.deepEqual(result.scores[2].held, [['supplementary']]);
  assert.ok(result.decisions.every(d => !d.ruling));
  assert.throws(() => settleGo(data));
  assert.throws(() => settleGo(read('checks'), true));
});

test('Synthetic disagreements exercise both margin adapters without changing the observed votes', () => {
  const data = read('transfer-checks');
  for (const index of [0, 3]) data.runs[0].rows[index].status = 'suggestion';
  const result = settleGo(data, true);
  assert.deepEqual(result.decisions.filter(d => d.ruling).map(d => d.id), ['shrink', 'spaces']);
  assert.deepEqual(result.scores.map(s => s.score), [95, 95, null]);
  data.runs[0].rows[0].status = 'critical';
  data.runs[0].rows[3].status = 'unresolved';
  assert.deepEqual(settleGo(data, true).scores.map(s => s.score), [null, null, null]);
});

test('An unrelated escape, incompatible API or incomplete margin evidence cannot settle a vote', () => {
  const rows = read('transfer-measurements');
  const votes = ['warning', 'suggestion', 'suggestion'];
  assert.deepEqual(rows.filter(row => commonMargin(row, votes)).map(row => row.id), ['shrink', 'spaces']);
  for (const change of [{ source: rows[3].source }, { baseline: 'wrong' }, { changed: 'wrong' },
    { args: ['Dedent("  a")'] }, { args: ['Dedent("  a\\n\\tb")'] }, { outcome: 'current' }]) {
    assert.equal(commonMargin({ ...rows[0], ...change }, votes), null);
  }
  assert.equal(commonMargin({ ...rows[3], args: ['Doc("    a\\n  b")'] }, votes), null);
});
