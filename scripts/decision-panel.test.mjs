import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generate } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { readFileSync } from 'node:fs';
import { decisionCoverage } from '../skills/brooks-test/scripts/decision-coverage.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { comparison, delimiterWitness, replay } from './decision-panel.mjs';

test('join probes isolate default, explicit delimiter and falsy handling', t => {
  const ts = process.env.BROOKS_TEST_TYPESCRIPT;
  if (!ts) return t.skip('Set BROOKS_TEST_TYPESCRIPT to a trusted compiler');
  const source = 'function f(a,d){ /* é */ a.join(d ?? "-"); a.join(d || "-"); a.join(d ?? ""); a.join(d ?? g()); }';
  const edits = generate('x.ts', source, 'f', ts, 'effects').edits;
  assert.deepEqual(edits.map(e => [e.op, e.replacement]), [
    ['d ?? "-"', '(d)'], ['d ?? "-"', '("-")'], ['??', '||'],
    ['d ?? ""', '(d)'], ['d ?? ""', '("")'],
  ]);
  for (const { start, op } of edits) assert.equal(Buffer.from(source).subarray(start, start + op.length).toString(), op);
});

test('a caught override cannot mask an escaping empty override', () => {
  const [url, upstream, added] = comparison();
  assert.deepEqual([url.decisions.caught, url.decisions.escaped, url.decisions.unknown], [17, 1, 2]);
  assert.equal(url.decisions.rate, null);
  assert.deepEqual(upstream.failures, [13, 14, 0]);
  assert.deepEqual(added.failures, [13, 15, 1]);
  assert.equal(upstream.signatures.caught, 2);
  assert.equal(upstream.signatures.total, 3);
  assert.equal(upstream.decisions.rate, 50);
  assert.equal(added.decisions.rate, 100);
});

test('decision partitions must be complete, unique and externally pinned', () => {
  const run = JSON.parse(readFileSync(new URL('../evals/codex/decision-effects.json', import.meta.url)));
  const mapping = { scope: fingerprint(run), decisions: { fallback: [0], override: [1, 2] } };
  const pin = fingerprint([run, mapping]);
  mapping.decisions.override.pop();
  assert.throws(() => decisionCoverage(run, mapping, pin), /drift/);
  assert.throws(() => decisionCoverage(run, mapping, fingerprint([run, mapping])), /Incomplete mapping/);
  mapping.decisions.override.push(0, 2);
  assert.throws(() => decisionCoverage(run, mapping, fingerprint([run, mapping])), /repeated/);
  mapping.decisions.override = [1, 2];
  run.variants.forEach(v => { v.failed = 0; });
  mapping.scope = fingerprint(run);
  assert.equal(decisionCoverage(run, mapping, fingerprint([run, mapping])).rate, null);
});

test('blind reports preserve raw spreads and bind all three delimiter witnesses', () => {
  const [url, casing] = replay();
  assert.deepEqual([url.spread, casing.spread], [10, 11]);
  assert.equal(url.arithmeticErrors + casing.arithmeticErrors, 0);
  assert.deepEqual(casing.matches, Array(3).fill([{
    mutation: '7e409b7c5e2552ced965b8d4fb5f87e984824692e266276356976f542637910c', input: 9,
  }]));
});

test('mismatched output, repeated operator, and caught edits cannot confirm an escape', () => {
  const read = name => JSON.parse(readFileSync(new URL('../evals/codex/decision-' + name + '.json', import.meta.url)));
  const run = read('effects');
  const symptom = 'Change `??` to `||` at `noCase("FooBar", { delimiter: "" })` from `"foobar"` to `"foo bar"`';
  const finding = { riskCode: 'T5', symptom };
  assert.equal(delimiterWitness(finding, run).input, 5);
  assert.equal(delimiterWitness({ ...finding, symptom: symptom.replace('foo bar', 'foo-bar') }, run), null);
  assert.equal(delimiterWitness({ ...finding, symptom: symptom + ' `??`' }, run), null);
  assert.equal(delimiterWitness(finding, read('strengthened')), null);
});
