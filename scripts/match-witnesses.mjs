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
  ['lower-digit', [/digit/i, /capNext|lower.case|lowercase|lower.camel/i]],
  ...['ToCamel', 'ToLowerCamel'].flatMap(api => [
    ['digit-' + api, [/digit/i, /configured/i, /only|independently/i]],
    ['separator-' + api, [/separator|delimiter|equivalent change/i, /configured/i, /only|confined|independently/i]],
  ]),
  ['normalization', [/normalizing both/i, /before (?:computing|calculating) distance|to NFC/i]],
  ['allocated-row', [/initial/i, /small.row/i]],
  ['digit', [/truncat/i, /rune/i, /byte/i]],
  ['decode-bytes', [/iterat/i, /bytes/i, /input/i]],
  ['unicode-duplicate', [/duplicate/i, /only to ASCII/i]],
  ['encode-order', [/sort/i, /emit/i]],
  ['decode-order', [/sort/i, /decode digit/i]],
  ['encode-bytes', [/indexes/i, /UTF-8 bytes/i]],
  ['lookup-bytes', [/lookup/i, /byte index/i]],
  ['configured-digit', [/digit/i, /configur/i]],
  ['configured-separator', [/separator/i, /configur/i]],
  ['trim-lookup', [/lookup (?:moves )?before [^.]*?(?:strings\.)?trim/i]],
  ['first-value', [/retain.*first value|keep the first value|first-write-only/i]],
  ['empty-left-runes', [/empty/i, /\bbytes?\b|len\(b\)/i]],
  ['empty-right-runes', [/empty/i, /\bbytes?\b|len\(a\)/i]],
  ['utf16', [/UTF-16/i, /non.?empty/i]],
]);

function sameSetup(call, context, row) {
  const [expression] = row.args;
  const setupCalls = context.match(/ConfigureAcronym\s*\(/g) ?? [];
  if (!row.setup) return expression === call && !setupCalls.length;
  // The inline representation is compared literally, never interpreted.
  const inline = 'func() string { ' + row.setup + '; return ' + expression + ' }';
  if (call === '(' + inline + ')()' || call === inline + '()') return !setupCalls.length;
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
  const results = report.findings.flatMap(({ consequence, severity, riskCode }, index) => {
    assert.equal(riskCode, 'T5');
    let context = consequence;
    const group = [];
    while (offset < lines.length && context.includes(lines[offset])) {
      context = context.replace(lines[offset], '');
      group.push(inputs[offset++]);
    }
    assert.ok(group.length && !/\bWitness:/i.test(context), 'Missing or malformed witness');
    return group.map(input => {
      const row = matchWitness(run.commit, scope, input.call, context, catalog);
      const ref = { finding: index + 1, call: input.call, severity };
      if (!row) return { ...ref, status: 'unresolved' };
      const result = checkWitness({ ...input, call: row.args[0] }, run.commit, row.id, [row]);
      return { ...ref, id: row.id, measurement: digest(JSON.stringify(row)), ...result };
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

export function readPinned(name, hash) {
  const bytes = readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url));
  assert.equal(digest(bytes), hash);
  return JSON.parse(bytes);
}

const original = readPinned('fidelity-measurements', 'bae908851f6ab400fd637e78b9198747f8fe2f1c0214955658604c65d48a161e');
export const basex = readPinned('basex-measurements', '14e493a4bbb1a2c08a3d987f377d3e2ee46dd3a35b0e38fbcfb60f2652ced094');
const pinnedScopes = new Map([...original, ...basex].map(row => [row.source, row.testHash]));

export function measurements() {
  const catalog = [
    ...original,
    ...readPinned('witnesses', 'df16ff1c87e7a5ca89144c57cfc69eb71431bcdad7580133f8987cb1e38b7524'),
  ];
  const extra = readPinned('followup-measurements', '736ea4d6157c633c06e5621326ff866c9b4e50c07cb9df2128e87be0d5415ad7');
  return { catalog, extra };
}

export function replayMatches(supplement = []) {
  const { catalog, extra } = measurements();
  const archives = [
    readPinned('fidelity-reports', 'fd1d18bd92ddb3ec9d5a90fd4d84837bc5decd338f59f160a949b2b7dcf90c71'),
    readPinned('followup-reports', 'a886dfdb52a4cff9d4568bcde3b9f579187262053e8530d5fe59d1ff9feed71b'),
  ];
  const traces = new Set();
  return archives.map((archive, i) => {
    const discovery = replayUpstream(archive, undefined, 'fidelity');
    const counts = {};
    let frozenMatches = 0;
    const runs = archive.runs.map(run => {
      assert.ok(!traces.has(run.trace_sha256));
      traces.add(run.trace_sha256);
      const frozen = matchReport(run, catalog);
      frozenMatches += frozen.filter(row => row.id).length;
      if (!i) assert.deepEqual(frozen.map(r => r.id ?? null), run.bindings);
      const results = matchReport(run, [...catalog, ...(i ? extra : []), ...supplement]);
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
