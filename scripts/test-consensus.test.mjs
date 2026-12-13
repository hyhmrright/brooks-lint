import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { generateInputs } from './generate-test-inputs.mjs';
import { checklist, consensus } from './test-consensus.mjs';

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

test('Checklists rotate the same candidates without disclosing suite outcomes', () => {
  for (const [index, { plan, ids }] of snapshots.entries()) {
    const items = plan.catalog.map(({ args, patch, baseline, changed }) => ({ args, patch, baseline, changed }));
    const rotated = items.length > 2 ? [...items.slice(1), items[0]] : items;
    for (const [i, candidates] of [items, [...items].reverse(), rotated].entries()) {
      const data = JSON.parse(checklist(index, i + 1).split('\n').at(-1));
      assert.deepEqual(data, { source: plan.source, testHash: plan.testHash, ids, candidates });
    }
  }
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
