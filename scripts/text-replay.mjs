import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects } from './text-design.mjs';
import { domain, mutations, unique } from './text-probes.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { assertionsFor } from './duty-contrast.mjs';

// Only the three pinned, reviewed snapshots. No external module resolution.
// Synchronous adapters count every upstream assertion, even after a failure.
function measure(index, source, tests, inputs) {
  let failures = 0, count = 0;
  const equal = (a, b) => {
    assert.equal(typeof a, 'string');
    assert.equal(typeof b, 'string');
    count++;
    if (a !== b) failures++;
  };
  const group = (_, fn) => fn();
  const context = { module: {}, describe: group, it: group, assert: { equal },
    test: (_, fn) => fn({ is: equal }) };
  const code = source.replace(/^export (?:default )?/gm, '');
  const suite = index === 2 ? 'var normalize = module.exports;\n' + tests.slice(tests.indexOf("describe('normalize-path'")) :
    tests.replace(/^import .*$/gm, '');
  runInNewContext(code + '\n' + suite, context, { timeout: 2000 });
  assert.equal(count, [4, 18, 37][index]);
  const outputs = inputs.map(args => {
    const value = index === 0 ? context.slash(...args) : index === 2 ? context.normalize(...args) :
      (args[0] === 'dedent' ? context.dedent : context.stripIndent)(args[1]);
    assert.equal(typeof value, 'string');
    return value;
  });
  return { outputs, failures };
}

export function replay(parent, index, extra = [], followup = false) {
  const p = projects[index];
  const [{ content: source }, { content: tests }] = snapshot(parent, p);
  const grid = domain(p.entry, followup);
  const inputs = unique([...grid, ...extra]);
  const { outputs: baseline, failures } = measure(index, source, tests, inputs);
  assert.equal(failures, 0);
  const rows = mutations(source, followup).map(edit => {
    const lines = source.split('\n');
    lines[edit.line - 1] = edit.replacement;
    const measured = measure(index, lines.join('\n'), tests, inputs);
    const delta = {};
    measured.outputs.forEach((x, i) => { if (x !== baseline[i]) delta[i] = x; });
    return { ...edit, failures: measured.failures, delta };
  });
  return compact({ inputs, baseline, rows }, grid.length, extra);
}

export function compact(matrix, size, extra) {
  const { inputs, baseline, rows } = matrix;
  // Store all model probes plus a distinguishing example per variant and
  // the greedy cover. Pin every omitted observation in the digest.
  const keep = new Set(assertionsFor(matrix, size).assertions.map(a => a.position));
  for (const r of rows) {
    const first = Object.keys(r.delta)[0];
    if (first !== undefined) keep.add(Number(first));
  }
  for (const args of extra) keep.add(inputs.findIndex(x => JSON.stringify(x) === JSON.stringify(args)));
  const pos = [...keep].sort((a, b) => a - b);
  assert.ok(!keep.has(-1));
  return { digest: hash(JSON.stringify(matrix)), size, budget: pos.filter(i => i < size).length,
    inputs: pos.map(i => inputs[i]), baseline: pos.map(i => baseline[i]),
    rows: rows.map(r => ({ ...r, delta: Object.fromEntries(pos.flatMap((k, j) =>
      Object.hasOwn(r.delta, k) ? [[j, r.delta[k]]] : [])) })) };
}
