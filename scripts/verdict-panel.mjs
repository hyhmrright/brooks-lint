import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { collect } from './cross-language.mjs';
import { join } from 'node:path';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { compile, reports } from './ast-consensus.mjs';
import { panel, stress } from './ast-transfer.mjs';
import { reconcile, verdict } from './behavior-verdict.mjs';
import { challenge } from './verdict-challenge.mjs';
import { request, assisted, projects, maps, edits, grids } from './verdict-design.mjs';
import { execute } from './verdict-execute.mjs';

function valid(i, a) {
  if (!Array.isArray(a) || !a.every(Number.isFinite)) return false;
  if (i === 0) return a.length === 1 && Number.isSafeInteger(a[0]) && a[0] >= 0;
  if (i === 1) return [2, 3].includes(a.length) && a.every(x => Math.abs(x) <= 1000);
  return a[0] >= 0 && a[0] < 360 && (a.length === 1 || (a.length === 2 && [0, 2].includes(a[1])));
}

export function probes(text, i) {
  const matches = [...text.matchAll(/`\s*(\[\s*\d+\s*,\s*\[[^\n`]*\])\s*`/g)];
  return matches.length ? matches.map(([, span]) => {
    let p;
    try { p = JSON.parse(span); } catch { return null; }
    return Array.isArray(p) && p.length === 3 && Number.isSafeInteger(p[0]) && p[0] > 0 &&
      valid(i, p[1]) && (i === 0 ? typeof p[2] === 'string' : Number.isFinite(p[2])) ? p : null;
  }) : [null];
}

export function match(matrix, probe) {
  if (!probe) return { status: 'unparsed' };
  const [line, args, expected] = probe;
  const k = matrix.inputs.findIndex(a => JSON.stringify(a) === JSON.stringify(args));
  assert.ok(k >= 0);
  if (matrix.baseline[k] !== expected) return { status: 'wrong expected' };
  const changed = matrix.rows.flatMap((r, j) => r.line === line && Object.hasOwn(r.delta, k) ? [j] : []);
  const hits = changed.filter(j => !matrix.rows[j].caught);
  if (hits.length && new Set(hits.map(j => matrix.rows[j].behavior)).size === 1) {
    return { ids: hits.map(String), status: 'verified assertion' };
  }
  return { status: hits.length ? 'ambiguous' : changed.length ? 'caught only' : 'unmatched' };
}

export function historical() {
  const challenges = load('ast104-challenge', 'f06b16c74092bf0b4a820d8746c4fc4251d824362af79fbee9c79c674987c9e1');
  const arms = [load('ast104-reports', '508d9cf658fb7e59300989c342c3deb2daae8d04bdc460ea684bf156a43729db'),
    load('ast104-assisted', 'db16c591d59230ba914714fc6ecf59dbdd5f8953ec3b9fe2b4a1c41b40c2313c')];
  return panel().map((p, i) => {
    const n = p.matrix.inputs.length - stress(i).length;
    const plan = compile({ ...p.matrix, inputs: p.matrix.inputs.slice(0, n), baseline: p.matrix.baseline.slice(0, n) }, i);
    const design = plan.duties.map(d => ({ id: d.signature, behavior: i === 0 && d.line >= 25 ? 'duration bands' :
      i === 2 && d.family === 'base' ? 'base handling' : d.line + '/' + d.family,
    severity: i === 0 ? 'suggestion' : 'warning' }));
    const [base, assisted] = arms.map(a => reconcile(reports(a, i), plan.verify, design));
    assert.deepEqual(base.union, p.base.union.slice().sort());
    assert.deepEqual(assisted.union, p.assisted.union.slice().sort());
    const extra = compile({ ...p.matrix, rows: challenges[i], budget: p.matrix.inputs.length }, i);
    const combined = design.concat(extra.duties.map(d => ({ id: d.signature,
      behavior: d.line + '/' + d.family, severity: i === 0 ? 'suggestion' : 'warning' })));
    const followup = arms.map(a => reconcile(reports(a, i), probe => {
      const c = plan.verify(probe);
      if (!['unmatched', 'caught only'].includes(c.status)) return c;
      const next = extra.verify(probe);
      return next.id ? next : c;
    }, combined));
    return { repo: p.repo, base, assisted, followup, splits: p.splits.length, conflicts: p.conflicts.length };
  });
}

export function study(parent, dir, fresh = false) {
  if (fresh) assert.ok(parent && dir);
  const traces = new Set();
  const arms = [
    ['blind', 'reports', '4db82297698f690fde413087670d1343410da37cf6c9eda1e79d20238e77172b', request],
    ['assisted', 'assisted', '97dfb42b52ec89322176e75b9a41dad1aa7d3fa8d610ee347ae7b031bc2c4ccb', assisted],
  ].map(([arm, name, pin, prompt]) => {
    const data = fresh ? JSON.parse(readFileSync(join(dir, arm, 'reports.json'), 'utf8')) :
      load('verdict105-' + name, pin);
    for (const run of data.runs) {
      assert.ok(!traces.has(run.trace_sha256));
      traces.add(run.trace_sha256);
    }
    return { data, checks: analyzeBlind(projects, data, dir && join(dir, arm), prompt) };
  });
  assert.equal(arms[0].data.model, arms[1].data.model);
  const archive = parent ? [] : load('verdict105-observations', '05d5fc3ffd911a023da03f898c0a1c2c3fdd2561d124d681701fe38f5fa17ee2');
  return projects.map(({ repo }, i) => {
    const batches = arms.map(a => a.data.runs.filter(r => r.index === i).map(r =>
      parseReport(r.answer, { mode: 'test' }).findings.map(f => ({
        ...f, probes: f.riskCode === 'T5' ? probes(f.symptom, i) : [],
      }))));
    const extra = batches.flat(2).flatMap(f => f.probes.filter(Boolean).map(p => p[1]));
    const matrix = parent ? execute(parent, i, extra) : archive[i].primary;
    assert.deepEqual(matrix.inputs, grids[i].concat(extra));
    assert.equal(matrix.baseline.length, matrix.inputs.length);
    assert.deepEqual(matrix.rows.map(({ delta, ...r }) => r), edits[i].map(([line, , , behavior, severity]) =>
      ({ line, behavior, severity, caught: !severity })));
    const design = matrix.rows.flatMap((r, j) => r.caught ? [] :
      [{ id: String(j), behavior: r.behavior, severity: r.severity }]);
    const [base, guided] = batches.map(b => reconcile(b, p => match(matrix, p), design));
    const plan = challenge(i, maps[i]);
    const more = parent ? execute(parent, i, extra, true) : archive[i].followup;
    assert.deepEqual(more.inputs, plan.inputs.concat(extra));
    assert.deepEqual(more.baseline.slice(plan.inputs.length), matrix.baseline.slice(grids[i].length));
    assert.deepEqual(more.rows.map(({ delta, ...r }) => r), plan.rows.map(([line, , , behavior, severity]) =>
      ({ line, behavior, severity, caught: false })));
    const combined = design.concat(more.rows.map((r, j) => ({
      id: '+' + j, behavior: r.behavior, severity: r.severity,
    })));
    const followup = batches.map(batch => reconcile(batch, probe => {
      const first = match(matrix, probe);
      if (!['unmatched', 'caught only'].includes(first.status)) return first;
      const second = match(more, probe);
      return second.ids ? { ids: second.ids.map(id => '+' + id), status: 'follow-up only' } : first;
    }, combined));
    const arithmeticErrors = arms.map(a => a.checks[i].arithmeticErrors);
    return { repo, matrix, more, followup, base, assisted: guided, arithmeticErrors,
      ...verdict(base, guided, design.map(r => r.id), arithmeticErrors.some(Boolean)) };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, dir, arg, arm] = process.argv.slice(2);
  if (mode === '--discover') {
    assert.ok(dir && arg && ['blind', 'assisted'].includes(arm));
    await collect(dir, arg, false, projects, arm === 'blind' ? request : assisted);
  } else {
    assert.ok([undefined, '--verify', '--execute', '--history', '--compare'].includes(mode));
    if (mode && mode !== '--history') assert.ok(dir);
    const out = mode === '--execute' ? study(dir).map(p => ({ primary: p.matrix, followup: p.more })) :
      mode === '--compare' ? study(dir, arg, true) :
      mode === '--history' ? historical() : study(null, mode === '--verify' ? dir : null);
    console.log(JSON.stringify(out, null, 2));
  }
}
