/** Offline only. Bind findings to reviewed, executed changes before grouping. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { digest } from './codex-eval.mjs';
import { checkWitness } from './check-witnesses.mjs';
import { replayUpstream } from './test-upstream-blind.mjs';
import { basex, matchReport, measurements, readPinned, replayMatches } from './match-witnesses.mjs';

const hash = value => digest(JSON.stringify(value));
const byKey = (a, b) => a.key.localeCompare(b.key);

// The reviewed obligation and exact change must both agree. Different calls
// and setups remain visible even when one corrective check protects them.
export function inventory(rows) {
  const groups = new Map(), inputs = new Set();
  for (const row of rows) {
    const { source, testHash, mutationHash, id, patch, args, setup = '', baseline, changed, outcome, assertion } = row;
    assert.match(source, /^[a-f0-9]{40}$/);
    assert.ok(id?.trim() && args.length === 1 && args[0].trim());
    checkWitness({ call: args[0] }, source, id, [row]);
    const key = hash([source, testHash, mutationHash, id]);
    const input = hash([key, setup, args]);
    assert.ok(!inputs.has(input), 'Duplicate or conflicting measurement');
    inputs.add(input);
    if (!groups.has(key)) groups.set(key, { key, source, testHash, mutationHash, id, patch, examples: [] });
    const group = groups.get(key);
    assert.deepEqual(group.patch, patch);
    group.examples.push({ key: hash(row), setup, call: args[0], baseline, changed, outcome, assertion });
  }
  return [...groups.values()].sort(byKey).map(group => {
    group.examples.sort(byKey);
    const effects = new Set(group.examples.map(e => e.outcome));
    assert.ok(!(effects.has('escape') && effects.has('covered')), 'Conflicting suite outcomes');
    return group;
  });
}

export function normalize(groups, results, preset = 'balanced') {
  const evidence = new Map(groups.flatMap(group => group.examples.map(example => [example.key, { group, example }])));
  const issues = new Map(), held = [], scopes = new Set();
  for (const [index, result] of results.entries()) {
    const { measurement, finding, severity, status } = result;
    const ref = { witness: index + 1, finding, measurement, severity, status, call: result.call };
    if (!measurement) {
      assert.equal(status, 'unresolved');
      held.push(ref);
      continue;
    }
    const { group, example } = evidence.get(measurement) ?? {};
    assert.ok(group && group.id === result.id, 'Unknown evidence');
    scopes.add(hash([group.source, group.testHash]));
    assert.equal(scopes.size, 1, 'Mixed diagnostic scopes');
    if (!issues.has(group.key)) issues.set(group.key, { key: group.key, id: group.id, refs: [] });
    if (status === 'verified') {
      assert.equal(example.outcome, 'escape');
      assert.deepEqual(result.observed, { before: example.baseline, after: example.changed });
    }
    issues.get(group.key).refs.push({ ...ref, observed: result.observed });
  }
  const findings = [];
  for (const issue of [...issues.values()].sort(byKey)) {
    const grades = new Set(issue.refs.map(ref => ref.severity));
    if (grades.size !== 1 || issue.refs.some(ref => ref.status !== 'verified')) {
      held.push(...issue.refs);
    } else {
      findings.push({ ...issue, severity: issue.refs[0].severity });
    }
  }
  const score = held.length || !findings.length ? null : scoreFindings(findings, preset).score;
  return { findings, held, score };
}

export function compareRounds(groups, runs) {
  assert.deepEqual(runs.map(r => r.round).sort(), [1, 2, 3]);
  const rounds = runs.map(({ round, results }) => ({ round, ...normalize(groups, results) }));
  const signatures = rounds.map(r => r.score === null ? null : hash(r.findings.map(f => [f.key, f.severity])));
  let same = 0, withheld = 0;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    if (!signatures[i] || !signatures[j]) withheld++;
    else if (signatures[i] === signatures[j]) same++;
  }
  return { same, withheld, rounds };
}

function summarize(discovery, runs, rows) {
  const groups = inventory(rows);
  const projects = discovery.rows.map(({ repo }, index) => ({
    repo, ...compareRounds(groups, runs.filter(run => run.index === index)),
  }));
  return { raw: discovery.sameDiagnoses, pairs: discovery.pairs, projects, groups };
}

function evaluate(archive, mode, frozen, supplement) {
  const discovery = replayUpstream(archive, undefined, mode);
  const rows = [...frozen, ...supplement];
  let frozenMatches = 0;
  const runs = archive.runs.map(run => {
    frozenMatches += matchReport(run, frozen).filter(r => r.id).length;
    return { index: run.index, round: run.round, results: matchReport(run, rows) };
  });
  return { ...summarize(discovery, runs, rows), frozenMatches, targets: discovery.rows };
}

function catalogs() {
  const { catalog, extra } = measurements();
  const previous = [...catalog, ...extra];
  const nfc = readPinned('normalization', '924a549fbe05b5556bbd3f7fa3402af39008cc597329fa3899b619d4161a5621');
  const repeat = readPinned('inventory-measurements', '781bdd96a93267e7505c7a6da0f89603cba88f90e0b1e2be27a88f3a87742b7c');
  const blind = readPinned('basex-followup', '72108ad05c6852f135e49072668c6c5d70b4c1cd404151e20193efe6d1b55eb8');
  return { catalog, previous, nfc, repeat, blind };
}

// A single unlabelled report needs neither a comparison archive nor a judge.
export function diagnose(run, preset = 'balanced') {
  const { previous, nfc, repeat, blind } = catalogs();
  const rows = [...previous, ...nfc, ...repeat, ...basex, ...blind].filter(r => r.source === run.commit);
  const groups = inventory(rows);
  return { groups, ...normalize(groups, matchReport(run, rows), preset) };
}

export function replayInventory() {
  const { catalog, previous, nfc, repeat, blind } = catalogs();
  const panels = replayMatches(nfc).map(({ discovery, runs }, i) =>
    summarize(discovery, runs, [...(i ? previous : catalog), ...nfc]));
  panels.push(evaluate(
    readPinned('inventory-reports', '2b66c949c3567eb7a744d5554f52b77e691b1ac983a692d725a0f7813a4bc9e9'),
    'fidelity', previous,
    [...nfc, ...repeat]));
  panels.push(evaluate(
    readPinned('basex-reports', 'e6cf41d948d02bf077afbdb73a688e7dd80a480f2fecf82000e757148ca69999'),
    'inventory', basex, blind));
  return { panels, independent: inventory(basex) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  assert.ok(!args.length || (args[0] === '--report' && args.length === 3),
    'Expected --report <pinned-commit> <report.md> or no arguments');
  const output = args.length ? diagnose({ commit: args[1], answer: readFileSync(args[2], 'utf8') }) : replayInventory();
  console.log(JSON.stringify(output, null, 2));
}
