import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { projects, request, assisted } from './poly114-design.mjs';
import { execute } from './poly114-execute.mjs';
import { inventory, analyze, compare, data as observations } from './poly114-ledger.mjs';

import { adjacentEvidence, evidenceRounds } from './evidence-score.mjs';
import { parseReport } from './report-parse.mjs';
import { expanded, extra, repeat } from './poly114-repeat.mjs';
import { challenge, summarizeChallenge } from './poly114-challenge.mjs';

export function panel(parent, dir) {
  if (parent) assert.deepEqual(challenge(parent),extra);
  summarizeChallenge(extra);
  const traces = new Set();
  const arms = [
    ['reports', request, 'ef52b800d53fcee47f7473ecc96051b66feb8026a8ec084919e29913ca3fb13a'],
    ['assisted', assisted, '6ca27c4b52a8b560907dc023087532d7fc1deca1abf0431099570bb0b26c6d53'],
    ['repeat', repeat, '2db28ff86388604150e61f122727562d63f08ae1e80d717b2b18a7795d8b6e9a'],
  ].map(([name, prompt, pin]) => {
    const data = load('poly114-' + name, pin);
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
    if (checks.slice(0,2).some(c=>c.spread===null)) return {repo,checks,passed:false};
    const reports=arms.map(({data})=>data.runs.filter(r=>r.index===i).map(r=>r.answer));
    const [blind,guided]=reports.slice(0,2).map(batch=>analyze(plan,batch));
    const primary={repo,checks,plan,blind,guided,...compare(plan,blind,guided)};
    if(checks[2].spread===null) return {...primary,secondary:{passed:false}};
    const extended=expanded(i);
    const [ordinary,prior,followup]=reports.map(batch=>analyze(extended,batch));
    const diagnostic=reports.map(batch=>evidenceRounds(extended,batch.map(text=>parseReport(text,{mode:'test'}).findings)));
    const recovered=evidenceRounds(adjacentEvidence(extended),reports[2].map(text=>parseReport(text,{mode:'test'}).findings));
    return {...primary,diagnostic,recovered,secondary:{ordinary,prior,followup,...compare(extended,ordinary,followup)}};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent] = process.argv.slice(2);
  assert.ok(!mode || (['--verify','--execute'].includes(mode) && parent));
  console.log(JSON.stringify(panel(parent, mode === '--verify' ? parent : undefined), null, 2));
}
