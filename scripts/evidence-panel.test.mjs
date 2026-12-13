import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inventory } from '../skills/brooks-test/scripts/behavior-inventory.mjs';
import { protocolHash, verifyObligations, recheckReports } from '../skills/brooks-test/scripts/verified-obligations.mjs';
import { extract } from './ast-panel.mjs';
import { generate } from './evidence-cases.mjs';
import { evaluate, observed, reconcile } from './evidence-panel.mjs';

const [go, newer, older] = observed();
const [goPlan, pyPlan] = JSON.parse(readFileSync(new URL('../evals/codex/behavior-plans.json', import.meta.url))).slice(2);
const result = (plan, run) => verifyObligations(plan, { ...run, protocol: protocolHash(run) });

test('Generation targets the actual operation, never a string or comment with the same expression', () => {
  const content = ['def want_bytes(s, encoding, errors):', '    # s.encode(encoding, errors)',
    '    marker = "s.encode(encoding, errors)"', '    return s.encode(encoding, errors)'].join('\n');
  const plan = inventory(extract([{ path: 'lib.py', content }]));
  const rows = generate(plan, content);
  assert.deepEqual(rows.map(r => r.obligation), ['encoding', 'errors']);
  assert.equal(rows[0].site, rows[1].site);
  assert.ok(rows.every(r => r.source.startsWith(content.slice(0, content.lastIndexOf('return')))));
  assert.throws(() => generate(plan, content + '\n'));
});

test('An escaping change survives a caught example of the same obligation', () => {
  const r = verifyObligations(goPlan, go);
  assert.deepEqual([r.verified, r.caught, r.escaped, r.normalized], [20, 8, 12, 40]);
  const invalid = r.rows.find(x => x.obligation === 'invalid');
  assert.equal(invalid.status, 'escape');
  assert.deepEqual(invalid.checks.map(c => c.status), ['caught', 'escape']);
  assert.equal(invalid.checks[0].failures[0].test, 'ExampleSplit');
  const masked = r.rows.find(x => x.obligation === 'upper-lower');
  assert.equal(masked.status, 'caught');
  assert.equal(masked.checks[0].witness.input, '414161');
});

test('Runtime-specific padding evidence leaves indeterminate outcomes outside the denominator', () => {
  const a = verifyObligations(pyPlan, newer), b = verifyObligations(pyPlan, older);
  assert.notEqual(a.scope, b.scope);
  assert.deepEqual([a.verified, a.escaped, a.unresolved, a.normalized], [8, 6, 1, 25]);
  assert.deepEqual([b.verified, b.escaped, b.unresolved], [9, 7, 0]);
  const padding = r => r.rows.find(x => x.obligation === 'decode-padding');
  assert.equal(padding(a).status, 'unresolved');
  assert.deepEqual(padding(b).checks.map(c => c.status), ['caught', 'escape']);
  assert.equal(padding(b).checks[0].failures[0].outcome, 'BadData');
});

test('Duplicate changes, stale scopes, bad oracles and incomplete runs cannot produce a score', () => {
  for (const change of [
    r => r.mutations.pop(),
    r => r.inputs.reverse(),
    r => { r.runtime = 'other'; },
    r => { r.tests = 'f'.repeat(64); },
    r => { r.baseline.tests.ExampleSplit = 'failed'; },
    r => { r.baseline.outputs[0] = ['wrong']; },
    r => { r.mutations[0].outputs.pop(); },
    r => { delete r.mutations[0].tests.ExampleSplit; },
    r => { r.mutations[0].tests.ExampleSplit = 'timeout'; },
  ]) {
    const bad = structuredClone(go);
    change(bad);
    assert.throws(() => verifyObligations(goPlan, bad));
  }
  assert.throws(() => recheckReports(goPlan, go, [{ testHash: newer.tests, report: 'different tests' }]),
    /Report test scope drift/);
  const duplicate = structuredClone(go);
  duplicate.mutations.push(duplicate.mutations[0]);
  assert.throws(() => result(goPlan, duplicate), /Repeated mutation/);
  const conflict = structuredClone(go);
  conflict.mutations[1].contract = 'other contract';
  assert.throws(() => result(goPlan, conflict), /Contract drift/);
  assert.throws(() => verifyObligations(pyPlan, go));
});

test('Denominator ignores irrelevant source sites and repeated witnesses, requires a positive control', () => {
  const extra = structuredClone(go);
  const copy = structuredClone(extra.mutations.find(m => m.obligation === 'digit'));
  copy.mutation = 'e'.repeat(64);
  copy.patch[1] = 'another restriction';
  extra.mutations.push(copy);
  assert.equal(result(goPlan, extra).normalized, 40);
  const inflated = structuredClone(goPlan);
  inflated.rows.push({ ...inflated.rows[0], id: 'b'.repeat(64), text: 'unrelated operation' });
  assert.throws(() => result(inflated, go), /Inventory changed/);
  const noControl = structuredClone(go);
  noControl.mutations.forEach(m => { m.tests.ExampleSplit = 'passed'; });
  assert.equal(result(goPlan, noControl).normalized, null);
  const reordered = structuredClone(go);
  reordered.mutations.reverse();
  assert.equal(result(goPlan, reordered).normalized, 40);
});

test('Frozen discovery comparison retains outside findings and never clears an entire disputed site', () => {
  const [a, b, c] = evaluate();
  assert.deepEqual(a.discovery.scores, [85, 55, 87]);
  assert.deepEqual(a.matched.map(m => m.length), [1, 8, 7]);
  assert.equal(a.additionalLeads.length, 4);
  assert.ok(a.outside[0].includes('empty'));
  assert.deepEqual(b.additionalLeads, []);
  assert.deepEqual(c.additionalLeads, ['decode-padding']);
  const { reviewed } = reconcile(0, go);
  assert.equal(reviewed.length, 24);
  assert.equal(reviewed.filter(r => r.status === 'escape').length, 5);
  assert.ok(reviewed.some(r => r.status === 'unresolved' && !r.checks.length));
});
