import { instruction } from './verify165-panel.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { panel as development } from './verify162-panel.mjs';
import { observed } from './verify162-run.mjs';
import { request } from './verify134-design.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';

const originalArms=['base','candidate','followup','batch'];

export function collect(root,arms=originalArms,panel=development,{keepRejected=false,httpsFallback=false}={}) {
  const locks=JSON.parse(readFileSync(join(root,'locks.json')));
  const records=[];
  for (const arm of arms) for (const [i,p] of panel.entries()) {
    const gate=strictDelivery(p.config,locks[i]);
    for (const round of [1,2,3]) {
      const read=file=>readFileSync(join(root,arm,i+'-'+round,file),'utf8');
      const raw=read('events.jsonl');
      const events=raw.trim().split('\n').map(JSON.parse);
      assert.equal(events.at(-1).type,'turn.completed');
      assert.equal(events.filter(e=>e.type==='turn.completed').length,1);
      const prompt=instruction(request(p),arm);
      assert.equal(JSON.parse(read('prompt-input.json')).at(-1).content.at(-1).text,prompt);
      const finals=events.filter(e=>e.type==='item.completed' && e.item.phase==='final_answer');
      // Some CLI versions emit WebSocket errors before successfully
      // starting HTTPS. Keep the original final event and usage visible.
      const fallback=httpsFallback && events.some(e=>e.type==='error');
      if (fallback) {
        assert.ok(events[0].type==='thread.started' && events[1].type==='turn.started');
        assert.ok(events.slice(2,6).length===4 && events.slice(2,6).every((e,i)=>
          e.type==='error' && e.message.startsWith('Reconnecting... '+(i+2)+'/5 (unexpected status 403 Forbidden')));
        assert.ok(events[6].item.message.startsWith('Falling back from WebSockets to HTTPS transport.'));
        assert.ok(!events.slice(7).some(e=>e.type==='error' || e.type==='turn.failed' || e.item?.type==='error'));
        assert.equal(finals.length,1);
        assert.equal(events.at(-2),finals[0]);
      }
      const answer=fallback?finals[0].item.text.trim():read('answer.txt');
      const ambiguous=keepRejected && finals.length>1;
      if (ambiguous) assert.equal(finals.at(-1).item.text.trim(),answer);
      const checks=ambiguous?[]:observed(events,answer);
      const {markdown,...receipt}=gate(answer,checks);
      if (ambiguous) assert.ok(!receipt.accepted);
      else if (!fallback && arm!=='base') {
        assert.deepEqual(receipt,JSON.parse(read('receipt.json')));
        if (receipt.accepted) assert.equal(read('accepted.md'),answer);
      }
      records.push({arm,i,round,prompt:digest(prompt),trace:digest(raw),usage:events.at(-1).usage,answer,checks,...(fallback?{httpsFallback:true}:{}),...(ambiguous?{finals:finals.length}:{})});
    }
  }
  return {locks,records};
}

export function summarize({locks,records},arms=originalArms,panel=development,{keepRejected=false}={}) {
  const size=panel.length*3;
  assert.equal(locks.length,panel.length);
  assert.equal(records.length,arms.length*size);
  assert.equal(new Set(records.map(r=>r.trace)).size,arms.length*size);
  return records.map(({arm,i,round,prompt,usage,answer,checks},n)=>{
    assert.deepEqual([arm,i,round],[arms[Math.floor(n/size)],Math.floor(n/3)%panel.length,n%3+1]);
    const p=panel[i];
    assert.equal(prompt,digest(instruction(request(p),arm)));
    const gate=prepareDelivery(p.config,locks[i]);
    const host=gate(answer);
    const receipt=strictDelivery(p.config,locks[i])(answer,checks);
    const {examples,truncated}=host.proposals;
    assert.ok(!truncated);
    const ambiguous=keepRejected && records[n].finals>1;
    if (ambiguous) assert.ok(!checks.length && !receipt.accepted);
    const score=ambiguous?null:Number(answer.match(/\*\*Health Score:\*\* (\d+)\/100/)?.[1]);
    assert.ok(ambiguous || (Number.isInteger(score) && score>=0 && score<=100));
    const tokens=usage.input_tokens+usage.output_tokens;
    assert.ok(tokens>usage.cached_input_tokens && usage.cached_input_tokens>=0);
    return {arm,i,round,score,host:host.accepted,strict:receipt.interactive,recovered:receipt.recovered,
      issues:receipt.issues,examples:examples.length,invalid:examples.filter(e=>e.status!=='survives').length,
      behaviors:[...new Set(examples.map(e=>e.behavior).filter(Boolean))],
      diagnosis:host.diagnosis,evidence:host.evidence,tokens,uncached:tokens-usage.cached_input_tokens};
  });
}
// Compare observed output vectors within the same project and ordered domain.
// Rejected drafts still contribute their individually replayable examples.
export function compare(rows,arms=originalArms) {
  return arms.flatMap(arm=>development.map(({repo},i)=>{
    const batch=rows.filter(r=>r.i===i && r.arm===arm);
    const base=rows.filter(r=>r.i===i && r.arm==='base');
    for (const group of [base,batch]) {
      assert.deepEqual(group.map(r=>r.round).sort(),[1,2,3],'missing or duplicate round');
    }
    const sum=key=>batch.reduce((n,r)=>n+Number(r[key]),0);
    const scores=batch.map(r=>r.score);
    const vectors=new Set(batch.flatMap(r=>r.behaviors));
    const reference=new Set(base.flatMap(r=>r.behaviors));
    const retained=[...reference].filter(h=>vectors.has(h)).length;
    const paired=batch.reduce((n,r)=>{
      const match=base.find(b=>b.round===r.round);
      return n+match.behaviors.filter(h=>!r.behaviors.includes(h)).length;
    },0);
    const distinct=key=>new Set(batch.filter(r=>r.host).map(r=>r[key])).size;
    return {arm,repo,scores:scores.join('/'),spread:Math.max(...scores)-Math.min(...scores),
      strict:sum('strict'),recovered:sum('recovered'),examples:sum('examples'),invalid:sum('invalid'),
      diagnosis:distinct('diagnosis'),evidence:distinct('evidence'),retained,reference:reference.size,
      pairedReference:base.reduce((n,r)=>n+r.behaviors.length,0),pairedLosses:paired,tokens:sum('tokens'),uncached:sum('uncached')};
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if (process.argv[2]==='collect') console.log(JSON.stringify(collect(process.argv[3]),null,2));
  else console.table(compare(summarize(JSON.parse(readFileSync(process.argv[2])))));
}
