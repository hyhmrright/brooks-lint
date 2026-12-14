import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { batches, fresh } from './group-panel.mjs';
import { projects, request, expected } from './duty-design.mjs';
import { execute, followup, extension } from './duty-replay.mjs';
import { adjudicate, audit, signatures } from './duty-audit.mjs';

export function retrospective(parent) {
  const data = load('groups101-reports', 'ffbce219747ac57d054791113eed011aa8f0167bf3feacb535fdf6e5beb3d241');
  const { matrices, results } = fresh();
  const archive = parent ? null : load('duty102-followup', '284af512e5c41c30ee72756c59511b8906bd7db2cbb7d42cdf0506df1f30d13a');
  return matrices.map((matrix, i) => {
    const { decisions, raw, reported } = results[i];
    const reports = batches(data, i, true);
    const extra = matrix.inputs.slice(matrix.budget);
    const added = parent ? followup(parent, i, extra) : archive[i];
    assert.deepEqual(added.inputs.slice(added.budget), extra);
    assert.deepEqual(added.baseline.slice(added.budget), matrix.baseline.slice(matrix.budget));
    const controls = signatures(added, i ? s => s.replace(/^&amp;/, '&') : (s, r) => s.replace(/�+/gu, () => r));
    const original = audit(matrix, reports, decisions, raw.map((computed, j) => ({ computed, reported: reported[j] })));
    const additional = reports.map(batch => batch.flatMap(f => f.records.map(row =>
      adjudicate(added, row, controls)).filter(s => s === 'confirmed')).length);
    return { entry: results[i].entry, original, additional, added };
  });
}

export function trial(parent, dir) {
  const data = load('duty102-reports', '577dd4d8a818b5089f198341a4aff8bff4bb0b57994cd51d4a2e5cfe1f23fb67');
  const summaries = analyzeBlind(projects, data, dir, request);
  const archive = parent ? null : load('duty102-observations', '3b1b67a0a0b0ab91b13c533770fb7fc7a1d868c86a2205e5629568296fe922d8');
  return projects.map((p, i) => {
    const reports = batches(data, i, true, 1);
    const extra = reports.flat().flatMap(f => f.records.filter(Boolean).map(r => r[1]));
    const matrix = parent ? execute(parent, i, extra) : archive[i];
    const grid = [...p.inputs, ...extension(i).probes];
    assert.deepEqual(matrix.inputs, [...grid.map(s => [s]), ...extra]);
    assert.equal(matrix.budget, grid.length);
    assert.equal(matrix.rows.length, p.edits.length + extension(i).edits.length);
    const oracle = s => expected(i, s);
    const primary = { ...matrix, budget: p.inputs.length, rows: matrix.rows.slice(0, p.edits.length) };
    const frozen = audit(primary, reports, signatures(primary, oracle), summaries[i].scores);
    const decisions = signatures(matrix, oracle);
    const expanded = audit(matrix, reports, decisions, summaries[i].scores);
    // A shared failure across different source sites is useful for
    // measuring recall. It cannot collapse two independent deductions.
    const covered = changes => new Set(decisions.filter(d => d.reason && changes.includes(d.change))
      .map(d => d.behavior));
    const primaryGroups = covered(frozen.supported);
    const matched = expanded.rounds.map(r => covered(r.hits));
    const stable = [...primaryGroups].filter(group => matched.every(groups => groups.has(group)));
    return { entry: p.entry, matrix, frozen, exploratory: {
      matched: matched.map(groups => [...groups].filter(g => primaryGroups.has(g)).length),
      stable: stable.length, recurring: [...matched[0]].filter(g => matched.every(m => m.has(g))),
      statuses: expanded.statuses, grouped: expanded.grouped, residual: expanded.residual,
      conflicts: expanded.groupedConflicts,
    } };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg] = process.argv.slice(2);
  if (mode === '--execute' && arg) console.log(JSON.stringify(trial(arg).map(r => r.matrix), null, 2));
  else if (mode === '--followup' && arg) console.log(JSON.stringify(retrospective(arg).map(r => r.added), null, 2));
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ historical: retrospective().map(({ added, ...r }) => r),
      blind: trial(undefined, arg).map(({ matrix, ...r }) => r) }, null, 2));
  }
}
