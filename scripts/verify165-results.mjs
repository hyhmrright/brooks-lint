import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect,summarize,compare } from './verify162-results.mjs';
import { ranges,remaining } from './verify164-panel.mjs';
import { republican } from './verify165-panel.mjs';
import { prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { reviewOverlap } from '../skills/brooks-test/scripts/range-plan.mjs';

const arms=['ledger','separate'];
const read=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));

export function results({development,repeat,rest,first}) {
  const base=read('verify162');
  assert.deepEqual(development.locks,base.locks);
  const records=[...base.records.filter(r=>r.arm==='base'),...development.records];
  const traces=[...records,...repeat.records,...rest.records,...first.records].map(r=>r.trace);
  assert.equal(new Set(traces).size,traces.length);
  const paired=compare(summarize({...development,records},['base',...arms]),arms);
  const extra=[];
  for (const [data,panel] of [[repeat,ranges],[rest,remaining],[first,republican]]) {
    for (const [n,row] of summarize(data,arms,panel).entries()) {
      const {repo,config}=panel[row.i];
      const label=panel===republican?repo+'#'+config.first:repo;
      const result={...row,repo:label};
      if (config.range && row.strict) {
        const {groups}=prepareDelivery(config,data.locks[row.i])(data.records[n].answer);
        result.overlap=reviewOverlap(config,groups);
      }
      extra.push(result);
    }
  }
  return {paired,extra};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,mode,root='_workspace']=process.argv;
  if (mode==='boundary') {
    console.log(JSON.stringify(collect(join(root,'verify165'),['boundary'],republican),null,2));
  } else if (mode==='collect') {
    const data={development:collect(join(root,'verify162'),arms),
      repeat:collect(join(root,'verify164/repeat'),arms,ranges),
      rest:collect(join(root,'verify164/remaining'),arms,remaining),
      first:collect(join(root,'verify165'),arms,republican)};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else {
    const original=read('verify165');
    const {paired,extra}=results(original);
    console.table(paired);
    console.table(extra.map(({arm,repo,round,strict,score,tokens,uncached,examples,invalid,overlap})=>
      ({arm,repo,round,strict,score,tokens,uncached,examples,invalid,review:overlap?.needsReview,
        inputs:overlap?.assertions?.map(a=>a.input).join(',')})));
    console.table(followup(read('verify165-boundary'),original)
      .map(({i,round,strict,score,tokens,examples,reference,lost})=>({i,round,strict,score,tokens,examples,reference,lost})));
  }
}

export function followup(data,original) {
  assert.deepEqual(data.locks,original.first.locks);
  const previous=summarize(original.first,arms,republican).filter(r=>r.arm==='separate');
  const seen=new Set(Object.values(original).flatMap(panel=>panel.records.map(r=>r.trace)));
  return summarize(data,['boundary'],republican).map((row,n)=>{
    assert.ok(!seen.has(data.records[n].trace));
    const before=previous[n].behaviors;
    return {...row,reference:before.length,lost:before.filter(v=>!row.behaviors.includes(v)).length};
  });
}
