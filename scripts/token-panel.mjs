import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { analyzeBlind } from './portable-panel.mjs';
import { collect } from './cross-language.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { parseReport } from './report-parse.mjs';
import { observe, policies } from './replay-adapters.mjs';
import { replayInputs, compareRounds } from '../skills/brooks-test/scripts/replay-rounds.mjs';
import { measure, probes, stringClaim } from '../skills/brooks-test/scripts/token-recall.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { replayPrompt } from './replay-panel.mjs';

export function baseline(p) {
  return replayPrompt(p) + ' Encode a raised ValueError as the JSON string "ValueError".';
}

export function focused(p) {
  return baseline(p) +
    ' Before reporting, derive the exact accepted language from the source. Compare with the inputs actually asserted.' +
    ' For gaps, try an accepted word inside a longer string, a fragment of a word, an unlisted synonym, mixed case,' +
    ' and edits at each edge. Check positive and negative branches and exact output types.' +
    ' Respect normalization. Refute each candidate against all scoped tests. Keep only distinct supported issues.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/token-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

const projects = load('projects', '8b15a0aced9c1ee60993f870e65c6c3b45c419b303eefd219ab43889e982a02a');

function execute(parent, p, arms, seed, transfer) {
  const files = snapshot(parent, p);
  const script = fileURLToPath(new URL('./run-token.py', import.meta.url));
  const run = (args, claims) => JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3', ['-B', script, ...args],
    { input: JSON.stringify({ files, seed, entry: p.entry, claims }), timeout: 90000, stdio: 'pipe' }));
  const words = run(['--words']);
  return run([], [...probes(words), ...transfer, ...arms.flat(2).filter(Boolean).map(c => c[0][0])]);
}

function retest(parent, arms, saved) {
  const plan = policies[0];
  const inputs = replayInputs(plan, arms.flat());
  const matrix = parent ? observe(parent, projects[0], 0, inputs) : saved;
  assert.equal(matrix.planHash, hash(JSON.stringify(plan)));
  const armsResult = arms.map(rounds => {
    const subset = replayInputs(plan, rounds);
    const project = values => subset.map(a => values[inputs.findIndex(b => b[0] === a[0])]);
    return compareRounds(plan, rounds, { inputs: subset, baseline: project(matrix.baseline),
      rows: matrix.rows.map(row => ({ ...row, outputs: project(row.outputs) })) }).merged;
  });
  return { matrix, armsResult };
}

export function evaluate({ parent, seed, alternate, dirs = [], reports } = {}) {
  const data = reports ?? [
    load('baseline', '970dd1d8256a89f852422aee6fffc7b7dcef8f5e92c0717df0dcd99beb3daea5'),
    load('focused', '4a6ec0ff500cb60fd33029fa005495f05e780112f401c5f643481b6cae9b6098'),
    load('guide', 'c56d3aaafb7b98987d29037d57b50393014449a7f417dd120f26711ef97ae021'),
  ];
  assert.ok([2, 3].includes(data.length) && data.every(d => d.model === data[0].model));
  const traces = data.flatMap(d => d.runs.map(r => r.trace_sha256));
  assert.equal(new Set(traces).size, 9 * data.length);
  const summaries = data.map((d, i) => analyzeBlind(projects, d, dirs[i], [baseline, focused, baseline][i], { retainIncomplete: true }));
  if (!reports && dirs[0]) {
    data.forEach((d, i) => d.runs.forEach(r => {
      const events = readFileSync(dirs[i] + '/' + r.index + '-' + r.round + '/events.jsonl', 'utf8');
      const read = events.trim().split('\n').map(line => JSON.parse(line)).some(e =>
        e.item?.type === 'command_execution' && e.item.aggregated_output?.includes('For an exact set of accepted strings'));
      assert.equal(read, i === 2, 'Unexpected guide in trace');
    }));
  }
  const saved = parent ? null : load('observations', 'f9833cb1c31fea60f7f609033950a8a073a44e197220f4baa6cfea5095d5fd11');
  const evidence = { seed: seed ?? saved?.seed ?? randomBytes(16).toString('hex'), matrices: [],
    alternate: alternate ?? saved?.alternate ?? randomBytes(16).toString('hex'), rotation: [] };
  assert.match(evidence.alternate, /^[a-f0-9]{32}$/);
  assert.notEqual(evidence.seed, evidence.alternate);
  assert.match(evidence.seed, /^[a-f0-9]{32}$/);
  const results = projects.map((p, i) => {
    const arms = data.map(d => d.runs.filter(r => r.index === i).map(r =>
      parseReport(r.answer, { mode: 'test' }).findings.map(stringClaim)));
    const matrix = parent ? execute(parent, p, arms, evidence.seed, []) : saved.matrices[i];
    evidence.matrices.push(matrix);
    const result = { summaries: summaries.map(s => s[i]), ...measure(matrix, arms) };
    const transfer = matrix.edits.filter(e => !e.slot).map(e => e.witness);
    const rotated = parent ? execute(parent, p, arms, evidence.alternate, transfer) : saved.rotation[i];
    assert.deepEqual(matrix.words, rotated.words);
    for (const input of matrix.inputs.filter(s => rotated.inputs.includes(s))) {
      assert.equal(matrix.baseline[matrix.inputs.indexOf(input)], rotated.baseline[rotated.inputs.indexOf(input)]);
    }
    evidence.rotation.push(rotated);
    result.rotation = measure(rotated, arms, transfer);
    if (i === 0) {
      const previous = retest(parent, arms, saved?.previous);
      evidence.previous = previous.matrix;
      result.previous = previous.armsResult;
    }
    return result;
  });
  return { evidence, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option, model] = process.argv.slice(2);
  if (mode === '--discover') {
    assert.ok(['baseline', 'focused'].includes(option));
    await collect(arg, model, false, projects, option === 'baseline' ? baseline : focused);
  } else if (mode === '--execute') {
    assert.ok(arg);
    const dirs = model ? [option, model] : [];
    const reports = model ? dirs.map(dir => JSON.parse(readFileSync(dir + '/reports.json'))) : undefined;
    const [seed, alternate] = model ? [] : (option?.split(',') ?? []);
    const run = evaluate({ parent: arg, seed, alternate, dirs, reports });
    console.log(JSON.stringify(model || !option ? run : run.evidence, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg && option && model));
    console.log(JSON.stringify(evaluate({ dirs: [arg, option, model] }).results, null, 2));
  }
}
