import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

// A duty is protected only if every reviewed edit fails a test. Extra
// assertions simulate exact comparisons against the original implementation.
export function protection(rows, budget, assertions = []) {
  assert.ok(rows.length && budget > 0);
  const duties = new Set(), gaps = new Set(), unknown = new Set();
  for (const { group, failures, delta } of rows) {
    assert.ok(group && Number.isSafeInteger(failures) && failures >= 0);
    duties.add(group);
    if (failures || assertions.some(i => i >= 0 && i < budget && Object.hasOwn(delta, i))) continue;
    if (Object.keys(delta).some(i => Number(i) < budget)) gaps.add(group);
    else unknown.add(group);
  }
  const unresolved = [...unknown].filter(g => !gaps.has(g));
  const total = duties.size;
  const covered = total - gaps.size - unresolved.length;
  return { total, covered, gaps: [...gaps], unresolved, rate: 100 * covered / total };
}

// Match the resulting source line, including the cited decision, not just
// the return value. Do not execute the submitted replacement.
export function classify(matrix, site, witness) {
  if (!witness) return { status: 'unsupported', candidates: [] };
  const [args, original, changed, before, after] = witness;
  const k = matrix.inputs.findIndex(x => JSON.stringify(x) === JSON.stringify(args));
  assert.ok(k >= 0);
  if (matrix.baseline[k] !== original) return { status: 'wrong baseline', candidates: [] };
  const matches = matrix.rows.filter(r => r.delta[k] === changed);
  const candidates = matches.filter(r => !r.failures).map(r => r.change);
  const parts = site?.promise.split(before);
  if (parts?.length === 2) {
    const replacement = (parts[0] + after + parts[1]).trim();
    const exact = matches.filter(r => r.line === site.line && r.replacement === replacement);
    if (exact.length === 1) {
      const [row] = exact;
      return { status: row.failures ? 'blocked' : 'verified', group: row.group, change: row.change, candidates };
    }
  }
  return { status: matches.length ? 'unbound' : 'outside', candidates };
}

// Each pending finding keeps its actual balanced deduction. Verified
// critical findings retain the premium above a warning, once per duty.
export function contrast(base, rounds) {
  const cost = severity => scoreFindings([{ severity }]).deduction;
  const premium = cost('critical') - cost('warning');
  const values = rounds.map(({ findings, raw }) => {
    const pending = [], rejected = [], critical = new Set();
    findings.forEach((f, i) => {
      if (f.claims.length && f.claims.every(c => c.status === 'blocked')) {
        rejected.push(i + 1);
        return;
      }
      const groups = new Set(f.claims.map(c => c.group));
      if (groups.size !== 1 || !f.claims.every(c => c.status === 'verified') || !base.gaps.includes(f.claims[0].group)) {
        pending.push(i + 1);
      } else if (f.severity === 'critical') critical.add(f.claims[0].group);
    });
    const deduction = scoreFindings(pending.map(n => findings[n - 1])).deduction + premium * critical.size;
    return { raw, pending, rejected, deduction, adjusted: raw === null ? null : base.rate - deduction };
  });
  const scores = values.map(v => v.adjusted);
  const spread = scores.includes(null) ? null : Math.max(...scores) - Math.min(...scores);
  return { values, spread, withinTarget: spread !== null && spread <= 5 && Math.min(...scores) > 0 && !base.unresolved.length };
}

// Greedy set cover over fixed probes. Resolve ties by probe position.
// Retain every edit behind a proposed assertion for independent review.
export function assertionsFor(matrix, budget) {
  const remaining = new Set(matrix.rows.filter(r => !r.failures));
  const assertions = [];
  while (remaining.size) {
    let position, hits = [];
    for (let i = 0; i < budget; i++) {
      const edits = [...remaining].filter(r => Object.hasOwn(r.delta, i));
      if (edits.length > hits.length) {
        hits = edits;
        position = i;
      }
    }
    if (!hits.length) break;
    assertions.push({ position, args: matrix.inputs[position], expected: matrix.baseline[position],
      edits: hits.map(r => ({ change: r.change, changed: r.delta[position] })) });
    for (const row of hits) remaining.delete(row);
  }
  return { assertions, missing: [...remaining].map(r => r.change) };
}
