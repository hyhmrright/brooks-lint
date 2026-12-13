import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lineContract, settleIndent } from './indent-consensus.mjs';
import { probes, suiteResult } from './probe-indent.mjs';

const read = file => JSON.parse(readFileSync(new URL('../evals/codex/indent-' + file + '.json', import.meta.url)));

test('The reviewed catalog matches the executed witnesses including whitespace-only values', () => {
  const rows = read('measurements');
  assert.deepEqual(rows.map(r => [r.id, r.patch, r.args, r.baseline, r.changed]), probes);
  assert.deepEqual(rows.map(r => r.outcome), [...Array(6).fill('escape'), 'covered']);
  assert.match(rows.at(-1).assertion, /CRLF.*test.js:110/);
});

test('An exit code, crash, skipped test or changed suite cannot establish coverage', () => {
  const ids = Array.from({ length: 15 }, (_, i) => 'case ' + i);
  const stdout = ids.map((name, i) => 'ok ' + (i + 1) + ' - ' + name).join('\n')
    + '\n# tests 15\n# pass 15\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
  const baseline = { status: 0, stdout, stderr: '' };
  assert.equal(suiteResult(baseline, ids).outcome, 'pass');
  const failure = stdout.replace(/^ok/, 'not ok').replace('pass 15', 'pass 14').replace('fail 0', 'fail 1');
  for (const change of [{ status: 1 }, { signal: 'SIGTERM' }, { stderr: 'failed' },
    { stdout: stdout.replace('case 1', 'changed') }, { stdout: stdout.replace('skipped 0', 'skipped 1') },
    { status: 1, stdout: failure + "code: 'TypeError'\n(test.js:110:2)" }]) {
    assert.throws(() => suiteResult({ ...baseline, ...change }, ids));
  }
});

test('Reorder by identity and withhold disputed grades even with a majority', () => {
  const blind = settleIndent(read('checks'));
  assert.deepEqual(blind.rawScores, [83, 70, 70]);
  assert.deepEqual(blind.held, ['true-whitespace', 'replacement-prefix', 'default-tab']);
  assert.equal(blind.score, null);
  const data = read('measured-checks');
  const result = settleIndent(data);
  assert.deepEqual(result.rawScores, [74, 70, 70]);
  assert.deepEqual(result.held, ['true-whitespace']);
  assert.equal(result.score, null);
  data.runs[0].rows[2].status = 'warning';
  assert.equal(settleIndent(data).score, 70);
  for (const [i, id] of [7, 1, 6].entries()) data.runs[i].rows.find(r => r.id === id).status = 'warning';
  assert.deepEqual(settleIndent(data).held, ['crlf']);
});

test('Missing, duplicate and mixed evidence fails closed', () => {
  for (const mutate of [
    a => { a.measured = true; },
    a => { a.runs[0].trace = a.runs[1].trace; },
    a => { a.runs[1].rows.pop(); },
    a => { a.runs[2].rows[0].id = 2; },
    a => { a.runs[2].rows[0].evidence = ''; },
  ]) {
    const data = read('checks');
    mutate(data);
    assert.throws(() => settleIndent(data));
  }
});

test('Only a measured, in-scope contract dispute can be adjudicated', () => {
  const archive = read('measured-checks');
  const result = settleIndent(archive, true);
  assert.deepEqual(result.rawScores, [74, 70, 70]);
  assert.equal(result.decisions[2].ruling.grade, 'warning');
  assert.equal(result.score, 70);
  assert.throws(() => settleIndent(read('checks'), true));
  archive.runs[0].rows[2].status = 'critical';
  assert.equal(settleIndent(archive, true).score, null);
  const witness = read('measurements')[2];
  const votes = ['suggestion', 'suggestion', 'warning'];
  assert.equal(lineContract(witness, votes), 'warning');
  assert.equal(lineContract({ ...witness, args: ['  \nZ', 1, { includeEmptyLines: true }],
    baseline: '   \n Z', changed: '  \n Z' }, votes), 'warning');
  for (const change of [{ source: 'other' }, { outcome: 'covered' }, { changed: 'other' },
    { args: ['a\n \nb', 1, { includeEmptyLines: true, indent: '>' }] }]) {
    assert.equal(lineContract({ ...witness, ...change }, votes), null);
  }
});
