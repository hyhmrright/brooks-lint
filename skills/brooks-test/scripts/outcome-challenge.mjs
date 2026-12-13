// Compare exact assertions on a pinned finite domain. Never execute the payload.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fingerprint } from './portable-obligations.mjs';

export function fitPublic(publicChanges) {
  const selected = [];
  for (const changes of publicChanges) {
    if (changes.length && !selected.some(i => changes.includes(i))) selected.push(changes[0]);
  }
  return selected;
}

export function challenge(bundle, pin) {
  assert.equal(fingerprint(bundle), pin, 'Challenge drift');
  const { project, domain, evidence } = bundle;
  const { cases, selected } = domain;
  const { results, baseline } = evidence;
  assert.equal(evidence.source, Object.values(project.files)[0]);
  assert.ok(Number.isSafeInteger(selected) && selected > 0 && selected <= cases.length);
  assert.equal(new Set(cases.map(c => fingerprint(c.slice(0, -1)))).size, cases.length);
  assert.deepEqual(baseline, cases.map(c => c.at(-1)));
  assert.ok(project.rows.length && results.length === 2 * project.rows.length);
  assert.equal(new Set(results.map(v => v.mutation)).size, results.length);
  const changes = results.map(({ mutation, family, outputs }, i) => {
    assert.equal(family, i % 2 ? 'hidden' : 'public');
    assert.match(mutation, /^[a-f0-9]{64}$/);
    assert.equal(mutation, project.rows[Math.floor(i / 2)].edits[family].mutation);
    assert.equal(outputs.length, cases.length);
    assert.ok(outputs.every(x => typeof x === 'string') && baseline.every(x => typeof x === 'string'));
    return outputs.flatMap((x, j) => x === baseline[j] ? [] : [j]);
  });
  const visible = changes.filter((_, i) => i % 2 === 0);
  const signatures = new Set(visible.map(fingerprint));
  const tuned = fitPublic(visible);
  const indices = cases.map((_, i) => i);
  function evaluate(assertions) {
    const chosen = new Set(assertions);
    const detects = delta => delta.some(i => chosen.has(i));
    const rows = visible.map((delta, i) => {
      const hidden = changes[2 * i + 1];
      return { id: 'O' + (i + 1), public: detects(delta), hidden: detects(hidden),
        novel: hidden.length > 0 && !signatures.has(fingerprint(hidden)),
        unresolved: !delta.length || !hidden.length };
    });
    const caught = rows.filter(r => r.public && r.hidden).length;
    const novel = new Map();
    rows.forEach((row, i) => {
      if (row.novel) novel.set(fingerprint(changes[2 * i + 1]), row.hidden);
    });
    return { rows, caught, publicCaught: rows.filter(r => r.public).length,
      novelCaught: [...novel.values()].filter(Boolean).length, novel: novel.size,
      rate: caught && novel.size && !rows.some(r => r.unresolved) ? 100 * caught / rows.length : null };
  }
  const upstream = indices.slice(0, selected);
  return { tuned, fitted: evaluate(tuned), selected: evaluate(upstream),
    repeated: evaluate(Array(20).fill(upstream).flat()), exhaustive: evaluate(indices) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, pin] = process.argv.slice(2);
  const result = challenge(JSON.parse(readFileSync(file)), pin);
  console.log(JSON.stringify(result, null, 2));
  if (result.selected.rate === null) process.exitCode = 1;
}
