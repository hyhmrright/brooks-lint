import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { experiments } from './verify161-panel.mjs';
import { request } from './verify134-design.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay, prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';

export function summarize(records) {
  const plan=[...experiments()];
  assert.equal(records.length,plan.length);
  assert.equal(new Set(records.map(r=>r.trace)).size,plan.length);
  return plan.map(({name,arm,index,p,round},i)=>{
    const r=records[i];
    assert.deepEqual([r.name,r.arm,r.index,r.round,r.commit,r.prompt],
      [name,arm,index,round,p.commit,digest(request(p))]);
    const {config}=p;
    const receipt=prepareDelivery(config,freezeReplay(config))(r.answer);
    if (r.accepted) assert.ok(receipt.accepted);
    const score=Number(r.answer.match(/\*\*Health Score:\*\* (\d+)\/100/)?.[1]);
    if (receipt.accepted) assert.equal(score,receipt.score);
    const {input_tokens,output_tokens,cached_input_tokens}=r.usage;
    assert.ok(input_tokens>0 && output_tokens>0 && cached_input_tokens<=input_tokens);
    const tokens=input_tokens+output_tokens;
    const {examples,truncated}=receipt.proposals;
    assert.equal(truncated,false);
    const spans=[...r.answer.matchAll(/`(\s*\[\s*\d+\s*,\s*"[^\n`]*)`/g)];
    assert.equal(examples.length,spans.length);
    const shown=new Set(),affected=new Set();
    for (const [j,e] of examples.entries()) {
      if (e.status!=='survives') continue;
      const tuple=JSON.parse(spans[j][1]);
      for (const [k,args] of config.domain.entries()) {
        if (JSON.stringify(args)===JSON.stringify(tuple[3])) shown.add(k);
        const {outputs:[a,b]}=verifyProposal(config,[...tuple.slice(0,3),args,...tuple.slice(4)]);
        if (a!==b) affected.add(k);
      }
    }
    const {diagnosis,evidence}=receipt;
    const {accepted}=r;
    return {name,arm,index,round,score,accepted,replay:receipt.accepted,interactive:r.interactive,joint:accepted && r.interactive,
      diagnosis,evidence,shown:[...shown].sort().join(','),affected:[...affected].sort().join(','),
      examples:examples.length,invalid:examples.filter(e=>e.status!=='survives').length,
      tokens,uncached:tokens-cached_input_tokens};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const rows=summarize(JSON.parse(readFileSync(process.argv[2])));
  for (const key of new Set(rows.map(r=>[r.name,r.arm,r.index].join('/')))) {
    const batch=rows.filter(r=>[r.name,r.arm,r.index].join('/')===key);
    const sum=k=>batch.reduce((n,r)=>n+r[k],0);
    const values=k=>[...new Set(batch.map(r=>r[k]))];
    console.log(key,batch.map(r=>r.score).join('/'),sum('accepted'),sum('interactive'),sum('joint'),
      values('diagnosis').length,values('evidence').length,values('shown'),values('affected'),
      sum('examples'),sum('invalid'),sum('tokens'),sum('uncached'));
  }
}
