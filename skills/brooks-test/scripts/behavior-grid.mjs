// Fixed input order makes omissions reproducible. A candidate input by itself
// says nothing about the contract or the correctness of an observation.
import assert from 'node:assert/strict';
import { fingerprint } from './portable-obligations.mjs';

export function gridInputs() {
  const inputs = [];
  for (const mode of [false, true]) {
    const add = (s, ignore = '') => inputs.push([s, '.', ignore, mode]);
    for (const a of ['A', 'Z', 'a', 'z', '0', '9']) {
      add(a);
      for (const b of ['A', 'a', '1']) add(a + b);
    }
    for (const s of [' ', '\t', '_', '-', '.']) {
      add(s + 'a' + s);
      for (const ignore of ['', s]) {
        inputs.push(['a' + s + 'b', '@', ignore, mode], [s + 'aB', '_', ignore, mode]);
      }
    }
    add('ABc');
  }
  return inputs;
}

// Accept literal JSON only. Never interpolate a report string into Go code.
export function witness({ riskCode, symptom }) {
  if (riskCode !== 'T5') return null;
  const arrays = [...symptom.matchAll(/`(\[[^\n`]*\])`/g)];
  if (arrays.length !== 1) return null;
  let row;
  try { row = JSON.parse(arrays[0][1]); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 6 || !row.every((x, i) =>
    i === 3 ? typeof x === 'boolean' : typeof x === 'string' && x.length <= 128 && !/[\uD800-\uDFFF]/u.test(x))) return null;
  return Buffer.byteLength(row[1]) === 1 && row[4] !== row[5] ? row : null;
}

export function compareGrid(bundle, pin) {
  assert.equal(fingerprint(bundle), pin, 'Evidence drift');
  const { rounds, observations, reference } = bundle;
  const { inputs, baseline, changes, tests } = observations;
  assert.deepEqual(tests, reference.tests);
  assert.ok(tests.length && reference.baseline.length && rounds.length);
  assert.equal(reference.changes.length, changes.length);
  assert.equal(changes.length, reference.baseline.length);
  assert.deepEqual(baseline.slice(0, changes.length), reference.baseline);
  const domain = gridInputs();
  const rows = rounds.flat().filter(Boolean);
  assert.deepEqual(inputs, [...domain, ...rows.map(r => r.slice(0, 4))]);
  assert.equal(baseline.length, changes.length + inputs.length);
  assert.ok(baseline.every(v => typeof v === 'string'));
  const deltas = changes.map((change, i) => {
    const indices = Object.keys(change).map(k => {
      assert.match(k, /^[1-9]\d*$/);
      assert.ok(+k <= baseline.length && typeof change[k] === 'string' && change[k] !== baseline[k - 1]);
      return Number(k);
    });
    const controls = indices.filter(n => n <= changes.length);
    assert.deepEqual(controls, [i + 1]);
    assert.deepEqual(reference.changes[i], { [i + 1]: change[i + 1] });
    return indices;
  });
  // A deterministic function must give the same output on repeated inputs.
  const seen = new Map();
  inputs.forEach((input, i) => {
    const key = fingerprint(input), n = i + changes.length + 1;
    const vector = [baseline[n - 1], ...changes.map(c => c[n] ?? baseline[n - 1])];
    if (seen.has(key)) assert.deepEqual(vector, seen.get(key), 'Conflicting repeated input');
    seen.set(key, vector);
  });
  const generated = deltas.map(indices => {
    const n = indices.find(j => j > changes.length && j <= changes.length + domain.length);
    return n ? n - changes.length : null;
  });
  let index = changes.length + domain.length;
  const reviews = rounds.map(round => {
    const caught = new Set(), matched = new Set();
    const claims = round.map(row => {
      if (!row) return { status: 'unmapped' };
      index++;
      if (row[4] !== baseline[index - 1]) return { status: 'wrong baseline' };
      const matches = [];
      changes.forEach((change, i) => {
        if (!Object.hasOwn(change, index)) return;
        caught.add(i + 1);
        if (change[index] === row[5]) matches.push(i + 1);
      });
      if (matches.length === 1) matched.add(matches[0]);
      return { status: matches.length === 1 ? 'unique output' : matches.length ? 'ambiguous' : 'outside panel', matches };
    });
    return { claims, caught: [...caught].sort((a, b) => a - b), matched: [...matched].sort((a, b) => a - b),
      assertionRate: 100 * caught.size / changes.length };
  });
  const byVariant = generated.map((input, i) => ({
    variant: i + 1, input, rounds: reviews.flatMap((r, j) => r.caught.includes(i + 1) ? [j + 1] : []),
  }));
  return { generated, reviews, byVariant, total: changes.length };
}

// Partition observed outcomes within one reviewed decision. Reachability by
// an assertion and independent identification of a cause are separate.
export function assessMatrix(matrix, pin, selections) {
  assert.equal(fingerprint(matrix), pin, 'Matrix drift');
  const { baseline, rows } = matrix;
  assert.ok(rows.length && baseline.length && baseline.every(s => typeof s === 'string'));
  const decisions = new Map(), unresolved = [], refuted = [];
  for (const [i, row] of rows.entries()) {
    assert.ok(Number.isSafeInteger(row.line) && row.line > 0 && typeof row.before === 'string' && row.before);
    assert.ok(Array.isArray(row.failed) && row.failed.every(name => typeof name === 'string' && name));
    assert.ok(row.delta && typeof row.delta === 'object' && !Array.isArray(row.delta));
    const keys = Object.keys(row.delta);
    for (const k of keys) {
      assert.match(k, /^(0|[1-9]\d*)$/);
      assert.ok(+k < baseline.length && typeof row.delta[k] === 'string' && row.delta[k] !== baseline[k]);
    }
    if (row.failed.length || row.agrees === false) { refuted.push(i + 1); continue; }
    if (!keys.length || row.agrees !== true) { unresolved.push(i + 1); continue; }
    const key = fingerprint([row.line, row.before, row.delta]);
    if (!decisions.has(key)) decisions.set(key, { members: [], indices: keys.map(Number) });
    decisions.get(key).members.push(i + 1);
  }
  const groups = [...decisions.values()];
  const hits = baseline.map(() => []);
  groups.forEach(({ indices }, j) => indices.forEach(i => hits[i].push(j + 1)));
  const unique = groups.map(g => g.indices.find(i => hits[i].length === 1) ?? null);
  const comparisons = selections.map(indices => {
    assert.ok(indices.every(i => Number.isSafeInteger(i) && i >= 0 && i < baseline.length));
    const caught = [...new Set(indices.flatMap(i => hits[i]))].sort((a, b) => a - b);
    return { caught, rate: !groups.length || unresolved.length ? null : 100 * caught.length / groups.length };
  });
  return { groups: groups.map(g => g.members), unique, comparisons, unresolved, refuted };
}
