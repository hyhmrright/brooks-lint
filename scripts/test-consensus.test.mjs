import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { generateInputs } from './generate-test-inputs.mjs';
import { digest } from './codex-eval.mjs';
import { checklist, consensus, verifyTraces } from './test-consensus.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/' + name, import.meta.url)));
const archive = read('test-consensus.json');
const snapshots = read('test-generated-measurements.json');

test('Generated inputs include distinguishing boundaries for every measured change', () => {
  const projects = read('test-unseen-panel.json');
  for (const [index, { observations, indistinguishable }] of snapshots.entries()) {
    const fn = projects[Math.floor(index / 2)].function;
    const inputs = generateInputs(fn, observations.map(({ rule }) => ({ rule })));
    assert.deepEqual(indistinguishable, []);
    for (const { args } of observations) {
      assert.ok(inputs.some(input => JSON.stringify(input) === JSON.stringify(args)));
    }
  }
  const keyword = generateInputs('typedkey', [{ rule: 'omit-sort' }]);
  assert.deepEqual(keyword[1][0].right, [[], [['b', true], ['a', 1]]]);
  const positional = generateInputs('typedkey', [{ rule: 'omit-types' }]);
  assert.deepEqual(positional[1][0], { left: [[2, 1], []], right: [[2, true], []] });
  const lists = generateInputs('natural_list', [{ rule: 'fixed-prefix' }]);
  assert.deepEqual(lists.map(([list]) => list.length), [0, 1, 2, 3, 4, 5]);
  const variables = generateInputs('parse_variables', [{ rule: 'collapse-falsy' }]).flat();
  assert.deepEqual(variables, ['${a}', '${a:-}', '${a:-b}', '${}', '${:-}', '${:-b}']);
  assert.throws(() => generateInputs('unknown', [{ rule: 'omit-sort' }]));
  assert.throws(() => generateInputs('typedkey', [{ rule: 'collapse-falsy' }]));
});

function checkBlindRotation(panel, calibrated, sample) {
  for (const [index, { plan, ids }] of panel.entries()) {
    const items = plan.catalog.map(({ args, patch, baseline, changed }) => ({ args, patch, baseline, changed }));
    const rotated = items.length > 2 ? [...items.slice(1), items[0]] : items;
    for (const [i, candidates] of [items, [...items].reverse(), rotated].entries()) {
      const data = JSON.parse(checklist(index, i + 1, calibrated, sample).split('\n').at(-1));
      assert.deepEqual(data, { source: plan.source, testHash: plan.testHash, ids, candidates });
    }
  }
}

test('Checklists rotate the same candidates without disclosing suite outcomes', () => {
  checkBlindRotation(snapshots, false);
  checkBlindRotation(read('test-holdout-measurements.json'), true, 'holdout');
});

test('Reviews agree with all measured dispositions but three grade disputes hold two scores', () => {
  const results = consensus(archive);
  const decisions = results.flatMap(r => r.decisions);
  assert.equal(decisions.length, 14);
  assert.equal(decisions.filter(d => d.outcome === 'escape').length, 5);
  for (const { statuses, outcome } of decisions) {
    assert.equal(statuses.length, 3);
    for (const status of statuses) {
      assert.equal(['suggestion', 'warning', 'critical'].includes(status) ? 'escape' : status, outcome);
    }
  }
  assert.deepEqual(decisions.map(d => d.reason).filter(Boolean), Array(3).fill('severity'));
  assert.deepEqual(results.map(r => r.provisional), [null, 100, 95, 100, null, 99]);
  assert.deepEqual(consensus(archive, 'strict').map(r => r.provisional), [null, 100, 92, 100, null, 98]);
  const shuffled = structuredClone(archive);
  for (const run of shuffled.runs.reverse()) run.rows.reverse();
  assert.deepEqual(consensus(shuffled), results);
});

test('Unresolved evidence and unanimous errors both block scoring', () => {
  for (const [status, reason] of [['unresolved', 'unresolved'], ['warning', 'measurement']]) {
    const data = structuredClone(archive);
    const checks = data.runs.filter(run => run.index === 1);
    for (const run of checks) run.rows.find(r => r.id === (run.round === 2 ? 2 : 1)).status = status;
    const snapshot = consensus(data)[1];
    assert.equal(snapshot.provisional, null);
    assert.equal(snapshot.decisions[0].reason, reason);
  }
});

