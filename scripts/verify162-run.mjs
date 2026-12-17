import { discover } from './verify166-probes.mjs';
import { blind,assistedPanel } from './verify168-panel.mjs';
// Opt-in. Never execute a command from a saved trace.
import { identifiers,routing } from './verify167-panel.mjs';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { session } from './run-codex-evals.mjs';
import { request } from './verify134-design.mjs';
import { panel as development,originals } from './verify162-panel.mjs';
import { holdouts,expanded } from './verify163-panel.mjs';
import { fresh,ranges,remaining } from './verify164-panel.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';
import { republican,instruction } from './verify165-panel.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';

// Recognize the two observed CLI pipelines conservatively. A shell trace
// is evidence of execution, never a trusted replacement for host replay.
function calculatorCommand(command) {
  const prefix='/bin/zsh -lc "';
  if (!command.startsWith(prefix)) return false;
  const body=command.slice(prefix.length);
  const local=body.match(/^cd \.agents\/skills\/brooks-test(?:;| &&) /)?.[0];
  const path=(local?'':'.agents/skills/brooks-test/')+'scripts/check-witness.mjs';
  const call=body.slice(local?.length??0);
  return call.startsWith("printf '%s") &&
    call.replace(/(?: --joint)?\s*"$/,'').endsWith('| node '+path);
}

export function observed(events,answer) {
  const checks=[];
  for (const e of events) {
    if (e.type!=='item.completed') continue;
    const i=e.item;
    if (i.type==='agent_message' && i.phase==='final_answer') {
      assert.equal(i.text.trim(),answer);
      return checks;
    }
    if (i.type!=='command_execution' || i.exit_code!==0 ||
        !calculatorCommand(i.command)) continue;
    try {
      const {sha256,groups,issues,score}=JSON.parse(i.aggregated_output);
      if (sha256 && groups && issues?.length===0) checks.push({sha256,groups,issues,score});
    } catch { /* Non-JSON output cannot attest to a draft. */ }
  }
  throw Error('missing final answer');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,root,arm,suite]=process.argv;
  const panels={blind,identifiers,routing,holdouts,expanded,fresh,ranges,remaining,republican,supplemental,luxon};
  if (suite==='final171') {
    const {panel171}=await import('./verify171-panel.mjs');
    panels.final171=panel171(arm);
  }
  if (suite==='isolation') {
    const {isolation}=await import('./verify170-panel.mjs');
    panels.isolation=isolation(arm);
  }
  if (suite==='trial') {
    const {trial}=await import('./verify169-panel.mjs');
    panels.trial=trial(arm);
  }
  if (suite==='assisted') panels.assisted=assistedPanel(discover);
  assert.ok(!suite || Object.hasOwn(panels,suite));
  const panel=suite ? panels[suite] : development;
  const locks=JSON.parse(readFileSync(join(root,'locks.json')));
  const gates=panel.map((p,i)=>strictDelivery(p.config,locks[i]));
  const files=panel.map(p=>originals(root,p));
  const options={codex:'codex',model:'gpt-6.3-astra',reasoning:'low',timeout:480000,
    auth:join(process.env.CODEX_HOME||join(homedir(),'.codex'),'auth.json')};
  mkdirSync(join(root,arm));
  async function run(i,r) {
    const destination=join(root,arm,i+'-'+r);
    mkdirSync(destination);
    const {answer}=await session({c:{files:files[i]},arm:'with',prompt:instruction(request(panel[i]),arm),options,destination});
    const events=readFileSync(join(destination,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
    const {markdown,...receipt}=gates[i](answer,observed(events,answer));
    writeFileSync(join(destination,'receipt.json'),JSON.stringify(receipt));
    if (receipt.accepted) writeFileSync(join(destination,'accepted.md'),markdown);
    console.log(i,r,receipt.interactive,receipt.accepted);
  }
  const jobs=panel.flatMap((_,i)=>[1,2,3].map(r=>run(i,r)));
  for (const result of await Promise.allSettled(jobs)) if (result.status==='rejected') {
    console.error(result.reason);
    process.exitCode=1;
  }
}
