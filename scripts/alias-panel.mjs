import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { snapshot } from './test-upstream-blind.mjs';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { measure, probes } from '../skills/brooks-test/scripts/token-recall.mjs';
import { candidates, summarize, witnesses } from '../skills/brooks-test/scripts/alias-transfer.mjs';
import { baseline as prior } from './token-panel.mjs';
import { replayPrompt } from './replay-panel.mjs';

export function baseline(p) {
  if (p.entry === 'strtobool') return prior(p);
  return replayPrompt(p) + ' For a string input encode success as the resulting JSON boolean and ' +
    (p.entry === 'StrToBool' ? 'a non-nil error' : 'a dataset with issues') + ' as the JSON string "invalid".';
}

export function contrast(p) {
  return baseline(p) +
    ' Before scoring, independently challenge each side of any closed vocabulary, including the rejection path.' +
    ' Construct one plausible but unlisted synonym in each direction from a different convention.' +
    ' Check whether a permissive parser would silently accept it. Separately check a prefix, suffix and fragment.' +
    ' Trace normalization, error behavior and the strongest refuting test for each candidate.' +
    ' Preserve a witness for each independently supported change. Do not multiply findings for alternate spellings of the same error.';
}

export function typed(p, request) {
  return request(p) +
    ' For this factory the argumentsArray MUST contain exactly the one literal string passed as dataset.value to ~run.' +
    ' The format is [[inputString],originalResult,changedResult]. Never substitute the empty factory arguments.';
}

function load(name, digest) {
  const bytes = readFileSync(new URL('../evals/codex/alias-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), digest);
  return JSON.parse(bytes);
}

const projects = load('projects', '084491c1b74d9689974db0d11f488223dfb914dfa371f514b273555f8dbe203f');
const requests = [baseline, contrast, p => typed(p, baseline), p => typed(p, contrast), baseline];
const scopes = [projects, projects, projects.slice(2), projects.slice(2), projects.slice(0, 1)];
const names = ['baseline', 'contrast', 'typed-baseline', 'typed-contrast', 'guide'];

function run(file, input, ...args) {
  const script = fileURLToPath(new URL(file, import.meta.url));
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3', ['-B', script, ...args],
    { input: JSON.stringify(input), timeout: 240000, stdio: ['pipe', 'pipe', 'inherit'] }));
}

function previous(parent, rounds, words) {
  const p = projects[0];
  const seed = '854fa656c45971261f1121304db3a769';
  const claims = [...probes(words), ...rounds.flat(2).filter(Boolean).map(c => c[0][0])];
  return run('./run-token.py', { files: snapshot(parent, p), entry: p.entry, seed, claims });
}

export function evaluate({ parent, dirs = [], data, seeds } = {}) {
  const frozen = !data;
  data ??= names.map((name, i) => load(name, [
    '17daedd3f9ce0c64a1c907a337669fb9d7e142fe8ba2b0091e69f9b8dbcfbd30', '75502b051b4e6588ec9a57abfb6728c973310317ae985424f457aaf473f37944', 'b41743d41659dcfe1b5d38b21cb9a611c21f08b47cddbb6e7e542b130cfc4236', 'd90921b6a99ed3d3a3261a124bf4248fbc270197c61fdf7d2564aa4589f47a6e', '3fef6caff48bb84485fd337bca30be34a94b50fa0d916450cb36d07fe2f25606',
  ][i]));
  assert.equal(data.length, 5);
  assert.ok(data.every(d => d.model === data[0].model));
  assert.equal(new Set(data.flatMap(d => d.runs.map(r => r.trace_sha256))).size, 27);
  const summaries = data.map((d, i) => analyzeBlind(scopes[i], d, dirs[i], requests[i], { retainIncomplete: true }));
  if (frozen && dirs.length) {
    data.forEach((arm, i) => arm.runs.forEach(r => {
      const events = readFileSync(dirs[i] + '/' + r.index + '-' + r.round + '/events.jsonl', 'utf8');
      const revised = events.trim().split('\n').map(line => JSON.parse(line)).some(e =>
        e.item?.type === 'command_execution' && e.item.aggregated_output?.includes('Challenge the rejection path independently'));
      assert.equal(revised, i === 4, 'Unexpected guide revision');
    }));
  }
  const records = projects.map(p => data.flatMap((d, i) => {
    const index = scopes[i].indexOf(p);
    return index < 0 ? [] : [d.runs.filter(r => r.index === index).map(r =>
      witnesses(parseReport(r.answer, { mode: 'test' }).findings))];
  }));
  const arms = records.map(group => group.map(rounds => rounds.map(rows => rows.map(c => c.row))));
  const refs = records.map(group => group.map(rounds => rounds.map(rows => rows.map(c => c.ref))));
  const saved = parent ? null : load('observations', '28933cca157e72b7467bc7fa9072e82f20aa5c55a7edbc52dc17dddd678c8563');
  const tables = parent ? run('./run-alias.py', { parent }, '--tables') : saved.tables;
  seeds ??= saved?.seeds ?? [randomBytes(16).toString('hex'), randomBytes(16).toString('hex')];
  assert.ok(seeds.length === 2 && seeds[0] !== seeds[1] && seeds.every(s => /^[a-f0-9]{32}$/.test(s)));
  const claims = arms.map(a => a.flat(2).filter(Boolean).map(c => c[0][0]));
  const evidence = { tables, seeds, panels: [] };
  const panels = seeds.map((seed, n) => {
    const transfers = tables.map((_, i) => n ? evidence.panels[0][i].edits.filter(e => !e.slot).map(e => e.witness) : []);
    const probes = tables.map((groups, i) => [...candidates(groups, tables), ...transfers[i]]);
    const matrices = parent ? run('./run-alias.py', { parent, seed, probes, claims }) : saved.panels[n];
    evidence.panels.push(matrices);
    assert.equal(matrices.length, projects.length);
    return matrices.map((m, i) => {
      assert.deepEqual(m.groups, tables[i]);
      if (n) {
        const first = evidence.panels[0][i];
        for (const [k, input] of first.inputs.entries()) {
          const j = m.inputs.indexOf(input);
          if (j >= 0) assert.equal(first.baseline[k], m.baseline[j]);
        }
      }
      return summarize(m, arms[i], tables, i ? 'invalid' : 'ValueError', transfers[i]);
    });
  });
  evidence.previous = parent ? previous(parent, arms[0], tables[0][0]) : saved.previous;
  const retest = measure(evidence.previous, arms[0]);
  return { evidence, results: { summaries, panels, retest, refs } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, ...args] = process.argv.slice(2);
  if (mode === '--discover') {
    const index = names.indexOf(args[0]);
    assert.ok(index >= 0);
    await collect(arg, args[1], false, scopes[index], requests[index]);
  } else if (mode === '--execute') {
    assert.ok(arg && [0, 1, 5].includes(args.length));
    const dirs = args.length === 5 ? args : [];
    const data = dirs.length ? dirs.map(dir => JSON.parse(readFileSync(dir + '/reports.json'))) : undefined;
    const seeds = args.length === 1 ? args[0].split(',') : undefined;
    const result = evaluate({ parent: arg, seeds, dirs, data });
    console.log(JSON.stringify(seeds ? result.evidence : result, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg && args.length === 4));
    console.log(JSON.stringify(evaluate({ dirs: mode ? [arg, ...args] : [] }).results, null, 2));
  }
}
