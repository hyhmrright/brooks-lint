import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { design, evaluateRuns, panel } from './discovery-panel.mjs';
import { assertionsFor, protection } from './duty-contrast.mjs';
import { bind } from './discovery-grid.mjs';
import { load } from './equivalence-panel.mjs';
import { proposals } from './entry-candidates.mjs';
import { entryFirst, scopes } from './discovery-design.mjs';

const union = (...lists) => [...new Set(lists.flat())].sort();
const minus = (left, right) => left.filter(x => !right.includes(x));

// Only count a diagnosis for a reviewed change with an actual observation.
// A shared duty label cannot hide different edits within the same group.
export function audit(rows, rounds, scores) {
  assert.equal(rounds.length, scores.length);
  const gaps = rows.filter(r => !r.failures && Object.keys(r.delta).length);
  const byChange = new Map(gaps.map(r => [r.change, r.group]));
  assert.equal(byChange.size, gaps.length);
  const duties = union(gaps.map(r => r.group));
  const signatures = rounds.map(list => {
    const edits = union(list);
    assert.ok(edits.every(change => byChange.has(change)));
    const groups = union(edits.map(c => byChange.get(c)));
    return { edits, groups, missing: minus(duties, groups) };
  });
  const collisions = [];
  for (const [i, a] of signatures.entries()) {
    if (!Number.isFinite(scores[i])) continue;
    for (let j = 0; j < i; j++) {
      if (scores[i] !== scores[j]) continue;
      const b = signatures[j];
      const added = minus(a.edits, b.edits), lost = minus(b.edits, a.edits);
      if (added.length || lost.length) collisions.push({ pair: [j + 1, i + 1], added, lost,
        differentDuties: JSON.stringify(a.groups) !== JSON.stringify(b.groups) });
    }
  }
  const any = union(...rounds);
  const stable = any.filter(c => signatures.every(s => s.edits.includes(c)));
  return { signatures, any, stable, missed: minus([...byChange.keys()], any), collisions };
}

// Select assertions using matched edits alone, then measure against the
// full reviewed inventory. Incidental kills are never discovery credit.
export function challenge(sites, matrix) {
  const { rows, inputs } = matrix;
  const matched = bind(sites, rows, proposals);
  const { assertions } = assertionsFor({ ...matrix, rows: matched }, inputs.length);
  const positions = assertions.map(a => a.position);
  const measure = ps => protection(rows, inputs.length, ps);
  const before = measure([]), after = measure(positions);
  assert.deepEqual(measure([...positions, ...positions].reverse()), after);
  assert.ok(after.covered >= before.covered);
  return { before, after, assertions, proposals: proposals(sites).length,
    generated: matched.filter(r => !r.failures && Object.keys(r.delta).length).map(r => r.change),
    blockedProposals: matched.filter(r => r.failures).length };
}

export function compare(index, internal, entry) {
  const { rows } = design[index].replay;
  assert.equal(internal.score.entry, scopes[index].entry);
  assert.equal(entry.score.entry, internal.score.entry);
  assert.deepEqual(entry.score.base, internal.score.base);
  assert.equal(internal.rounds.length, entry.rounds.length);
  const first = internal.rounds.map(r => r.report);
  const second = entry.rounds.map(r => r.report);
  const combined = first.map((list, i) => union(list, second[i]));
  // Never invent a joint Health Score from two independent reports.
  const paired = audit(rows, combined, combined.map(() => null));
  const fresh = audit(rows, second, entry.score.scores);
  const experiment = challenge(scopes[index].rows, design[index].replay);
  const retained = union(internal.history.retained, fresh.any);
  const assisted = union(retained, experiment.generated, ...internal.rounds.map(r => r.map), ...entry.rounds.map(r => r.map));
  const { missed: missing } = audit(rows, [assisted], [null]);
  const { raw, spread: normalizedSpread, residualSpread } = entry.score;
  const rawSpread = raw.every(Number.isFinite) ? Math.max(...raw) - Math.min(...raw) : null;
  return { entry: entry.score.entry, raw, rawSpread, normalized: entry.score.scores, normalizedSpread, residualSpread,
    unresolved: entry.score.unresolved, blocked: entry.score.blocked, arithmeticErrors: entry.arithmeticErrors,
    rawCollisions: audit(rows, second, entry.score.raw).collisions,
    fresh, paired, added: minus(fresh.any, internal.score.verified),
    notRediscovered: minus(internal.history.retained, fresh.any), retained,
    experiment, assisted, missing,
    accepted: entry.accepted && rawSpread !== null && rawSpread <= 5 && !entry.score.blocked &&
      fresh.stable.length === entry.score.survivors };
}

export async function study({ parent, dir, data } = {}) {
  if (data) assert.ok(parent && dir);
  data ??= load('entry97-reports', '48e69e6f4d065a4cb966d920bd771b58342b1e7efbb1d5b60acbb7086610495a');
  const { results, matrices } = await evaluateRuns(scopes, data, dir, entryFirst, parent,
    () => load('entry97-observations', '8f8ec1072c6c9526cc497ed1a3192b43462322dbaf0c82f06019031231aa2393'));
  const previous = await panel();
  return { matrices, results: results.map((r, i) => compare(i, previous.results[i], r)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, option, false, scopes, entryFirst);
  else if (mode === '--execute' && arg) {
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = await study({ parent: arg, dir: option, data });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify((await study({ dir: arg })).results, null, 2));
  }
}
