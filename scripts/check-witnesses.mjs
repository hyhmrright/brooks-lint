/** Treat a prediction as data only. Never pass report text to a compiler. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { parseReport } from './report-parse.mjs';
import { replayUpstream } from './test-upstream-blind.mjs';

export function predictions(answer) {
  return answer.split(/\r?\n/).filter(line => /^\s*Witness:/i.test(line)).map(line => {
    const row = JSON.parse(line.replace(/^\s*Witness:\s*/i, ''));
    assert.deepEqual(Object.keys(row).sort(), ['after', 'before', 'call']);
    assert.ok(typeof row.call === 'string' && row.call.trim());
    for (const value of [row.before, row.after]) {
      assert.ok(typeof value === 'string' || Number.isSafeInteger(value));
    }
    return row;
  });
}

export function checkWitness(prediction, source, id, measurements) {
  if (id === null) return { status: 'unresolved' };
  const matches = measurements.filter(m => m.source === source && m.id === id
    && m.args.length === 1 && m.args[0] === prediction.call);
  assert.equal(matches.length, 1, 'Missing or ambiguous witness binding');
  const [row] = matches;
  assert.equal(row.baselinePassed, true);
  assert.match(row.testHash, /^[a-f0-9]{64}$/);
  assert.match(row.mutationHash, /^[a-f0-9]{64}$/);
  assert.ok(['current', 'escape', 'covered'].includes(row.outcome));
  const scalar = value => typeof value === 'string' || Number.isSafeInteger(value);
  assert.ok(scalar(row.baseline));
  if (row.outcome === 'current') assert.equal(row.changed, undefined);
  else assert.ok(scalar(row.changed) && row.changed !== row.baseline);
  if (row.outcome === 'escape') assert.equal(row.assertion, undefined);
  const after = row.outcome === 'current' ? row.baseline : row.changed;
  if (row.outcome === 'covered') assert.ok(row.assertion?.trim());
  const beforeMatches = prediction.before === row.baseline;
  const afterMatches = prediction.after === after;
  const status = row.outcome !== 'escape' ? row.outcome
    : beforeMatches && afterMatches ? 'verified' : 'mismatch';
  return { status, beforeMatches, afterMatches, observed: { before: row.baseline, after } };
}

export function checkReport(run, measurements) {
  const rows = predictions(run.answer);
  assert.equal(rows.length, run.bindings.length);
  const report = parseReport(run.answer, { mode: 'test' });
  assert.ok(report.valid);
  let total = 0;
  for (const finding of report.findings) {
    const count = finding.consequence.match(/\bWitness:\s*\{/gi)?.length ?? 0;
    assert.ok(count, 'Missing prediction for a scored finding');
    total += count;
  }
  assert.equal(total, rows.length, 'Witness outside the Consequence field');
  return rows.map((row, i) => ({ predicted: row, ...checkWitness(row, run.commit, run.bindings[i], measurements) }));
}

function read(name, hash) {
  const data = readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url));
  assert.equal(digest(data), hash);
  return JSON.parse(data);
}

// The two historical reports predate structured witnesses. Round two
// predicted only line two. Preserve that scope instead of inventing a string.
function previousErrors(measurements) {
  const prior = read('boundary-reports', '0be326169bc96746b6ff9b905e3ecebaeccf937bb52a6759dc0115443060eef1');
  return [2, 3].map(round => {
    const run = prior.runs.find(r => r.index === 1 && r.round === round);
    const line = run.answer.split('\n').find(s => s.includes('the current result is') && s.includes('Doc(')
      && s.includes(round === 2 ? 'leave the second line' : 'retaining the first minimum gives'));
    const [call, before, after] = [...line.matchAll(/`(Doc\([^\x60]+\)|"[^\x60]*")`/g)].map(m => m[1]);
    const predicted = { call, before: JSON.parse(before), after: JSON.parse(after) };
    const scoped = measurements.filter(m => m.id === 'retain-min').map(m =>
      round === 2 ? { ...m, changed: m.changed.split('\n')[1] } : m);
    return { round, predicted, scope: round === 2 ? 'second line' : 'whole output',
      ...checkWitness(predicted, run.commit, 'retain-min', scoped) };
  });
}

export function replayWitnesses() {
  const reports = read('fidelity-reports', 'fd1d18bd92ddb3ec9d5a90fd4d84837bc5decd338f59f160a949b2b7dcf90c71');
  const discovery = replayUpstream(reports, undefined, 'fidelity');
  const measurements = [
    ...read('fidelity-measurements', 'bae908851f6ab400fd637e78b9198747f8fe2f1c0214955658604c65d48a161e'),
    ...read('witnesses', 'df16ff1c87e7a5ca89144c57cfc69eb71431bcdad7580133f8987cb1e38b7524'),
  ];
  const results = reports.runs.flatMap(run => checkReport(run, measurements)
    .map(result => ({ project: discovery.rows[run.index].repo, round: run.round, ...result })));
  const counts = {};
  for (const { status } of results) counts[status] = (counts[status] ?? 0) + 1;
  return { counts, results, historical: previousErrors(measurements) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(replayWitnesses(), null, 2));
}
