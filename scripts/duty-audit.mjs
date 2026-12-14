import assert from 'node:assert/strict';
import { bind } from './inventory-match.mjs';
import { groupRound, compareRounds } from './evidence-groups.mjs';

// Only the declared field order can establish a contradiction. Neither
// a similar output nor a corrected example can earn discovery credit.
export function adjudicate(matrix, row, decisions) {
  if (row?.length !== 6) return 'missing witness';
  const [line, args, original, changed, before, after] = row;
  const k = matrix.inputs.findIndex(a => JSON.stringify(a) === JSON.stringify(args));
  if (k < 0) return 'unmeasured';
  if (matrix.baseline[k] !== original) return 'wrong baseline';
  const edits = matrix.rows.filter(r => {
    if (!before || r.line !== line) return false;
    const parts = r.promise.split(before);
    return parts.length === 2 && (parts[0] + after + parts[1]).trim() === r.replacement;
  });
  if (edits.length !== 1) return 'unknown edit';
  const [edit] = edits;
  if ((edit.delta[k] ?? original) !== changed) return 'wrong output';
  if (edit.failures) return 'blocked';
  const match = bind(matrix, row);
  if (match.status !== 'verified' || match.change !== edit.change) return 'unconfirmed';
  return decisions.some(d => d.change === edit.change && d.reason) ? 'confirmed' : 'pending contract';
}

// Compare only within a frozen entry, source decision and named duty.
// Equal output vectors on a finite grid do not prove global equivalence.
export function signatures(matrix, oracle) {
  const grid = matrix.inputs.slice(0, matrix.budget);
  assert.deepEqual(grid.map(args => oracle(...args)), matrix.baseline.slice(0, grid.length));
  return matrix.rows.filter(r => !r.failures).map(({ change, line, group, delta }) => {
    const vector = grid.map((_, k) => delta[k] ?? null);
    const position = vector.findIndex(value => value !== null);
    return { change, behavior: JSON.stringify([group, vector]),
      group: JSON.stringify([line, group, vector]), reason: position < 0 ? null : group, position };
  });
}

export function audit(matrix, reports, decisions, scores) {
  const statuses = reports.map(batch => batch.flatMap(f =>
    f.records.map(row => adjudicate(matrix, row, decisions))));
  const rounds = reports.map(batch => groupRound(matrix, decisions, batch));
  const corrections = scores.flatMap(({ reported, computed }, i) =>
    reported === computed ? [] : [{ round: i + 1, reported, computed }]);
  const result = compareRounds(decisions, rounds, corrections.length);
  assert.deepEqual(result.raw, scores.map(s => s.computed));
  const behaviors = new Set(decisions.filter(d => d.reason).map(d => d.group));
  return { ...result, accepted: result.accepted && statuses.flat().every(s => s === 'confirmed'),
    behaviors: behaviors.size, corrections, statuses };
}
