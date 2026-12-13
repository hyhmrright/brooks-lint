// Read-only reconciliation. Never execute patches or arguments from observations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { verifyInventory, revisit } from './behavior-inventory.mjs';

const hash = obj => createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const sha = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const text = s => typeof s === 'string' && s.trim().length;
const unique = values => new Set(values).size === values.length;

// Bind the denominator and search space independently of measured results.
export function protocolHash(run) {
  const cases = run.mutations.map(({ obligation, contract, site, patch, mutation, cases }) =>
    [obligation, contract, site, patch, mutation, cases]);
  return hash([run.repo, run.plan, run.implementation, run.tests, run.dependency,
    run.runtime, run.inputs, cases]);
}

export function verifyObligations(plan, run) {
  verifyInventory(plan);
  assert.ok(run.plan === plan.digest && plan.sources.length === 1 &&
    run.implementation === plan.sources[0][1] && sha(run.tests) && text(run.runtime) &&
    (run.dependency === null || sha(run.dependency)), 'Invalid scope');
  const scope = protocolHash(run);
  assert.equal(scope, run.protocol, 'Changed protocol');
  const { inputs, baseline, mutations } = run;
  assert.ok(Array.isArray(baseline.outputs) && Array.isArray(inputs) && inputs.length && unique(inputs.map(hash)));
  const tests = Object.keys(baseline.tests).sort();
  assert.ok(tests.length && tests.every(k => text(k) && baseline.tests[k] === 'passed') &&
    baseline.outputs.length === inputs.length, 'Incomplete or failing baseline');
  assert.ok(Array.isArray(mutations) && mutations.length && unique(mutations.map(m => m.mutation)), 'Repeated mutation');
  const groups = new Map();
  for (const m of mutations) {
    const site = plan.rows.find(row => row.id === m.site);
    assert.ok(site && sha(m.mutation) && m.mutation !== run.implementation &&
      Array.isArray(m.patch) && m.patch.length === 2 && m.patch[0] === site.text && typeof m.patch[1] === 'string' &&
      m.patch[1] !== site.text && text(m.obligation) && text(m.contract), 'Invalid change');
    assert.deepEqual(Object.keys(m.tests).sort(), tests, 'Test inventory drift');
    assert.ok(tests.every(k => ['passed', 'failed', 'BadData'].includes(m.tests[k])) &&
      Array.isArray(m.outputs) && m.outputs.length === inputs.length, 'Invalid observation');
    assert.ok(Array.isArray(m.cases) && m.cases.length && unique(m.cases.map(c => c.index)));
    const witnesses = [];
    for (const { index, expected } of m.cases) {
      assert.ok(Number.isInteger(index) && index >= 0 && index < inputs.length &&
        expected !== undefined && equal(baseline.outputs[index], expected), 'Oracle mismatch');
      if (!equal(expected, m.outputs[index])) witnesses.push({
        input: inputs[index], before: expected, after: m.outputs[index],
      });
    }
    const failures = tests.filter(k => m.tests[k] !== 'passed').map(k => ({ test: k, outcome: m.tests[k] }));
    const status = !witnesses.length ? 'unresolved' : failures.length ? 'caught' : 'escape';
    if (!groups.has(m.obligation)) groups.set(m.obligation, {
      obligation: m.obligation, contract: m.contract, checks: [],
    });
    const group = groups.get(m.obligation);
    assert.equal(group.contract, m.contract, 'Contract drift');
    group.checks.push({ site: m.site, mutation: m.mutation, status, failures, witness: witnesses[0] ?? null,
      distinguishingInputs: witnesses.length });
  }
  const rows = [...groups.values()];
  assert.ok(unique(rows.map(g => g.contract)), 'Repeated contract');
  for (const row of rows) {
    const states = row.checks.map(c => c.status);
    row.status = states.includes('escape') ? 'escape' : states.includes('unresolved') ? 'unresolved' : 'caught';
  }
  const controlled = rows.some(r => r.checks.some(c => c.status === 'caught'));
  const verified = rows.filter(r => r.status !== 'unresolved').length;
  const caught = rows.filter(r => r.status === 'caught').length;
  const normalized = controlled && verified ? 100 * caught / verified : null;
  return { scope, evidence: hash(run), runtime: run.runtime, controlled, verified, caught,
    escaped: verified - caught, unresolved: rows.length - verified, normalized, rows };
}

export function recheckReports(plan, run, reports) {
  const verified = verifyObligations(plan, run);
  assert.ok(reports.every(r => r.testHash === run.tests && text(r.report)), 'Report test scope drift');
  const { queue } = revisit(plan, reports.map(r => r.report));
  const reviewed = queue.map(({ row, observations }) => {
    const checks = verified.rows.flatMap(group => group.checks.filter(c => c.site === row.id)
      .map(check => ({ obligation: group.obligation, ...check })));
    const status = checks.some(c => c.status === 'escape') ? 'escape'
      : checks.some(c => c.status === 'caught') ? 'caught-example' : 'unresolved';
    return { site: row.id, line: row.line, status, observations, checks };
  });
  return { verified, reviewed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [planFile, observationsFile, reportsFile] = process.argv.slice(2);
  const plan = JSON.parse(readFileSync(planFile, 'utf8'));
  const observations = JSON.parse(readFileSync(observationsFile, 'utf8'));
  const result = reportsFile ? recheckReports(plan, observations, JSON.parse(readFileSync(reportsFile, 'utf8')))
    : verifyObligations(plan, observations);
  console.log(JSON.stringify(result, null, 2));
  const ledger = reportsFile ? result.verified : result;
  if (!ledger.controlled || ledger.unresolved) process.exitCode = 1;
}
