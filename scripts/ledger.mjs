import assert from 'node:assert/strict';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { reconcile } from '../skills/brooks-test/scripts/obligation-evidence.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

const union = lists => [...new Set(lists.flat())].sort((a, b) => a - b);
const minus = (a, b) => a.filter(id => !b.includes(id));
const spread = values => values.includes(null) ? null : Math.max(...values) - Math.min(...values);

// A proposed link, never a new diagnosis. Require a single shared duty
// across *all* witnesses. A partial match cannot consume a prose finding.
export function link(finding, rows, sites = []) {
  const sets = finding.claims.map(c => new Set((c.ids ?? []).map(id => rows[id].group)));
  const common = [...(sets[0] ?? [])].filter(g => sets.every(s => s.has(g)));
  // Break ties only when the original edit fragment uniquely identifies
  // the cited source candidate. Never pick by the order of matching edits.
  const anchored = new Set();
  if (common.length > 1) {
    for (const id of finding.claims.flatMap(c => c.ids)) {
      const { change, group } = rows[id];
      const fragment = change?.split(' -> ')[0];
      if (!fragment || !common.includes(group)) continue;
      const candidates = sites.filter(s => s.promise.includes(fragment));
      if (candidates.length === 1 && candidates[0].line === finding.line) anchored.add(group);
    }
  }
  const proposed = common.length === 1 ? common[0] : anchored.size === 1 ? [...anchored][0] : null;
  const group = finding.group && finding.group !== proposed ? null : proposed;
  return { ...finding, group };
}

// The budget contains only pre-generated input positions. No model input,
// severity or finding count can create, remove or duplicate a deduction.
export function ledger(rows, positions) {
  const duties = new Map();
  const unresolved = [];
  rows.forEach((row, id) => {
    if (row.failures) return;
    const witness = positions.find(k => Object.hasOwn(row.delta, k));
    if (witness === undefined) { unresolved.push(id); return; }
    if (!duties.has(row.group)) duties.set(row.group, []);
    duties.get(row.group).push({ id, witness });
  });
  const groups = Array.from(duties, ([group, edits]) => ({ group, edits, severity: 'warning' }));
  return { ...scoreFindings(groups), groups, unresolved };
}

// Keep all out-of-budget findings, unresolved conflicts and non-T5s.
// A critical report cannot be silently downgraded by the probe convention.
function combinedDetails(full, groups, pending) {
  const remaining = new Map(groups.map(g => [g.group, g]));
  const charged = full.groups.map(g => {
    const match = remaining.get(g.group);
    remaining.delete(g.group);
    return match?.severity === 'critical' ? match : g;
  });
  return scoreFindings([...charged, ...remaining.values(), ...pending]);
}

export function combinedScore(full, groups, pending) {
  return combinedDetails(full, groups, pending).score;
}

export function measure(matrix, observed, summary, generated, sites) {
  const { rows, inputs } = matrix;
  const positions = new Map(inputs.map((v, k) => [JSON.stringify(v), k]));
  const budget = generated.map(v => positions.get(JSON.stringify(v)));
  assert.ok(budget.every(Number.isInteger) && budget.length);
  const full = ledger(rows, budget);
  const folds = [0, 1, 2].map(fold => {
    const subset = budget.filter(k => parseInt(hash(JSON.stringify(inputs[k])).slice(0, 8), 16) % 3 !== fold);
    const result = ledger(rows, subset);
    // Retry only survivors lacking an observation. The archive stores the
    // whole matrix so this is a replay of the fallback, not another execution.
    const retry = result.unresolved.flatMap(id => budget.filter(k => Object.hasOwn(rows[id].delta, k)).slice(0, 1));
    const restored = ledger(rows, [...subset, ...retry]);
    assert.deepEqual(restored.unresolved, full.unresolved);
    return { ...result, retry, restoredScore: restored.score, omitted: minus(result.unresolved, full.unresolved),
      missingGroups: minus(full.groups.map(g => g.group), result.groups.map(g => g.group)) };
  });
  const rounds = observed.rounds.map(({ findings, hits }, i) => {
    const linked = findings.map(f => link(f, rows, sites));
    const { groups, pending, conflicts } = reconcile(linked);
    const retained = [...groups.flatMap(g => g.refs), ...pending.map(f => f.finding)];
    assert.deepEqual(retained.sort((a, b) => a - b), findings.map(f => f.finding));
    const after = union(linked.flatMap(f => f.claims.map(c => c.ids ?? [])));
    assert.deepEqual(after, hits);
    const { reported, computed } = summary.scores[i];
    const { score: combined, deduction } = computed === null ?
      { score: null, deduction: null } : combinedDetails(full, groups, pending);
    return { reported, combined, deduction, raw: computed, grouped: computed === null ? null : scoreFindings([...groups, ...pending]).score,
      hits, groups, pending, conflicts, links: linked };
  });
  const hits = union(rounds.map(r => r.hits));
  const raw = spread(rounds.map(r => r.raw));
  const grouped = spread(rounds.map(r => r.grouped));
  const probeSpread = spread(folds.map(f => f.score));
  const combined = spread(rounds.map(r => r.combined));
  const deductionSpread = spread(rounds.map(r => r.deduction));
  const atFloor = rounds.some(r => r.combined === 0);
  const withinTarget = !atFloor && deductionSpread !== null && deductionSpread <= 5;
  return { raw, grouped, combined, deductionSpread, atFloor, withinTarget, probeSpread, hits, open: observed.open, missed: minus(observed.open, hits),
    unresolved: observed.unresolved, outsideBudget: minus(hits, observed.swept),
    stableInventory: folds.every(f => !f.missingGroups.length), rounds, full, folds };
}
