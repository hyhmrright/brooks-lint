import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { projects,request,assisted } from './gate115-design.mjs';
import { reviewQueue } from './gate115-review.mjs';
import { execute } from './gate115-execute.mjs';
import { data,inventory,summarize,compare } from './gate115-ledger.mjs';

export function panel(parent,dir) {
  const traces=new Set();
  const arms=[
    ['reports',request,'42e279f74c683ab65cb98a0336aae88674d370f01427d3a1e3f12795f9dd7a72'],
    ['assisted',assisted,'9f3ba7e12ebccaf995187d4e64473c083499291dafbc0539b272d8fd41dc6db4'],
  ].map(([name,prompt,pin])=>{
    const corpus=load('gate115-'+name,pin);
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
    return {repo,checks:arms.map(a=>a.checks[i]),classes:new Set(plan.witnesses.map(w=>w.id)).size,
      baseline,candidate,queues,...compare(plan,baseline,candidate)};
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode,parent]=process.argv.slice(2);
  assert.ok(!mode||(['--verify','--execute'].includes(mode)&&parent));
  console.log(JSON.stringify(panel(parent,mode==='--verify'?parent:null),null,2));
}