test('Reject incomplete runs, stale inputs, repeated traces and malformed reviews', () => {
  for (const change of [
    runs => runs.pop(),
    runs => { runs[0].round = 2; },
    runs => { runs[0].trace = runs[3].trace; },
    runs => { runs[0].input = runs[1].input; },
    runs => { runs[0].prompt = runs[1].prompt; },
    runs => runs[0].rows.pop(),
    runs => { runs[0].rows[0].id = 2; },
    runs => { runs[0].rows[0].id = 0; },
    runs => { runs[0].rows[0].evidence = ' '; },
    runs => { runs[0].rows[0].status = 'escape'; },
  ]) {
    const data = structuredClone(archive);
    change(data.runs);
    assert.throws(() => consensus(data));
  }
  assert.throws(() => consensus({ ...archive, calibrated: true }));
});

test('Contract evidence stabilizes all six fixed snapshots in the second sample', () => {
  const calibrated = read('test-consensus-calibrated.json');
  const traces = [...archive.runs, ...calibrated.runs].map(run => run.trace);
  assert.equal(new Set(traces).size, 36);
  const ranges = data => consensus(data).map(({ scores }) => Math.max(...scores) - Math.min(...scores));
  assert.deepEqual(ranges(archive), [4, 0, 0, 0, 8, 0]);
  assert.deepEqual(ranges(calibrated), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(consensus(calibrated).map(r => r.provisional), [99, 100, 95, 100, 98, 99]);
  calibrated.runs[13].prompt = '0'.repeat(64);
  assert.throws(() => consensus(calibrated), /Prompt drift/);
});

test('Holdout archives require the frozen calibrated prompt and matching panel', () => {
  const holdout = read('test-holdout-consensus.json');
  assert.throws(() => consensus({ ...holdout, calibrated: false }));
  assert.throws(() => consensus({ ...holdout, sample: undefined }), /Prompt drift/);
  assert.throws(() => consensus({ ...read('test-consensus-calibrated.json'), sample: 'holdout' }), /Prompt drift/);
});

test('All 54 holdout judgments match execution and each control closes exactly one warning', () => {
  const results = consensus(read('test-holdout-consensus.json'));
  assert.deepEqual(results.map(r => r.provisional), [95, 100, 90, 95, 90, 95]);
  for (const [index, { control, decisions, scores, provisional }] of results.entries()) {
    assert.deepEqual(scores, Array(3).fill(provisional));
    assert.equal(decisions.length, 3);
    for (const { statuses, outcome } of decisions) {
      assert.deepEqual(statuses, Array(3).fill(outcome === 'escape' ? 'warning' : 'covered'));
    }
    assert.equal(control, index % 2 === 1);
    if (!control) continue;
    const before = results[index - 1].decisions;
    assert.deepEqual(decisions.map(d => d.id), before.map(d => d.id));
    const changes = decisions.flatMap(({ outcome }, i) =>
      outcome === before[i].outcome ? [] : [[before[i].outcome, outcome]]);
    assert.deepEqual(changes, [['escape', 'covered']]);
  }
});

test('Local trace verification rejects substituted rows and stale answers', t => {
  const dir = mkdtempSync(join(tmpdir(), 'brooks-consensus-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, '0-1');
  mkdirSync(path);
  const rows = [{ id: 1, status: 'covered', evidence: 'Exact assertion' }];
  const text = JSON.stringify({ rows });
  const raw = JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text } })
    + '\n{"type":"turn.completed"}\n';
  writeFileSync(join(path, 'events.jsonl'), raw);
  writeFileSync(join(path, 'answer.txt'), text);
  const run = { index: 0, round: 1, trace: digest(raw), rows };
  verifyTraces({ runs: [run] }, dir);
  assert.throws(() => verifyTraces({ runs: [{ ...run, rows: [] }] }, dir), /Archived rows differ/);
  writeFileSync(join(path, 'answer.txt'), '{"rows":[]}');
  assert.throws(() => verifyTraces({ runs: [run] }, dir), /Answer drift/);
});
