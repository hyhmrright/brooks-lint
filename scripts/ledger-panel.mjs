import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { control, evaluate as historical } from './obligation-panel.mjs';
import { rotationPrompt } from './rotation-panel.mjs';
import { collect } from './cross-language.mjs';
import { parseReport } from './report-parse.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { domain, evidence, sweep } from '../skills/brooks-test/scripts/obligation-evidence.mjs';
import { measure } from './ledger.mjs';

export function prompt(p) {
  if (['ForAttempt', 'splitByCase'].includes(p.entry)) return control(p);
  const format = p.entry === 'capacityPool'
    ? '[[capacity,acquireCost,releaseCost],[accepted,availableAfterAcquire,availableAfterRelease],[changedAccepted,changedAvailableAfterAcquire,changedAvailableAfterRelease]]. Use one acquire then one release even on rejection, nonnegative costs and safe integers.'
    : '[[prototype,iterator,tag],originalBoolean,changedBoolean]. Use prototype "plain", "null" or "class", iterator true for an own Symbol.iterator property or false for absent, tag a string for an own Symbol.toStringTag or null for absent.';
  return rotationPrompt(p) + ' In each T5 Symptom include a direct witness as one inline JSON code span ' + format +
    ' Keep independent findings outside this format as prose.';
}

function load(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/ledger-' + name + '.json', import.meta.url));
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
}

const projects = load('projects', 'f2dd75fb3bbaf84bff43613ca48e0cb5885de7f761d7021a16b055c556e578f6');

function execute(parent, reports, recheck = false) {
  const inputs = projects.map((p, i) => domain(p, reports[i], [], true));
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./run-obligations.py', import.meta.url))], {
      input: JSON.stringify({ parent, seed: null, ledger: true, recheck, inputs, expanded: true }),
      stdio: ['pipe', 'pipe', 'inherit'], timeout: 240000,
    }));
}

export function evaluate({ parent, dir, data } = {}) {
  data ??= load('reports', '289534500fe5b619aedfa7bb81c5966600a790c282dc15153a7d0778a3fb4a62');
  const summaries = analyzeBlind(projects, data, dir, prompt, { retainIncomplete: true });
  const reports = projects.map((_, i) => data.runs.filter(r => r.index === i)
    .map(r => parseReport(r.answer, { mode: 'test' })));
  const matrices = parent ? execute(parent, reports) : load('observations', '96a7288cf8fe6e6504c32e261e9f162ef90bd71c6d09f3386847c43a77e8b254');
  assert.equal(matrices.length, projects.length);
  const extra = parent ? execute(parent, reports, true).map((m, i) => {
    assert.deepEqual(m.inputs, matrices[i].inputs);
    assert.deepEqual(m.baseline, matrices[i].baseline);
    return m.rows;
  }) : load('recheck', 'd4ff5a6ee43ea935822ac6b8cd9011324713ced14d7a458450d37d18864dc1dc');
  assert.equal(extra.length, projects.length);
  const prior = historical({ expanded: true });
  const results = projects.map((p, i) => {
    const observed = evidence(p, reports[i], [], matrices[i], true);
    const generated = sweep(p.entry, [], true);
    const result = measure(matrices[i], observed, summaries[i], generated, p.rows);
    const expanded = { ...matrices[i], rows: [...matrices[i].rows, ...extra[i]] };
    const follow = evidence(p, reports[i], [], expanded, true);
    result.recheck = measure(expanded, follow, summaries[i], generated, p.rows);
    assert.ok(result.hits.every(id => result.recheck.hits.includes(id)));
    result.queue = observed.review.filter(item => !result.hits.includes(item.id));
    const index = prior.results.findIndex(r => r.entry === p.entry);
    if (index >= 0) {
      const old = prior.results[index];
      const catalogue = m => m.rows.map(({ group, change, failures }) => ({ group, change, failures }));
      assert.deepEqual(catalogue(matrices[i]), catalogue(prior.matrices[index]));
      assert.deepEqual(observed.open, old.open);
      const previous = old.arms[0].union;
      const replay = measure(prior.matrices[index], { ...old, rounds: old.rounds.slice(0, 3) },
        old.summaries[0], generated, p.rows);
      assert.deepEqual(replay.hits, previous);
      result.baseline = { previous, raw: replay.raw, combined: replay.combined,
        lost: previous.filter(id => !result.hits.includes(id)),
        gained: result.hits.filter(id => !previous.includes(id)) };
    }
    return { ...summaries[i], ...result };
  });
  return { results, matrices, extra };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option] = process.argv.slice(2);
  if (mode === '--discover') {
    await collect(arg, option, false, projects, prompt);
  } else if (mode === '--execute' || mode === '--recheck') {
    assert.ok(arg);
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = evaluate({ parent: arg, dir: option, data });
    console.log(JSON.stringify(option ? result : mode === '--recheck' ? result.extra : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(evaluate({ dir: arg }).results, null, 2));
  }
}
