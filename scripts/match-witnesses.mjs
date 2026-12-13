/** Offline matching only. Predictions never select code for execution. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { parseReport } from './report-parse.mjs';
import { predictions, checkWitness } from './check-witnesses.mjs';
import { replayUpstream } from './test-upstream-blind.mjs';

// Narrow hints about the proposed change, independent of the predicted values.
// A call alone does not identify the regression.
const hints = new Map([
  ['lower-digit', [/digit/i, /capNext|lower.case|lowercase/i]],
  ['configured-digit', [/digit/i, /configur/i]],
  ['configured-separator', [/separator/i, /configur/i]],
  ['trim-lookup', [/lookup (?:moves )?before [^.]*?(?:strings\.)?trim/i]],
  ['first-value', [/retain.*first value/i]],
  ['empty-left-runes', [/empty/i, /\bbytes?\b/i]],
  ['empty-right-runes', [/empty/i, /\bbytes?\b/i]],
  ['utf16', [/UTF-16/i, /non.?empty/i]],
]);

function sameSetup(call, context, row) {
  const [expression] = row.args;
  const setupCalls = context.match(/ConfigureAcronym\s*\(/g) ?? [];
  if (!row.setup) return expression === call && !setupCalls.length;
  // The inline representation is compared literally, never interpreted.
  if (call === '(func() string { ' + row.setup + '; return ' + expression + ' })()') return !setupCalls.length;
  if (call !== expression) return false;
  const setup = context.match(/ConfigureAcronym\("[^"]*", "[^"]*"\)/g) ?? [];
  return setup.length === setupCalls.length && setup.join('; ') === row.setup;
}

export function matchWitness(source, testHash, call, context, catalog) {
  const candidates = catalog.filter(row => row.source === source && row.testHash === testHash
    && row.args.length === 1 && sameSetup(call, context, row));
  if (candidates.length !== 1) return null;
  const [row] = candidates;
  return hints.get(row.id)?.every(re => re.test(context)) ? row : null;
}

export function matchReport(run, catalog) {
  const report = parseReport(run.answer, { mode: 'test' });
  assert.ok(report.valid);
  const scopes = new Set(catalog.filter(r => r.source === run.commit).map(r => r.testHash));
  assert.equal(scopes.size, 1, 'Unknown or mixed test scopes');
  const [scope] = scopes;
  assert.equal(scope, pinnedScopes.get(run.commit), 'Unexpected test snapshot');
  const inputs = predictions(run.answer);
  const lines = run.answer.split(/\r?\n/).map(s => s.trim()).filter(s => /^Witness:/i.test(s));
  let offset = 0;
  const results = report.findings.flatMap(({ consequence, severity }) => {
    let context = consequence;
    const group = [];
    while (offset < lines.length && context.includes(lines[offset])) {
      context = context.replace(lines[offset], '');
      group.push(inputs[offset++]);
    }
    assert.ok(group.length && !/\bWitness:/i.test(context), 'Missing or malformed witness');
    return group.map(input => {
      const row = matchWitness(run.commit, scope, input.call, context, catalog);
      if (!row) return { call: input.call, status: 'unresolved' };
      const result = checkWitness({ ...input, call: row.args[0] }, run.commit, row.id, [row]);
      return { call: input.call, id: row.id, severity, ...result };
    });
  });
  assert.equal(offset, inputs.length);
  return results;
}

export function recurring(runs) {
  assert.deepEqual(runs.map(r => r.round).sort(), [1, 2, 3]);
  const groups = new Map();
  for (const { round, results } of runs) {
    for (const row of results) {
      if (!row.id) continue;
      if (!groups.has(row.id)) groups.set(row.id, { rounds: new Set(), grades: new Set(), held: false });
      const group = groups.get(row.id);
      group.rounds.add(round);
      group.grades.add(row.severity);
      group.held ||= row.status !== 'verified';
    }
  }
  return [...groups].map(([id, { rounds, grades, held }]) => ({
    id, support: rounds.size, consistent: !held && rounds.size === 3 && grades.size === 1,
  }));
}

function read(name, hash) {
  const bytes = readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url));
  assert.equal(digest(bytes), hash);
  return JSON.parse(bytes);
}

const original = read('fidelity-measurements', 'bae908851f6ab400fd637e78b9198747f8fe2f1c0214955658604c65d48a161e');
const pinnedScopes = new Map(original.map(row => [row.source, row.testHash]));

export function replayMatches() {
  const catalog = [
    ...original,
    ...read('witnesses', 'df16ff1c87e7a5ca89144c57cfc69eb71431bcdad7580133f8987cb1e38b7524'),
  ];
  const extra = read('followup-measurements', '736ea4d6157c633c06e5621326ff866c9b4e50c07cb9df2128e87be0d5415ad7');
  const archives = [
    read('fidelity-reports', 'fd1d18bd92ddb3ec9d5a90fd4d84837bc5decd338f59f160a949b2b7dcf90c71'),
    read('followup-reports', 'a886dfdb52a4cff9d4568bcde3b9f579187262053e8530d5fe59d1ff9feed71b'),
  ];
  const traces = new Set();
  return archives.map((archive, i) => {
    const discovery = replayUpstream(archive, undefined, 'fidelity');
    const counts = {};
    let frozenMatches = 0;
    const runs = archive.runs.map(run => {
      assert.ok(!traces.has(run.trace_sha256));
      traces.add(run.trace_sha256);
      const results = matchReport(run, i ? [...catalog, ...extra] : catalog);
      frozenMatches += matchReport(run, catalog).filter(row => row.id).length;
      if (!i) assert.deepEqual(results.map(r => r.id ?? null), run.bindings);
      for (const { status } of results) counts[status] = (counts[status] ?? 0) + 1;
      return { index: run.index, round: run.round, results };
    });
    const projects = discovery.rows.map(({ repo }, index) => ({
      repo, obligations: recurring(runs.filter(run => run.index === index)),
    }));
    return { counts, frozenMatches, projects, discovery, runs };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(replayMatches(), null, 2));
}
