import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { prompt } from './ast-panel.mjs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { sourceCoverage } from '../skills/brooks-test/scripts/source-obligations.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { entryInstructions, hash } from '../skills/brooks-test/scripts/portable-probes.mjs';

export function sourcePrompt(project) {
  return prompt(project) + ' ' + entryInstructions({ edits: project.lines.map(line => ({ line })), includeHelpers: project.includeHelpers }) +
    ' Pair each public promise with a source decision. Look for a refuting assertion before retaining a finding. Recheck score arithmetic.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/source-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

export const projects = load('projects', 'bb5fd316c8f58ac326e170fbff2fb3157a2d25816f2bf8f0f163e91b7036845f');

export function evidence() {
  return load('evidence', 'e9ae69140dc6e512eec7d885896e46890c4dc9c032414ea14aae1559ff936b97');
}

function original(run) {
  const keep = (_, i) => run.plan.edits[i].kind !== 'boundary';
  return { ...run, plan: { ...run.plan, edits: run.plan.edits.filter(keep) }, variants: run.variants.filter(keep) };
}

// Recompute detection from exact assertions only. No model findings enter the score.
function control(run, indices) {
  const selected = [...new Set(indices)];
  const sample = { ...run, baseline: { ...run.baseline, count: selected.length },
    variants: run.variants.map(v => ({ ...v, count: selected.length,
      failed: selected.filter(i => v.outputs[i] !== run.expected[i]).length })) };
  const { caught, escaped, unknown, rate } = sourceCoverage(sample, fingerprint(sample));
  return { caught, escaped, unknown, rate };
}

export function compare() {
  const runs = evidence();
  assert.equal(hash(JSON.stringify(runs.map(original), null, 2) + '\n'),
    '76808aa703eebf12b76962eab662be0bd1efe8fb33a62343dcdc8af96224630d');
  return runs.map((run, i) => {
    const project = projects[i];
    assert.deepEqual([run.plan.source, run.tests], Object.values(project.files));
    assert.equal(run.plan.entry, project.entry);
    const selected = Array.from({ length: run.baseline.count }, (_, j) => j);
    for (const variant of run.variants) {
      assert.equal(variant.failed, selected.filter(j => run.expected[j] !== variant.outputs[j]).length);
    }
    const base = original(run);
    const tuned = [];
    for (const v of base.variants) {
      if (!tuned.some(j => v.outputs[j] !== run.expected[j])) {
        const j = v.outputs.findIndex((x, k) => x !== run.expected[k]);
        assert.ok(j >= 0);
        tuned.push(j);
      }
    }
    return { repo: project.repo, first: control(base, [0]), initial: control(base, selected),
      expanded: control(run, selected), repeated: control(run, Array(20).fill(selected).flat()),
      exhaustive: control(run, run.domain.map((_, j) => j)), tuned,
      publicScore: control(base, tuned), challengeScore: control(run, tuned) };
  });
}

export function replay(dir) {
  return analyzeBlind(projects, load('reports', '2046d8cab55d6fbd2d55933ffda1c3b6cfd9a88ae80da1a89ba5a99e4e22100e'),
    dir, sourcePrompt);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, sourcePrompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ reviews: replay(arg), comparison: compare() }, null, 2));
  }
}
