import assert from 'node:assert/strict';
import { evaluate as previous } from './ledger-panel.mjs';
import { evaluate as earlier } from './obligation-panel.mjs';

const key = JSON.stringify;
const identity = r => key([r.group, r.change]);

// Replay the evidence, never carry a deduction or trust a historical row index.
export function verify(project, records, matrix) {
  const rows = new Map(matrix.rows.map(r => [identity(r), r]));
  const positions = new Map(matrix.inputs.map((args, k) => [key(args), k]));
  assert.equal(rows.size, matrix.rows.length);
  assert.equal(positions.size, matrix.inputs.length);
  assert.equal(matrix.baseline.length, positions.size);
  const checks = records.map(record => {
    const { repo, commit, entry, args, original, changed } = record;
    const row = rows.get(identity(record));
    const k = positions.get(key(args));
    let status;
    if (repo !== project.repo || commit !== project.commit || entry !== project.entry) status = 'scope drift';
    else if (!row || k === undefined || !Number.isSafeInteger(row.failures) || row.failures < 0) status = 'missing';
    else if (row.failures) status = 'blocked';
    else if (key(matrix.baseline[k]) !== key(original)) status = 'baseline drift';
    else if (!Object.hasOwn(row.delta, k) || key(original) === key(changed) ||
      key(row.delta[k]) !== key(changed)) status = 'outcome drift';
    else status = 'reproduced';
    return { ...record, status };
  });
  const valid = checks.filter(c => c.status === 'reproduced');
  const edits = list => [...new Set(list.map(identity))];
  const kept = edits(valid);
  return { repo: project.repo, edits: edits(checks).length, retained: kept.length,
    lost: edits(checks).filter(id => !kept.includes(id)), witnesses: valid.length,
    exceptions: checks.filter(c => c.status !== 'reproduced'), checks };
}

export function history(projects, oldProjects) {
  const before = earlier({ expanded: true });
  const last = previous();
  return projects.map((project, index) => {
    const { repo, commit, entry } = project;
    const records = new Map();
    function add(matrix, rounds, source) {
      for (const [round, r] of rounds.entries()) {
        for (const f of r.links ?? r.findings) for (const claim of f.claims) {
          for (const id of claim.ids ?? []) {
            const row = matrix.rows[id];
            const k = claim.index;
            const input = matrix.inputs[k];
            // Old false meant no iterator. The richer adapter distinguishes
            // absence from a present property whose value is false.
            const args = entry === 'isPlainObject' ? [input[0], input[1] || null, input[2], 'own'] : input;
            const record = { repo, commit, entry, group: row.group, change: row.change, args,
              original: matrix.baseline[k], changed: row.delta[k] };
            const token = key(record);
            if (!records.has(token)) records.set(token, { ...record, refs: [] });
            records.get(token).refs.push([source, round + 1, f.finding]);
          }
        }
      }
    }
    const old = oldProjects.findIndex(p => p.repo === repo);
    if (old >= 0) {
      assert.deepEqual(project, oldProjects[old]);
      add(before.matrices[old], before.results[old].rounds, 'obligation');
    }
    const matrix = last.matrices[index];
    assert.equal(last.results[index].repo, repo);
    add({ ...matrix, rows: matrix.rows.concat(last.extra[index]) }, last.results[index].recheck.rounds, 'ledger');
    return [...records.values()];
  });
}

// Carry only reproduced edits in a separate review queue. The blind scores
// and per-round hits are immutable, even when an earlier witness fills a gap.
export function progression(project, matrix, rounds, archive = []) {
  const held = new Set();
  const unavailable = [];
  const prior = archive.filter(c => c.status === 'reproduced');
  for (const c of verify(project, prior, matrix).checks) {
    const id = matrix.rows.findIndex(r => identity(r) === identity(c));
    if (c.status !== 'reproduced') unavailable.push(identity(c));
    else held.add(id);
  }
  const initial = [...held];
  const steps = rounds.map(({ hits }) => {
    const carried = [...held].filter(id => !hits.includes(id));
    const added = hits.filter(id => !held.has(id));
    for (const id of hits) {
      assert.equal(matrix.rows[id].failures, 0);
      held.add(id);
    }
    return { hits, carried, added, cumulative: [...held] };
  });
  const blind = new Set(rounds.flatMap(r => r.hits));
  return { initial, unavailable: [...new Set(unavailable)], steps,
    missingFromDiscovery: initial.filter(id => !blind.has(id)), retained: [...held] };
}

// Negative controls use real edited outputs. For each killed edit, try
// every observed difference as a stale claim against the current suite.
export function controls(project, matrix) {
  const { repo, commit, entry } = project;
  const records = matrix.rows.flatMap(({ group, change, failures, delta }) =>
    !failures ? [] : Object.entries(delta).map(([k, changed]) => ({
      repo, commit, entry, group, change, args: matrix.inputs[k], original: matrix.baseline[k], changed,
    })));
  const result = verify(project, records, matrix);
  return { edits: result.edits, attempts: records.length, accepted: result.witnesses };
}
