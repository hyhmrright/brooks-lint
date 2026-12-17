import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,summarize } from './verify162-results.mjs';
import { isolation,projects } from './verify170-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { isolate } from './verify170-isolate.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';

const arms=['separate','block','compact170'];
const options={keepRejected:true,httpsFallback:true};

export function results(data) {
  const seen=new Set();
  const reference=[],labels=[];
  const probes=projects.map(p=>discover(p.config,{checksum:true}));
  return arms.flatMap(arm=>{
    const panel=isolation(arm);
    const batch=data[arm];
    return summarize(batch,[arm],panel,options).map((r,n)=>{
      const {i,round,score,strict,invalid,tokens,uncached,behaviors}=r;
      const {trace,answer,checks,httpsFallback=false}=batch.records[n];
      assert.ok(!seen.has(trace));
      seen.add(trace);
      const {config}=panel[i];
      const expected=probes[i].vectors;
      const missing=[...expected.keys()].filter(k=>!behaviors.includes(k)).length;
      if (arm==='separate') reference.push(behaviors);
      const paired=reference[n].length;
      const lost=reference[n].filter(k=>!behaviors.includes(k)).length;
      const row={arm,i,round,httpsFallback,strict,score,invalid,tokens,uncached,
        expected:expected.size,missing,paired,lost};
      if (!strict || invalid) return row;
      const {groups}=strictDelivery(config,batch.locks[i])(answer,checks);
      const obligation=i===2?years:undefined;
      const {initial,proofs,audit}=isolate(config,groups,obligation);
      const isolated=Object.keys(audit.isolated);
      if (arm==='separate') labels[n]=isolated;
      assert.ok(labels[n],'missing independent reference');
      return {...row,mixed:initial.mixed.length,proofs:proofs.length,isolated:isolated.length,
        pending:audit.unresolved.length,referenceLabels:labels[n].length,
        missingLabels:labels[n].filter(label=>!isolated.includes(label))};
    });
  });
}

export function years(x) {
  return x%400===0?'400-year restoration':x%100===0?'century exception':
    x%4===0?'ordinary leap':'ordinary non-leap';
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if (process.argv[2]==='collect') {
    const data=Object.fromEntries(arms.map(arm=>[arm,
      collect('_workspace/verify170/'+arm,[arm],isolation(arm),options)]));
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else console.table(results(JSON.parse(readFileSync('evals/codex/verify170.json'))));
}
