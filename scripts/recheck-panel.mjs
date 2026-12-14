import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { request, assisted, projects } from './recheck-design.mjs';
import { execute, reference } from './recheck-execute.mjs';
import { assess, ledger, extract } from './recheck-ledger.mjs';

const prior = load('verdict105-observations', '05d5fc3ffd911a023da03f898c0a1c2c3fdd2561d124d681701fe38f5fa17ee2')[1];
const history = [prior.primary, prior.followup];

export function replay(matrix) {
  let offset = 0, id = 0, confirmed = 0;
  for (const old of history) {
    assert.deepEqual(matrix.args.slice(offset, offset + old.inputs.length), old.inputs);
    assert.deepEqual(matrix.outputs.slice(offset, offset + old.inputs.length), old.baseline);
    for (const row of old.rows) {
      const matches = matrix.rows.filter(r => r.legacy.includes(id));
      assert.equal(matches.length, 1);
      const [current] = matches;
      assert.equal(current.line, row.line);
      assert.equal(current.caught, row.caught);
      for (const k of old.inputs.keys()) assert.equal(current.delta[offset + k], row.delta[k]);
      if (!row.caught) {
        assert.ok(current.panels.every(p => p.count));
        confirmed++;
      }
      id++;
    }
    offset += old.inputs.length;
  }
  return confirmed;
}

function evaluate(matrix, i, batches, errors, adjudicate = false) {
  const plan = ledger(matrix, i, adjudicate);
  const [blind, guided] = batches.map(batch => assess(plan, batch, adjudicate));
  const controls = matrix.rows.filter(r => r.caught).length;
  const unknown = matrix.rows.filter(r => !r.caught && !r.panels.some(p => p.count)).length;
  const repaired = ledger({ ...matrix, rows: matrix.rows.map(r => ({ ...r, caught: r.repairedCaught })) }, i);
  const lost = blind.union.filter(id => !guided.union.includes(id));
  const stableLost = blind.stable.filter(id => !guided.stable.includes(id));
  const absent = blind.union.filter(id => !guided.rounds.every(r => r.measured.includes(id)));
  // This gate describes the bounded execution experiment only. Claims
  // about prose accuracy need separate review.
  const accepted = plan.duties.length > 0 && !errors.some(Boolean) && !unknown && !repaired.duties.length &&
    !lost.length && !stableLost.length && !absent.length && !guided.missing.length &&
    guided.same && guided.spread <= 5 && guided.rounds.every(r => !r.pending && !r.rejected.length);
  return { blind, guided, controls, unknown, duties: plan.duties, afterRepair: repaired.duties.length,
    lost, stableLost, absent, accepted };
}

function findings(data, index, i) {
  return data.runs.filter(r => r.index === index).map(r => {
    const report = parseReport(r.answer, { mode: 'test' });
    assert.ok(report.valid);
    return report.findings.map(f => ({ ...f, probes: f.riskCode === 'T5' ? extract(f.symptom, i) : [] }));
  });
}

function previousReports(primary) {
  const plan = ledger(primary, 0);
  return [
    load('verdict105-reports', '4db82297698f690fde413087670d1343410da37cf6c9eda1e79d20238e77172b'),
    load('verdict105-assisted', '97dfb42b52ec89322176e75b9a41dad1aa7d3fa8d610ee347ae7b031bc2c4ccb'),
  ].map(data => assess(plan, findings(data, 1, 0)));
}

export function panel(parent, dir, fresh = false) {
  if (fresh) assert.ok(parent && dir);
  const traces = new Set();
  const arms = [
    ['blind', request, '89e903366993d6d3069d9867d38e019b6c0eb4435f1cf5da106c1dc8564b4689'],
    ['assisted', assisted, 'a2b3bc6d9b5a3526b5e95290e6cfb30f5b4f6d818327c50f9aa82b9fc35b28d5'],
  ].map(([name, prompt, pin]) => {
    const data = fresh ? JSON.parse(readFileSync(join(dir, name, 'reports.json'), 'utf8')) :
      load('recheck106-' + name, pin);
    for (const r of data.runs) {
      assert.ok(!traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
    }
    return { data, checks: analyzeBlind(projects, data, dir && join(dir, name), prompt) };
  });
  assert.equal(arms[0].data.model, arms[1].data.model);
  const archive = parent ? null : load('recheck106-observations', '5d0b28fc26136c22615fa6e5f80edb4039c5d9a987e03eb387a347089b880db2');
  return projects.map(({ repo }, i) => {
    const batches = arms.map(a => findings(a.data, i, i));
    const args = i ? [] : history.flatMap(m => m.inputs);
    args.push(...batches.flat(2).flatMap(f => f.probes.filter(Boolean).map(p => p[1])));
    const matrix = parent ? execute(parent, i, args) : archive[i];
    assert.deepEqual(matrix.args, args);
    assert.deepEqual(matrix.outputs, args.map(a => reference(i, a)));
    const confirmed = i ? null : replay(matrix);
    const errors = arms.map(a => a.checks[i].arithmeticErrors);
    const primary = { ...matrix, rows: matrix.rows.filter(r => !r.exploratory) };
    return { repo, confirmed, errors, matrix, previous: i ? null : previousReports(primary),
      primary: evaluate(primary, i, batches, errors),
      followup: evaluate(matrix, i, batches, errors), adjudicated: evaluate(matrix, i, batches, errors, true) };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, dir, arg, arm] = process.argv.slice(2);
  if (mode === '--discover') {
    assert.ok(dir && arg && ['blind', 'assisted'].includes(arm));
    await collect(dir, arg, false, projects, arm === 'blind' ? request : assisted);
  } else {
    assert.ok([undefined, '--verify', '--execute', '--compare'].includes(mode));
    if (mode) assert.ok(dir);
    const out = mode === '--execute' ? panel(dir).map(p => p.matrix) :
      mode === '--compare' ? panel(dir, arg, true) : panel(null, dir);
    console.log(JSON.stringify(out, null, 2));
  }
}
