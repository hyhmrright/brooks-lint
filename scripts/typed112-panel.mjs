import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, request, assisted } from './typed112-design.mjs';
import { execute } from './typed112-execute.mjs';
import { inventory, evaluate, compare, data as observations } from './typed112-ledger.mjs';
import { recheck, verifyAnchor, exhaustive } from './typed112-recheck.mjs';

import { history } from './typed112-history.mjs';

export function panel(parent, dir) {
  if (parent) verifyAnchor(parent);
  const traces = new Set();
  const arms = [
    ['reports', request, '54f196e7d730733273ec7b43b561a1c9a31e306fe3603af41cf8b86d3ce7fde5'],
    ['assisted', assisted, 'bdd6a6552f7aee4de909dc42f40a88967a2b99c2a253c8185bd08bf0868880e7'],
    ['exhaustive', exhaustive, 'abca96017e7f1b7032655568144ea391308701db706ccf45324e5688e4829fec'],
  ].map(([name, prompt, pin]) => {
    const data = load('typed112-' + name, pin);
    assert.equal(data.model, 'gpt-6.1-terra');
    for (const r of data.runs) {
      assert.ok(!traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
    }
    const folder = dir && join(dir, name === 'reports' ? 'blind' : name);
    const checks = analyzeBlind(projects, data, folder, prompt, {retainIncomplete:true});
    return { data, checks };
  });
  return projects.map(({repo}, i) => {
    if (parent) assert.deepEqual(execute(parent, i), observations[i]);
    const plan = inventory(i, observations[i]);
    const checks = arms.map(a => a.checks[i]);
    if (checks.slice(0,2).some(c => c.spread === null)) return {repo, checks, accepted:false,secondary:false};
    const batches = arms.map(({data}) => data.runs.filter(r => r.index === i)
      .map(r => parseReport(r.answer, {mode:'test'}).findings));
    const [blind, guided] = batches.slice(0,2).map(b => evaluate(plan,b));
    const gate = compare(plan,blind,guided,checks.slice(0,2).some(c => c.arithmeticErrors));
    const repeats = batches.map((b,j) => {
      if (checks[j].spread === null) return null;
      const repeat = recheck(plan,i,b);
      return {...repeat,history:history(plan,repeat.arm)};
    });
    const followup = repeats[2];
    const secondary = !!followup && !checks[2].arithmeticErrors && followup.all && followup.consistent;
    return {repo,plan,checks,blind,guided,...gate,repeats,secondary};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent] = process.argv.slice(2);
  assert.ok(!mode || (['--verify','--execute'].includes(mode) && parent));
  console.log(JSON.stringify(panel(parent, mode === '--verify' ? parent : undefined), null, 2));
}
