import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { collect,summarize } from './verify162-results.mjs';
import { discover } from './verify166-probes.mjs';
import { blind,assistedPanel } from './verify168-panel.mjs';
import { adjudicate } from './verify168-review.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';

const assisted=assistedPanel(discover);
const arms=['fixed','brief'];
const options={keepRejected:true};

export function results(data) {
  const traces=new Set();
  function batch(input,methods,panel) {
    return summarize(input,methods,panel,options).map((row,n)=>{
      const {arm,i,round,score,strict,tokens,uncached,invalid,behaviors}=row;
      const {answer,checks,trace}=input.records[n];
      assert.ok(!traces.has(trace));
      traces.add(trace);
      const {config}=panel[i];
      const probe=discover(config,{checksum:true});
      const missing=[...probe.vectors.keys()].filter(k=>!behaviors.includes(k)).length;
      const result={arm,i,round,strict,score,tokens,uncached,invalid,missing};
      if (!strict || invalid || missing) return {...result,independent:null};
      // Keep a mixed original intact when every vector is already present.
      const receipt=strictDelivery(config,input.locks[i])(answer,checks);
      const obligations=i===1?
        x=>x<200?'reject below 200':x<300?'accept 2xx':'reject above 299':
        x=>x%400===0?'400-year restoration':x%100===0?'century exception':
          x%4===0?'ordinary leap':'ordinary non-leap';
      const audit=adjudicate(config,receipt.groups,obligations);
      return {...result,independent:Object.keys(audit.isolated).length,pending:audit.unresolved.length};
    });
  }
  return [...batch(data.blind,arms,blind),...batch(data.assisted,['host'],assisted)];
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root='_workspace/verify168';
  if (process.argv[2]==='collect') {
    const data={blind:collect(root,arms,blind,options),assisted:collect(root+'/second',['host'],assisted,options)};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else console.table(results(JSON.parse(readFileSync('evals/codex/verify168.json'))));
}
