import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { execute } from './probe-replay.mjs';
import { projects, prompt, request } from './inventory-design.mjs';
import { bind, claims } from './inventory-match.mjs';
import { adjudicate, compare } from './inventory-contracts.mjs';
import { panel as previous, collisions, batchesFor, examples, evaluate, history } from './verified-text-panel.mjs';

function groups(matrix) {
  return [...new Set(matrix.rows.map(row => row.group))];
}

// Require every old witness to survive re-indexing when new inputs are added.
export function retain(old, current) {
  assert.equal(old.size, current.size);
  const positions = old.inputs.map(args => current.inputs.findIndex(x => JSON.stringify(x) === JSON.stringify(args)));
  for (const [i, k] of positions.entries()) {
    assert.ok(k >= 0 && (i < old.budget) === (k < current.budget));
    assert.equal(current.baseline[k], old.baseline[i]);
  }
  assert.deepEqual(current.rows.map(({ delta, ...row }) => ({
    ...row, delta: Object.fromEntries(positions.flatMap((k, i) => Object.hasOwn(delta, k) ? [[i, delta[k]]] : [])),
  })), old.rows);
}

export function panel(parent, dir) {
  const prior = previous();
  const data = load('inventory100-reports', '656ecb02e2ed737144a90df264f7fbf45e6bbd84369456fafc4346c1e727dfbf');
  assert.equal(data.model, prior.model);
  assert.ok(data.runs.every(r => !prior.traces.includes(r.trace_sha256)));
  const archive = parent ? null : load('inventory100-observations', 'd28b58fb048a53ff4c0175757895fff689202bc9f6463afba6f5fb763f61400c');
  const summaries = analyzeBlind(projects, data, dir,
    p => prompt(p, groups(prior.matrices[projects.indexOf(p)])), { retainIncomplete: true });
  const matrices = [];
  const results = projects.map((project, i) => {
    const old = prior.matrices[i];
    const batches = batchesFor(data, i);
    const spans = data.runs.filter(run => run.index === i).map(run => examples(i, run.answer));
    const expanded = [...prior.archives, data].map(arm => claims(arm, i));
    const extra = [...old.inputs, ...expanded.flat(2).map(row => row[1]), ...spans.flat().map(row => row[1]),
      ...batches.flat().flatMap(f => f.records.filter(Boolean).map(row => row[1]))];
    const matrix = parent ? execute(parent, i, extra) : archive[i];
    retain(old, matrix);
    matrices.push(matrix);
    const assisted = evaluate(summaries[i], matrix, batches, spans);
    const { blind, checklist } = prior.results[i];
    const decisions = adjudicate(i, matrix);
    const arms = [blind, checklist, assisted];
    const rounds = arms.flatMap(a => a.evidence.rounds);
    const timeline = history(blind.evidence.inventory, rounds);
    const conflicts = collisions(rounds, arms.flatMap(a => a.raw));
    return { entry: project.entry, groups: groups(matrix), decisions, timeline, conflicts,
      arms: arms.map((a, j) => ({ arm: ['original', 'systematic', 'assisted'][j],
        expandedHits: expanded[j].map(batch => [...new Set(batch.map(row => bind(matrix, row))
          .filter(c => c.status === 'verified').map(c => c.change))]),
        baselineConflicts: a.baselineConflicts, raw: a.raw, spread: a.spread, normalized: a.scores.scores,
        conflicts: a.evidence.conflicts, observationConflicts: a.observationConflicts,
        arithmeticErrors: a.arithmeticErrors, hits: a.evidence.rounds.map(r => r.verified.length),
        ...compare(decisions, a) })) };
  });
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover' && arg) await collect(arg, model, false, projects, request);
  else if (mode === '--execute' && arg) console.log(JSON.stringify(panel(arg).matrices, null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(panel(undefined, arg).results, null, 2));
  }
}
