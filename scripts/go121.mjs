import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { projects, request, assisted } from './go121-design.mjs';
import { inventory as stats, compare, summarizeBatches } from './gate115-ledger.mjs';
import { inventory as now, transitions } from './gate116-ledger.mjs';
import { goPlan, normalize, observations, replay } from './rounds119.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { evidenceRounds } from './evidence-score.mjs';
import { parseReport } from './report-parse.mjs';

const orders = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const unique = values => [...new Set(values)].sort();
const spread = xs => xs.includes(null) ? null : Math.max(...xs) - Math.min(...xs);

export function sensitivity(plan, batches) {
  assert.equal(batches.length, 3);
  return orders.map(order => {
    const rounds = evidenceRounds(plan, order.map(i => batches[i]));
    const history = transitions(rounds);
    const scores = rounds.map(r => r.cumulative.score);
    return {
      order: order.map(i => i + 1), scores, spread: spread(scores),
      missing: history.map(h => h.missing.length),
      invalidated: history.map(h => h.invalidated.length),
      consistent: unique(rounds.map(r => r.cumulative.identity)).length === 1,
      finalClasses: rounds.at(-1).cumulative.classes,
    };
  });
}

function summarize(plan, runs, checks) {
  const raw = checks.scores.map(s => s.computed);
  if (raw.includes(null)) return null;
  const batches = runs.map(r => parseReport(r.answer, {mode:'test'}).findings.map(normalize));
  return {...summarizeBatches(plan, batches), orders: sensitivity(plan, batches)};
}

export function panel(dir) {
  const traces = new Set();
  const arms = [
    ['reports',request,'8b8a0129d2780b5b0f2d80570152950851fa28287868355cb01a0e3ce61ba939'],
    ['assisted',assisted,'04170ce42a908d854bab67b9358db0b35d59e6e6077c3d7ee5ce2c4d8cc85de6'],
  ].map(([name,prompt,pin]) => {
    const data = load('go121-' + name, pin);
    assert.equal(data.model, 'gpt-6.1-terra');
    for (const r of data.runs) {
      assert.ok(!traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
    }
    const path = dir && join(dir, name === 'reports' ? 'blind' : name);
    return { data, checks: analyzeBlind(projects, data, path, prompt, {retainIncomplete:true}) };
  });
  // Supplemental comparison with the previous checklist on the same image inventory.
  const previous = replay(observations)[0][1].at(-1).cumulative.classes;
  return [stats(0), now(0), goPlan(observations)].map((plan,i) => {
    const [baseline,candidate] = arms.map(a =>
      summarize(plan, a.data.runs.filter(r => r.index === i), a.checks[i]));
    const gate = compare(plan, baseline, candidate);
    const complete = arms.every(a => !a.checks[i].arithmeticErrors) &&
      [baseline,candidate].every(a => a && !a.pending && !a.rejected.length);
    const robust = candidate?.orders.every(o => o.consistent && o.spread !== null && o.spread <= 5 &&
      !o.missing.some(Boolean) && !o.invalidated.some(Boolean)) ?? false;
    const historicalLosses = i === 2 ? previous.filter(id => !candidate?.union.includes(id)) : null;
    return {repo:projects[i].repo, checks:arms.map(a => a.checks[i]), baseline,candidate,
      ...gate, complete, robust, historicalLosses,
      passed:gate.passed && complete && robust && !historicalLosses?.length};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(panel(process.argv[2]), null, 2));
