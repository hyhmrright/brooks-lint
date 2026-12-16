// Opt-in live collection. Retain rejected drafts for the denominator.
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { session } from './run-codex-evals.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { request } from './verify134-design.mjs';
import { sanitize } from './cross-language.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify155-'+name+'.json'));
const repeat=process.argv[3]==='repeat';
const parent=process.argv[2],dir=join(parent,repeat?'repeat':'candidate','blind');
const options={codex:'codex',model:'gpt-6.1-terra',reasoning:'low',timeout:480000,
  auth:join(process.env.CODEX_HOME||join(homedir(),'.codex'),'auth.json')};
const configs=load('controls');
if (repeat) for (const c of configs) c.ast.probes='extended';
const gates=configs.map(deliveryGate);
mkdirSync(dir,{recursive:true});
const runs=[];
for (const [index,p] of load('projects').entries()) {
  const files=snapshot(parent,p);
  for (const round of [1,2,3]) runs.push((async()=>{
    const destination=join(dir,index+'-'+round);
    mkdirSync(destination);
    const {answer,trace,trace_sha256,prompt_sha256}=await session({
      c:{files},arm:'with',prompt:request(p),options,destination});
    const {markdown,...receipt}=gates[index](answer);
    writeFileSync(join(destination,'receipt.json'),JSON.stringify(receipt));
    if (receipt.accepted) writeFileSync(join(destination,'accepted.md'),markdown);
    console.error(index,round,receipt.accepted);
    return {index,round,commit:p.commit,trace_sha256,prompt_sha256,
      reads:trace.skill_reads.map(x=>x.skill),answer:sanitize(answer),receipt};
  })());
}
console.log(JSON.stringify({model:options.model,rounds:3,guided:false,runs:await Promise.all(runs)},null,2));
