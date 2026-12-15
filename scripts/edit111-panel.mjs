import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, request, assisted } from './edit111-design.mjs';
import { execute } from './edit111-execute.mjs';
import { inventory, assess, compare } from './edit111-ledger.mjs';

export const observations = load('edit111-observations', 'ec9563eed81ecc3b83245f05abd1e09f078eb4d7bfbacbcf904a895cf25ff94c');

const extra = load('edit111-extra','77d492fa9022411df6ad42b55171245f3bd93aa90014b791f392082446c76b76');

export function panel(parent, dir) {
  const traces = new Set();
  const arms = [
    ['reports', request, 'b105f12e864517b2ee7ca0cb7660891a44208fe9517da189218329aff0c7dae9'],
    ['assisted', assisted, 'ab9fac44f1e2448fbf9c8fb74350d41fff8a538ccd43806b34cf156a9b763a06'],
  ].map(([name, prompt, pin]) => {
    const data = load('edit111-' + name, pin);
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
    if (checks.some(c => c.spread === null)) return {repo, checks, accepted:false};
    const batches = arms.map(({data}) => data.runs.filter(r => r.index === i)
      .map(r => parseReport(r.answer, {mode:'test'}).findings));
    const [blind, guided] = batches.map(b => assess(plan,b));
    const gate = compare(plan,blind,guided,checks.some(c => c.arithmeticErrors));
    if (parent) assert.deepEqual(execute(parent,i,true),extra[i]);
    const expanded = inventory(i,observations[i],extra[i]);
    const followup = {plan:expanded,arms:batches.map(b => assess(expanded,b))};
    return {repo,plan,checks,blind,guided,followup,...gate};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent] = process.argv.slice(2);
  assert.ok(!mode || (['--verify','--execute'].includes(mode) && parent));
  console.log(JSON.stringify(panel(parent, mode === '--verify' ? parent : undefined), null, 2));
}
