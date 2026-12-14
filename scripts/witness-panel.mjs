import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, request, assisted } from './witness-design.mjs';
import { extra } from './witness-challenge.mjs';
import { execute } from './witness-execute.mjs';
import { inventory, assess, compare } from './witness-ledger.mjs';

export const observations = load('group107-observations', '7b7e46d706c5866f219eb86750b1eee696bb3ac444bdbfc8f63bd6595eddc5e9');

const supplemental = load('group107-extra', 'c5f53de09885fdef87f497150637c0fd5418f533a6a4ab24bc583b7ac50c14a8');

export function panel(parent, dir) {
  const traces = new Set();
  const arms = [
    ['reports', request, '02adddca52bc46d1c4aa6573001b07d9e20c654280e5504ce65a2960ae504fb7'],
    ['assisted', assisted, 'd46e78d78000cf9c28124b8c2f9c4e986a207c39bb2ee0b7013144052906203e'],
  ].map(([name, prompt, pin]) => {
    const data = load('group107-' + name, pin);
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
    if (parent) assert.deepEqual(execute(parent, i, true), supplemental[i]);
    const expanded = inventory(i, observations[i].concat(supplemental[i]), extra[i]);
    const followup = {plan:expanded, arms:batches.map(b => assess(expanded,b))};
    return {repo, plan, checks, blind, guided, followup,
      ...compare(plan, blind, guided, checks.some(c => c.arithmeticErrors))};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent] = process.argv.slice(2);
  assert.ok(!mode || (['--verify','--execute'].includes(mode) && parent));
  console.log(JSON.stringify(panel(parent, mode === '--verify' ? parent : undefined), null, 2));
}
