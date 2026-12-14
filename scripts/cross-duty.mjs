import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { bind } from './inventory-match.mjs';
import { collisions } from './verified-text-panel.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { audit, signatures, adjudicate } from './duty-audit.mjs';
import { measureEdits } from './group-replay.mjs';
import { additional, probes } from './cross-followup.mjs';
import * as path from './separator-design.mjs';

export function executePath(parent, extra) {
  const [source, tests] = snapshot(parent, path.projects[0]).map(f => f.content);
  const inputs = [...path.grid(), ...probes(2), ...extra];
  const edits = path.extract(source);
  const result = measureEdits(source, inputs, path.grid().length, [...edits, ...additional(source, 2)], code => {
    let count = 0, failures = 0;
    const context = { module: {}, process: { platform: 'linux' },
      test: (_, run) => run({ is(a, b) { count++; if (a !== b) failures++; } }) };
    runInNewContext(code, context, { timeout: 1000 });
    context.removeTrailingSeparator = context.module.exports;
    runInNewContext(tests.replace(/^import .*$/gm, ''), context, { timeout: 1000 });
    assert.equal(count, 11);
    return { failures, outputs: inputs.map(([s]) => context.module.exports(s)) };
  });
  return { ...result, count: edits.length };
}

// Preserve original-row indices for verification. Invalid baseline examples
// cannot establish a missed test, even if the mutant also changes the output.
export function partition(matrix, oracle) {
  const valid = [], conflicts = [];
  matrix.inputs.forEach(([s], k) => {
    if (oracle(s) === matrix.baseline[k]) valid.push(k);
    else conflicts.push(k);
  });
  const rows = matrix.rows.map(r => ({ ...r, delta: Object.fromEntries(valid.flatMap((k, i) =>
    Object.hasOwn(r.delta, k) ? [[i, r.delta[k]]] : [])) }));
  return { conflicts, clean: { rows, inputs: valid.map(k => matrix.inputs[k]),
    baseline: valid.map(k => matrix.baseline[k]), budget: valid.filter(k => k < matrix.budget).length } };
}

// Reports may use either documented field order. Only a unique, measured
// edit on the claimed line can switch the order. Output matches alone are
// retained separately as candidates for human review.
export function resolve(matrix, row, decisions) {
  if (row?.length !== 6) return { status: 'missing witness' };
  const [line, args, a, b, c, d] = row;
  const k = matrix.inputs.findIndex(x => JSON.stringify(x) === JSON.stringify(args));
  if (k === -1) return { status: 'baseline conflict' };
  const orders = [row, [line, args, c, d, a, b]].filter(r => r[2] === matrix.baseline[k]);
  if (orders.length !== 1) return { status: orders.length ? 'ambiguous' : 'wrong baseline' };
  const [record] = orders;
  const status = adjudicate(matrix, record, decisions);
  const candidates = status === 'unknown edit' ? [...new Set(matrix.rows.filter(r =>
    !r.failures && r.line === line && r.delta[k] === record[3] &&
    decisions.some(d => d.change === r.change && d.reason)).map(r => r.group))] : [];
  return { status, record, candidates };
}

export function timeline(decisions, rounds) {
  const groups = new Map();
  for (const d of decisions.filter(d => d.reason)) {
    if (!groups.has(d.group)) groups.set(d.group, { duty: d.reason, variants: [], rounds: [] });
    groups.get(d.group).variants.push(d.change);
  }
  for (const group of groups.values()) {
    group.rounds = rounds.flatMap((round, i) =>
      group.variants.some(change => round.hits.includes(change)) ? [i + 1] : []);
  }
  const history = [...groups.values()];
  return { history, coverage: [1, 2, 3].map(n => history.filter(g => g.rounds.length >= n).length),
    cumulative: [1, 2, 3].map(n => history.filter(g => g.rounds[0] <= n).length) };
}

// Consolidate only confirmed evidence. Keep the severity and every
// unresolved symptom so identical totals cannot conceal substitutions.
function identities(clean, decisions, batch) {
  const ids = new Set();
  for (const { riskCode, severity, records, symptom } of batch) {
    for (const row of records) {
      const change = row && bind(clean, row).change;
      const group = change && decisions.find(d => d.change === change)?.group;
      ids.add(JSON.stringify([riskCode, severity, group || null, group ? null : symptom]));
    }
  }
  return { identities: [...ids].sort() };
}

// Pick one distinguishing assertion per duty and check every sibling
// against all report inputs too. Extra inputs can disprove equivalence,
// but can never create a new frozen hit.
export function recheck(matrix, history) {
  return history.map(({ variants, duty }) => {
    const rows = variants.map(change => matrix.rows.find(r => r.change === change));
    const k = Object.keys(rows[0].delta).map(Number).find(i => i < matrix.budget);
    assert.ok(k !== undefined && rows.every(r => !r.failures && r.delta[k] === rows[0].delta[k]));
    const disagreements = matrix.inputs.flatMap((_, i) =>
      rows.some(r => r.delta[i] !== rows[0].delta[i]) ? [i] : []);
    return { duty, input: matrix.inputs[k], expected: matrix.baseline[k], observed: rows[0].delta[k],
      checked: rows.length, disagreements };
  });
}

export function compare(matrix, oracle, reports, scores) {
  const { conflicts, clean } = partition(matrix, oracle);
  const decisions = signatures(clean, oracle);
  const claims = [];
  const normalized = reports.map(batch => {
    const observations = [];
    claims.push(observations);
    return batch.map(f => ({ ...f, records: f.records.map(row => {
      const { record, ...detail } = resolve(clean, row, decisions);
      observations.push(detail);
      return detail.status === 'confirmed' ? record : null;
    }) }));
  });
  const result = audit(clean, normalized, decisions, scores);
  const history = timeline(decisions, result.rounds);
  const checks = recheck(clean, history.history);
  const diagnoses = normalized.map(batch => identities(clean, decisions, batch));
  const behaviorConflicts = collisions(diagnoses, result.raw);
  const baselineConflicts = conflicts.filter(k => k < matrix.budget);
  return { ...result, ...history, statuses: claims, baselineConflicts, checks, behaviorConflicts,
    accepted: result.accepted && !baselineConflicts.length && checks.every(c => !c.disagreements.length) };
}
