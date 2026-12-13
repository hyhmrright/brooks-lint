// A trusted pin binds both the evidence and the reviewed partition of edit indices.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { extract, fingerprint } from './portable-obligations.mjs';

export function decisionCoverage(run, partition, pin) {
  assert.equal(fingerprint([run, partition]), pin, 'Evidence or decision mapping drift');
  const { obligations, unresolved } = extract(run, partition.scope);
  const status = new Map(unresolved.map(id => [id, 'unknown']));
  for (const { members } of obligations) {
    for (const { edit, detected } of members) status.set(edit.mutation, detected ? 'caught' : 'escaped');
  }
  const used = new Set();
  const rows = Object.entries(partition.decisions).map(([label, indices]) => {
    assert.ok(label && label.trim() === label && Array.isArray(indices) && indices.length);
    const outcomes = indices.map(i => {
      assert.ok(Number.isSafeInteger(i) && i >= 0 && i < status.size && !used.has(i), 'Invalid or repeated edit');
      used.add(i);
      return status.get(run.plan.edits[i].mutation);
    });
    const state = outcomes.includes('escaped') ? 'escaped' : outcomes.includes('unknown') ? 'unknown' : 'caught';
    return { label, indices, state };
  });
  assert.equal(used.size, status.size, 'Incomplete mapping');
  const count = state => rows.filter(r => r.state === state).length;
  const caught = count('caught'), escaped = count('escaped'), unknown = count('unknown');
  const rejected = run.rejected ?? [];
  assert.ok(Array.isArray(rejected));
  const complete = caught > 0 && !rejected.length && !unresolved.length;
  return { rows, caught, escaped, unknown, unresolved, rejected,
    rate: complete ? 100 * caught / rows.length : null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, mapping, pin] = process.argv.slice(2);
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  const result = decisionCoverage(read(file), read(mapping), pin);
  console.log(JSON.stringify(result, null, 2));
  if (result.rate === null) process.exitCode = 1;
}
