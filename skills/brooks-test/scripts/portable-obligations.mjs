// Read-only scoring of a fixed, independently specified finite input domain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { hash } from './portable-probes.mjs';

const digest = obj => hash(JSON.stringify(obj));
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const valid = x => ['boolean', 'string'].includes(typeof x) || Number.isFinite(x);
const unique = values => new Set(values).size === values.length;

// Pin source, generated changes, inputs, specification, tests and all observations.
// Hold this fingerprint outside the file being evaluated.
export function fingerprint(run) {
  return digest(run);
}

export function extract(run, pin) {
  assert.ok(sha(pin) && fingerprint(run) === pin, 'Evidence drift');
  const { plan, tests, domain, expected, baseline, variants } = run;
  assert.ok(sha(plan.source) && sha(tests) && plan.edits.length && plan.edits.length === variants.length);
  assert.ok(domain.length && domain.every(args => Array.isArray(args) && args.every(x => x === null || valid(x))) &&
    unique(domain.map(digest)), 'Invalid or repeated input');
  assert.ok(expected.length === domain.length && expected.every(valid));
  assert.ok(Number.isSafeInteger(baseline.count) && baseline.count > 0 && baseline.failed === 0);
  assert.deepEqual(baseline.outputs, expected, 'Baseline contradicts oracle');
  assert.ok(unique(variants.map(v => v.mutation)), 'Repeated change');
  const groups = new Map(), unresolved = [];
  for (const [i, variant] of variants.entries()) {
    const edit = plan.edits[i];
    assert.ok(sha(edit.mutation) && edit.mutation === variant.mutation && edit.mutation !== plan.source);
    assert.ok(variant.count === baseline.count && Number.isSafeInteger(variant.failed) &&
      variant.failed >= 0 && variant.failed <= variant.count, 'Incomplete suite');
    assert.ok(variant.outputs.length === domain.length && variant.outputs.every(valid));
    const changed = expected.flatMap((value, j) => variant.outputs[j] === value ? [] : [j]);
    if (!changed.length) {
      unresolved.push(edit.mutation);
      continue;
    }
    const id = digest([plan.source, changed.map(j => [domain[j], expected[j]])]);
    if (!groups.has(id)) groups.set(id, { id, changed, members: [] });
    const first = changed[0];
    groups.get(id).members.push({ edit, input: domain[first], expected: expected[first],
      observed: variant.outputs[first], detected: variant.failed > 0 });
  }
  const obligations = [...groups.values()];
  return { obligations, unresolved, scope: pin };
}

// Control arms replay exact assertions against observed outputs. The upstream
// arm uses only the native test results. Additional inputs cannot remove a failure.
export function measure(run, pin, { upstream = true, assertions = [] } = {}) {
  const { obligations, unresolved } = extract(run, pin);
  assert.ok(typeof upstream === 'boolean' && assertions.every(i =>
    Number.isSafeInteger(i) && i >= 0 && i < run.domain.length), 'Out-of-domain assertion');
  const added = new Set(assertions);
  const protectedIds = obligations.filter(g => g.changed.some(i => added.has(i)) ||
    (upstream && g.members.every(m => m.detected))).map(g => g.id);
  const total = obligations.length, caught = protectedIds.length;
  return { total, caught, unresolved: unresolved.length, controlled: caught > 0,
    rate: total ? 100 * caught / total : null, protectedIds };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const split = args[0] === '--challenge';
  const [file, pin] = split ? args.slice(1) : args;
  const run = JSON.parse(readFileSync(file, 'utf8'));
  if (split) {
    const result = challenge(run, pin);
    const rejected = run.rejected ?? [];
    console.log(JSON.stringify({ ...result, rejected }, null, 2));
    if (rejected.length || !result.novel || [result.visible, result.withheld].some(a => !a.controlled || a.unresolved)) {
      process.exitCode = 1;
    }
  } else {
    const result = measure(run, pin);
    console.log(JSON.stringify({ ...extract(run, pin), result }, null, 2));
    if (!result.controlled || result.unresolved || run.rejected?.length) process.exitCode = 1;
  }
}

// Keep branch coverage and independently withheld change families separate.
// A shared signature is visible to both arms and is not a novel challenge.
export function challenge(run, pin) {
  extract(run, pin);
  const kinds = run.plan.edits.map(e => e.kind);
  assert.ok(kinds.every(k => ['branch', 'omit', 'swap'].includes(k)));
  function arm(visible) {
    const keep = (_, i) => (kinds[i] === 'branch') === visible;
    const sample = { ...run, plan: { ...run.plan, edits: run.plan.edits.filter(keep) },
      variants: run.variants.filter(keep) };
    const key = fingerprint(sample);
    const { obligations } = extract(sample, key);
    return { obligations, score: options => {
      const { protectedIds, ...summary } = measure(sample, key, options);
      return summary;
    } };
  }
  const visible = arm(true), withheld = arm(false);
  const signatures = new Set(visible.obligations.map(g => g.id));
  const novel = withheld.obligations.filter(g => !signatures.has(g.id));
  // Adversarial control. Pick assertions using only public differences, in plan order.
  const assertions = [];
  for (const g of visible.obligations) {
    if (!assertions.some(i => g.changed.includes(i))) assertions.push(g.changed[0]);
  }
  const replay = indices => [visible, withheld].map(a => a.score({ upstream: false, assertions: indices }).rate);
  const escapes = novel.filter(g => g.members.some(m => !m.detected));
  return { visible: visible.score(), withheld: withheld.score(), novel: novel.length,
    escaped: escapes.length, examples: escapes.map(g => g.members.find(m => !m.detected)),
    assertions, tuned: replay(assertions), repeated: replay(Array(20).fill(assertions).flat()),
    exhaustive: replay(run.domain.map((_, i) => i)), empty: replay([]) };
}
