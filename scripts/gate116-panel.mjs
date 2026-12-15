import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { projects,request,assisted } from './gate116-design.mjs';
import { reviewQueue } from './gate115-review.mjs';
import { execute } from './gate116-execute.mjs';
import { data,inventory,summarize,compare } from './gate116-ledger.mjs';

export function panel(parent,dir) {
  const traces=new Set();
  const arms=[
    ['reports',request,'240d51c2f3038de0380cbedecf2d5097febc5eed21470a7a8f40c355e493fc77'],
    ['assisted',assisted,'a37586b1182269828adcba716836dce495ec4c8c4e76c3b8fc949e50928e5114'],
  ].map(([name,prompt,pin])=>{
    const corpus=load('gate116-'+name,pin);
    assert.equal(corpus.model,'gpt-6.1-terra');
    for(const r of corpus.runs) {
      assert.ok(!traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
    }
    const folder=dir&&join(dir,name==='reports'?'blind':name);
    const checks=analyzeBlind(projects,corpus,folder,prompt,{retainIncomplete:true});
    return {checks,runs:corpus.runs};
  });
  return projects.map(({repo},i)=>{
    if(parent) assert.equal(JSON.stringify(execute(parent,i)),JSON.stringify(data[i]));
    const plan=inventory(i);
    const reports=arms.map(a=>a.runs.filter(r=>r.index===i).map(r=>r.answer));
    const [baseline,candidate]=reports.map(batch=>summarize(plan,batch));
    const queues=reports.map(batch=>reviewQueue(plan,batch));
    const gate=compare(plan,baseline,candidate);
    return {repo,checks:arms.map(a=>a.checks[i]),classes:new Set(plan.witnesses.map(w=>w.id)).size,
      baseline,candidate,queues,...gate,passed:gate.passed&&arms[1].checks[i].arithmeticErrors===0};
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode,parent]=process.argv.slice(2);
  assert.ok(!mode||(['--verify','--execute'].includes(mode)&&parent));
  console.log(JSON.stringify(panel(parent,mode==='--verify'?parent:null),null,2));
}
