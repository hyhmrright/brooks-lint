import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rotationPrompt } from './rotation-panel.mjs';
import { evaluate as previous } from './ledger-panel.mjs';
import { collect } from './cross-language.mjs';
import { parseReport } from './report-parse.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { domain, evidence, sweep } from '../skills/brooks-test/scripts/obligation-evidence.mjs';
import { measure } from './ledger.mjs';
import { controls, history, progression, verify } from './witness-history.mjs';

export function prompt(p) {
  const format = {
    isPlainObject: '[prototype,iterator,tag,placement]. Prototype is "plain", "null", "class", "rooted" (Object.create(Object.create(null))) or "foreign" (plain object from another realm). Iterator is null for absent or a boolean property value. Tag is null for absent or a string property value. Placement is "own" or "inherited" for both symbol properties. For inherited use rooted or class only.',
    ApproxEqual: '[lo,hi,otherLo,otherHi] with finite numeric endpoints. Outputs are booleans.',
    roundTo: '[number,precision,roundingRule] with a supported rule string and finite numbers. Use the JSON string "-0" for negative zero in inputs and numeric outputs.',
  }[p.entry];
  return rotationPrompt(p) + ' In each T5 Symptom give the witness as one inline JSON code span [args,original,changed]. Use args ' +
    format + ' Keep independent findings outside the format as prose.';
}

function load(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url));
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
}

const projects = load('retention-projects', '5b2557e7b467577bd8d1f7351a41131afadf7e87e2c21884258950cc7f67437b');
const last = load('ledger-projects', 'f2dd75fb3bbaf84bff43613ca48e0cb5885de7f761d7021a16b055c556e578f6');
const old = load('obligation-projects', 'eff8e00eb2db107388440fc9068917957cd71e63b7f096d20091b098a5a55c43');
const scopes = projects.map(p => p.entry === 'isPlainObject' ? { ...p, entry: 'symbolObject' } : p);

function run(parent, inputs, historical, recheck = false) {
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./run-obligations.py', import.meta.url))], {
      input: JSON.stringify({ parent, recheck, seed: null, history: historical, retention: !historical, inputs, expanded: historical }),
      stdio: ['pipe', 'pipe', 'inherit'], timeout: 240000,
    }));
}

export function replay(parent) {
  const archive = history(last, old);
  const inputs = archive.map(records => [...new Map(records.map(r => [JSON.stringify(r.args), r.args])).values()]);
  const matrices = parent ? run(parent, inputs, true) : load('retention-history', 'c5ccfc8fd2524bd0b178d230ed91c3a12a6067651c15682efd7e3299d123c5cf');
  assert.deepEqual(matrices.map(m => m.inputs), inputs);
  return { matrices, results: last.map((p, i) => verify(p, archive[i], matrices[i])) };
}

export function evaluate({ parent, data, dir } = {}) {
  data ??= load('retention-reports', '13d72c8faf9789313ce77c218bcccaf5e2d794b1612d669e3ac68192424dae57');
  const summaries = analyzeBlind(projects, data, dir, prompt, { retainIncomplete: true });
  const reports = projects.map((_, i) => data.runs.filter(r => r.index === i)
    .map(r => parseReport(r.answer, { mode: 'test' })));
  const inputs = scopes.map((p, i) => domain(p, reports[i], []));
  const matrices = parent ? run(parent, inputs, false) : load('retention-observations', 'eef879fd5d35a64c962308680234d5856d096512eb60ebd4958b27d033da5fe6');
  assert.equal(matrices.length, scopes.length);
  const archive = replay(parent).results;
  const lastRun = previous();
  const roundIndex = scopes.findIndex(p => p.entry === 'roundTo');
  const [extra] = parent ? run(parent, [inputs[roundIndex]], false, true) : [];
  if (extra) {
    assert.deepEqual(extra.inputs, inputs[roundIndex]);
    assert.deepEqual(extra.baseline, matrices[roundIndex].baseline);
  }
  const rounding = extra?.rows ?? load('retention-rounding', 'c4d0094e0ff5b09a73a2c3a0541bbbe783b6029ac216643830caa2c97a5d51f2');
  const results = scopes.map((p, i) => {
    const matrix = matrices[i];
    const observed = evidence(p, reports[i], [], matrix);
    const result = measure(matrix, observed, summaries[i], sweep(p.entry), p.rows);
    if (i === roundIndex) {
      const more = { ...matrix, rows: [...matrix.rows, ...rounding] };
      const follow = evidence(p, reports[i], [], more);
      result.followUp = measure(more, follow, summaries[i], sweep(p.entry), p.rows);
      assert.ok(result.hits.every(id => result.followUp.hits.includes(id)));
    }
    const records = archive.find(a => a.repo === p.repo)?.checks;
    const track = progression(projects[i], matrix, result.rounds, records);
    const prior = last.findIndex(q => q.repo === p.repo);
    if (prior >= 0) {
      assert.deepEqual(projects[i], last[prior]);
      const rows = [...lastRun.matrices[prior].rows, ...lastRun.extra[prior]];
      const catalogue = list => list.map(({ group, change, failures }) => [group, change, failures]);
      assert.deepEqual(catalogue(matrix.rows.slice(0, rows.length)), catalogue(rows));
      const baseline = lastRun.results[prior].recheck;
      const shared = baseline.open.filter(id => result.open.includes(id));
      const blind = result.hits.filter(id => shared.includes(id));
      const priorHits = baseline.hits.filter(id => shared.includes(id));
      result.comparison = { shared, priorHits, blind, lost: priorHits.filter(id => !blind.includes(id)),
        gained: blind.filter(id => !priorHits.includes(id)) };
    }
    const claims = result.rounds.flatMap(r => r.links.flatMap(f => f.claims));
    const count = status => claims.filter(c => c.status === status).length;
    return { ...summaries[i], ...result, track, controls: controls(projects[i], matrix), quality: {
      wrongBaseline: count('wrong baseline'), unsupported: count('unsupported'),
      blockedOnly: claims.filter(c => c.blocked?.length).length, outside: count('outside'),
      unverified: result.rounds.reduce((n, r) => n + r.pending.length, 0),
    } };
  });
  return { results, matrices, rounding };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option] = process.argv.slice(2);
  if (mode === '--discover') {
    await collect(arg, option, false, projects, prompt);
  } else if (mode === '--history') {
    console.log(JSON.stringify(arg ? replay(arg).matrices : replay().results, null, 2));
  } else if (mode === '--execute' || mode === '--rounding') {
    assert.ok(arg);
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = evaluate({ parent: arg, dir: option, data });
    console.log(JSON.stringify(option ? result : mode === '--rounding' ? result.rounding : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(evaluate({ dir: arg }).results, null, 2));
  }
}
