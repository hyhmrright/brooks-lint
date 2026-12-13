// Reconcile open reviews without treating omissions as negative votes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { scoreFindings, isStrictness } from '../../brooks-health/scripts/score-dashboard.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const grades = new Set(['critical', 'warning', 'suggestion']);
const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function scopeHash({ source, tests, preset = 'balanced' }) {
  assert.ok(sha(source) && sha(tests) && isStrictness(preset), 'Expected source and test digests and a preset');
  return hash([source, tests, preset]);
}

// Labels denote reviewed obligations. Wording, line numbers, severity and
// review frequency cannot prove equivalence. One finding may split into
// several claims and each claim keeps its own evidence.
export function reconcile({ scope, rounds, checks = [], additions = [] }) {
  const digest = scopeHash(scope);
  assert.ok(Array.isArray(rounds) && rounds.length);
  const traces = new Set(), issues = new Map();
  function accept(batch) {
    assert.equal(batch.scopeHash, digest, 'Stale review scope');
    assert.ok(sha(batch.trace) && !traces.has(batch.trace), 'Invalid or repeated trace');
    traces.add(batch.trace);
  }
  const raw = rounds.map(round => {
    accept(round);
    for (const [i, finding] of round.findings.entries()) {
      const { riskCode, severity, claims } = finding;
      assert.ok(/^T[1-6]$/.test(riskCode) && grades.has(severity) && Array.isArray(claims) && claims.length);
      for (const { obligation, evidence } of claims) {
        assert.ok(text(obligation) && text(evidence));
        const key = hash([digest, riskCode, obligation]);
        if (!issues.has(key)) issues.set(key, { key, riskCode, obligation, evidence: new Set(), refs: [], votes: [] });
        const issue = issues.get(key);
        issue.evidence.add(evidence);
        issue.refs.push({ trace: round.trace, finding: i + 1, severity });
      }
    }
    return scoreFindings(round.findings, scope.preset).score;
  });
  for (const addition of additions) {
    assert.equal(addition.scopeHash, digest, 'Stale evidence scope');
    assert.ok(issues.has(addition.key) && text(addition.evidence), 'Missing evidence binding');
    issues.get(addition.key).evidence.add(addition.evidence);
  }
  const ledger = [...issues.values()].sort((a, b) => a.key.localeCompare(b.key));
  for (const issue of ledger) {
    issue.evidence = [...issue.evidence].sort();
    issue.revision = hash([issue.key, issue.evidence]);
    issue.support = new Set(issue.refs.map(r => r.trace)).size;
  }
  const stale = [];
  for (const check of checks) {
    accept(check);
    const seen = new Set();
    assert.ok(Array.isArray(check.rows) && check.rows.length);
    for (const { key, revision, status, evidence } of check.rows) {
      assert.ok(issues.has(key) && !seen.has(key) && sha(revision), 'Unknown or repeated issue');
      seen.add(key);
      const issue = issues.get(key);
      assert.ok(text(evidence) && (grades.has(status) || ['dismissed', 'unresolved'].includes(status)));
      if (revision !== issue.revision) {
        stale.push({ trace: check.trace, key, revision });
        continue;
      }
      issue.votes.push({ trace: check.trace, status, evidence });
    }
  }
  const pending = [], active = [];
  for (const issue of ledger) {
    const statuses = new Set(issue.votes.map(v => v.status));
    issue.status = issue.votes.length < 3 ? 'pending'
      : statuses.size !== 1 ? 'disputed' : issue.votes[0].status;
    if (grades.has(issue.status)) active.push({ severity: issue.status });
    else if (issue.status !== 'dismissed') pending.push(issue.key);
  }
  // Review the entire union initially. Later passes can refresh only the
  // new or changed claims. Calling this function never starts a reviewer.
  const queue = ledger.filter(i => pending.includes(i.key))
    .map(({ key, revision, riskCode, obligation, evidence }) => ({ key, revision, riskCode, obligation, evidence }));
  // Sensitivity to observed votes only. Never turn the midpoint into a score.
  const alternatives = ledger.map(issue => issue.votes.map(({ status }) =>
    status === 'dismissed' ? 0 : grades.has(status) ? scoreFindings([{ severity: status }], scope.preset).deduction : null));
  const complete = ledger.length && rounds.length >= 3 &&
    alternatives.every(values => values.length >= 3 && !values.includes(null));
  const observedRange = complete ? [Math.max, Math.min].map(pick =>
    Math.max(0, 100 - alternatives.reduce((sum, values) => sum + pick(...values), 0))) : null;
  return { scopeHash: digest, observedRange, raw, range: Math.max(...raw) - Math.min(...raw), ledger, stale, queue,
    score: pending.length || !ledger.length || rounds.length < 3 ? null : scoreFindings(active, scope.preset).score };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 3, 'Expected review-history.json');
  const result = reconcile(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  console.log(JSON.stringify(result, null, 2));
  if (result.score === null) process.exitCode = 1;
}
