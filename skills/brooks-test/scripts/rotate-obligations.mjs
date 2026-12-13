// Rotate complete behavioral signatures together, across all mutation families.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extract } from './portable-obligations.mjs';

// Shared witnesses must stay in one fold. They can still describe different
// failures. Preserve the full output vector and decision line as review evidence.
export function evidenceGroups(run, pin) {
  const { obligations } = extract(run, pin);
  const outputs = new Map(run.variants.map(v => [v.mutation, v.outputs]));
  return obligations.map(({ id, members }) => {
    const groups = new Map();
    for (const { edit, detected } of members) {
      assert.ok(Number.isSafeInteger(edit.line) && edit.line > 0);
      const key = JSON.stringify([edit.line, outputs.get(edit.mutation)]);
      if (!groups.has(key)) groups.set(key, { line: edit.line, mutations: [], caught: true });
      const group = groups.get(key);
      group.mutations.push(edit.mutation);
      group.caught &&= detected;
    }
    return { id, candidates: [...groups.values()] };
  });
}

export function rotate(run, pin, seed) {
  const { obligations, unresolved } = extract(run, pin);
  assert.ok(typeof seed === 'string' && /^[a-f0-9]{64}$/.test(seed), 'Expected a 32-byte hex seed');
  assert.ok(obligations.length >= 3, 'Need three distinct observed signatures');
  const rank = id => createHmac('sha256', Buffer.from(seed, 'hex')).update(id).digest('hex');
  const ordered = obligations.map(g => [rank(g.id), g]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const folds = [0, 1, 2].map(fold => {
    const publicGroups = [], hidden = [];
    ordered.forEach(([, group], i) => (i % 3 === fold ? hidden : publicGroups).push(group));
    // Simulate fitting exact assertions using public evidence only.
    const assertions = new Set();
    const covered = g => g.changed.some(i => assertions.has(i));
    for (const group of publicGroups) if (!covered(group)) assertions.add(group.changed[0]);
    assert.ok(publicGroups.every(covered));
    return { withheld: hidden.map(g => g.id), assertions: [...assertions],
      fittedCaught: hidden.filter(covered).length,
      nativeCaught: hidden.filter(g => g.members.every(m => m.detected)).length };
  });
  return { folds, evidence: evidenceGroups(run, pin), total: obligations.length, unresolved: unresolved.length, rejected: run.rejected?.length ?? 0,
    fittedCaught: folds.reduce((n, f) => n + f.fittedCaught, 0),
    nativeCaught: folds.reduce((n, f) => n + f.nativeCaught, 0) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, pin] = process.argv.slice(2);
  const result = rotate(JSON.parse(readFileSync(file, 'utf8')), pin, readFileSync(0, 'utf8').trim());
  console.log(JSON.stringify(result, null, 2));
  if (result.rejected || result.unresolved || !result.nativeCaught) process.exitCode = 1;
}
