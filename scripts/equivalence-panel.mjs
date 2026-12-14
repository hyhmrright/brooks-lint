import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { evaluate, extract } from './contrast-panel.mjs';
import { classify, protection } from './duty-contrast.mjs';
import { normalized, resolve } from './equivalence.mjs';
import { rotationPrompt } from './rotation-panel.mjs';

export function prompt(project) {
  return rotationPrompt(project) +
    ' In each T5 Symptom give one inline JSON code span [args,original,changed,"before","after"]. Use ' +
    project.form + '. Specify a single literal replacement of a unique substring on the cited line.' +
    ' Never run it. Keep independent issues even when no replacement fits.';
}

export function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

const projects = load('semantic94-projects', 'ab8bed7df97aa4762c4a40d527c949c689e421da19ad0947cc4a4cb0acdb6fa0');
const fixed = [
  [['/old//a', '', '/new'], ['', '/a%2Fb//c', '/a/b//c'], ['', '', '/a//b']],
  [['a<!--x-->b<!--y-->c'], ['<!--a>\nb-->x'], ['a>b'], ['a<i>b</i>c']],
  [[0.25, 0, 0.5, 0, 1], [0.25, 0, 1, 10, 0], [5, 1, 3, 0, 1], [2, 1, 3, 1, 2]],
];

const text = x => typeof x === 'string' && x.length <= 512 && !/[\uD800-\uDFFF]/u.test(x);
export function witness(entry, value, site, symptom = '') {
  let row;
  if (value.length > 4096) return null;
  try { row = JSON.parse(value); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 5 || !Array.isArray(row[0])) return null;
  const [args, a, b, c, d] = row;
  if (entry === 'remap') {
    if (text(a) && a && text(b) && site?.promise.split(a).length === 2 &&
        [c, d].every(x => text(x) && String(Number(x)) === x)) {
      row = [args, Number(c), Number(d), a, b];
    }
    if (args.length !== 5 || ![...args, row[1], row[2]].every(x => Number.isFinite(x) && Math.abs(x) <= 1e6 && !Object.is(x, -0)) ||
        args[1] >= args[2] || !text(row[3]) || !text(row[4])) return null;
  } else {
    if (!args.every(text) || ![a, b, c, d].every(text) ||
        args.length !== ({ CleanPath: 3, simple_html_strip: 1 })[entry]) return null;
    // Some reports put the edit first. Recover only a unique source binding.
    const binds = s => s && site?.promise.split(s).length === 2;
    if (binds(a) && !binds(c)) row = [args, c, d, a, b];
    else if (binds(a) && binds(c) && a !== c) return null;
  }
  if (row[3] === 'before' && row[4] === 'after') {
    const pairs = [...symptom.matchAll(/\breplace (?:the unique substring )?`([^`\n]+)` with `([^`\n]+)`/gi)];
    if (pairs.length !== 1 || site?.promise.split(pairs[0][1]).length !== 2) return null;
    row = [args, row[1], row[2], pairs[0][1], pairs[0][2]];
  }
  if (!row[3] || row[1] === row[2] || row[3] === row[4] || /[\r\n]/.test(row[3] + row[4])) return null;
  return row;
}

export function reports(p, runs, parse, deduplicate = parse === witness) {
  return runs.map(r => {
    const report = parseReport(r.answer, { mode: 'test' });
    if (deduplicate) {
      // Ignore a second copy of the same arguments in prose. Keep malformed
      // or conflicting spans pending even if another span is well formed.
      for (const f of report.findings) {
        const arrays = [...f.symptom.matchAll(/`(\[[^\n`]*\])`/g)].map(m => {
          try { return JSON.parse(m[1]); } catch { return null; }
        });
        const args = new Set(arrays.filter(x => Array.isArray(x?.[0]) && x.length === 5).map(x => JSON.stringify(x[0])));
        f.symptom = f.symptom.replace(/`(\[[^\n`]*\])`/g, (span, body) => {
          try { return args.has(JSON.stringify(JSON.parse(body))) ? body : span; } catch { return span; }
        });
      }
    }
    return extract(p, report, parse);
  });
}

export function summarize(summary, matrix, batches, base, adjudicate = resolve) {
  const { entry, scores } = summary;
  const rounds = batches.map((batch, i) => ({
    raw: scores[i].computed,
    findings: batch.map(({ severity, site, witnesses }) => ({
      severity, claims: witnesses.map(w => {
        const prior = classify(matrix, site, w);
        const current = adjudicate(entry, matrix, site, w);
        if (prior.change) assert.deepEqual(current, prior);
        return current;
      }),
    })),
  }));
  const claims = rounds.flatMap(r => r.findings.flatMap(f => f.claims));
  const verified = claims.filter(c => c.status === 'verified');
  const unique = list => [...new Set(list.map(c => c.change))];
  return { repo: summary.repo, entry, base, raw: rounds.map(r => r.raw),
    survivors: matrix.rows.filter(r => !r.failures && Object.keys(r.delta).length).length,
    exact: unique(verified.filter(c => !c.equivalent)), verified: unique(verified),
    equivalent: claims.filter(c => c.equivalent).length, blocked: claims.filter(c => c.status === 'blocked').length,
    ...normalized(base, rounds) };
}

export function prior() {
  const { matrices, results } = evaluate();
  const old = load('contrast-projects', '399d372f269c4a54c98dbb58329ca9b51d904a4498bd242c9870cb3593297c82');
  const paired = load('contrast-paired', '0bb444bac33e10c33042f8ad0693945bbf469f022cfa773c83e91fb7d6e1336f');
  const data = load('contrast-reports', '63c0e3b101a3f8d3bf77deaceab20677ca4013b4631dec37bf05ca3200d19b7e');
  return results.map((r, i) => {
    const k = i % old.length;
    const m = matrices[k];
    const runs = i === old.length ? paired.runs : data.runs.filter(run => run.index === i);
    const result = summarize(r, { ...m, rows: m.rows.filter(row => !row.challenge) }, reports(old[k], runs), r.base);
    assert.deepEqual(result.exact, r.exact);
    return result;
  });
}

export function panel({ parent, dir, data } = {}) {
  data ??= load('semantic94-reports', '5b843b0f902f39a21d1d97f54534e0561329fda5082925f97e93296a989246ea');
  const summaries = analyzeBlind(projects, data, dir, prompt, { retainIncomplete: true });
  const batches = projects.map((p, i) => reports(p, data.runs.filter(r => r.index === i), witness));
  const inputs = batches.map((batch, i) => {
    const extra = batch.flatMap(report => report.flatMap(f => f.witnesses.filter(Boolean).map(w => w[0])));
    return [...new Set([...fixed[i], ...extra].map(x => JSON.stringify(x)))].map(x => JSON.parse(x));
  });
  const matrices = parent ? JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./equivalence_cases.py', import.meta.url)), parent],
    { input: JSON.stringify(inputs), timeout: 180000, stdio: ['pipe', 'pipe', 'inherit'] })) :
    load('semantic94-observations', 'f4f50936c6ad818ab79f6108ecf9700336c5247688b0e7c28cbf350d31a16e29');
  assert.deepEqual(matrices.map(m => m.inputs), inputs);
  const results = matrices.map((m, i) => summarize(summaries[i], m, batches[i], protection(m.rows, fixed[i].length)));
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, option, false, projects, prompt);
  else if (mode === '--execute' && arg) {
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const result = panel({ parent: arg, dir: option, data });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify([...prior(), ...panel({ dir: arg }).results], null, 2));
  }
}
