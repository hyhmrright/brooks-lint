import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,summarize } from './verify162-results.mjs';
import { trial,fresh } from './verify169-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { adjudicate,decision } from './verify168-review.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';

const arms=['brief','early','block'];
const options={keepRejected:true};

export function results(data) {
  const seen=new Set();
  const probes=trial('brief').map(p=>discover(p.config,{checksum:true}));
  return arms.flatMap(arm=>{
    const panel=trial(arm);
    const batch=data[arm];
    return summarize(batch,[arm],panel,options).map((r,n)=>{
      const {i,round,score,strict,invalid,tokens,uncached,behaviors}=r;
      const {trace,answer,checks}=batch.records[n];
      assert.ok(!seen.has(trace));
      seen.add(trace);
      const {config}=panel[i];
      const expected=probes[i].vectors;
      const missing=[...expected.keys()].filter(k=>!behaviors.includes(k)).length;
      const row={arm,i,round,strict,score,invalid,tokens,uncached,expected:expected.size,missing};
      if (!strict || invalid || missing) return row;
      const {groups}=strictDelivery(config,batch.locks[i])(answer,checks);
      const obligation=i<fresh.length?decision:years;
      const audit=adjudicate(config,groups,obligation);
      return {...row,isolated:Object.keys(audit.isolated).length,pending:audit.unresolved.length};
    });
  });
}

function years(x) {
  return x%400===0?'400-year restoration':x%100===0?'century exception':
    x%4===0?'ordinary leap':'ordinary non-leap';
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if (process.argv[2]==='collect') {
    const data=Object.fromEntries(arms.map(arm=>[arm,
      collect('_workspace/verify169/'+arm,[arm],trial(arm),options)]));
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else console.table(results(JSON.parse(readFileSync('evals/codex/verify169.json'))));
}
