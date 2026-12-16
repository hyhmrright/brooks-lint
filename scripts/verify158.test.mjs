import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { audit, projects } from './verify158-analysis.mjs';
import { digest } from './codex-eval.mjs';
import { request } from './verify134-design.mjs';
import { check, verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';

const [ports,clamp,winding]=projects.map(p=>p.config);
const sizes=config=>Object.fromEntries(Object.entries(check(config).groups).map(([k,v])=>[k,v.length]));

test('paths distinguish accepting each endpoint and rejecting overflow',()=>{
  assert.deepEqual(sizes(ports),{'paths:T.accept.F':3,'paths:T.accept.T':3,'paths:T.reject.T':2});
  assert.deepEqual(sizes({...ports,controls:[...ports.controls,[[1],true],[[65535],true]]}),
    {'paths:T.reject.T':2});
  assert.deepEqual(sizes({...ports,controls:ports.domain.map(([x])=>[[x],x>0 && x<65536])}),{});
});

test('floating min and max choose separate operands and controls catch each independently',()=>{
  assert.deepEqual(sizes(clamp),{'paths:R':2,'paths:LR':2});
  assert.deepEqual(sizes({...clamp,controls:[...clamp.controls,[[-25,-20,5],-20]]}),{'paths:LR':2});
  assert.deepEqual(sizes({...clamp,controls:[...clamp.controls,[[25,-20,5],5]]}),{'paths:R':2});
});

test('inline TS guards preserve offsets, collapse overlap once and reject malformed substitutions',()=>{
  assert.deepEqual(sizes(winding),{'paths:FF':8,'paths:FT':4});
  const tuple=[180,'-1','-3',[-1],-1,-3];
  assert.equal(verifyProposal(winding,tuple).status,'survives');
  assert.throws(()=>verifyProposal(winding,[180,'-1','f()',[-1],-1,-3]));
  assert.equal(verifyProposal(winding,[179,'1','2',[1],1,2]).status,'caught');
  const history={'paths:FT':[tuple]};
  const next=check({...winding,history});
  assert.deepEqual(next.issues,[]);
  assert.deepEqual(next.groups['paths:FT'].at(-1),tuple);
  assert.ok(check({...winding,history:{'paths:FF':[tuple]}}).issues.length);
});

test('path membership is independent of domain ordering and historical witness input',()=>{
  for (const {config} of projects) {
    const history=check(config).groups;
    const reverse={...config,domain:[...config.domain].reverse(),history};
    assert.deepEqual(sizes(reverse),sizes(config));
    assert.deepEqual(check(reverse).issues,[]);
  }
});

test('TS numeric returns can expose magnitude without changing the number type',()=>{
  const tuple=[179,'1;','a;',[2],1,2];
  assert.equal(verifyProposal(winding,tuple).status,'survives');
  const next=check({...winding,history:{'paths:T':[tuple]}});
  assert.deepEqual(next.groups['paths:T'],[tuple]);
  assert.deepEqual(next.issues,[]);
  assert.throws(()=>verifyProposal(winding,[179,'1;','true;',[2],1,true]));
  assert.throws(()=>verifyProposal(winding,[179,'1;','"a";',[2],1,'a']));
});

test('short-circuit stops remain distinct inside a three-term predicate',()=>{
  const config={source:'return a > 0 && b > 0 && c > 0',first:1,
    ast:{language:'go',params:['a','b','c'],probes:'paths'},
    domain:[[0,1,1],[1,0,1],[1,1,0],[1,1,1]],controls:[[[1,1,1],true]]};
  const {groups}=check(config);
  const ids=['a','b','c'].map(name=>Object.keys(groups).find(key=>
    groups[key].some(t=>t[2].includes(name+' >= 0'))));
  assert.ok(ids.every(Boolean));
  assert.equal(new Set(ids).size,3);
});

const records=JSON.parse(readFileSync('evals/codex/verify158.json'));
test('blind reports retain every attempt and separate original acceptance from later replay',()=>{
  const traces=new Set(),counts={};
  for(const record of records) {
    const {arm,index,round,trace_sha256,commit,reads,score,interactive,accepted}=record;
    const p=projects[index];
    assert.equal(commit,p.commit);
    assert.equal(record.prompt_sha256,digest(request(p)));
    assert.ok(reads.includes('brooks-test') && !traces.has(trace_sha256));
    traces.add(trace_sha256);
    (counts[arm]??=[]).push([index,round]);
    const replay=audit(record);
    assert.equal(replay.invalid,0);
    assert.equal(replay.valid,record.originalStatuses.length);
    assert.deepEqual(replay.hits,[['1','65535','65536','negative'],['lower','upper'],
      ['clockwise','positive','zero']][index]);
    if(arm==='followup') assert.ok(accepted && interactive);
    if(arm!=='base') {
      assert.equal(replay.accepted,true);
      assert.equal(replay.score,score);
      assert.equal(score,[80,90,85][index]);
      assert.deepEqual(replay.groups,[
        ['paths:F.reject.T','paths:T.accept.F','paths:T.accept.T','paths:T.reject.T'],
        ['paths:LR','paths:R'],['paths:FF','paths:FT','paths:T']][index]);
    }
  }
  for(const arm of ['base','candidate','followup'])
    assert.deepEqual(counts[arm],projects.flatMap((_,i)=>(arm==='followup'?[1]:[1,2,3]).map(n=>[i,n])));
  assert.equal(traces.size,21);
});

test('a constant return alias cannot bypass output validation or replace another decision',()=>{
  const r=records.find(r=>r.arm==='candidate' && r.index===2 && r.round===1);
  const edit='[181,"0;","1;",[0],0,1]';
  assert.ok(r.answer.includes(edit));
  for(const wrong of ['[181,"0;","1;",[0],0,-1]','[181,"0;","2;",[0],0,2]'])
    assert.equal(audit({...r,answer:r.answer.replace(edit,wrong)}).accepted,false);
});
