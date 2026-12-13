import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildCatalog } from './build-test-catalog.mjs';
import { mutate } from './run-test-mutations.mjs';
import { digest } from './codex-eval.mjs';
import { summarizeStability } from './compare-test-diagnoses.mjs';
import { verifyMappedReport } from './verify-mapped-report.mjs';

const panel = readFileSync(new URL('../evals/codex/test-unseen-panel.json', import.meta.url));
const archive = JSON.parse(readFileSync(new URL('../evals/codex/test-unseen-reports.json', import.meta.url)));
const snapshots = JSON.parse(readFileSync(new URL('../evals/codex/test-unseen-measurements.json', import.meta.url)));

test('All six measured catalogues replay independently of row order and verdicts', () => {
  assert.equal(snapshots.length, 6);
  for (const [i, { plan, observations, control }] of snapshots.entries()) {
    assert.equal(control, Boolean(i % 2));
    assert.deepEqual(buildCatalog([...observations].reverse()), plan);
    for (const entry of plan.catalog) {
      assert.deepEqual(Object.keys(entry).sort(), ['args', 'baseline', 'changed', 'id', 'patch']);
    }
    if (control) {
      const original = snapshots[i - 1];
      assert.notEqual(plan.testHash, original.plan.testHash);
      assert.deepEqual(plan.catalog, original.plan.catalog);
      assert.equal(original.observations.filter(o => o.outcome === 'escape').length, 1);
      assert.ok(observations.every(o => o.outcome === 'covered'));
    }
  }
});

test('Mixed scopes, duplicates and incomplete or inconsistent evidence cannot yield a plan', () => {
  const [a, b] = snapshots[0].observations;
  for (const rows of [
    [], [a, a], [a, snapshots[1].observations[0]], [a, { ...b, source: 'other' }],
    [a, { ...b, mutationHash: a.mutationHash }], [{ ...a, baselinePassed: false }],
    [{ ...a, changed: a.baseline }], [{ ...a, assertion: 'unexpected' }],
    [{ ...b, assertion: null }], [{ ...a, patch: ['x', 'x'] }],
  ]) assert.throws(() => buildCatalog(rows));
});

function generate(source) {
  const file = fileURLToPath(new URL('./generate-test-patches.py', import.meta.url));
  return spawnSync('python3', ['-I', '-B', file, 'target'], { input: source, encoding: 'utf8' });
}

test('Static patches distinguish identical Unicode bodies without loading the module', () => {
  const body = '(items):\n    return "雪", sorted(items), items[-1]\n';
  const prefix = 'raise RuntimeError("must not execute")\ndef other' + body;
  const source = prefix + 'def target' + body;
  const result = generate(source);
  assert.equal(result.status, 0, result.stderr);
  const changes = JSON.parse(result.stdout);
  assert.deepEqual(changes.map(c => c.rule).sort(), ['first-for-last', 'omit-sort']);
  for (const { rule, patch } of changes) {
    const expected = rule === 'omit-sort' ? body.replace('sorted(items)', 'items') : body.replace('[-1]', '[0]');
    assert.equal(mutate(source, patch), prefix + 'def target' + expected);
  }
  for (const invalid of [prefix, source + 'def target' + body]) {
    const rejected = generate(invalid);
    assert.notEqual(rejected.status, 0);
    assert.equal(rejected.stdout, '');
  }
});

test('Unseen reviews preserve prompts, targets and score-independent disagreement', () => {
  const projects = JSON.parse(panel);
  assert.equal(digest(panel), archive.panel_sha256);
  assert.equal(archive.rounds, 3);
  assert.equal(archive.runs.length, 18);
  assert.equal(new Set(projects.map(p => p.repo)).size, 3);
  const hits = snapshots.map(() => 0);
  for (const run of archive.runs) {
    const project = Math.floor(run.index / 2);
    assert.equal(digest(projects[project].prompt), run.prompt_sha256);
    assert.deepEqual(run.reads, ['brooks-test']);
    assert.equal(snapshots[run.index].plan.source, projects[project].commit);
    if (run.labels.flat().includes(archive.targets[project])) hits[run.index]++;
  }
  assert.deepEqual(hits, [1, 0, 3, 0, 2, 0]);
  const result = summarizeStability(archive);
  assert.deepEqual(result.snapshots.map(s => s.range), [5, 10, 1, 1, 0, 4]);
  assert.deepEqual([result.pairs, result.ties, result.differentTies, result.sameBehaviors], [18, 6, 3, 3]);
  assert.equal(result.meanGap, 42 / 18);
  assert.deepEqual(summarizeStability({ ...archive, runs: [...archive.runs].reverse() }), result);
  for (const drift of [{ index: 1 }, { round: 2 }, { prompt_sha256: digest('different') },
    { trace_sha256: archive.runs[1].trace_sha256 }, { labels: [] }]) {
    const runs = structuredClone(archive.runs);
    Object.assign(runs[0], drift);
    assert.throws(() => summarizeStability({ ...archive, runs }));
  }
});

test('A fresh report maps to a generated patch without recorded suite outcomes in the prompt', () => {
  const { index, round, checks } = archive.mapping;
  const { answer } = archive.runs.find(r => r.index === index && r.round === round);
  const { observations } = snapshots[index];
  const plan = buildCatalog(observations);
  const result = verifyMappedReport(answer, { ...plan, checks }, observations);
  assert.deepEqual([result.before, result.provisional], [99, 99]);
  assert.equal(result.decisions[0].status, 'retain');
  assert.equal(result.decisions[0].claims[0].mutationHash,
    observations.find(r => r.rule === 'fixed-prefix').mutationHash);
  assert.throws(() => verifyMappedReport(answer, { ...snapshots[index + 1].plan, checks }, snapshots[index + 1].observations));
});
