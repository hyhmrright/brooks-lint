import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { examples, sweep } from '../skills/brooks-test/scripts/obligation-evidence.mjs';
import { assertionsFor, classify, contrast, protection } from './duty-contrast.mjs';
import { rotationPrompt } from './rotation-panel.mjs';

export function scopedPrompt(p) {
  if (p.entry !== 'roundTo') return prompt(p);
  return prompt({ ...p, includeHelpers: true, scope: p.scope.replace('including applyRoundingRule', 'explicitly including helpers round and applyRoundingRule') });
}

export function prompt(p) {
  const format = {
    roundTo: '[number,precision,roundingRule] with finite values. Encode negative zero as the string "-0" in inputs and outputs.',
    windowsReservedNameRegex: '[filename] with boolean results.',
    normalizeUrl: '[url,options] with string results. Use only keepQueryParameters, removeQueryParameters and sortQueryParameters.',
  }[p.entry];
  return rotationPrompt(p) + ' For each decision vary the sign, cardinality, order and scale where applicable. Check fixed points as well as transitions.' +
    ' In each T5 Symptom give the witness as one inline JSON code span [args,original,changed,"before","after"]. Use args ' +
    format + ' The final two strings specify a single literal replacement, with before a unique substring of the original source on the cited line.' +
    ' Use the smallest complete expression possible. Escape JSON correctly. Never run the change. Keep independent issues even when no replacement fits.';
}

function load(name, digest) {
  const bytes = readFileSync(new URL('../evals/codex/contrast-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), digest);
  return JSON.parse(bytes);
}

const projects = load('projects', '399d372f269c4a54c98dbb58329ca9b51d904a4498bd242c9870cb3593297c82');

export function probes(entry) {
  if (entry === 'roundTo') return [...sweep(entry), [-2.75, 0, 'toNearestOrEven'], [0.29, 2, 'down']];
  if (entry === 'windowsReservedNameRegex') {
    return ['PRN', 'aux', 'CoN', 'COM²', 'LPT¹', 'com10', 'con  ', 'con\t', 'com1.', 'nul.tar.gz', 'xaux', 'console'].map(x => [x]);
  }
  assert.equal(entry, 'normalizeUrl');
  return ['b=2&a=1', 'a=z&a=b', 'a=1&B=2', '%3F=1&z=2', 'b=1&a=2&b=0'].flatMap(q =>
    [{}, { keepQueryParameters: [] }, { keepQueryParameters: ['a', '?'], removeQueryParameters: true },
      { removeQueryParameters: true }, { removeQueryParameters: ['?'] }, { sortQueryParameters: false }]
      .map(options => ['https://example.com/?' + q, options]));
}

export function execute(parent, inputs, checks = inputs.map(() => [])) {
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./contrast_cases.py', import.meta.url)), parent],
    { input: JSON.stringify({ inputs, checks }), timeout: 180000, stdio: ['pipe', 'pipe', 'inherit'] }));
}

const text = x => typeof x === 'string' && x.length <= 512 && !/[\r\n\u2028\u2029\uD800-\uDFFF]/u.test(x);

export function parseWitness(entry, value) {
  if (value.length > 4096) return null;
  let row;
  try { row = JSON.parse(value); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 5) return null;
  const [args, a, b, before, after] = row;
  if (!Array.isArray(args) || a === b || !text(before) || !before || !text(after) || before === after) return null;
  if (entry === 'roundTo') {
    if ([args[0], a, b].some(n => Object.is(n, -0))) return null;
    const symptom = '`' + JSON.stringify([args, a, b]) + '`';
    return examples(entry, { symptom, riskCode: 'T5' })[0] ? row : null;
  }
  if (entry === 'windowsReservedNameRegex') {
    return args.length === 1 && text(args[0]) && [a, b].every(x => typeof x === 'boolean') ? row : null;
  }
  const [url, options] = args;
  if (entry !== 'normalizeUrl' || ![url, a, b].every(text) || !url.startsWith('https://example.com/?') ||
      args.length !== 2 || !options || typeof options !== 'object' || Array.isArray(options)) return null;
  for (const [key, v] of Object.entries(options)) {
    if (key === 'sortQueryParameters' && typeof v === 'boolean') continue;
    if (key === 'removeQueryParameters' && typeof v === 'boolean') continue;
    if (!['keepQueryParameters', 'removeQueryParameters'].includes(key) ||
        !Array.isArray(v) || v.length > 32 || !v.every(text)) return null;
  }
  return row;
}

