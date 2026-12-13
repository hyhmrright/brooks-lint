// Rotate distinguishing sets together, but preserve individual failure modes.
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fingerprint } from './portable-obligations.mjs';
import { fitPublic } from './outcome-challenge.mjs';

export function rotateOutcomes(bundle, pin, seed) {
  assert.equal(fingerprint(bundle), pin, 'Evidence drift');
  assert.match(seed, /^[a-f0-9]{64}$/);
  const { project, domain: { cases, selected }, evidence: { baseline, results, source } } = bundle;
  assert.equal(source, Object.values(project.files)[0]);
  assert.ok(Number.isSafeInteger(selected) && selected > 0 && selected <= cases.length);
  assert.equal(new Set(cases.map(c => fingerprint(c.slice(0, -1)))).size, cases.length);
  assert.deepEqual(baseline, cases.map(c => c.at(-1)));
  assert.ok(baseline.every(x => typeof x === 'string'));
  assert.equal(results.length, project.rows.length * 3);
  assert.equal(new Set(results.map(r => r.mutation)).size, results.length);

  const decisions = new Map(), signatures = new Map(), unresolved = [];
  for (const [i, { mutation, family, outputs }] of results.entries()) {
    const row = project.rows[Math.floor(i / 3)];
    assert.equal(family, ['public', 'hidden', 'alternate'][i % 3]);
    assert.match(mutation, /^[0-9a-f]{64}$/);
    assert.equal(mutation, row.edits[family].mutation);
    assert.equal(outputs.length, baseline.length);
    assert.ok(outputs.every(x => typeof x === 'string'));
    const { decision } = row;
    assert.ok(decision.length === 2 && decision.every(Number.isSafeInteger) &&
      decision[0] >= 0 && decision[1] > decision[0]);
    const id = fingerprint([source, project.entry, decision]);
    if (!decisions.has(id)) decisions.set(id, { decision, failures: new Map() });
    const { failures } = decisions.get(id);
    const key = fingerprint(outputs);
    if (!failures.has(key)) failures.set(key, []);
    failures.get(key).push(i);
    const changed = outputs.flatMap((v, j) => v === baseline[j] ? [] : [j]);
    if (!changed.length) { unresolved.push(i); continue; }
    const signature = fingerprint(changed);
    if (!signatures.has(signature)) signatures.set(signature, { signature, changed, members: [] });
    signatures.get(signature).members.push(i);
  }

  assert.ok(signatures.size >= 3, 'Insufficient distinct signatures');
  const fresh = [...signatures.values()].filter(g => g.members.every(i => results[i].family === 'alternate'));
  const prior = [...signatures.values()].filter(g => !fresh.includes(g));
  const legacyFit = fitPublic(prior.map(g => g.changed));
  const rank = g => createHmac('sha256', Buffer.from(seed, 'hex')).update(source + g.signature).digest('hex');
  const ordered = [...signatures.values()].map(g => [rank(g), g])
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, g]) => g);
  const folds = [0, 1, 2].map(fold => {
    const visible = ordered.filter((_, i) => i % 3 !== fold);
    const hidden = ordered.filter((_, i) => i % 3 === fold);
    const fitted = fitPublic(visible.map(g => g.changed));
    const caught = g => g.changed.some(i => fitted.includes(i));
    assert.ok(visible.every(caught));
    return { fitted, withheld: hidden.map(g => g.members), fittedCaught: hidden.filter(caught).length,
      selectedCaught: hidden.filter(g => g.changed.some(i => i < selected)).length };
  });
  const groups = [...decisions.values()].map(({ decision, failures }) => {
    const modes = [...failures.values()];
    return { decision, modes, protected: modes.every(([i]) =>
      results[i].outputs.slice(0, selected).some((v, j) => v !== baseline[j])) };
  });
  const protectedCount = groups.filter(g => g.protected).length;
  return { groups, unresolved, folds, signatures: ordered.length,
    fresh: fresh.map(g => g.members),
    legacyFitCaught: fresh.filter(g => g.changed.some(i => legacyFit.includes(i))).length,
    fittedCaught: folds.reduce((n, f) => n + f.fittedCaught, 0),
    selectedCaught: folds.reduce((n, f) => n + f.selectedCaught, 0),
    protection: !unresolved.length && protectedCount ? 100 * protectedCount / groups.length : null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, pin] = process.argv.slice(2);
  if (file === '--seed') {
    console.log(randomBytes(32).toString('hex'));
    process.exit(0);
  }
  const result = rotateOutcomes(JSON.parse(readFileSync(file)), pin, readFileSync(0, 'utf8').trim());
  console.log(JSON.stringify(result, null, 2));
  if (result.protection === null) process.exitCode = 1;
}
