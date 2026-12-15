import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, request, assisted } from './obligation108.mjs';
import { execute } from './obligation108-execute.mjs';
import { inventory, assess, compare, rechecked } from './obligation108-ledger.mjs';

export const observations = load('duty108-observations', '013a2dcbb5a65483bc4e1f9d6aba4706fc440067d7f926c80b8ee2680ecba3a6');

const rechecks = load('duty108-recheck', 'bc42a05087e92cac971dce7540a3558a5166761283cdc7813ce9d0ed7d5f4eec');

export function panel(parent, dir) {
  const traces = new Set();
  const arms = [
    ['reports', request, '24b770d20a9550a714d7a4519632d3b81c0cc13031ea84a35079806f96ed84d5'],
    ['assisted', assisted, '5b27ccde30177ce7031b9109847ab7bb840ea22686e828671d4c27a8b218a776'],
  ].map(([name, prompt, pin]) => {
    const data = load('duty108-' + name, pin);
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
    const expanded = inventory(i,observations[i],true);
    assert.deepEqual(expanded.identities,plan.identities);
    const claims = [blind,guided].map(a => a.rounds.flatMap(r => r.claims.filter(c => c.status !== 'invalid')));
    if (parent) assert.deepEqual(execute(parent,i,claims),rechecks[i]);
    const reviewed = claims.map((arm,j) => {
      assert.equal(arm.length,rechecks[i][j].length);
      return arm.map((claim,k) => {
        const row = rechecks[i][j][k];
        const [, , y,z] = JSON.parse(claim.span);
        assert.equal(row.verified,!row.caught && y === row.original && z === row.changed && y !== z);
        return {span:claim.span,matched:!!claim.hits,...row};
      });
    });
    const sensitivity = batches.map(b => assess(expanded,b));
    const gate = compare(plan,blind,guided,checks.some(c => c.arithmeticErrors));
    const followup = batches.map((b,j) => rechecked(i,plan,b,reviewed[j]));
    return {repo,followup,plan,checks,blind,guided,expanded,sensitivity,reviewed,...gate};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent] = process.argv.slice(2);
  assert.ok(!mode || (['--verify','--execute'].includes(mode) && parent));
  console.log(JSON.stringify(panel(parent, mode === '--verify' ? parent : undefined), null, 2));
}