export function extract(project, report, parse = parseWitness) {
  return report.findings.map(f => {
    const id = /^\[O([1-9]\d*)\]/.exec(f.symptom);
    const site = id ? project.rows[Number(id[1]) - 1] : undefined;
    const witnesses = f.riskCode === 'T5' ? [...f.symptom.matchAll(/`[ \t]*(\[[^\n`]*\])[ \t]*`/g)]
      .map(m => parse(project.entry, m[1], site, f.symptom)) : [];
    return { site, witnesses, severity: f.severity };
  });
}

const union = values => [...new Set(values)];

function summarize(project, all, summary, reports) {
  const matrix = { ...all, rows: all.rows.filter(r => !r.challenge) };
  const budget = probes(project.entry).length;
  const base = protection(matrix.rows, budget);
  const open = matrix.rows.filter(r => !r.failures && Object.keys(r.delta).length).map(r => r.change);
  const rounds = reports.map((report, i) => {
    const findings = report.map(({ severity, site, witnesses }) => ({
      severity, claims: witnesses.map(w => classify(matrix, site, w)),
    }));
    const claims = findings.flatMap(f => f.claims);
    return { raw: summary.scores[i].computed, findings, candidates: union(claims.flatMap(c => c.candidates)),
      exact: union(claims.filter(c => c.status === 'verified').map(c => c.change)) };
  });
  const assertions = Array.from({ length: budget }, (_, i) => i);
  const bestSingle = Math.max(...assertions.map(i => protection(matrix.rows, budget, [i]).rate));
  const exhaustive = protection(matrix.rows, budget, assertions).rate;
  const generated = assertionsFor(matrix, budget);
  const challenges = all.rows.filter(r => r.challenge).map(row => ({
    change: row.change, failures: row.failures,
    matches: reports.flatMap((report, i) => report.flatMap(({ site, witnesses }, j) => witnesses.flatMap(w => {
      const claim = classify(all, site, w);
      return claim.change === row.change ? [{ round: i + 1, finding: j + 1, status: claim.status }] : [];
    }))),
  }));
  return { ...summary, challenges, generated, base, bestSingle, exhaustive, open, candidates: union(rounds.flatMap(r => r.candidates)),
    exact: union(rounds.flatMap(r => r.exact)), adjusted: contrast(base, rounds), rounds };
}

export function evaluate({ parent, dir, data, pairDir, paired } = {}) {
  paired ??= load('paired', '0bb444bac33e10c33042f8ad0693945bbf469f022cfa773c83e91fb7d6e1336f');
  const [comparison] = analyzeBlind(projects.slice(0, 1), paired, pairDir, scopedPrompt, { retainIncomplete: true });
  const extraReports = paired.runs.map(r => extract(projects[0], parseReport(r.answer, { mode: 'test' })));
  data ??= load('reports', '63c0e3b101a3f8d3bf77deaceab20677ca4013b4631dec37bf05ca3200d19b7e');
  assert.equal(new Set([...data.runs, ...paired.runs].map(r => r.trace_sha256)).size, 12);
  assert.equal(data.model, paired.model);
  const summaries = analyzeBlind(projects, data, dir, prompt, { retainIncomplete: true });
  const reports = projects.map((p, i) => data.runs.filter(r => r.index === i)
    .map(r => extract(p, parseReport(r.answer, { mode: 'test' }))));
  const inputs = projects.map((p, i) => {
    const extra = reports[i].concat(i ? [] : extraReports).flatMap(report => report.flatMap(f => f.witnesses.filter(Boolean).map(w => w[0])));
    return union([...probes(p.entry), ...extra].map(x => JSON.stringify(x))).map(x => JSON.parse(x));
  });
  const matrices = parent ? execute(parent, inputs) : load('observations', '82d13b3c39c572c3b0e584ac84a8d4e9fedf3702eb526d9db14cfd0a733fe9af');
  assert.deepEqual(matrices.map(m => m.inputs), inputs);
  const results = projects.map((p, i) => summarize(p, matrices[i], summaries[i], reports[i]));
  results.push(summarize(projects[0], matrices[0], comparison, extraReports));
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, option, pairDir] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, option, false, projects, prompt);
  else if (mode === '--paired') await collect(arg, option, false, projects.slice(0, 1), scopedPrompt);
  else if (mode === '--strengthen' && arg) {
    const { matrices, results } = evaluate();
    const checks = results.slice(0, projects.length).map(r => r.generated.assertions);
    const stronger = execute(arg, matrices.map(m => m.inputs), checks);
    stronger.forEach((m, i) => {
      assert.deepEqual(m.baseline, matrices[i].baseline);
      assert.deepEqual(m.inputs, matrices[i].inputs);
      m.rows.forEach((r, j) => {
        const original = matrices[i].rows[j];
        const detected = checks[i].some(a => Object.hasOwn(original.delta, a.position));
        assert.deepEqual(r, { ...original, failures: original.failures + Number(detected) });
      });
    });
    console.log(JSON.stringify(stronger.map(m => m.rows.map(r => r.failures))));
  } else if (mode === '--execute' && arg) {
    const data = option ? JSON.parse(readFileSync(option + '/reports.json')) : undefined;
    const paired = pairDir ? JSON.parse(readFileSync(pairDir + '/reports.json')) : undefined;
    const result = evaluate({ parent: arg, dir: option, data, pairDir, paired });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(evaluate({ dir: arg, pairDir: option }).results, null, 2));
  }
}
