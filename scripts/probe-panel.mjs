import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { reconcileProbes } from './reconcile-test-probes.mjs';

// Restore witness identities before comparing votes across permutations.
export function comparePanel({ runs, observations, order, checklist, promptHash }) {
  assert.deepEqual(runs.map(r => [r.index, r.round]), [[0, 1], [0, 2], [0, 3]]);
  assert.equal(digest(JSON.stringify(runs.map(r => r.prompt))), promptHash);
  assert.equal(new Set(runs.map(r => r.trace)).size, 3);
  const candidates = observations.map(o => o.id);
  const checks = runs.map(({ round, trace, input, rows }) => {
    assert.match(trace, /^[a-f0-9]{64}$/);
    assert.equal(input, digest(checklist(round)));
    const sequence = order(round);
    return { reversed: false, rows: rows.map(row => {
      assert.ok(Number.isInteger(row.id) && sequence[row.id - 1]);
      return { ...row, id: candidates.indexOf(sequence[row.id - 1].id) + 1 };
    }) };
  });
  const pairs = checks.slice(1).map(second => reconcileProbes({ candidates, first: checks[0], second, observations }));
  const decisions = observations.map(({ id, outcome }, i) => {
    const votes = [pairs[0][i].first, ...pairs.map(p => p[i].second)];
    const hold = pairs.some(p => p[i].conflict || p[i].reason);
    return { id, outcome, votes, hold };
  });
  return { checks, decisions };
}
