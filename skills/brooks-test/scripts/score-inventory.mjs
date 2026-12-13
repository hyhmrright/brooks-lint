// Read-only T5 scoring. Inputs are observations, never runnable instructions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isStrictness, scoreFindings } from '../../brooks-health/scripts/score-dashboard.mjs';

// Preserve argument order but ignore object serialization order.
function hash(value) {
  const serialized = JSON.stringify(value, (_, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
  return createHash('sha256').update(serialized).digest('hex');
}
const text = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const grades = new Set(['critical', 'warning', 'suggestion']);
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

export function freeze({ preset = 'balanced', rows }) {
  assert.ok(isStrictness(preset) && Array.isArray(rows) && rows.length, 'Expected a preset and nonempty inventory');
  const ids = new Set(), changes = new Map(), contracts = new Map();
  for (const row of rows) {
    const { id, source, testHash, mutationHash, baseline, changed, obligation, contract, outcome, patch, args } = row;
    assert.ok(text(id) && !ids.has(id), 'Duplicate or missing decision');
    ids.add(id);
    assert.ok(text(source) && sha(testHash) && sha(mutationHash) &&
      source === rows[0].source && testHash === rows[0].testHash, 'Mixed or invalid scope');
    assert.ok(text(obligation) && text(contract), 'Missing reviewed obligation');
    if (contracts.has(obligation)) assert.equal(contracts.get(obligation), contract, 'Conflicting contract');
    contracts.set(obligation, contract);
    assert.ok(row.baselinePassed === true && typeof baseline === 'string' && typeof changed === 'string'
      && baseline !== changed, 'Expected a passing baseline and distinguishing outputs');
    assert.ok(Array.isArray(patch) && patch.length === 2 && patch.every(v => typeof v === 'string')
      && text(patch[0]) && patch[0] !== patch[1] && Array.isArray(args), 'Missing change or arguments');
    assert.ok(outcome === 'covered' ? text(row.assertion) : outcome === 'escape' && row.assertion == null,
      'Missing or conflicting assertion evidence');
    const identity = hash([obligation, patch, outcome, row.assertion]);
    if (changes.has(mutationHash)) assert.equal(changes.get(mutationHash), identity, 'Conflicting mutation');
    changes.set(mutationHash, identity);
  }
  return { preset, inventoryHash: hash([preset, [...rows].sort(byId)]), decisions: ids.size };
}

export function scoreInventory(inventory, checks) {
  const scope = freeze(inventory);
  const rows = [...inventory.rows].sort(byId);
  assert.ok(Array.isArray(checks) && checks.length >= 3, 'At least three independent checks required');
  const traces = new Set();
  const rounds = checks.map(check => {
    assert.equal(check.inventoryHash, scope.inventoryHash, 'Inventory drift');
    assert.ok(sha(check.trace) && !traces.has(check.trace), 'Invalid or repeated trace');
    traces.add(check.trace);
    const sorted = [...check.rows].sort(byId);
    assert.deepEqual(sorted.map(r => r.id), rows.map(r => r.id), 'Incomplete or repeated decisions');
    const errors = [], rejected = [], findings = new Map();
    for (const [i, row] of rows.entries()) {
      const vote = sorted[i];
      assert.ok(text(vote.evidence) && typeof vote.before === 'string' && typeof vote.after === 'string'
        && (grades.has(vote.status) || ['covered', 'current', 'unresolved'].includes(vote.status)), 'Malformed check');
      const exact = vote.before === row.baseline && vote.after === row.changed;
      if (row.outcome === 'covered') {
        if (vote.status !== 'covered' || !exact) rejected.push({ id: row.id, status: vote.status, exact, assertion: row.assertion });
        continue;
      }
      if (!exact || !grades.has(vote.status)) {
        errors.push({ id: row.id, reason: exact ? 'disposition' : 'output' });
        continue;
      }
      const prior = findings.get(row.obligation);
      if (prior && prior.severity !== vote.status) errors.push({ id: row.id, reason: 'grade' });
      else if (prior) prior.support.push(row.id);
      else findings.set(row.obligation, { id: row.obligation, severity: vote.status, support: [row.id] });
    }
    const ledger = [...findings.values()].sort(byId);
    return { trace: check.trace, errors, rejected, ledger,
      score: errors.length ? null : scoreFindings(ledger, scope.preset).score };
  });
  const complete = rounds.every(r => r.score !== null);
  const same = complete && rounds.every(r => hash(r.ledger) === hash(rounds[0].ledger));
  const scores = rounds.map(r => r.score);
  return { ...scope, rounds, range: complete ? Math.max(...scores) - Math.min(...scores) : null,
    reason: same ? null : complete ? 'grade disagreement' : 'incomplete evidence',
    score: same ? scores[0] : null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, checks] = process.argv.slice(2);
  assert.ok(file && process.argv.length <= 4, 'Expected inventory.json [checks.json]');
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  const result = checks ? scoreInventory(read(file), read(checks)) : freeze(read(file));
  console.log(JSON.stringify(result, null, 2));
  if (result.score === null) process.exitCode = 1;
}
