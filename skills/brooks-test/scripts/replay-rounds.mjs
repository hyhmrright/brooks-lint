import assert from 'node:assert/strict';

const scalar = x => x === null || typeof x === 'boolean' ||
  (typeof x === 'string' && x.length <= 128 && !/[\uD800-\uDFFF]/u.test(x)) ||
  (Number.isFinite(x) && Math.abs(x) <= Number.MAX_SAFE_INTEGER && !Object.is(x, -0));

// Deliberately narrower than the languages. Keep unsupported findings for review.
export function literalClaim({ riskCode, symptom }, entry) {
  if (riskCode !== 'T5') return null;
  const spans = [...symptom.matchAll(/`(\[[^\n`]*\])`/g)];
  if (spans.length !== 1 || spans[0][1].length > 1024) return null;
  let row;
  try { row = JSON.parse(spans[0][1]); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 3) return null;
  const [args, original, changed] = row;
  if (!Array.isArray(args) || !args.every(scalar) || !scalar(original) || !scalar(changed) || original === changed) return null;
  if ((entry === 'booleanize' || entry === 'single-string') && args.length === 1 && typeof args[0] === 'string') return row;
  if (entry === 'toInt' && [1, 2].includes(args.length) &&
      (args.length === 1 || args[1] === null || Number.isFinite(args[1]))) return row;
  return null;
}

// IDs come from reviewed adapters. Multiple findings in a round are one vote.
// Retain source coordinates even when the same assertion appears twice.
export function mergeRounds(ids, rounds) {
  assert.ok(new Set(ids).size === ids.length && rounds.length >= 2);
  const groups = ids.map(id => ({ id, rounds: [], refs: [] }));
  const pending = [];
  rounds.forEach((claims, r) => claims.forEach(({ matches, status }, f) => {
    const ref = [r + 1, f + 1];
    if (matches?.length !== 1) {
      pending.push({ ref, status, matches });
      return;
    }
    const group = groups[ids.indexOf(matches[0])];
    assert.ok(group, 'Unknown change');
    group.refs.push(ref);
    if (group.rounds.at(-1) !== r + 1) group.rounds.push(r + 1);
  }));
  const counts = rounds.map((_, i) => groups.filter(g => g.rounds.includes(i + 1)).length);
  const union = groups.filter(g => g.refs.length);
  return { union, pending, counts, common: union.filter(g => g.rounds.length === rounds.length).map(g => g.id),
    missed: groups.filter(g => !g.refs.length).map(g => g.id) };
}

export function replayInputs(policies, rounds, extra = []) {
  const args = [...policies.map(p => p[3]), ...extra, ...rounds.flat().filter(Boolean).map(c => c[0])];
  return [...new Map(args.map(a => [JSON.stringify(a), a])).values()];
}

export function compareRounds(policies, rounds, matrix, extra = []) {
  const { inputs, baseline, rows } = matrix;
  assert.deepEqual(inputs, replayInputs(policies, rounds, extra));
  assert.equal(inputs.length, baseline.length);
  const valid = v => scalar(v) || (v && typeof v === 'object' && Object.keys(v).length === 1 &&
    ['NaN', 'Infinity', '-Infinity', '-0'].includes(v.special));
  const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  assert.ok(rows.length && baseline.every(valid));
  assert.deepEqual(rows.map(r => r.id), policies.map(p => p[0]));
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length, 'Duplicate policy');
  const keys = inputs.map(a => JSON.stringify(a));
  const index = args => keys.indexOf(JSON.stringify(args));
  const controls = policies.map(p => index(p[3]));
  rows.forEach(({ failures, outputs }, i) => {
    assert.ok(Number.isSafeInteger(failures) && failures >= 0);
    assert.ok(outputs.length === inputs.length && outputs.every(valid));
    assert.equal(baseline[controls[i]], policies[i][4], 'Contract control drift');
    assert.notEqual(outputs[controls[i]], baseline[controls[i]], 'Undistinguished policy');
  });
  const open = rows.filter(row => !row.failures);
  const claims = rounds.map(round => round.map(claim => {
    if (!claim) return { status: 'unsupported' };
    const [args, original, changed] = claim;
    const k = index(args);
    if (baseline[k] !== original) return { status: 'wrong baseline' };
    const matches = open.filter(r => r.outputs[k] === changed).map(r => r.id);
    const status = matches.length === 1 ? 'unique' : matches.length ? 'ambiguous' :
      rows.some(r => r.outputs[k] === changed) ? 'matches protected output' : 'outside panel';
    return { status, matches, k };
  }));
  // Suite protection is independent of report count. Counterfactual additions
  // use only checked expected values and never modify the baseline score.
  const coverage = indices => {
    const caught = rows.filter(r => r.failures || indices.some(k => differs(r.outputs[k], baseline[k]))).map(r => r.id);
    return { caught, score: 100 * caught.length / rows.length };
  };
  const additions = claims.map(round => round.filter(c => c.matches?.length).map(c => c.k));
  const verified = claims.map(round => round.filter(c => c.k !== undefined).map(c => c.k));
  return { claims, merged: mergeRounds(open.map(r => r.id), claims),
    suite: coverage([]), transferred: coverage(extra.slice(0, rows.length).map(index)),
    rotated: coverage(extra.map(index)),
    partial: coverage(controls.slice(0, Math.ceil(rows.length / 2))), full: coverage(controls),
    assertions: coverage(verified.flat()),
    augmented: additions.map(coverage), combined: coverage(additions.flat()) };
}

// Compare exactly the same assertions on two mutation sets. Both versions
// must be detected for a policy to count. Never average variant counts.
export function pairedProtection(original, alternate) {
  const ids = original.full.caught;
  assert.deepEqual(ids, alternate.full.caught);
  const both = (a, b) => {
    const caught = ids.filter(id => a.caught.includes(id) && b.caught.includes(id));
    return { caught, score: 100 * caught.length / ids.length };
  };
  return {
    suite: both(original.suite, alternate.suite),
    originalControls: both(original.full, alternate.transferred),
    rotatedControls: both(original.rotated, alternate.rotated),
    reportAssertions: both(original.assertions, alternate.assertions),
  };
}
