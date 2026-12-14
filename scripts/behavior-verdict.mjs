import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';

const key = JSON.stringify;
const unique = a => [...new Set(a)].sort();
const spread = values => Math.max(...values) - Math.min(...values);

// Membership and grades come from the experiment design, never a vote.
// Leave mixed findings intact. Keep their measured hits in the recall ledger.
export function reconcile(batches, verify, design) {
  assert.equal(batches.length, 3);
  const grades = new Map();
  for (const { id, behavior, severity } of design) {
    assert.ok(id && behavior && ['suggestion', 'warning', 'critical'].includes(severity));
    assert.ok(!grades.has(id));
    for (const g of grades.values()) if (g.behavior === behavior) assert.equal(g.severity, severity);
    grades.set(id, { behavior, severity });
  }
  const rounds = batches.map(batch => {
    const hits = [], statuses = [], pending = [], groups = new Map(), rawLabels = [];
    for (const f of batch) {
      const claims = f.riskCode === 'T5' ? f.probes.map(verify) : [];
      const members = claims.map(c => c.ids ?? (c.id ? [c.id] : []));
      const ids = unique(members.flat());
      ids.forEach(id => assert.ok(grades.has(id)));
      hits.push(...ids);
      statuses.push(...claims.map(c => c.status));
      rawLabels.push(key([f.riskCode, f.severity, ids, f.symptom]));
      if (!ids.length || members.some(xs => !xs.length) || f.severity === 'critical') {
        pending.push(f);
        continue;
      }
      for (const id of ids) {
        const { behavior, severity } = grades.get(id);
        if (!groups.has(behavior)) groups.set(behavior, { behavior, severity, observed: [], members: [] });
        const g = groups.get(behavior);
        g.observed.push(f.severity);
        g.members.push(id);
      }
    }
    const resolved = [...groups.values()];
    const identities = [
      ...resolved.map(g => key(['T5', g.behavior, g.severity])),
      ...pending.map(f => key([f.riskCode, f.severity, f.symptom])),
    ].sort();
    return { raw: scoreFindings(batch).score, rawLabels: rawLabels.sort(), identities, hits: unique(hits),
      statuses, pending: pending.length, resolved, adjusted: scoreFindings([...pending, ...resolved]).score };
  });
  const raw = rounds.map(r => r.raw), adjusted = rounds.map(r => r.adjusted);
  const union = unique(rounds.flatMap(r => r.hits));
  const stable = union.filter(id => rounds.every(r => r.hits.includes(id)));
  // A two-round discovery panel predicts a third, withheld round. Never
  // fill missing observations from another round or use this as acceptance.
  const pairs = rounds.map((held, i) => {
    const other = rounds.filter(r => r !== held);
    const seen = unique(other.flatMap(r => r.hits));
    const groups = unique(seen.map(id => grades.get(id).behavior));
    return { held: i + 1, seen, groups, missed: seen.filter(id => !held.hits.includes(id)),
      novel: held.hits.filter(id => !seen.includes(id)),
      measuredScore: scoreFindings(groups.map(behavior =>
        grades.get(seen.find(id => grades.get(id).behavior === behavior)))).score };
  });
  const same = unique(rounds.map(r => key(r.identities))).length === 1;
  const wrong = rounds.flatMap(r => r.statuses).filter(s => s === 'wrong expected').length;
  return { rounds, pairs, raw, adjusted, rawSpread: spread(raw), spread: spread(adjusted), union, stable, same, wrong,
    rawCollisions: collisions(rounds.map(r => ({ identities: r.rawLabels })), raw),
    collisions: collisions(rounds, adjusted),
    memberCollisions: collisions(rounds.map(r => ({ identities: r.hits })), adjusted) };
}

export function verdict(base, assisted, ids, arithmeticErrors) {
  const lost = base.union.filter(id => !assisted.union.includes(id));
  const stableLost = base.stable.filter(id => !assisted.stable.includes(id));
  const retained = unique([...base.union, ...assisted.union]);
  const missed = ids.filter(id => !assisted.stable.includes(id));
  const accepted = ids.length > 0 && !lost.length && !stableLost.length && !missed.length &&
    assisted.same && assisted.spread <= 5 && !arithmeticErrors && !assisted.wrong &&
    assisted.rounds.every(r => !r.pending);
  return { lost, stableLost, retained, missed, accepted };
}
